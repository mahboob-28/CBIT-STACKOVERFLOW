import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PostBody from "./PostBody";
import axios from "axios";
import Editor from "../StackOverflow/Editor";
import {
  Author, authorName, BackLink, plainText, PostTime, Tags,
} from "../StackOverflow/QuestionParts";
import useQuestions, { errorMessage } from "../StackOverflow/useQuestions";

function MainQuestion({ id }) {
  const { data: question, setData: setQuestion, error } = useQuestions(id);
  const [answer, setAnswer] = useState("");
  const [comment, setComment] = useState("");
  const [showComment, setShowComment] = useState(false);
  const [posting, setPosting] = useState("");
  const [errors, setErrors] = useState({});
  const [newPostId, setNewPostId] = useState("");

  useEffect(() => {
    if (newPostId) {
      document.getElementById(newPostId)?.scrollIntoView({ block: "center" });
    }
  }, [newPostId]);

  async function postReply(type) {
    if (posting) return;
    const isAnswer = type === "answer";
    if (!(isAnswer ? plainText(answer) : comment.trim())) {
      setErrors({ [type]: isAnswer ? "Enter your answer first." : "Enter a comment first." });
      return;
    }
    setPosting(type);
    setErrors({});
    try {
      const { data } = isAnswer
        ? await axios.post("/api/answer", { question_id: id, answer })
        : await axios.post("/api/comment/" + id, { comment: comment.trim() });

      const field = isAnswer ? "answerDetails" : "comments";
      setQuestion((prev) => ({ ...prev, [field]: [...prev[field], data] }));
      if (isAnswer) {
        setAnswer("");
      } else {
        setComment("");
        setShowComment(false);
      }
      setNewPostId(data._id);
    } catch (err) {
      setErrors({ [type]: errorMessage(err, "Unable to post your " + type + ". Please try again.") });
    } finally {
      setPosting("");
    }
  }

  if (!question) {
    return (
      <main className="qa-thread">
        <BackLink />
        {error ? <p className="qa-error" role="alert">{error}</p> : <p role="status">Loading question...</p>}
      </main>
    );
  }

  const answers = question.answerDetails;
  return (
    <main className="qa-thread">
      <div className="qa-heading">
        <BackLink />
        <Link className="qa-primary" to="/add-question">Ask Question</Link>
      </div>
      <article>
        <h1>{question.title}</h1>
        <Author post={question} action="asked" />
        <PostBody html={question.body} />
        <Tags tags={question.tags} />
      </article>

      <section aria-label="Comments" className="qa-comments">
        {question.comments.map((item) => (
          <div key={item._id} id={item._id} className="qa-comment">
            <p>{item.comment}</p>
            <strong>{authorName(item.user)}</strong> <PostTime value={item.created_at} />
          </div>
        ))}
        <button
          type="button"
          className="qa-toggle"
          aria-expanded={showComment}
          disabled={posting === "comment"}
          onClick={() => {
            setShowComment(!showComment);
            setErrors({});
          }}
        >
          {showComment ? "Cancel" : "Add a comment"}
        </button>
        {showComment && (
          <>
            <textarea
              id="comment"
              aria-label="Comment"
              autoFocus
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="Add your comment..."
              disabled={posting === "comment"}
            />
            {errors.comment && <p role="alert" className="qa-error">{errors.comment}</p>}
            <button type="button" className="qa-primary" disabled={!!posting} onClick={() => postReply("comment")}>
              {posting === "comment" ? "Posting..." : "Add comment"}
            </button>
          </>
        )}
      </section>

      <section className="qa-answers">
        <h2>{answers.length} {answers.length === 1 ? "Answer" : "Answers"}</h2>
        {answers.map((item) => (
          <article key={item._id} id={item._id} className="qa-answer">
            <PostBody html={item.answer} />
            <Author post={item} action="answered" />
          </article>
        ))}
      </section>

      <section className="qa-reply">
        <h2>Your Answer</h2>
        <Editor label="Your Answer" value={answer} onChange={setAnswer} readOnly={posting === "answer"} />
        {errors.answer && <p role="alert" className="qa-error">{errors.answer}</p>}
        <button type="button" className="qa-primary" disabled={!!posting} onClick={() => postReply("answer")}>
          {posting === "answer" ? "Posting..." : "Post your answer"}
        </button>
      </section>
    </main>
  );
}

export default MainQuestion;
