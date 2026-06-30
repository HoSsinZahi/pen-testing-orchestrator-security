const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const { successResponse } = require("../utils/response");
const { listReports, getReportById, summarizeReport, canAccessReport } = require("../services/reportService");
const { NotFoundError } = require("../utils/errors");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  authorize(["security_engineer", "pentest_operator", "viewer"]),
  asyncHandler(async (req, res) => {
    const reports = listReports(req.user);
    successResponse(res, { reports }, "Reports loaded");
  })
);

router.get(
  "/:id",
  authorize(["security_engineer", "pentest_operator", "viewer"]),
  asyncHandler(async (req, res) => {
    const report = getReportById(req.params.id);
    if (!report) {
      throw new NotFoundError("Report not found");
    }
    if (!canAccessReport(req.user, report)) {
      throw new NotFoundError("Report not found");
    }
    const payload = req.user.role === "viewer" ? summarizeReport(report) : report;
    successResponse(res, { report: payload }, "Report loaded");
  })
);

module.exports = router;
