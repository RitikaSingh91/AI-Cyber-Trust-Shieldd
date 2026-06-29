// middleware/auth.js
// WHY: This is a "guard" for protected routes. Any route that needs a logged-in
// user (like dashboard, history, profile) calls this middleware first.
// If the token is missing or invalid, the request is blocked before reaching the controller.

// HOW JWT WORKS (interview explanation):
// 1. User logs in → server creates a token: jwt.sign({ userId }, secret)
// 2. Token is sent to client → client stores it (localStorage)
// 3. Client sends token in every request header: Authorization: Bearer <token>
// 4. This middleware reads that header, verifies the token, attaches user to req
// 5. Protected route controller can now access req.user

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { createError } = require("./errorHandler");

const protect = async (req, res, next) => {
  try {
    let token;

    // JWT is sent in the Authorization header as: "Bearer eyJhbGci..."
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1]; // Extract the token part
    }

    if (!token) {
      return next(createError(401, "Not authorized. Please login."));
    }

    // jwt.verify() decodes the token AND checks the signature hasn't been tampered with
    // If the secret doesn't match, it throws an error
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the full user object to the request (without the password field)
    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      return next(createError(401, "User no longer exists"));
    }

    next(); // Token is valid → continue to the actual route handler
  } catch (err) {
    next(err); // Passes JWT errors to the central errorHandler
  }
};

module.exports = { protect };
