const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const config = require("./config/env");
const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/auth");
const planRoutes = require("./routes/plans");
const jobRoutes = require("./routes/jobs");
const reportRoutes = require("./routes/reports");
const auditRoutes = require("./routes/audit");
const errorHandler = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(
    rateLimit({
      windowMs: config.rateLimitWindowMs,
      max: config.rateLimitMax,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.use("/health", healthRoutes);
  app.use("/auth", authRoutes);
  app.use("/plans", planRoutes);
  app.use("/jobs", jobRoutes);
  app.use("/reports", reportRoutes);
  app.use("/audit", auditRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
      error: { code: "not_found" }
    });
  });

  app.use(errorHandler);

  return app;
}

module.exports = createApp;
