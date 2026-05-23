export const successResponse = (
  res,
  message,
  data = null,
  statusCode = 200,
  meta = {},
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
};
export const errorResponse = (
  res,
  message = "Something went wrong",
  error = null,
  statusCode = 500,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
  });
};

export const paginationResponse = (
  res,
  message,
  data,
  pagination,
  statusCode = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination,
  });
};

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);

    this.statusCode = statusCode;

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
