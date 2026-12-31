# CBIT Stack Overflow

A student Q&A forum for CBIT. Students sign in, post tagged programming questions, comment to clarify the problem and write answers with formatted code.

## Browse the forum

The responsive interface follows the Stack Overflow questions layout, with a CBIT header, left navigation, a central question list and links to campus resources. The counts reflect actual answers and comments in MongoDB.

- Enter keywords in the search bar and press Enter to search titles, descriptions, tags and author names.
- Choose **Active** to order questions by the latest question, comment or answer. **Answered** and **Unanswered** narrow the list by reply count.
- Select **Filter** or a tag to browse a topic. **Users** lists contributors and links to their discussions.
- **My questions** and **My answers** show your own posts. The help center provides posting and formatting tips.

![CBIT questions board with search, filters and popular tags](output/questions.png)

[Portfolio](https://mahboob-28.github.io/#cbit) | [Discussion view](output/thread.png) | [Phone layout](output/mobile-board.png)

## Run locally

On a fresh Windows x64 checkout, install Node.js with npm, Windows PowerShell, Chrome, curl.exe and tar.exe. Run these commands in the repository root.

```powershell
npm.cmd run setup
npm.cmd start
```

The setup script downloads local runtimes, installs locked dependencies and compiles the React frontend. Start the services before running `npm.cmd test`.

On subsequent launches, double-click **Start Demo.cmd**. Open [the running app](http://127.0.0.1:3000). Choose **Continue as Asha Shah**. The shortcut signs in through the local Firebase Authentication Emulator. Use only sample data and disposable passwords.

- [Offline walkthrough with six screenshots](output/Demo-Backup.html) — use the left and right arrow keys.
- Use **Stop Demo.cmd** after the session. It saves the emulator accounts and shuts down the app, emulator and local database. The database files remain in `.local/db`. An abrupt shutdown can lose newly registered emulator accounts. The launcher recreates the two sample accounts on startup if needed.

| Demo user | Email | Local password |
| --- | --- | --- |
| Asha Shah | `asha@example.test` | `CampusDemo7!` |
| Ravi Rao | `ravi@example.test` | `CampusDemo7!` |

### A short example

1. As Asha, open **Why doesn't push() update my React list?** Show the tags, question, comment, answer and code block.
2. Click **Ask Question**. Enter **How do I append an item in React?** and **My list stays unchanged after push().** Add `react` and `javascript`, pressing Enter after each tag. Select **Add your question**.
3. Log out and log in as Ravi. Open the new question. Add the comment **Are you calling the state setter with the original array?**
4. In **Your Answer**, enter `setItems(previous => [...previous, newItem])`. Click the code block control and **Post your answer**. Refresh to show both users' contributions. Return to **All Questions** to see the new counts.

The state updater creates a fresh array from the latest state. Calling `push()` on the existing state mutates it in place. When the setter receives the same reference, React can skip rendering.

## How the app works

| Layer | Responsibilities |
| --- | --- |
| React 17, React DOM, JavaScript and CSS | Render the board, question form and thread. React Router 5 handles routes and restores the requested thread after sign-in. |
| Redux Toolkit and React Redux | Share the authenticated profile. Component state holds form drafts, the list and the active thread. |
| Material UI 4, React Quill, react-tag-input-component, React HTML Parser and highlight.js | Render avatars and icons, edit rich text and tags, and display formatted code. |
| Firebase Authentication 9 | Manages sign-in, registration, sign-out and ID tokens. The local build uses the Auth Emulator on port 9099. Google sign-in is a separate cloud configuration and was outside local testing. |
| Axios, Node.js 22 and Express 4 | Axios attaches the ID token to API requests. Express looks up the account and derives authorship on the server. It serves the React build and the REST API on one origin. |
| Mongoose 6 and MongoDB Community 7 | Define schemas and persist questions, answers and comments. Both reply collections index `question_id`. Two MongoDB `$lookup` stages join replies to the question. |
| sanitize-html and dotenv | Filter incoming rich text by allowed tags and attributes, and load optional local environment settings. |
| npm, Create React App 4, Webpack, Firebase CLI and Playwright | Install dependencies, build the browser app, run the emulator and drive Chrome for end-to-end tests. |

### How an answer travels through the stack

1. The editor in `frontend/src/components/ViewQuestion/MainQuestion.js` submits the question ID and HTML. The Axios interceptor in `frontend/src/firebase.js` gets the current user's token.
2. `backend/auth.js` looks up the account. `backend/routers/Answer.js` validates the answer and checks that the question exists.
3. Mongoose stores a document with an indexed reference, author snapshot and creation time. The API returns the saved document with HTTP 201. React appends it to the thread.
4. Refreshing requests the thread from `backend/routers/Question.js`. MongoDB reconstructs it from the three collections. This demonstrates persistence across page loads.

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Report the database connection and configured auth mode. |
| `GET /api/question` | List questions newest first, with reply data for the counts. |
| `GET /api/question/:id` | Retrieve a thread, including answers and comments. |
| `POST /api/question` | Save a title, rich-text body and up to five tags. |
| `POST /api/answer` | Save an answer for an existing question. |
| `POST /api/comment/:id` | Save a plain-text comment on an existing question. |

### Design trade-offs

- **Why separate collections?** A thread can grow without continually rewriting the question document. Reading a complete thread costs two joins. The indexed references help match replies.
- **What would you change at scale?** Page through questions by creation time and ID. Return counts for list rows and fetch reply bodies only on the detail page. Currently the board fetches all questions.
- **What does the demo cover?** Email sign-in, registration, Q&A, tags, comments and persistence. Search and filters run in the browser over the loaded question list. Voting, moderation and live updates between browsers are outside this version. Refresh to see posts from another session.
- **What changed for this demo?** The local setup adds an auth emulator, server-side author lookup, validation, repeatable tests and startup scripts. It fixes the email form, single-word display names, tag decoding, timestamps and reload behavior. It replaces placeholder statistics with counts from the database.

## Windows development and verification

Run commands from the repository root. Start and stop scripts use a project-local Node.js runtime and MongoDB. Installed system versions remain unchanged.

| Command | Action |
| --- | --- |
| `npm start` | Start or reuse the local services and prepare sample data. |
| `npm test` | Run API checks and a two-user Chrome workflow while the services are running. |
| `npm run build` | Rebuild the React client after editing it. |
| `npm stop` | Export local accounts and stop the demo. |
| `npm run setup` | Install from the lockfiles and build on a fresh Windows x64 checkout. Run once before first launch on a new machine. |

The automated tests use a temporary MongoDB database with a random name, then drop that test database. They create disposable test users in the local emulator. Chrome must be installed for the browser checks. The tests cover registration, login rejection, sign-in, validation, authorship, rich-text filtering, tags, comments, answers, keyword search, filters, contributor views and refresh persistence.

The first setup on another machine needs internet access, Windows PowerShell, npm, curl.exe and tar.exe. The script verifies checksums for the downloaded Node.js and MongoDB archives. It keeps the runtimes and Firebase tools under `.local`. Use the repository root lockfile for server dependencies. No separate server install is required in `backend`. The legacy OpenSSL provider flag is scoped to the Webpack 4 build.

The app binds to `127.0.0.1:3000`, MongoDB to `127.0.0.1:27119`, and Firebase uses loopback ports 9099, 4400 and 4500. For troubleshooting, check [the app health endpoint](http://127.0.0.1:3000/api/health), [the auth emulator](http://127.0.0.1:9099/) and `.local/*.err`. Use **Stop Demo.cmd** followed by **Start Demo.cmd** for a clean restart.

This is a local demonstration environment. Local sample credentials, emulator tokens and the database are intended for this machine only.

## Source

This clean source snapshot excludes local configuration and the prior Git history. Based on [Riyan-12/CBIT-STACKOVERFLOW](https://github.com/Riyan-12/CBIT-STACKOVERFLOW/tree/master) at revision `927902d`. The original package metadata credits Code with akky and references [stackoverflow-clone-mern](https://github.com/akkySrivastava/stackoverflow-clone-mern).
