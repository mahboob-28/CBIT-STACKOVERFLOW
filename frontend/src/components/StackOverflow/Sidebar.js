import React from "react";
import { Link, useLocation } from "react-router-dom";
import HomeIcon from "@material-ui/icons/Home";
import ChatIcon from "@material-ui/icons/QuestionAnswer";
import TagIcon from "@material-ui/icons/LocalOffer";
import PersonIcon from "@material-ui/icons/People";
import AskIcon from "@material-ui/icons/ContactSupport";
import AnswerIcon from "@material-ui/icons/Forum";
import InfoIcon from "@material-ui/icons/Help";
import "./css/Sidebar.css";

const links = [
  ["home", "Home", HomeIcon],
  ["questions", "Questions", ChatIcon],
  ["tags", "Tags", TagIcon],
  ["users", "Users", PersonIcon],
  ["mine", "My questions", AskIcon],
  ["replies", "My answers", AnswerIcon],
  ["guide", "Help center", InfoIcon],
];

export default function Sidebar() {
  const { pathname, search } = useLocation();
  const view = pathname === "/" ? new URLSearchParams(search).get("view") : null;
  return (
    <nav className="qa-sidebar" aria-label="Community">
      {links.map(([key, label, Icon]) => (
        <Link key={key} to={key === "questions" ? "/" : "/?view=" + key}
          aria-current={(view || "questions") === key ? "page" : undefined}>
          <Icon />{label}
        </Link>
      ))}
    </nav>
  );
}
