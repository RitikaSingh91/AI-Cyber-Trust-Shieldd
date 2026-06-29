// models/Analysis.js
// WHY UPDATED: Added userId (links each scan to a user), scanType (text/pdf/image/url),
// riskScore, suggestedAction fields. These power the dashboard analytics.

const mongoose = require("mongoose");

const AnalysisSchema = new mongoose.Schema(
  {
    // Link scan to user — null means unauthenticated/guest scan
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    // What was scanned — stored for "Download Report" and search/filter
    inputText: { type: String, required: true },

    // Type: text, email, job_offer, message, pdf, image, url
    scanType: {
      type: String,
      enum: ["text", "email", "job_offer", "message", "pdf", "image", "url"],
      default: "text",
    },

    // Trust Score Engine output
    trustScore: { type: Number, required: true, min: 0, max: 100 },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    riskLevel: {
      type: String,
      enum: ["SAFE", "LOW", "MEDIUM", "HIGH", "CRITICAL"],
      required: true,
    },

    // Array of detected red flags (e.g. ["OTP phishing", "Urgency language"])
    flags: [{ type: String }],

    // Human-readable explanation for the user
    explanation: { type: String },
    suggestedAction: { type: String },

    // For URL scans
    scannedUrl: { type: String, default: null },

    // For file scans — original filename
    fileName: { type: String, default: null },
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt
);

// Index for fast queries on userId + createdAt (dashboard needs this)
AnalysisSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Analysis", AnalysisSchema);
