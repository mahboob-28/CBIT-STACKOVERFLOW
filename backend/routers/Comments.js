const express = require("express");
const Comment = require("../models/Comments");
const { route, requireQuestion, author, text } = require("./common");
const router = express.Router();

router.post("/:id", route(async (req, res) => {
  const comment = text(req.body.comment, "Comment", 2000);
  const question_id = await requireQuestion(req.params.id);
  const post = await Comment.create({ question_id, comment, user: author(req) });
  res.status(201).json(post);
}));

module.exports = router;
