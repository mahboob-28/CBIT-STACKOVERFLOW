import React from "react";
import { useLocation } from "react-router-dom";
import MainQuestion from "./MainQuestion";
import "./index.css";

function ViewQuestion() {
  const { search } = useLocation();
  const id = new URLSearchParams(search).get("q");
  return <MainQuestion key={id} id={id} />;
}

export default ViewQuestion;
