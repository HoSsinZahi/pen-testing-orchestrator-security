const { resetStorage, storage } = require("../../src/storage");
const { registerUser, loginUser } = require("../../src/services/authService");
const { createPlan } = require("../../src/services/planService");
const { createJobFromPlan, runMockScan } = require("../../src/services/jobService");
const { calculateRisk } = require("../../src/utils/risk");

describe("services", () => {
  beforeEach(() => {
    resetStorage();
  });

  test("runMockScan detects missing authentication and CSRF protection", () => {
    const findings = runMockScan(storage.mockProfiles.vulnerable_profile);
    const titles = findings.map((finding) => finding.title);
    expect(titles).toContain("Missing authentication");
    expect(titles).toContain("Missing CSRF protection");
  });

  test("risk scoring works", () => {
    const risk = calculateRisk([
      { severity: "critical" },
      { severity: "high" },
      { severity: "medium" }
    ]);
    expect(risk.totalScore).toBe(21);
    expect(risk.riskLevel).toBe("high");
  });

  test("registerUser stores a hashed password and login succeeds", async () => {
    const user = await registerUser({
      email: "unit@example.com",
      password: "UnitPass!234",
      role: "security_engineer"
    });
    expect(user.email).toBe("unit@example.com");
    expect(storage.users[0].passwordHash).not.toBe("UnitPass!234");

    const login = await loginUser({
      email: "unit@example.com",
      password: "UnitPass!234"
    });
    expect(login.token).toEqual(expect.any(String));
  });

  test("createPlan and createJobFromPlan work", async () => {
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
    const plan = createPlan(
      {
        planName: "Plan",
        targetName: "Target",
        scope: { type: "mock_profile", profileId: "vulnerable_profile" },
        testModules: ["authentication_review"],
        scheduledBy: "engineer@example.com",
        priority: "high"
      },
      engineer
    );
    const job = createJobFromPlan(plan, engineer, operator.id);
    expect(job.status).toBe("queued");
  });
});
