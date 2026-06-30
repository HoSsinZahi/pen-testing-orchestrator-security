const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const { successResponse } = require("../utils/response");
const { listJobs, runJob } = require("../services/jobService");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  authorize(["security_engineer", "pentest_operator"]),
  asyncHandler(async (req, res) => {
    const jobs = listJobs(req.user);
    successResponse(res, { jobs }, "Jobs loaded");
  })
);

router.post(
  "/:id/run",
  authorize(["pentest_operator"]),
  asyncHandler(async (req, res) => {
    const result = runJob(req.params.id, req.user);
    successResponse(res, { job: result.job, report: result.report, findings: result.findings }, "Job executed");
  })
);

module.exports = router;
