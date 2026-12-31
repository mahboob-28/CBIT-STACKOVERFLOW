const mongoose = require("mongoose");
const { replyFields } = require("./fields");

const answerSchema = new mongoose.Schema({
  ...replyFields,
  answer: { type: String, required: true },
});

module.exports = mongoose.model("Answers", answerSchema);
