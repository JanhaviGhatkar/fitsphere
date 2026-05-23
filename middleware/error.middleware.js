export const errorHandler = (err, req, res, next) => {
  console.error(err);
  let statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    error: process.env.APP_ENV === "development" ? err.stack : null,
  });
};
