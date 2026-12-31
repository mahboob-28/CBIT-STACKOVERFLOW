require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const db = require("./db");
const authenticate = require("./auth");
const router = require("./routers");

const app = express();
const port = Number(process.env.PORT || 3000);
const build = path.resolve(__dirname, "../frontend/build");
app.disable("x-powered-by");
app.use(express.json({ limit: "512kb" }));
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    app: "cbit-qa", database: connected, auth: process.env.FIREBASE_API_KEY ? "cloud" : "emulator",
  });
});
app.use("/api", authenticate, router);
app.use("/api", (req, res) => res.status(404).json({ message: "API endpoint not found." }));
app.use(express.static(build));
app.get("*", (req, res) => res.sendFile(path.join(build, "index.html")));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (status >= 500) console.error(error.message);
  res.status(status).json({ message: status === 413 ? "Request too large." : "Request failed." });
});

module.exports = app;

if (require.main === module) {
  db.connect().then(() => {
    app.listen(port, "127.0.0.1", () => {
      console.log("CBIT Stack Overflow running at http://127.0.0.1:" + port);
    });
  }).catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exitCode = 1;
  });
}
