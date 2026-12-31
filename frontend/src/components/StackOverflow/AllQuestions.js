import React from "react";
import { Link } from "react-router-dom";
import { Author, Tags, plainText } from "./QuestionParts";
import "./css/AllQuestions.css";

function AllQuestions({ data }) {
  const answers = data.answerDetails?.length || 0;
  const comments = data.comments?.length || 0;
  const preview = plainText(data.body);
  return (
    <article className="qa-summary">
      <div className="qa-stats">
        <span className={answers ? "qa-answered" : ""}>
          {answers} {answers === 1 ? "answer" : "answers"}
        </span>
        <span>{comments} {comments === 1 ? "comment" : "comments"}</span>
      </div>
      <div className="qa-preview">
        <h2><Link to={"/question?q=" + data._id}>{data.title}</Link></h2>
        <p>{preview.length > 200 ? preview.slice(0, 200) + "…" : preview}</p>
        <div className="qa-byline">
          <Tags tags={data.tags} />
          <Author post={data} action="asked" />
        </div>
      </div>
    </article>
  );
}

export default AllQuestions;
