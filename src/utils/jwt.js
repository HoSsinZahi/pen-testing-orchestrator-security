const jwt = require("jsonwebtoken");
const config = require("../config/env");
const { AuthError } = require("./errors");

function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (error) {
    throw new AuthError("Invalid token");
  }
}

module.exports = {
  signToken,
  verifyToken
};
