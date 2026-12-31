import React from "react";
import { Avatar } from "@material-ui/core";
import { Link } from "react-router-dom";
import ArrowBackIcon from "@material-ui/icons/ArrowBack";

export function BackLink() {
  return (
    <Link className="qa-back" to="/">
      <ArrowBackIcon fontSize="small" /> All Questions
    </Link>
  );
}

export function authorName(user) {
  return user?.displayName?.trim() || user?.email?.split("@")[0] || "Student";
}

export function PostTime({ value }) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return null;
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  let label = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (minutes < 60) label = minutes ? minutes + " min ago" : "just now";
  else if (minutes < 1440) label = Math.floor(minutes / 60) + " hr ago";
  else if (minutes < 10080) label = Math.floor(minutes / 1440) + "d ago";
  return <time title={date.toLocaleString()} dateTime={date.toISOString()}>{label}</time>;
}

export function Author({ post, action }) {
  const name = authorName(post.user);
  const initials = name.split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toUpperCase();
  return (
    <div className="qa-author">
      <Avatar aria-hidden="true">{initials}</Avatar>
      <strong>{name}</strong>
      <span>{action} <PostTime value={post.created_at} /></span>
    </div>
  );
}

export function Tags({ tags }) {
  if (!tags?.length) return null;
  return (
    <ul className="qa-tags" aria-label="Tags">
      {tags.map((tag) => <li key={tag}><Link className="qa-tag" to={"/?tag=" + encodeURIComponent(tag)}>{tag}</Link></li>)}
    </ul>
  );
}

// Get readable previews and reject Quill's empty paragraphs without rendering HTML.
export function plainText(html) {
  const template = document.createElement("template");
  template.innerHTML = (html || "").replace(/<br\s*\/?>|<\/(p|li|h\d|pre|blockquote)>/gi, " ");
  return template.content.textContent.replace(/\s+/g, " ").trim();
}
