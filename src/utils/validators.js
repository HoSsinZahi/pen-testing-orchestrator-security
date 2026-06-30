const { ValidationError } = require("./errors");

const allowedRoles = ["admin", "security_engineer", "pentest_operator", "viewer"];
const supportedModules = [
  "authentication_review",
  "input_validation_review",
  "header_review",
  "csrf_review",
  "rate_limit_review",
  "logging_review",
  "transport_security_review"
];

function isStrongPassword(password) {
  return typeof password === "string"
    && password.length >= 12
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password)
    && !/\s/.test(password);
}

function validateEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeRole(role) {
  if (!role) {
    return "viewer";
  }
  if (!allowedRoles.includes(role)) {
    throw new ValidationError("Invalid role");
  }
  return role;
}

function validateModules(modules) {
  if (!Array.isArray(modules) || modules.length === 0) {
    throw new ValidationError("testModules must be a non-empty array");
  }
  const invalid = modules.filter((moduleName) => !supportedModules.includes(moduleName));
  if (invalid.length > 0) {
    throw new ValidationError(`Unsupported testModules: ${invalid.join(", ")}`);
  }
  return modules;
}

function validateSafeScope(scope) {
  if (!scope || typeof scope !== "object") {
    throw new ValidationError("scope must be a mock profile object");
  }
  if (scope.type !== "mock_profile") {
    throw new ValidationError("Only mock_profile scopes are allowed");
  }
  if (typeof scope.profileId !== "string" || !scope.profileId.trim()) {
    throw new ValidationError("scope.profileId is required");
  }
  if (/https?:\/\//i.test(scope.profileId) || /localhost|127\.0\.0\.1|::1/i.test(scope.profileId)) {
    throw new ValidationError("External or real targets are not allowed");
  }
  return {
    type: "mock_profile",
    profileId: scope.profileId,
    description: typeof scope.description === "string" ? scope.description : ""
  };
}

function ensureFields(body, fields) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || body[field] === "");
  if (missing.length > 0) {
    throw new ValidationError(`Missing required fields: ${missing.join(", ")}`);
  }
}

module.exports = {
  allowedRoles,
  supportedModules,
  isStrongPassword,
  validateEmail,
  normalizeRole,
  validateModules,
  validateSafeScope,
  ensureFields
};
