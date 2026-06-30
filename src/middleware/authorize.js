const { ForbiddenError } = require("../utils/errors");

function authorize(roles = []) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(new ForbiddenError("Forbidden"));
    }
    if (req.user.role === "admin") {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError("Forbidden"));
    }
    return next();
  };
}

module.exports = authorize;
