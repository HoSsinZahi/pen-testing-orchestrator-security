const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const { successResponse } = require("../utils/response");
const { createPlan, listPlans, getPlanById } = require("../services/planService");
const { createJobFromPlan } = require("../services/jobService");
const { ensureFields } = require("../utils/validators");

const router = express.Router();

router.use(authenticate);

router.post(
  "/",
  authorize(["security_engineer"]),
  asyncHandler(async (req, res) => {
    const plan = createPlan(req.body, req.user);
    successResponse(res, { plan }, "Scan plan created", 201);
  })
);

router.get(
  "/",
  authorize(["security_engineer", "pentest_operator"]),
  asyncHandler(async (req, res) => {
    const plans = listPlans(req.user);
    successResponse(res, { plans }, "Plans loaded");
  })
);

router.post(
  "/:id/jobs",
  authorize(["security_engineer", "pentest_operator"]),
  asyncHandler(async (req, res) => {
    ensureFields(req.params, ["id"]);
    const plan = getPlanById(req.params.id);
    const job = createJobFromPlan(plan, req.user, req.body.assignedOperatorId);
    successResponse(res, { job }, "Job queued", 201);
  })
);

module.exports = router;
