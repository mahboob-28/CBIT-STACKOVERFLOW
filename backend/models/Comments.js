const mongoose = require("mongoose");
const { replyFields } = require("./fields");

const commentSchema = new mongoose.Schema({
  ...replyFields,
  comment: { type: String, required: true },
});

module.exports = mongoose.model("Comments", commentSchema);
