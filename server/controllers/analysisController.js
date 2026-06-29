// controllers/analysisController.js
// WHY: All scan logic lives here — text, PDF, image (OCR), URL.
// Each scan type extracts text differently, then feeds it to the same trustEngine.
// This is the Single Responsibility Principle — trustEngine only scores, controllers handle HTTP.

const pdfParse = require("pdf-parse");
const Tesseract = require("tesseract.js");
const PDFDocument = require("pdfkit");
const Analysis = require("../models/Analysis");
const { analyzeText } = require("../services/trustEngine");
const { analyzeUrl } = require("../services/urlScanner");
const { createError } = require("../middleware/errorHandler");

// ─── TEXT / EMAIL / MESSAGE SCAN ────────────────────────────────────────────
// POST /api/analysis/scan
// Flow: Client sends { inputText, scanType } → analyzeText() → save to DB → respond
const scanText = async (req, res, next) => {
  try {
    const { inputText, scanType } = req.body;
    const result = analyzeText(inputText);

    const doc = await Analysis.create({
      userId: req.user?._id || null, // Optional — guest users can scan too
      inputText,
      scanType: scanType || "text",
      ...result,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// ─── PDF SCAN ────────────────────────────────────────────────────────────────
// POST /api/analysis/scan-pdf
// HOW PDF EXTRACTION WORKS:
// 1. Multer reads the uploaded file into memory as req.file.buffer
// 2. pdf-parse reads the binary buffer and extracts all text content
// 3. The extracted text is passed to analyzeText() just like regular text
// 4. WHY pdf-parse: It's lightweight, works with buffers (no disk I/O needed),
//    and handles most PDF encodings including scanned PDFs with embedded text
const scanPdf = async (req, res, next) => {
  try {
    if (!req.file) return next(createError(400, "No PDF file uploaded"));

    // pdf-parse takes a Buffer and returns { text, numpages, info, ... }
    const pdfData = await pdfParse(req.file.buffer);
    const extractedText = pdfData.text;

    if (!extractedText || extractedText.trim().length < 10) {
      return next(createError(400, "Could not extract text from PDF. The file may be image-only."));
    }

    const result = analyzeText(extractedText);

    const doc = await Analysis.create({
      userId: req.user?._id || null,
      inputText: extractedText.substring(0, 2000), // Store first 2000 chars
      scanType: "pdf",
      fileName: req.file.originalname,
      ...result,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// ─── IMAGE SCAN (OCR) ────────────────────────────────────────────────────────
// POST /api/analysis/scan-image
// WHAT IS OCR (interview explanation):
// OCR = Optical Character Recognition. It uses machine learning models to
// recognize text in images pixel by pixel. Tesseract.js is Google's OCR engine
// compiled to WebAssembly, so it runs in Node.js without any native dependencies.
// WHY: Scammers send screenshots of phishing messages to bypass text filters.
// OCR lets us extract the text from the image and scan it.
//
// REQUEST LIFECYCLE:
// Client uploads image → Multer stores in memory → Tesseract reads buffer →
// Tesseract returns { data: { text } } → analyzeText(text) → save → respond
const scanImage = async (req, res, next) => {
  try {
    if (!req.file) return next(createError(400, "No image file uploaded"));

    // Tesseract.recognize(image, language, options)
    // We pass req.file.buffer directly — no need to save to disk
    const { data } = await Tesseract.recognize(req.file.buffer, "eng", {
      logger: () => {}, // Suppress progress logs
    });

    const extractedText = data.text;

    if (!extractedText || extractedText.trim().length < 5) {
      return next(createError(400, "No readable text found in image."));
    }

    const result = analyzeText(extractedText);

    const doc = await Analysis.create({
      userId: req.user?._id || null,
      inputText: extractedText.substring(0, 2000),
      scanType: "image",
      fileName: req.file.originalname,
      ...result,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// ─── URL SCAN ────────────────────────────────────────────────────────────────
// POST /api/analysis/scan-url
const scanUrl = async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url) return next(createError(400, "URL is required"));

    const result = analyzeUrl(url);

    const doc = await Analysis.create({
      userId: req.user?._id || null,
      inputText: `URL scan: ${url}`,
      scanType: "url",
      scannedUrl: url,
      ...result,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
};

// ─── SCAN HISTORY with Search & Filter ──────────────────────────────────────
// GET /api/analysis/history?riskLevel=HIGH&search=bitcoin&page=1&limit=10
const getHistory = async (req, res, next) => {
  try {
    const { riskLevel, scanType, search, page = 1, limit = 10 } = req.query;

    // Build a dynamic MongoDB query object
    const query = { userId: req.user._id };

    if (riskLevel) query.riskLevel = riskLevel;
    if (scanType) query.scanType = scanType;
    if (search) {
      // $regex allows partial text search (like SQL LIKE '%search%')
      query.inputText = { $regex: search, $options: "i" }; // i = case-insensitive
    }

    const skip = (page - 1) * limit; // Pagination: page 2 = skip 10 docs
    const total = await Analysis.countDocuments(query);
    const scans = await Analysis.find(query)
      .sort({ createdAt: -1 }) // Newest first
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: scans,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── DASHBOARD ANALYTICS ─────────────────────────────────────────────────────
// GET /api/analysis/dashboard
// MongoDB aggregation pipeline — processes data on the DB side (very efficient)
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // $group groups documents and applies aggregate functions
    const stats = await Analysis.aggregate([
      { $match: { userId } }, // Only this user's scans
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          avgTrustScore: { $avg: "$trustScore" },
          safeCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "SAFE"] }, 1, 0] } },
          lowCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "LOW"] }, 1, 0] } },
          mediumCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "MEDIUM"] }, 1, 0] } },
          highCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "HIGH"] }, 1, 0] } },
          criticalCount: { $sum: { $cond: [{ $eq: ["$riskLevel", "CRITICAL"] }, 1, 0] } },
        },
      },
    ]);

    // Risk distribution by scan type (for pie chart)
    const byType = await Analysis.aggregate([
      { $match: { userId } },
      { $group: { _id: "$scanType", count: { $sum: 1 } } },
    ]);

    // Last 7 days daily scan count (for line chart)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const dailyScans = await Analysis.aggregate([
      { $match: { userId, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          avgTrust: { $avg: "$trustScore" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Recent 5 scans
    const recent = await Analysis.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("scanType riskLevel trustScore createdAt fileName scannedUrl");

    res.json({
      success: true,
      data: {
        stats: stats[0] || { total: 0 },
        byType,
        dailyScans,
        recent,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── DOWNLOAD PDF REPORT ─────────────────────────────────────────────────────
// GET /api/analysis/report/:id
// WHY pdfkit: It generates PDFs programmatically in Node.js — perfect for reports.
// We stream the PDF directly to the response (no temp file needed).
const downloadReport = async (req, res, next) => {
  try {
    const scan = await Analysis.findOne({ _id: req.params.id, userId: req.user._id });
    if (!scan) return next(createError(404, "Scan not found"));

    // Create a PDF document in memory
    const doc = new PDFDocument({ margin: 50 });

    // Set headers so browser downloads it as a file
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=scan-report-${scan._id}.pdf`);

    // Pipe PDF output directly to HTTP response
    doc.pipe(res);

    // ── PDF Content ──
    doc.fontSize(20).fillColor("#1a56db").text("AI Cyber Trust Shield", { align: "center" });
    doc.fontSize(14).fillColor("#333").text("Scan Report", { align: "center" });
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke("#1a56db");
    doc.moveDown();

    const RISK_COLORS = { SAFE: "#22c55e", LOW: "#f59e0b", MEDIUM: "#f97316", HIGH: "#ef4444", CRITICAL: "#dc2626" };

    doc.fontSize(12).text(`Scan Date: ${new Date(scan.createdAt).toLocaleString()}`);
    doc.text(`Scan Type: ${scan.scanType.toUpperCase()}`);
    doc.text(`Trust Score: ${scan.trustScore}/100`);
    doc.fillColor(RISK_COLORS[scan.riskLevel] || "#333")
       .text(`Risk Level: ${scan.riskLevel}`)
       .fillColor("#333");
    doc.moveDown();

    doc.fontSize(13).fillColor("#1a56db").text("Explanation:");
    doc.fontSize(11).fillColor("#333").text(scan.explanation || "N/A");
    doc.moveDown();

    doc.fontSize(13).fillColor("#1a56db").text("Suggested Action:");
    doc.fontSize(11).fillColor("#333").text(scan.suggestedAction || "N/A");
    doc.moveDown();

    if (scan.flags && scan.flags.length > 0) {
      doc.fontSize(13).fillColor("#1a56db").text("Detected Red Flags:");
      scan.flags.forEach((flag) => {
        doc.fontSize(11).fillColor("#333").text(`  • ${flag}`);
      });
      doc.moveDown();
    }

    doc.fontSize(13).fillColor("#1a56db").text("Scanned Content (first 500 chars):");
    doc.fontSize(10).fillColor("#555").text(scan.inputText?.substring(0, 500) || "N/A");

    doc.moveDown(2);
    doc.fontSize(9).fillColor("#999").text("Generated by AI Cyber Trust Shield — github.com/ritikasingh91", { align: "center" });

    doc.end(); // Finalize and send the PDF
  } catch (err) {
    next(err);
  }
};

module.exports = { scanText, scanPdf, scanImage, scanUrl, getHistory, getDashboard, downloadReport };
