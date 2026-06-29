# 🛡️ AI Cyber Trust Shield v2.0

A professional full-stack cybersecurity application built with the MERN stack. Detects phishing, scams, and fraud in emails, PDFs, images, and URLs in real time.

## 🚀 Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Recharts, Axios |
| Backend | Node.js, Express.js, JWT Auth, Multer |
| Database | MongoDB, Mongoose |
| Security | Helmet, express-rate-limit, bcryptjs |
| Features | PDF parsing, OCR (Tesseract.js), PDF report generation (pdfkit) |

## ✨ Features
- 📝 Text/Email/Message scan with NLP Trust Score Engine
- 🔗 URL Scanner (IP detection, shortener, suspicious keywords, TLD)
- 📄 PDF Upload → text extraction → fraud analysis
- 🖼️ Image OCR → extract text → fraud analysis
- 🔐 JWT Authentication (Register / Login / Logout)
- 📊 Analytics Dashboard with Recharts (Pie + Line charts)
- 📋 Scan History with Search & Filter (risk level, type, text)
- 📄 Downloadable PDF Reports per scan
- 👤 User Profile (update, change password, delete account)
- 🔒 Rate limiting, Helmet headers, central error handling

## 🗂️ Folder Structure
```
server/
├── config/db.js          ← MongoDB connection
├── controllers/          ← Business logic
│   ├── authController.js
│   └── analysisController.js
├── middleware/
│   ├── auth.js           ← JWT protect middleware
│   ├── errorHandler.js   ← Central error handler
│   ├── upload.js         ← Multer file upload
│   └── validate.js       ← Input validation
├── models/
│   ├── User.js
│   └── Analysis.js
├── routes/
│   ├── auth.js
│   └── analysis.js
├── services/
│   ├── trustEngine.js    ← NLP scoring engine
│   └── urlScanner.js     ← URL analysis
└── index.js

client/src/
├── context/AuthContext.js ← Global auth state
├── services/api.js        ← Axios instance + interceptors
├── hooks/useToast.js
├── components/
│   ├── Navbar/
│   ├── Toast/
│   └── ResultPanel/
└── pages/
    ├── Home/              ← All 4 scan types
    ├── Dashboard/         ← Analytics + charts
    ├── History/           ← Search/filter scans
    ├── Profile/           ← Account management
    └── Auth/              ← Login + Register
```

## ⚙️ Setup

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### Backend
```bash
cd server
npm install
cp .env.example .env   # Fill in JWT_SECRET and MONGO_URI
npm run dev
```

### Frontend
```bash
cd client
npm install
npm start
```
Open http://localhost:3000

## 📌 Git Commit Strategy (use these in order)

```bash
git init && git add . && git commit -m "Initial MERN project structure"
git add server/services/trustEngine.js && git commit -m "Add NLP Trust Score Engine with weighted pattern matching"
git add server/models/ && git commit -m "Add User and Analysis Mongoose schemas"
git add server/middleware/ && git commit -m "Add JWT auth, rate limiting, Multer upload, central error handler"
git add server/controllers/authController.js server/routes/auth.js && git commit -m "Implement JWT authentication (register, login, profile)"
git add server/controllers/analysisController.js server/routes/analysis.js && git commit -m "Add text, PDF, image OCR, and URL scan endpoints"
git add server/services/urlScanner.js && git commit -m "Add URL scanner with IP detection, shortener and TLD analysis"
git add client/src/context/ client/src/services/ && git commit -m "Add React Context auth state and Axios interceptor"
git add client/src/pages/Auth/ && git commit -m "Build login and register pages"
git add client/src/pages/Home/ && git commit -m "Build main scan page with 4 scan type tabs"
git add client/src/pages/Dashboard/ && git commit -m "Create analytics dashboard with Recharts pie and line charts"
git add client/src/pages/History/ && git commit -m "Add scan history with search and filter"
git add client/src/pages/Profile/ && git commit -m "Add user profile, password change, account deletion"
git add . && git commit -m "Add PDF report download, toast notifications, responsive navbar"
```

## 🔌 API Reference
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Login |
| GET | /api/auth/me | Yes | Get profile |
| PUT | /api/auth/update-profile | Yes | Update name/email |
| PUT | /api/auth/change-password | Yes | Change password |
| DELETE | /api/auth/delete-account | Yes | Delete account |
| POST | /api/analysis/scan | No | Text scan |
| POST | /api/analysis/scan-url | No | URL scan |
| POST | /api/analysis/scan-pdf | No | PDF scan |
| POST | /api/analysis/scan-image | No | Image OCR scan |
| GET | /api/analysis/history | Yes | Paginated history |
| GET | /api/analysis/dashboard | Yes | Analytics data |
| GET | /api/analysis/report/:id | Yes | Download PDF report |
