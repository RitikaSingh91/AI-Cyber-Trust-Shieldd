// middleware/upload.js
// WHY: Multer is a Node.js middleware for handling multipart/form-data,
// which is the encoding type used when uploading files via HTML forms or Axios.
// Without Multer, Express cannot read file uploads — req.file would be undefined.

// HOW IT WORKS:
// 1. User selects a file in the browser
// 2. React sends it as FormData (multipart/form-data) via Axios
// 3. Multer intercepts the request before the controller
// 4. Multer stores the file (in memory here) and attaches it to req.file
// 5. Controller reads req.file.buffer to process the file content

const multer = require("multer");
const { createError } = require("./errorHandler");

// memoryStorage: file is kept in RAM as a Buffer — not saved to disk
// Good for small files (PDFs, images) that are processed immediately
// For large files you'd use diskStorage instead
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",               // PDF files
    "image/png",                     // PNG images
    "image/jpeg",                    // JPEG/JPG images
    "image/jpg",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);  // Accept the file
  } else {
    cb(createError(400, "Only PDF, PNG, JPG files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max — prevents huge file uploads crashing server
  },
});

module.exports = upload;
