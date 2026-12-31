import React from "react";
import ReactHtmlParser from "react-html-parser";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import python from "highlight.js/lib/languages/python";
import java from "highlight.js/lib/languages/java";
import sql from "highlight.js/lib/languages/sql";
import "highlight.js/styles/github-dark.css";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("python", python);
hljs.registerLanguage("java", java);
hljs.registerLanguage("sql", sql);

function highlight(node, index) {
  if (node.name !== "pre" || node.children.length !== 1) return;
  const [child] = node.children;
  if (child.type !== "text" || child.data.length > 8000) return;
  const { value } = hljs.highlightAuto(child.data);
  return <pre key={index}><code>{ReactHtmlParser(value)}</code></pre>;
}

const PostBody = React.memo(function PostBody({ html }) {
  return <div className="qa-rich-text">{ReactHtmlParser(html, { transform: highlight })}</div>;
});

export default PostBody;
