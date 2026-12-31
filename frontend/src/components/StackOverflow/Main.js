import React, { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import FilterIcon from "@material-ui/icons/FilterList";
import { selectUser } from "../../feature/userSlice";
import AllQuestions from "./AllQuestions";
import { authorName, plainText } from "./QuestionParts";
import Resources from "./Resources";
import "./css/Main.css";

const views = { home: "Recent Activity", mine: "My Questions", replies: "My Answers", tags: "Tags", users: "Users", guide: "Community Guide" };
const modes = { newest: "Newest", active: "Active", answered: "Answered", unanswered: "Unanswered" };
const thread = q => [q, ...q.answerDetails, ...q.comments];
const activity = q => Math.max(...thread(q).map(p => Date.parse(p.created_at)));
const tagUrl = tag => "/?tag=" + encodeURIComponent(tag);

function directory(questions) {
  const tags = new Map();
  const users = new Map();
  for (const q of questions || []) {
    for (const tag of q.tags) tags.set(tag, (tags.get(tag) || 0) + 1);
    for (const post of thread(q)) {
      const id = post.user?.uid;
      if (id && !users.has(id)) users.set(id, { name: authorName(post.user), posts: 0 });
      if (id) users.get(id).posts++;
    }
  }
  return {
    tags: [...tags].sort(([a, count], [b, total]) => total - count || a.localeCompare(b)),
    users: [...users].sort((a, b) => b[1].posts - a[1].posts),
  };
}

function Guide() {
  return (
    <div className="qa-guide">
      <h2>How CBIT Stack Overflow works</h2>
      <p>CBIT students can share programming problems, clarify details in comments, and post solutions that others can reuse.</p>
      <h2>Ask a focused question</h2>
      <p>Search for similar questions first. Give your post a specific title and share the smallest example that reproduces the problem. Explain what happened and what you expected.</p>
      <h2>Format code and choose tags</h2>
      <p>Select your code in the editor and choose the code block control. Add up to five tags, pressing Enter after each one. Keep passwords and private information out of posts.</p>
      <h2>Answer a classmate</h2>
      <p>Use comments to ask for clarification. In an answer, explain why your approach works and include a short example where possible.</p>
      <Link to="/?sort=unanswered">Browse unanswered questions</Link>
    </div>
  );
}

export default function Main({ questions, error }) {
  const user = useSelector(selectUser);
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const view = params.get("view");
  const term = params.get("search") || "";
  const tag = params.get("tag");
  const author = params.get("author");
  const [filtering, setFiltering] = useState(false);
  const { tags, users } = useMemo(() => directory(questions), [questions]);
  const sort = params.get("sort") || (view === "home" ? "active" : "newest");
  const list = !["tags", "users", "guide"].includes(view);
  const label = users.find(([id]) => id === author)?.[1].name;
  const title = term ? "Search Results" : tag ? "Questions tagged [" + tag + "]" :
    author ? "Discussions by " + (label || "student") :
    (Object.prototype.hasOwnProperty.call(views, view) ? views[view] : (modes[sort] || "Newest") + " Questions");

  const rows = useMemo(() => {
    const words = term.trim().toLowerCase().split(/\s+/);
    const result = (questions || []).filter(q => {
      if (tag && !q.tags.includes(tag)) return false;
      if (author && !thread(q).some(p => p.user?.uid === author)) return false;
      if (view === "mine" && q.user?.uid !== user.uid) return false;
      if (view === "replies" && !q.answerDetails.some(p => p.user?.uid === user.uid)) return false;
      if (sort === "answered" && !q.answerDetails.length) return false;
      if (sort === "unanswered" && q.answerDetails.length) return false;
      if (!term) return true;
      const text = [q.title, ...q.tags, authorName(q.user), plainText(q.body)].join(" ").toLowerCase();
      return words.every(word => text.includes(word));
    });
    if (sort === "active") result.sort((a,b) => activity(b) - activity(a));
    return result;
  }, [questions, term, author, tag, sort, view, user.uid]);

  function change(field, value) {
    const next = new URLSearchParams(search);
    if (value) next.set(field, value);
    else next.delete(field);
    return "/?" + next;
  }

  return (
    <div className="qa-content">
      <main className="qa-questions">
        <div className="qa-heading">
          <h1>{title}</h1>
          <Link className="qa-primary" to="/add-question">Ask Question</Link>
        </div>
        {view === "guide" ? <Guide /> : error ? (
          <p className="qa-error" role="alert">{error}</p>
        ) : !questions ? <p role="status">Loading questions...</p> :
          !list ? <div className="qa-directory">
            {view === "tags" ? tags.map(([name, n]) => (
              <Link key={name} to={tagUrl(name)}><b>{name}</b> {n} {n === 1 ? "question" : "questions"}</Link>
            )) : users.map(([uid, entry]) => (
              <Link key={uid} to={"/?author=" + encodeURIComponent(uid)}><b>{entry.name}</b> {entry.posts} {entry.posts === 1 ? "post" : "posts"}</Link>
            ))}
            {!(view === "tags" ? tags : users).length && <p>No {view} to display yet.</p>}
          </div> :
          <>
            {term && <p className="qa-search-for">Results for “{term}”</p>}
            <div className="qa-list-meta">
              <span aria-live="polite">{rows.length} {rows.length === 1 ? "question" : "questions"}</span>
              <div className="qa-tools">
                <nav aria-label="Question order">
                  {Object.entries(modes).map(([key, name]) =>
                    <Link key={key} aria-current={sort === key ? "page" : undefined} to={change("sort", key)}>{name}</Link>)}
                </nav>
                <button type="button" aria-expanded={filtering} onClick={() => setFiltering(!filtering)}>
                  <FilterIcon fontSize="small" />Filter
                </button>
              </div>
            </div>
            {filtering && <div className="qa-filters">
              <strong>Filter by tag</strong>
              {tags.map(([name]) => <Link key={name} className="qa-tag" aria-current={tag === name ? "true" : undefined}
                to={change("tag", name === tag ? "" : name)}>{name}</Link>)}
              {!tags.length && <span>No tags yet</span>}
              <Link to="/">Reset filters</Link>
            </div>}
            {rows.length === 0 && <p className="qa-empty">
              {questions.length ? <>No matching questions. <Link to="/">Show all questions</Link></> :
                "No questions yet. Ask the first question for your classmates."}
            </p>}
            {rows.map(q => <AllQuestions key={q._id} data={q} />)}
          </>
        }
      </main>
      <Resources tags={tags} />
    </div>
  );
}
