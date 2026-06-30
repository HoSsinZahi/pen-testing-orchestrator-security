const bcrypt = require("bcryptjs");
const { storage, nextId } = require("../storage");
const config = require("../config/env");
const { AuthError, ValidationError } = require("../utils/errors");
const { isStrongPassword, validateEmail, normalizeRole } = require("../utils/validators");
const { signToken } = require("../utils/jwt");
const { logAudit } = require("./auditService");

function sanitizeUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

async function registerUser({ email, password, role }) {
  if (!validateEmail(email)) {
    throw new ValidationError("Invalid email");
  }
  if (!isStrongPassword(password)) {
    throw new ValidationError("Password is too weak");
  }

  const normalizedRole = normalizeRole(role);
  const existing = storage.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    throw new ValidationError("Email already registered", "duplicate_email");
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const user = {
    id: nextId("user"),
    email: email.toLowerCase(),
    passwordHash,
    role: normalizedRole,
    createdAt: new Date().toISOString()
  };

  storage.users.push(user);
  logAudit("user_registered", user.id, { email: user.email, role: user.role });

  return sanitizeUser(user);
}

async function loginUser({ email, password }) {
  const user = storage.users.find((entry) => entry.email === String(email || "").toLowerCase());
  if (!user) {
    logAudit("login_failed", null, { email });
    throw new AuthError("Invalid credentials");
  }

  const valid = await bcrypt.compare(String(password || ""), user.passwordHash);
  if (!valid) {
    logAudit("login_failed", user.id, { email });
    throw new AuthError("Invalid credentials");
  }

  const token = signToken({ sub: user.id, role: user.role, email: user.email });
  logAudit("login_success", user.id, { email: user.email });

  return {
    token,
    user: sanitizeUser(user)
  };
}

module.exports = {
  registerUser,
  loginUser,
  sanitizeUser
};
