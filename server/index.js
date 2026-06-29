// index.js — main entry point
// WHY each package:
// helmet: Sets security-related HTTP headers (prevents XSS, clickjacking, etc.)
// cors: Allows the React frontend (port 3000) to talk to Express (port 5000)
// morgan: Logs every request (method, URL, status, time) — essential for debugging
// express-rate-limit: Prevents abuse — limits each IP to 100 requests per 15 min
// dotenv: Loads .env file variables into process.env

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const analysisRoutes = require("./routes/analysis");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();

app.set("trust proxy", 1);

// ── Security middleware ──
// helmet() sets headers like: X-XSS-Protection, X-Frame-Options, etc.
app.use(helmet({ crossOriginResourcePolicy: false }));

// CORS: Allow requests from React dev server
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000", credentials: true }));

// ── Logging ──
// "dev" format: GET /api/analysis/scan 201 45ms
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// ── Body parsing ──
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Rate limiting ──
// Protects against brute force attacks and API abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                  // Max 100 requests per IP per window
  message: { success: false, error: "Too many requests. Please try again in 15 minutes." },
});
app.use("/api", limiter);

// ── Routes ──
app.use("/api/auth", authRoutes);
app.use("/api/analysis", analysisRoutes);

// Health check
app.get("/", (req, res) => res.json({ message: "🛡️ AI Cyber Trust Shield API v2.0 running" }));

// 404 handler — for routes that don't exist
app.use((req, res) => res.status(404).json({ success: false, error: "Route not found" }));

// ── Central error handler — MUST be last middleware ──
// Express identifies it by the 4 parameters (err, req, res, next)
app.use(errorHandler);

// ── Start server ──
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
});
