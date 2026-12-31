const { Schema } = require("mongoose");

// Keep a snapshot of the author without storing the Firebase session.
const author = new Schema(
  { uid: String, displayName: String, email: String, photo: String },
  { _id: false }
);

exports.postFields = {
  created_at: { type: Date, default: Date.now },
  user: author,
};

exports.replyFields = {
  ...exports.postFields,
  question_id: {
    type: Schema.Types.ObjectId,
    ref: "Questions",
    required: true,
    index: true,
  },
};
