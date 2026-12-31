import React, { useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import { TagsInput } from "react-tag-input-component";
import axios from "axios";
import Editor from "../StackOverflow/Editor";
import { BackLink, plainText } from "../StackOverflow/QuestionParts";
import { errorMessage } from "../StackOverflow/useQuestions";
import "./index.css";

function AddQuestion() {
  const history = useHistory();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState([]);
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);
  const tagField = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function handleSubmit() {
    if (posting) return;
    if (!title.trim() || !plainText(body)) {
      setError("Enter a title and describe your question in the body.");
      return;
    }
    // Include a final tag even if the author clicks submit without pressing Enter.
    const pendingTag = tagField.current.querySelector("input").value;
    const tag = [...new Set([...tags, pendingTag].map((t) => t.trim()).filter(Boolean))];
    if (tag.length > 5 || tag.some((t) => t.length > 50)) {
      setError("Use up to 5 tags, each with no more than 50 characters.");
      return;
    }
    setPosting(true);
    setError("");
    try {
      const { data } = await axios.post("/api/question", {
        title: title.trim(), body, tag,
      });
      history.replace("/question?q=" + data._id);
    } catch (err) {
      setError(errorMessage(err, "Unable to post the question. Please try again."));
      setPosting(false);
    }
  }

  return (
    <main className="qa-ask">
      <BackLink />
      <h1>Ask a public question</h1>
      <div className="qa-ask-fields">
        <div>
          <label htmlFor="title">Title</label>
          <p>Summarize your problem in one sentence.</p>
          <input
            id="title"
            type="text"
            value={title}
            maxLength={250}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="How do I find the index of an element in a JavaScript array?"
          />
        </div>
        <div>
          <h2>Body</h2>
          <p>Include what you tried and what you expected to happen.</p>
          <Editor label="Body" value={body} onChange={setBody} readOnly={posting} />
        </div>
        <div ref={tagField}>
          <h2 id="tags">Tags</h2>
          <p>Add up to 5 tags. Press Enter after each one.</p>
          <TagsInput
            value={tags}
            onChange={setTags}
            name="tags"
            placeHolder="e.g. javascript"
            seprators={["Enter", ","]}
          />
        </div>
      </div>
      {error && <p role="alert" className="qa-error">{error}</p>}
      <button type="button" className="qa-primary" disabled={posting} onClick={handleSubmit}>
        {posting ? "Posting..." : "Add your question"}
      </button>
    </main>
  );
}

export default AddQuestion;
