// models/User.js
// WHY: We need user accounts so each person has their own scan history,
// their own dashboard, and their data is private.
//
// KEY CONCEPTS (interview-ready):
// - bcryptjs: hashes passwords so even if DB is stolen, passwords are safe
//   bcrypt is a one-way hash — you can't reverse it back to the original password
//   It adds a "salt" (random data) before hashing to prevent rainbow table attacks
// - JWT: JSON Web Token — a signed token containing the user's ID
//   The server signs it with a secret key; if someone tampers with it, signature breaks

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,           // MongoDB index — prevents duplicate accounts
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,          // Never returned in queries by default (security!)
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// ─── PRE-SAVE HOOK ──────────────────────────────────────────────────────────
// Runs automatically BEFORE saving a user to the DB
// WHY: We never store plain-text passwords. bcrypt hashes them first.
// The "10" is the salt rounds — higher = more secure but slower. 10 is the standard.
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next(); // Skip if password didn't change
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ─── INSTANCE METHOD: Compare passwords ─────────────────────────────────────
// Called during login: compare entered password with stored hash
// bcrypt.compare() hashes the entered password and checks if it matches the stored hash
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// ─── INSTANCE METHOD: Generate JWT ──────────────────────────────────────────
// Creates a signed token containing the user's ID
// jwt.sign(payload, secret, options)
// The client stores this token and sends it with every protected request
UserSchema.methods.generateToken = function () {
  return jwt.sign(
    { id: this._id },             // Payload: what's stored inside the token
    process.env.JWT_SECRET,       // Secret: only the server knows this
    { expiresIn: process.env.JWT_EXPIRE || "7d" }  // Token expires in 7 days
  );
};

module.exports = mongoose.model("User", UserSchema);
