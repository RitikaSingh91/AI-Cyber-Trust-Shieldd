// middleware/validate.js
// WHY: Never trust user input. This middleware uses express-validator to check
// inputs BEFORE they reach controllers. If validation fails, the request is
// rejected immediately with clear error messages — no bad data ever hits the DB.

const { validationResult, body } = require("express-validator");
const { createError } = require("./errorHandler");

// Run after validation rules; collects all errors and returns them
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg).join(", ");
    return next(createError(400, messages));
  }
  next();
};

// Validation rules for user registration
const registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

// Validation rules for login
const loginRules = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

// Validation rules for text scan
const scanRules = [
  body("inputText")
    .trim()
    .notEmpty()
    .withMessage("Input text is required")
    .isLength({ min: 5 })
    .withMessage("Text must be at least 5 characters"),
  body("type")
    .optional()
    .isIn(["email", "job_offer", "message", "pdf", "image", "url"])
    .withMessage("Invalid scan type"),
];

// Validation rules for URL scan
const urlRules = [
  body("url")
    .trim()
    .notEmpty()
    .withMessage("URL is required")
    .isURL({ require_protocol: false })
    .withMessage("Invalid URL format"),
];

module.exports = { validate, registerRules, loginRules, scanRules, urlRules };
