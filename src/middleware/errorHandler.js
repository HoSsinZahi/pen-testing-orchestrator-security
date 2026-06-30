const { AppError } = require("../utils/errors");
const { errorResponse } = require("../utils/response");
const { logAudit } = require("../services/auditService");

function errorHandler(err, req, res, next) {
  const appError = err instanceof AppError ? err : new AppError("Internal server error", 500, "internal_error");
  if (appError.statusCode === 401 || appError.statusCode === 403) {
    logAudit("access_denied", req.user ? req.user.id : null, {
      path: req.originalUrl,
      method: req.method,
      code: appError.code
    });
  }
  return errorResponse(res, appError, appError.statusCode);
}

module.exports = errorHandler;
