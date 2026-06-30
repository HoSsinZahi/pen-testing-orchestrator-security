const { AuthError } = require("../utils/errors");
const { verifyToken } = require("../utils/jwt");
const { storage } = require("../storage");

function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new AuthError("Missing token"));
  }

  try {
    const decoded = verifyToken(token);
    const user = storage.users.find((entry) => entry.id === decoded.sub);
    if (!user) {
      throw new AuthError("Invalid token");
    }
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AuthError ? error : new AuthError("Invalid token"));
  }
}

module.exports = authenticate;
