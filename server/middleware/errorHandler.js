// middleware/errorHandler.js
// WHY: Without a central error handler, every route needs its own try/catch
// and sends its own error format. This middleware catches ALL errors in one place
// and always returns a consistent JSON shape: { success: false, error: "..." }
// Express recognizes a function with 4 params (err, req, res, next) as an error handler.

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`);

  // Mongoose bad ObjectId (e.g. /api/analysis/not-a-valid-id)
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, error: "Invalid ID format" });
  }

  // Mongoose duplicate key (e.g. registering with an existing email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ success: false, error: `${field} already exists` });
  }

  // Mongoose validation error (schema rules failed)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, error: messages.join(", ") });
  }

  // JWT expired
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ success: false, error: "Token expired, please login again" });
  }

  // JWT invalid
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ success: false, error: "Invalid token" });
  }

  // Default: use whatever status was set, or 500
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
};

// Helper to create consistent errors anywhere in the app:
// throw createError(404, "Analysis not found")
const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

module.exports = { errorHandler, createError };
