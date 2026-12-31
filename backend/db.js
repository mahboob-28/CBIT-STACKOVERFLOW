const mongoose = require("mongoose");

mongoose.set("strictQuery", true);

exports.connect = () => mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27119/cbit_qa",
  { serverSelectionTimeoutMS: 5000 }
);
