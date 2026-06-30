const { storage, nextId } = require("../storage");
const { sortFindings, calculateRisk } = require("../utils/risk");
const { logAudit } = require("./auditService");

function buildRecommendations(findings) {
  const recommendations = findings.map((finding) => finding.recommendation);
  return [...new Set(recommendations)];
}

function generateReport({ plan, job, findings, actorId }) {
  const orderedFindings = sortFindings(findings);
  const riskSummary = calculateRisk(orderedFindings);
  const report = {
    reportId: nextId("report"),
    jobId: job.id,
    planId: plan.id,
    planName: plan.planName,
    targetName: plan.targetName,
    ownerId: plan.createdBy,
    ownerRole: plan.createdByRole,
    assignedTo: job.assignedTo,
    modulesExecuted: [...plan.testModules],
    findings: orderedFindings,
    riskSummary,
    recommendations: buildRecommendations(orderedFindings),
    createdAt: new Date().toISOString()
  };

  storage.reports.unshift(report);
  logAudit("report_generated", actorId, { reportId: report.reportId, planId: plan.id, jobId: job.id });
  return report;
}

function listReports(user) {
  const reports = [...storage.reports];
  if (user.role === "admin" || user.role === "security_engineer") {
    return reports;
  }
  if (user.role === "pentest_operator") {
    return reports.filter((report) => report.assignedTo === user.id);
  }
  return reports.map((report) => ({
    reportId: report.reportId,
    planName: report.planName,
    targetName: report.targetName,
    riskSummary: report.riskSummary,
    createdAt: report.createdAt
  }));
}

function getReportById(reportId) {
  return storage.reports.find((report) => report.reportId === reportId || report.id === reportId);
}

function canAccessReport(user, report) {
  if (!report) {
    return false;
  }
  if (user.role === "admin" || user.role === "security_engineer") {
    return true;
  }
  if (user.role === "pentest_operator") {
    return report.assignedTo === user.id;
  }
  return true;
}

function summarizeReport(report) {
  return {
    reportId: report.reportId,
    planName: report.planName,
    targetName: report.targetName,
    riskSummary: report.riskSummary,
    createdAt: report.createdAt
  };
}

module.exports = {
  generateReport,
  listReports,
  getReportById,
  canAccessReport,
  summarizeReport
};
