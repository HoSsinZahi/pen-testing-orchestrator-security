const createApp = require("./app");
const { resetStorage, storage } = require("./storage");
const { registerUser, loginUser } = require("./services/authService");
const { createPlan } = require("./services/planService");
const { createJobFromPlan, runJob } = require("./services/jobService");
const { verifyToken } = require("./utils/jwt");

async function solve() {
  resetStorage();

  const admin = await registerUser({
    email: "admin@example.com",
    password: "AdminPass!234",
    role: "admin"
  });
  const engineer = await registerUser({
    email: "engineer@example.com",
    password: "EngineerPass!234",
    role: "security_engineer"
  });
  const operator = await registerUser({
    email: "operator@example.com",
    password: "OperatorPass!234",
    role: "pentest_operator"
  });

  const login = await loginUser({
    email: engineer.email,
    password: "EngineerPass!234"
  });
  const decoded = verifyToken(login.token);

  const plan = createPlan(
    {
      planName: "Day 23 Mock Assessment",
      targetName: "Vulnerable Mock Target",
      scope: {
        type: "mock_profile",
        profileId: "vulnerable_profile",
        description: "Local mock JSON profile only"
      },
      testModules: [
        "authentication_review",
        "csrf_review",
        "header_review",
        "rate_limit_review",
        "logging_review",
        "transport_security_review"
      ],
      scheduledBy: engineer.email,
      priority: "high"
    },
    engineer
  );

  const job = createJobFromPlan(plan, engineer, operator.id);
  const execution = runJob(job.id, operator);

  return {
    success: true,
    adminId: admin.id,
    engineerId: engineer.id,
    operatorId: operator.id,
    jwtVerified: decoded.sub === engineer.id,
    jobStatus: execution.job.status,
    findingsCount: execution.findings.length,
    riskLevel: execution.report.riskSummary.riskLevel,
    reportSummary: {
      reportId: execution.report.reportId,
      planName: execution.report.planName,
      targetName: execution.report.targetName,
      totalScore: execution.report.riskSummary.totalScore,
      recommendations: execution.report.recommendations
    }
  };
}

if (require.main === module) {
  solve()
    .then((result) => {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    })
    .catch((error) => {
      process.stderr.write(`${error.stack || error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = solve;
