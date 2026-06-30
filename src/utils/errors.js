class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode || 500;
    this.code = code || "internal_error";
    this.isOperational = true;
  }
}

class ValidationError extends AppError {
  constructor(message, code = "validation_error") {
    super(message, 400, code);
  }
}

class AuthError extends AppError {
  constructor(message = "Unauthorized", code = "unauthorized") {
    super(message, 401, code);
  }
}

class ForbiddenError extends AppError {
  constructor(message = "Forbidden", code = "forbidden") {
    super(message, 403, code);
  }
}

class NotFoundError extends AppError {
  constructor(message = "Not found", code = "not_found") {
    super(message, 404, code);
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthError,
  ForbiddenError,
  NotFoundError
};
