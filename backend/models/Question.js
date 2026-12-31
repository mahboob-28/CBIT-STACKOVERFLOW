const mongoose = require("mongoose");
const { postFields } = require("./fields");

const questionSchema = new mongoose.Schema({
  ...postFields,
  title: { type: String, required: true },
  body: { type: String, required: true },
  tags: [String],
});

module.exports = mongoose.model("Questions", questionSchema);
