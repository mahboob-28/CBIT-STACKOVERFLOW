const express = require("express");
const Answer = require("../models/Answers");
const { route, requireQuestion, author, richText } = require("./common");
const router = express.Router();

router.post("/", route(async (req, res) => {
  const answer = richText(req.body.answer, "Answer");
  const question_id = await requireQuestion(req.body.question_id);
  const post = await Answer.create({ question_id, answer, user: author(req) });
  res.status(201).json(post);
}));

module.exports = router;
