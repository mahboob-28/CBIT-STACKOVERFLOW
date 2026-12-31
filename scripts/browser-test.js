// Use the local Auth emulator and a disposable MongoDB database.
// This test leaves two accounts and one complete thread in that environment.
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { chromium } = require("playwright-core");

const base = new URL(process.env.BASE_URL || "http://127.0.0.1:3000");
const local = url => ["127.0.0.1", "localhost"].includes(url.hostname);
assert(local(base), "Use a local test server");
const id = randomUUID().slice(0, 8);
// A one-word display name used to crash the avatar renderer.
const asker = { name: "Asha" + id, email: `asha-${id}@example.test` };
const responder = { name: "Ravi " + id, email: `ravi-${id}@example.test` };
const password = "Test-" + randomUUID();
const title = `How can I add an item to a React state array? (${id})`;
const body = "I used push, but the list did not update. How should I append a new item?";
const tags = ["react", "javascript"];
const comment = "Does the next list depend on the previous state?";
const answer = "Create a new array with setItems(previous => [...previous, item]).";

async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ baseURL: base.origin });
    page.setDefaultTimeout(15000);
    const errors = [];
    // A local web build could still point at live Firebase. Keep test accounts local.
    await page.route(url => /^https?:$/.test(url.protocol) && !local(url), route => route.abort());
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
        errors.push(message.text());
      }
    });
    page.on("requestfailed", request => {
      const failure = request.failure()?.errorText;
      if (failure !== "net::ERR_ABORTED") errors.push(`${failure} ${new URL(request.url()).pathname}`);
    });
    page.on("response", response => {
      const path = new URL(response.url()).pathname;
      if (response.status() < 400) return;
      // The emulator returns 400 for the deliberate incorrect password below.
      if (response.status() === 400 && path.endsWith("accounts:signInWithPassword")) return;
      errors.push(`HTTP ${response.status()} ${path}`);
    });

    const button = name => page.getByRole("button", { name, exact: true });
    const link = name => page.getByRole("link", { name, exact: true });
    const heading = name => page.getByRole("heading", { name, exact: true });
    const visible = locator => locator.waitFor({ state: "visible" });
    const credentials = async (account, value) => {
      await page.getByLabel("Email", { exact: true }).fill(account.email);
      await page.getByLabel("Password", { exact: true }).fill(value);
    };
    const register = async account => {
      await button("Create account").click();
      await page.getByLabel("Display name", { exact: true }).fill(account.name);
      await credentials(account, password);
      await button("Register").click();
      await visible(heading("Newest Questions"));
      await visible(page.locator(".qa-list-meta"));
    };
    const logOut = async () => {
      await button("Log out").click();
      await visible(button("Log in"));
    };
    const row = page.locator(".qa-summary").filter({ has: link(title) });
    const checkRow = async (answers, comments) => {
      await visible(row.getByText(answers, { exact: true }));
      await visible(row.getByText(comments, { exact: true }));
      assert.deepEqual(await row.locator(".qa-tags li").allTextContents(), tags);
      assert.equal(await row.locator(".qa-author strong").innerText(), asker.name);
    };

    try {
      await page.goto("/");
      await register(asker);
      await logOut();
      await credentials(asker, "Wrong-" + password);
      const [rejected] = await Promise.all([
        page.waitForResponse(response =>
          new URL(response.url()).pathname.endsWith("accounts:signInWithPassword") &&
          response.request().method() === "POST"
        ),
        button("Log in").click(),
      ]);
      assert.equal(rejected.status(), 400);
      await visible(page.getByRole("alert"));
      assert.equal(await button("Log out").count(), 0);
      await credentials(asker, password);
      await button("Log in").click();
      await visible(heading("Newest Questions"));
      await visible(page.locator(".qa-list-meta"));
      console.log("PASS  Registration, logout, incorrect password rejection and login");

      await link("Ask Question").click();
      await page.locator("#title").fill(title);
      await button("Add your question").click();
      await visible(page.getByRole("alert"));
      await page.locator(".ql-editor").fill(body);
      for (const tag of tags) {
        const input = page.locator(".rti--input");
        await input.fill(tag);
        await input.press("Enter");
      }
      await button("Add your question").click();
      await visible(heading(title));
      const thread = page.url();
      assert.match(thread, /\/question\?q=[a-f0-9]{24}$/i);
      await visible(page.getByText(body, { exact: true }));
      assert.deepEqual(await page.locator(".qa-tags li").allTextContents(), tags);
      await link("All Questions").click();
      await checkRow("0 answers", "0 comments");
      console.log("PASS  New question, body, two tags, author and empty counts");

      const search = page.getByLabel("Search questions");
      await search.fill("React state");
      await search.press("Enter");
      await visible(heading("Search Results"));
      await checkRow("0 answers", "0 comments");
      await search.fill("missing " + id);
      await search.press("Enter");
      await visible(page.getByText("No matching questions.", { exact: false }));
      await button("Clear search").click();
      await link("Unanswered").click();
      await checkRow("0 answers", "0 comments");
      await link("Active").click();
      await button("Filter").click();
      await page.locator(".qa-filters").getByText("react", { exact: true }).click();
      await visible(heading("Questions tagged [react]"));
      await link("My questions").click();
      await checkRow("0 answers", "0 comments");
      await link("Tags").click();
      await page.locator(".qa-directory a").filter({ hasText: "javascript" }).click();
      await visible(heading("Questions tagged [javascript]"));
      await link("Users").click();
      await page.locator(".qa-directory a").filter({ hasText: asker.name }).click();
      await checkRow("0 answers", "0 comments");
      await link("Questions").click();
      console.log("PASS  Text search, clearing, ordering, tag filter, profiles and personal questions");

      await logOut();
      await register(responder);
      await link(title).click();
      await button("Add a comment").click();
      await page.locator("#comment").fill(comment);
      await button("Add comment").click();
      const savedComment = page.locator(".qa-comment").filter({ hasText: comment });
      await visible(savedComment);
      await button("Post your answer").click();
      await visible(page.getByRole("alert"));
      await page.locator(".ql-editor").fill(answer);
      await button("Post your answer").click();
      const savedAnswer = page.locator(".qa-answer").filter({ hasText: answer });
      await visible(savedAnswer);
      await page.reload();
      await visible(heading(title));
      await visible(heading("1 Answer"));
      assert.equal(page.url(), thread);
      await visible(savedAnswer.getByText(responder.name, { exact: true }));
      assert.ok((await savedComment.innerText()).includes(responder.name));
      await visible(page.getByText(body, { exact: true }));
      await link("All Questions").click();
      await checkRow("1 answer", "1 comment");
      await link("My answers").click();
      await checkRow("1 answer", "1 comment");
      await link("Unanswered").click();
      await visible(page.getByText("No matching questions.", { exact: false }));
      await logOut();
      assert.deepEqual(errors, []);
      console.log("PASS  Second user, comment, answer, persisted thread, counts and logout");
      console.log(thread);
    } catch (error) {
      console.error("Failed at", page.url(), errors, await page.getByRole("alert").allTextContents());
      throw error;
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
