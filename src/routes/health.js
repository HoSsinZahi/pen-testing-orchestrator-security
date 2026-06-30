const express = require("express");
const { successResponse } = require("../utils/response");

const router = express.Router();

router.get("/", (req, res) => {
  successResponse(res, {
    status: "ok",
    uptime: process.uptime()
  });
});

module.exports = router;
