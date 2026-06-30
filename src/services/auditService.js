const { storage } = require("../storage");
const { nextId } = require("../storage");

function logAudit(action, actorId, meta = {}) {
  const entry = {
    id: nextId("audit"),
    action,
    actorId: actorId || null,
    meta,
    createdAt: new Date().toISOString()
  };
  storage.auditLogs.unshift(entry);
  return entry;
}

function listAuditLogs() {
  return [...storage.auditLogs];
}

module.exports = {
  logAudit,
  listAuditLogs
};
