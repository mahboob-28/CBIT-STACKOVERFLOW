const mongoose = require("mongoose");
const sanitizeHtml = require("sanitize-html");
const Question = require("../models/Question");

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Express 4 needs an explicit catch for asynchronous handlers.
function route(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof RequestError) {
        return res.status(error.status).json({ message: error.message });
      }
      if (error instanceof mongoose.Error.ValidationError) {
        return res.status(400).json({ message: "Invalid post data." });
      }
      console.error("Database request failed", error);
      res.status(500).json({ message: "The request failed. Please try again." });
    }
  };
}

function author(req) {
  const user = req.user;
  if (!user) throw new RequestError("Please log in again.", 401);
  return {
    uid: user.uid,
    displayName: user.displayName || user.name,
    email: user.email,
    photo: user.photo || user.photoURL || user.picture,
  };
}

function text(value, field, maxLength) {
  if (typeof value !== "string" || !value.trim()) {
    throw new RequestError(field + " is required.");
  }
  if (value.trim().length > maxLength) {
    throw new RequestError(field + " exceeds " + maxLength + " characters.");
  }
  return value.trim();
}

function richText(value, field) {
  const html = sanitizeHtml(text(value, field, 100000), {
    allowedTags: [
      "p", "br", "strong", "em", "u", "s", "ol", "ul", "li", "blockquote",
      "pre", "code", "h1", "h2", "h3", "h4", "h5", "h6", "a",
    ],
    allowedAttributes: { a: ["href"], pre: ["class"] },
    allowedClasses: { pre: ["ql-syntax"] },
    allowedSchemes: ["http", "https"],
    allowProtocolRelative: false,
  });
  // Quill sends <p><br></p> for an empty editor.
  const content = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
  if (!content.replace(/&nbsp;|[\u200b-\u200d\ufeff]/gi, "").trim()) {
    throw new RequestError(field + " is required.");
  }
  return html;
}

function questionId(id) {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) {
    throw new RequestError("Invalid question ID.");
  }
  return new mongoose.Types.ObjectId(id);
}

async function requireQuestion(id) {
  const _id = questionId(id);
  if (!(await Question.exists({ _id }))) {
    throw new RequestError("Question not found.", 404);
  }
  return _id;
}

module.exports = { RequestError, route, author, text, richText, questionId, requireQuestion };
