const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const { successResponse } = require("../utils/response");
const { listAuditLogs } = require("../services/auditService");

const router = express.Router();

router.use(authenticate);
router.use(authorize(["admin"]));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    successResponse(res, { audit: listAuditLogs() }, "Audit log loaded");
  })
);

module.exports = router;
