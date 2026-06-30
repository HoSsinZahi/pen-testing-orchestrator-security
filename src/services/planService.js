const { storage, nextId } = require("../storage");
const { NotFoundError, ValidationError } = require("../utils/errors");
const { validateModules, validateSafeScope, ensureFields } = require("../utils/validators");
const { logAudit } = require("./auditService");

function createPlan(payload, actor) {
  ensureFields(payload, ["planName", "targetName", "scope", "testModules", "scheduledBy", "priority"]);

  if (!["low", "medium", "high", "critical"].includes(payload.priority)) {
    throw new ValidationError("Invalid priority");
  }

  const scope = validateSafeScope(payload.scope);
  const testModules = validateModules(payload.testModules);
  const targetProfile = storage.mockProfiles[scope.profileId];
  if (!targetProfile) {
    throw new ValidationError("Unknown mock profile");
  }

  const plan = {
    id: nextId("plan"),
    planName: payload.planName,
    targetName: payload.targetName,
    scope,
    testModules,
    scheduledBy: payload.scheduledBy,
    priority: payload.priority,
    createdBy: actor.id,
    createdByRole: actor.role,
    targetProfileId: scope.profileId,
    status: "created",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  storage.plans.unshift(plan);
  logAudit("scan_plan_created", actor.id, { planId: plan.id, planName: plan.planName, targetProfileId: plan.targetProfileId });
  return plan;
}

function listPlans(user) {
  if (user.role === "admin") {
    return [...storage.plans];
  }
  if (user.role === "security_engineer") {
    return storage.plans.filter((plan) => plan.createdBy === user.id);
  }
  return storage.plans.filter((plan) => plan.createdBy === user.id || plan.scheduledBy === user.email);
}

function getPlanById(planId) {
  const plan = storage.plans.find((entry) => entry.id === planId);
  if (!plan) {
    throw new NotFoundError("Plan not found");
  }
  return plan;
}

module.exports = {
  createPlan,
  listPlans,
  getPlanById
};
