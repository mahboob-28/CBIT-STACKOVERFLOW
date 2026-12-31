const express = require("express");
const Question = require("../models/Question");
const { RequestError, route, author, text, richText, questionId } = require("./common");
const router = express.Router();

function parseTags(tags = []) {
  if (typeof tags === "string") {
    // Earlier versions of the React form sent a JSON string.
    try {
      tags = JSON.parse(tags);
    } catch {
      throw new RequestError("Invalid tags.");
    }
  }
  if (!Array.isArray(tags) || tags.length > 5) {
    throw new RequestError("Provide an array of up to five tags.");
  }
  return [...new Set(tags.map((tag) => text(tag, "Tag", 50)))];
}

function storedTags(tags) {
  // The old Mongoose schema wrapped a JSON string in a one-element array.
  if (Array.isArray(tags) && tags.length === 1 && /^\s*\[/.test(tags[0])) {
    try {
      const decoded = JSON.parse(tags[0]);
      if (Array.isArray(decoded)) tags = decoded;
    } catch {
      // A literal tag beginning with "[" is valid too.
    }
  }
  return Array.isArray(tags) ? tags.filter((tag) => typeof tag === "string") : [];
}

router.post("/", route(async (req, res) => {
  const question = await Question.create({
    title: text(req.body.title, "Title", 250),
    body: richText(req.body.body, "Body"),
    tags: parseTags(req.body.tag ?? req.body.tags),
    user: author(req),
  });
  res.status(201).json(question);
}));

const userFields = {
  "user.uid": 1,
  "user.displayName": 1,
  "user.email": 1,
  "user.photo": 1,
};

function replies(from, as, fields) {
  return {
    $lookup: {
      from,
      let: { id: "$_id" },
      pipeline: [
        { $match: { $expr: { $eq: ["$question_id", "$$id"] } } },
        { $sort: { created_at: 1, _id: 1 } },
        { $project: { ...userFields, question_id: 1, created_at: 1, ...fields } },
      ],
      as,
    },
  };
}

async function questions(id) {
  const results = await Question.aggregate([
    ...(id ? [{ $match: { _id: questionId(id) } }] : []),
    { $sort: { created_at: -1, _id: -1 } },
    { $project: { ...userFields, title: 1, body: 1, tags: 1, created_at: 1 } },
    replies("comments", "comments", { comment: 1 }),
    replies("answers", "answerDetails", id ? { answer: 1 } : {}),
  ]);
  return results.map((item) => ({ ...item, tags: storedTags(item.tags) }));
}

router.get("/", route(async (req, res) => {
  res.json(await questions());
}));

router.get("/:id", route(async (req, res) => {
  const details = await questions(req.params.id);
  if (!details.length) throw new RequestError("Question not found.", 404);
  res.json(details);
}));

module.exports = router;
