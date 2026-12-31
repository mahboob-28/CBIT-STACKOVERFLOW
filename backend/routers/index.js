const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.send("Welcome to CBIT Stack Overflow");
});

router.use("/question", require("./Question"));
router.use("/answer", require("./Answer"));
router.use("/comment", require("./Comments"));

module.exports = router;
