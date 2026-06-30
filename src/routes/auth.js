const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { successResponse } = require("../utils/response");
const { registerUser, loginUser } = require("../services/authService");
const { ensureFields } = require("../utils/validators");

const router = express.Router();

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    ensureFields(req.body, ["email", "password"]);
    const user = await registerUser(req.body);
    successResponse(res, { user }, "User registered", 201);
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    ensureFields(req.body, ["email", "password"]);
    const result = await loginUser(req.body);
    successResponse(res, result, "Login successful");
  })
);

module.exports = router;
