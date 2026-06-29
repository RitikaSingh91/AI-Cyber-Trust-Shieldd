// controllers/authController.js
// WHY: Controllers contain the business logic for each route.
// Routes just define the URL and call the controller — this keeps code clean.
//
// REQUEST-RESPONSE FLOW for login:
// Client → POST /api/auth/login → validate middleware → loginUser controller
// → find user by email → compare password → generate JWT → send token to client
// Client stores token → sends it in headers for protected routes

const User = require("../models/User");
const { createError } = require("../middleware/errorHandler");

// Helper: send token response (used by register and login)
const sendToken = (user, statusCode, res) => {
  const token = user.generateToken();
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
};

// POST /api/auth/register
// Creates a new user account
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check if email already registered
    const existing = await User.findOne({ email });
    if (existing) return next(createError(400, "Email already registered"));

    const user = await User.create({ name, email, password });
    // Password is hashed automatically by the pre-save hook in User model
    sendToken(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // .select("+password") — password field has select:false, so we must opt-in
    const user = await User.findOne({ email }).select("+password");
    if (!user) return next(createError(401, "Invalid email or password"));

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return next(createError(401, "Invalid email or password"));

    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me  (protected)
const getMe = async (req, res) => {
  // req.user is set by the protect middleware
  res.json({ success: true, user: req.user });
};

// PUT /api/auth/update-profile  (protected)
const updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, email },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/change-password  (protected)
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) return next(createError(400, "Current password is incorrect"));

    user.password = newPassword;
    await user.save(); // pre-save hook will hash the new password
    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/auth/delete-account  (protected)
const deleteAccount = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ success: true, message: "Account deleted successfully" });
  } catch (err) {
    next(err);
  }
};

module.exports = { registerUser, loginUser, getMe, updateProfile, changePassword, deleteAccount };
