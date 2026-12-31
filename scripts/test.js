// Run against the local demo's MongoDB and Auth Emulator, with a fresh test DB.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const { spawn } = require("node:child_process");
const mongoose = require("mongoose");

const dbName = "cbit_test_" + randomUUID().replace(/-/g, "");
process.env.MONGODB_URI = "mongodb://127.0.0.1:27119/" + dbName;
process.env.FIREBASE_API_KEY = "";
const app = require("../backend/server");
const db = require("../backend/db");

async function testApi(base) {
  const signIn = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-cbit", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "asha@example.test", password: "CampusDemo7!", returnSecureToken: true }),
  });
  assert.equal(signIn.status, 200, "Start the demo first to prepare the local accounts.");
  const { idToken } = await signIn.json();
  async function check(endpoint, status, body, token = idToken) {
    const response = await fetch(base + "/api/" + endpoint, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: body && JSON.stringify(body),
    });
    assert.equal(response.status, status, endpoint + " expected " + status + ", got " + response.status);
    return response.json();
  }
  const missing = "000000000000000000000000";
  await check("question", 401, null, "");
  await check("question", 401, { title: "No login" }, "");
  await check("question/invalid", 400);
  await check("question/" + missing, 404);
  await check("comment/" + missing, 404, { comment: "Missing question" });
  await check("answer", 404, { question_id: missing, answer: "Missing question" });
  await check("question", 400, { title: "Empty", body: "<p><br></p>" });
  await check("question", 400, { title: "Tags", body: "<p>Test</p>", tag: Array(6).fill("tag") });
  assert.deepEqual(await check("question", 200), []);
  console.log("PASS  Login required, malformed and missing IDs, orphan replies, empty content and tag limits");
  const question = await check("question", 201, {
    title: "How do I store rich text?",
    body: '<p onclick="ignored()"><strong>Bold</strong></p><script>ignored()</script>',
    tag: JSON.stringify(["react", "react"]),
    user: { displayName: "Untrusted name" },
  });
  assert.equal(question.user.displayName, "Asha Shah");
  assert.equal(question.body, "<p><strong>Bold</strong></p>");
  assert.deepEqual(question.tags, ["react"]);
  const id = question._id;
  await check("comment/" + id, 400, { comment: " " });
  await check("answer", 400, { question_id: id, answer: "<p>&nbsp;</p>" });
  await check("comment/" + id, 201, { comment: "Quill?" });
  const reply = await check("answer", 201, {
    question_id: id, answer: '<pre class="ql-syntax">const x = 1;</pre>',
  });
  const [stored] = await check("question/" + id, 200);
  assert.equal(stored.comments[0].comment, "Quill?");
  assert.equal(stored.answerDetails[0].answer, reply.answer);
  assert.ok(Date.parse(reply.created_at) > Date.parse(question.created_at));
  console.log("PASS  Server-derived author, HTML filtering, legacy tags, timestamps and MongoDB joins");
}

async function run() {
  await db.connect();
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    await testApi(base);
    const browserTest = spawn(process.execPath, [path.join(__dirname, "browser-test.js")], {
      windowsHide: true,
      stdio: "inherit",
      env: { ...process.env, BASE_URL: base, NODE_PATH: path.resolve(__dirname, "../.local/tools/node_modules") },
    });
    const [code] = await once(browserTest, "exit");
    assert.equal(code, 0, "Chrome workflow failed");
  } finally {
    server.close();
    if (mongoose.connection.name === dbName && /^cbit_test_[a-f0-9]{32}$/.test(dbName)) {
      await mongoose.connection.dropDatabase();
    }
  }
}

run().catch(err => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
