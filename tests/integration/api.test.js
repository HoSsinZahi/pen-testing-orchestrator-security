const request = require("supertest");
const createApp = require("../../src/app");
const { resetStorage, storage } = require("../../src/storage");
const solve = require("../../src/solve");

describe("API integration", () => {
  let app;

  beforeEach(() => {
    resetStorage();
    app = createApp();
  });

  async function seedUsers() {
    await request(app).post("/auth/register").send({
      email: "admin@example.com",
      password: "AdminPass!234",
      role: "admin"
    });
    await request(app).post("/auth/register").send({
      email: "engineer@example.com",
      password: "EngineerPass!234",
      role: "security_engineer"
    });
    await request(app).post("/auth/register").send({
      email: "operator@example.com",
      password: "OperatorPass!234",
      role: "pentest_operator"
    });
    const login = await request(app).post("/auth/login").send({
      email: "engineer@example.com",
      password: "EngineerPass!234"
    });
    return login.body.data.token;
  }

  test("GET /health returns ok", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test("registration hashes password and rejects duplicates", async () => {
    const response = await request(app).post("/auth/register").send({
      email: "alice@example.com",
      password: "StrongPass!234",
      role: "viewer"
    });
    expect(response.status).toBe(201);
    expect(storage.users[0].passwordHash).not.toBe("StrongPass!234");

    const duplicate = await request(app).post("/auth/register").send({
      email: "alice@example.com",
      password: "StrongPass!234",
      role: "viewer"
    });
    expect(duplicate.status).toBe(400);
  });

  test("weak password is rejected", async () => {
    const response = await request(app).post("/auth/register").send({
      email: "weak@example.com",
      password: "weakpass",
      role: "viewer"
    });
    expect(response.status).toBe(400);
  });

  test("login returns JWT and invalid login is rejected", async () => {
    await request(app).post("/auth/register").send({
      email: "bob@example.com",
      password: "StrongPass!234",
      role: "viewer"
    });

    const login = await request(app).post("/auth/login").send({
      email: "bob@example.com",
      password: "StrongPass!234"
    });
    expect(login.status).toBe(200);
    expect(login.body.data.token).toEqual(expect.any(String));

    const invalid = await request(app).post("/auth/login").send({
      email: "bob@example.com",
      password: "WrongPass!234"
    });
    expect(invalid.status).toBe(401);
  });

  test("missing token returns 401 and forbidden role returns 403", async () => {
    const missingToken = await request(app).get("/plans");
    expect(missingToken.status).toBe(401);

    await request(app).post("/auth/register").send({
      email: "viewer@example.com",
      password: "ViewerPass!234",
      role: "viewer"
    });
    const login = await request(app).post("/auth/login").send({
      email: "viewer@example.com",
      password: "ViewerPass!234"
    });
    const forbidden = await request(app).post("/plans").set("Authorization", `Bearer ${login.body.data.token}`).send({
      planName: "Forbidden",
      targetName: "Target",
      scope: { type: "mock_profile", profileId: "vulnerable_profile" },
      testModules: ["authentication_review"],
      scheduledBy: "viewer@example.com",
      priority: "low"
    });
    expect(forbidden.status).toBe(403);
    expect(storage.auditLogs.map((entry) => entry.action)).toContain("access_denied");
  });

  test("scan plan creation rejects external scope", async () => {
    const token = await seedUsers();
    const response = await request(app).post("/plans").set("Authorization", `Bearer ${token}`).send({
      planName: "Unsafe",
      targetName: "External Target",
      scope: { type: "mock_profile", profileId: "https://example.com" },
      testModules: ["authentication_review"],
      scheduledBy: "engineer@example.com",
      priority: "high"
    });
    expect(response.status).toBe(400);
  });

  test("scan plan can be created and queued into a job", async () => {
    const token = await seedUsers();
    const planResponse = await request(app).post("/plans").set("Authorization", `Bearer ${token}`).send({
      planName: "Assessment",
      targetName: "Mock Target",
      scope: { type: "mock_profile", profileId: "vulnerable_profile" },
      testModules: ["authentication_review", "csrf_review"],
      scheduledBy: "engineer@example.com",
      priority: "high"
    });

    expect(planResponse.status).toBe(201);
    const jobResponse = await request(app).post(`/plans/${planResponse.body.data.plan.id}/jobs`).set("Authorization", `Bearer ${token}`).send({});
    expect(jobResponse.status).toBe(201);
    expect(jobResponse.body.data.job.status).toBe("queued");
  });

  test("job runs with valid operator and generates report", async () => {
    const engineerToken = await seedUsers();
    const operatorLogin = await request(app).post("/auth/login").send({
      email: "operator@example.com",
      password: "OperatorPass!234"
    });

    const planResponse = await request(app).post("/plans").set("Authorization", `Bearer ${engineerToken}`).send({
      planName: "Assessment",
      targetName: "Mock Target",
      scope: { type: "mock_profile", profileId: "vulnerable_profile" },
      testModules: ["authentication_review", "csrf_review", "header_review"],
      scheduledBy: "engineer@example.com",
      priority: "high"
    });
    const jobResponse = await request(app).post(`/plans/${planResponse.body.data.plan.id}/jobs`).set("Authorization", `Bearer ${engineerToken}`).send({});

    const runResponse = await request(app)
      .post(`/jobs/${jobResponse.body.data.job.id}/run`)
      .set("Authorization", `Bearer ${operatorLogin.body.data.token}`)
      .send({});

    expect(runResponse.status).toBe(200);
    expect(runResponse.body.data.job.status).toBe("completed");
    expect(runResponse.body.data.findings.length).toBeGreaterThan(0);
    expect(runResponse.body.data.report.riskSummary.totalScore).toBeGreaterThan(0);
  });

  test("scanner detects missing authentication and missing CSRF protection", async () => {
    const token = await seedUsers();
    const planResponse = await request(app).post("/plans").set("Authorization", `Bearer ${token}`).send({
      planName: "Assessment",
      targetName: "Mock Target",
      scope: { type: "mock_profile", profileId: "vulnerable_profile" },
      testModules: ["authentication_review", "csrf_review"],
      scheduledBy: "engineer@example.com",
      priority: "high"
    });
    const jobResponse = await request(app).post(`/plans/${planResponse.body.data.plan.id}/jobs`).set("Authorization", `Bearer ${token}`).send({});
    const operatorLogin = await request(app).post("/auth/login").send({
      email: "operator@example.com",
      password: "OperatorPass!234"
    });
    const runResponse = await request(app)
      .post(`/jobs/${jobResponse.body.data.job.id}/run`)
      .set("Authorization", `Bearer ${operatorLogin.body.data.token}`)
      .send({});

    const titles = runResponse.body.data.findings.map((finding) => finding.title);
    expect(titles).toContain("Missing authentication");
    expect(titles).toContain("Missing CSRF protection");
  });

  test("audit logs are created", async () => {
    const token = await seedUsers();
    const adminLogin = await request(app).post("/auth/login").send({
      email: "admin@example.com",
      password: "AdminPass!234"
    });

    await request(app).get("/audit").set("Authorization", `Bearer ${adminLogin.body.data.token}`);
    expect(storage.auditLogs.length).toBeGreaterThan(0);
    expect(storage.auditLogs.map((entry) => entry.action)).toContain("login_success");
  });

  test("solve workflow passes", async () => {
    const result = await solve();
    expect(result.success).toBe(true);
    expect(result.jwtVerified).toBe(true);
    expect(result.jobStatus).toBe("completed");
    expect(result.findingsCount).toBeGreaterThan(0);
    expect(result.riskLevel).toBe("critical");
    expect(result.reportSummary.reportId).toEqual(expect.any(String));
  });
});
