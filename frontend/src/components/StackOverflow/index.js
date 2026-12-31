import React from "react";
import Main from "./Main";
import useQuestions from "./useQuestions";
import "./css/index.css";

function StackOverflow() {
  const { data, error } = useQuestions();
  return <Main questions={data} error={error} />;
}

export default StackOverflow;
