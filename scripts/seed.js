// Only the local emulator and loopback demo server are used here.

const emulator = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:";
const password = "CampusDemo7!";

async function request(url, body, token) {
  const result = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error?.message || data.message || "Request failed");
  return data;
}

async function account(name, email) {
  const credentials = { email, password, returnSecureToken: true };
  const call = (method, body) => request(emulator + method + "?key=demo-cbit", body);
  let user;
  try {
    user = await call("signInWithPassword", credentials);
  } catch (err) {
    if (err.message !== "EMAIL_NOT_FOUND" && err.message !== "INVALID_LOGIN_CREDENTIALS") throw err;
    user = await call("signUp", credentials);
  }
  const { users } = await call("lookup", { idToken: user.idToken });
  if (users[0].displayName !== name) {
    await call("update", { idToken: user.idToken, displayName: name, returnSecureToken: true });
  }
  return user.idToken;
}

async function seed(port = 3000) {
  const base = "http://127.0.0.1:" + Number(port);
  const health = await request(base + "/api/health");
  if (health.app !== "cbit-qa" || health.auth !== "emulator") throw new Error("Expected local demo");
  const asha = await account("Asha Shah", "asha@example.test");
  const ravi = await account("Ravi Rao", "ravi@example.test");
  const api = (path, token, body) => request(base + "/api/" + path, body, token);
  const questions = await api("question", asha);

  async function example(title, body, tag, asker, responder, comment, answer) {
    let post = questions.find(q => q.title === title);
    if (!post) post = await api("question", asker, { title, body, tag });
    const [detail] = await api("question/" + post._id, responder);
    if (comment && !detail.comments.some(c => c.comment === comment)) {
      await api("comment/" + post._id, responder, { comment });
    }
    if (answer && !detail.answerDetails.some(a => a.answer === answer)) {
      await api("answer", responder, { question_id: post._id, answer });
    }
    console.log(base + "/question?q=" + post._id + "  " + title);
  }

  await example("How can I remove duplicates from a JavaScript array?",
    "<p>I have an array of course codes. I want to keep the first occurrence of each code in the original order.</p>",
    ["javascript", "arrays"], ravi, asha, null,
    '<p>A Set stores unique values in insertion order. Spread it into a new array.</p><pre class="ql-syntax">const uniqueCodes = [...new Set(codes)];</pre>');
  await example("How can I show the number of answers for each question in MongoDB?",
    "<p>Questions and answers are stored in separate collections. How can I include questions that have no answers yet?</p>",
    ["mongodb", "aggregation"], asha, ravi, "Does each answer store the question ID as an ObjectId?", null);
  await example("Why doesn't push() update my React list?",
    '<p>My component renders a list of courses. I expected a new row when I clicked Add, but the list stayed the same.</p><pre class="ql-syntax">courses.push(newCourse);\nsetCourses(courses);</pre>',
    ["react", "javascript", "state"], asha, ravi,
    "Are you passing the same array reference back to the state setter?",
    '<p><strong>Return a new array.</strong> The push method changes the existing array. React can skip an update when it receives the same reference.</p><pre class="ql-syntax">setCourses(previous =&gt; [...previous, newCourse]);</pre><p>The updater receives the latest state, so this also works when several additions are queued.</p>');
}

module.exports = seed;

if (require.main === module) seed().catch(error => {
  console.error("Demo setup failed:", error.message);
  process.exitCode = 1;
});
