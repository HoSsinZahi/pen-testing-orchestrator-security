function successResponse(res, data, message = "OK", status = 200) {
  return res.status(status).json({
    success: true,
    message,
    data
  });
}

function errorResponse(res, error, status = 500) {
  return res.status(status).json({
    success: false,
    message: error.message,
    error: {
      code: error.code || "internal_error"
    }
  });
}

module.exports = {
  successResponse,
  errorResponse
};
