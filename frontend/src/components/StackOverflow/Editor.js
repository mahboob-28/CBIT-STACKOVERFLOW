import React from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

const modules = {
  toolbar: [
    ["bold", "italic", "underline", "strike"],
    ["blockquote", "code-block"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["clean"],
  ],
  clipboard: { matchVisual: false },
};
const formats = ["bold", "italic", "underline", "strike", "blockquote", "code-block", "list", "bullet"];

function Editor({ label, value, onChange, readOnly }) {
  return (
    <div role="group" aria-label={label}>
      <ReactQuill
        theme="snow"
        value={value}
        readOnly={readOnly}
        onChange={onChange}
        modules={modules}
        formats={formats}
      />
    </div>
  );
}

export default Editor;
