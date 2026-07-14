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
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);


// ── CORS Configuration ──
const allowedOrigins = [
  "http://localhost:3000",
  "https://ai-cyber-trust-shieldd.vercel.app",
  "https://ai-cyber-trust-shieldd-ritika-singh9125.vercel.app",
  "https://ai-cyber-trust-shieldd-git-main-ritika-singh9125.vercel.app"
];

app.use(cors({
  origin: function (origin, callback) {

    // allow requests like Postman/no origin
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true
}));


// ── Logging ──
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}


// ── Body parsing ──
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));


// ── Rate limiting ──
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: "Too many requests. Please try again in 15 minutes.",
  },
});

app.use("/api", limiter);


// ── Routes ──
app.use("/api/auth", authRoutes);
app.use("/api/analysis", analysisRoutes);


// ── Health Check ──
app.get("/", (req, res) => {
  res.json({
    message: "🛡️ AI Cyber Trust Shield API v2.0 running",
  });
});


// ── 404 Handler ──
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});


// ── Error Handler ──
app.use(errorHandler);


// ── Start Server ──
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });