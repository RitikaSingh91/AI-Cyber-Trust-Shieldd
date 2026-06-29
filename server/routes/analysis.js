// routes/analysis.js — updated with all new scan endpoints

const express = require("express");
const router = express.Router();
const {
  scanText, scanPdf, scanImage, scanUrl,
  getHistory, getDashboard, downloadReport,
} = require("../controllers/analysisController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { scanRules, urlRules, validate } = require("../middleware/validate");

// Protected scan routes
router.post("/scan", protect, scanRules, validate, scanText);
router.post("/scan-url", protect, urlRules, validate, scanUrl);

// Protected file upload routes
router.post("/scan-pdf", protect, upload.single("file"), scanPdf);
router.post("/scan-image", protect, upload.single("file"), scanImage);

// Protected routes (require login)
router.get("/history", protect, getHistory);
router.get("/dashboard", protect, getDashboard);
router.get("/report/:id", protect, downloadReport);

module.exports = router;
