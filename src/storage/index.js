const { randomUUID } = require("crypto");

function createMockProfiles() {
  return {
    vulnerable_profile: {
      id: "vulnerable_profile",
      name: "Vulnerable Mock Profile",
      authenticationRequired: false,
      passwordPolicy: "weak",
      rateLimitingEnabled: false,
      securityHeadersEnabled: false,
      csrfProtectionEnabled: false,
      httpsEnabled: false,
      technologyHeaderExposed: true,
      auditLoggingEnabled: false
    },
    hardened_profile: {
      id: "hardened_profile",
      name: "Hardened Mock Profile",
      authenticationRequired: true,
      passwordPolicy: "strong",
      rateLimitingEnabled: true,
      securityHeadersEnabled: true,
      csrfProtectionEnabled: true,
      httpsEnabled: true,
      technologyHeaderExposed: false,
      auditLoggingEnabled: true
    }
  };
}

const storage = {
  users: [],
  plans: [],
  jobs: [],
  reports: [],
  auditLogs: [],
  mockProfiles: createMockProfiles(),
  counters: {
    report: 0
  }
};

function resetStorage() {
  storage.users = [];
  storage.plans = [];
  storage.jobs = [];
  storage.reports = [];
  storage.auditLogs = [];
  storage.mockProfiles = createMockProfiles();
  storage.counters = { report: 0 };
}

function nextId(prefix) {
  return `${prefix}_${randomUUID()}`;
}

module.exports = {
  storage,
  resetStorage,
  nextId
};
