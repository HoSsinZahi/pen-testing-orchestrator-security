const { storage, nextId } = require("../storage");
const { NotFoundError, ValidationError, ForbiddenError } = require("../utils/errors");
const { logAudit } = require("./auditService");
const { generateReport } = require("./reportService");

const findingDefinitions = [
  {
    key: "missing_authentication",
    title: "Missing authentication",
    severity: "critical",
    score: 10,
    category: "authentication",
    evidence: "Mock profile indicates authenticationRequired=false",
    recommendation: "Require authentication on all protected actions."
  },
  {
    key: "weak_password_policy",
    title: "Weak password policy",
    severity: "high",
    score: 7,
    category: "authentication",
    evidence: "Mock profile indicates passwordPolicy=weak",
    recommendation: "Enforce long, complex passwords with blocklists and rotation guidance."
  },
  {
    key: "missing_rate_limiting",
    title: "Missing rate limiting",
    severity: "medium",
    score: 4,
    category: "availability",
    evidence: "Mock profile indicates rateLimitingEnabled=false",
    recommendation: "Add rate limiting to sensitive endpoints."
  },
  {
    key: "missing_security_headers",
    title: "Missing security headers",
    severity: "medium",
    score: 4,
    category: "hardening",
    evidence: "Mock profile indicates securityHeadersEnabled=false",
    recommendation: "Enable Helmet and verify security header coverage."
  },
  {
    key: "missing_csrf_protection",
    title: "Missing CSRF protection",
    severity: "high",
    score: 7,
    category: "web",
    evidence: "Mock profile indicates csrfProtectionEnabled=false",
    recommendation: "Apply CSRF protection to state-changing routes."
  },
  {
    key: "missing_https_flag",
    title: "Missing HTTPS flag",
    severity: "high",
    score: 7,
    category: "transport",
    evidence: "Mock profile indicates httpsEnabled=false",
    recommendation: "Require HTTPS and secure transport configuration."
  },
  {
    key: "exposed_technology_header",
    title: "Exposed technology header",
    severity: "low",
    score: 1,
    category: "information_disclosure",
    evidence: "Mock profile indicates technologyHeaderExposed=true",
    recommendation: "Hide server and technology disclosure headers."
  },
  {
    key: "missing_audit_logging",
    title: "Missing audit logging",
    severity: "medium",
    score: 4,
    category: "logging",
    evidence: "Mock profile indicates auditLoggingEnabled=false",
    recommendation: "Log security-relevant events with retention and review."
  }
];

function createFinding(definition) {
  return {
    id: nextId("finding"),
    title: definition.title,
    severity: definition.severity,
    score: definition.score,
    category: definition.category,
    evidence: definition.evidence,
    recommendation: definition.recommendation
  };
}

function runMockScan(profile) {
  const findings = [];
  if (!profile.authenticationRequired) {
    findings.push(createFinding(findingDefinitions[0]));
  }
  if (profile.passwordPolicy === "weak") {
    findings.push(createFinding(findingDefinitions[1]));
  }
  if (!profile.rateLimitingEnabled) {
    findings.push(createFinding(findingDefinitions[2]));
  }
  if (!profile.securityHeadersEnabled) {
    findings.push(createFinding(findingDefinitions[3]));
  }
  if (!profile.csrfProtectionEnabled) {
    findings.push(createFinding(findingDefinitions[4]));
  }
  if (!profile.httpsEnabled) {
    findings.push(createFinding(findingDefinitions[5]));
  }
  if (profile.technologyHeaderExposed) {
    findings.push(createFinding(findingDefinitions[6]));
  }
  if (!profile.auditLoggingEnabled) {
    findings.push(createFinding(findingDefinitions[7]));
  }
  return findings;
}

function listJobs(user) {
  if (user.role === "admin" || user.role === "security_engineer") {
    return [...storage.jobs];
  }
  if (user.role === "pentest_operator") {
    return storage.jobs.filter((job) => job.assignedTo === user.id);
  }
  return [];
}

function createJobFromPlan(plan, actor, assignedOperatorId) {
  let operator = null;
  if (assignedOperatorId) {
    operator = storage.users.find((user) => user.id === assignedOperatorId && user.role === "pentest_operator");
    if (!operator) {
      throw new ValidationError("Assigned operator must be a pentest operator");
    }
  } else {
    operator = storage.users.find((user) => user.role === "pentest_operator");
  }

  if (!operator) {
    throw new ValidationError("No pentest operator available");
  }

  const job = {
    id: nextId("job"),
    planId: plan.id,
    planName: plan.planName,
    targetName: plan.targetName,
    targetProfileId: plan.targetProfileId,
    assignedTo: operator.id,
    assignedToEmail: operator.email,
    createdBy: actor.id,
    status: "queued",
    queuedAt: new Date().toISOString(),
    startedAt: null,
    completedAt: null,
    durationMs: null,
    findingsCount: 0,
    reportId: null,
    error: null
  };

  storage.jobs.unshift(job);
  logAudit("job_queued", actor.id, { jobId: job.id, planId: plan.id, assignedTo: operator.id });
  return job;
}

function getJobById(jobId) {
  const job = storage.jobs.find((entry) => entry.id === jobId);
  if (!job) {
    throw new NotFoundError("Job not found");
  }
  return job;
}

function runJob(jobId, actor) {
  const job = getJobById(jobId);
  if (actor.role !== "admin" && actor.role !== "pentest_operator") {
    throw new ForbiddenError("Forbidden");
  }
  if (actor.role === "pentest_operator" && job.assignedTo !== actor.id) {
    throw new ForbiddenError("Forbidden");
  }
  if (job.status !== "queued") {
    throw new ValidationError("Job is not queued");
  }

  const plan = storage.plans.find((entry) => entry.id === job.planId);
  if (!plan) {
    throw new NotFoundError("Plan not found for job");
  }

  const profile = storage.mockProfiles[job.targetProfileId];
  if (!profile) {
    job.status = "failed";
    job.error = "Mock profile not found";
    job.completedAt = new Date().toISOString();
    logAudit("job_failed", actor.id, { jobId: job.id, reason: job.error });
    throw new NotFoundError("Mock profile not found");
  }

  const started = Date.now();
  job.status = "running";
  job.startedAt = new Date().toISOString();
  logAudit("job_started", actor.id, { jobId: job.id, planId: plan.id });

  try {
    const findings = runMockScan(profile);
    const report = generateReport({ plan, job, findings, actorId: actor.id });
    job.status = "completed";
    job.completedAt = new Date().toISOString();
    job.durationMs = Date.now() - started;
    job.findingsCount = findings.length;
    job.reportId = report.reportId;
    logAudit("job_completed", actor.id, { jobId: job.id, reportId: report.reportId, findingsCount: findings.length });
    return { job, report, findings };
  } catch (error) {
    job.status = "failed";
    job.completedAt = new Date().toISOString();
    job.durationMs = Date.now() - started;
    job.error = error.message;
    logAudit("job_failed", actor.id, { jobId: job.id, reason: error.message });
    throw error;
  }
}

module.exports = {
  listJobs,
  createJobFromPlan,
  getJobById,
  runJob,
  runMockScan
};
