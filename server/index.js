// index.js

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

// ---------------- Security ----------------
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

// ---------------- CORS ----------------
const corsOptions = {
  origin(origin, callback) {
    // Allow Postman/server-to-server requests
    if (!origin) return callback(null, true);

    // Allow localhost and ALL Vercel deployments
    if (
      origin === "http://localhost:3000" ||
      origin.endsWith(".vercel.app")
    ) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
};

app.use(cors(corsOptions));

// Handle preflight requests
app.options("*", cors(corsOptions));

// ---------------- Logging ----------------
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// ---------------- Body Parser ----------------
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ---------------- Rate Limiter ----------------
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: "Too many requests. Please try again in 15 minutes.",
  },
});

app.use("/api", limiter);

// ---------------- Routes ----------------
app.use("/api/auth", authRoutes);
app.use("/api/analysis", analysisRoutes);

// ---------------- Health ----------------
app.get("/", (req, res) => {
  res.json({
    message: "🛡️ AI Cyber Trust Shield API v2.0 running",
  });
});

// ---------------- 404 ----------------
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// ---------------- Error Handler ----------------
app.use(errorHandler);

// ---------------- Start Server ----------------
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