// routes/auth.js
// WHY: Routes are just URL definitions — they map HTTP methods + paths to controllers.
// Keeping routes separate from controllers makes the code easier to read.

const express = require("express");
const router = express.Router();
const { registerUser, loginUser, getMe, updateProfile, changePassword, deleteAccount } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { registerRules, loginRules, validate } = require("../middleware/validate");

// Public routes (no token needed)
router.post("/register", registerRules, validate, registerUser);
router.post("/login", loginRules, validate, loginUser);

// Protected routes (token required — protect middleware runs first)
router.get("/me", protect, getMe);
router.put("/update-profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);
router.delete("/delete-account", protect, deleteAccount);

module.exports = router;
