# 🛡️ AI Cyber Trust Shield

A full-stack cybersecurity web application that detects phishing, scams, and fraud in emails, PDFs, images, and URLs in real time.

**Live demo:** https://ai-cyber-trust-shieldd.vercel.app

---

## Problem

Phishing and scam content increasingly hides across multiple formats — text messages, forwarded emails, PDFs, and even screenshots — not just suspicious links. Most free scam-checking tools only handle one format (usually URLs). AI Cyber Trust Shield gives a single place to check text, URLs, PDFs, and images for fraud indicators, and keeps a history of past scans so a user can track and compare risk over time.

## What it does

- **Text/email scan** — an NLP-based trust-scoring engine flags scam-pattern language
- **URL scanner** — checks for IP-based links, URL shorteners, suspicious keywords, and risky top-level domains
- **PDF scan** — extracts text from an uploaded PDF and runs it through the same fraud analysis
- **Image scan (OCR)** — extracts text from an image (e.g. a screenshot of a message) via Tesseract OCR, then analyzes it
- **Authenticated accounts** — register/login with JWT, update profile, change password, delete account
- **Scan history** — searchable and filterable by risk level and scan type
- **Analytics dashboard** — visual breakdown of past scans (Recharts)
- **Downloadable PDF reports** — export a scan result as a report

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios, Recharts |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| Auth | JWT, bcryptjs |
| Security middleware | Helmet, express-rate-limit |
| File processing | Multer (uploads), Tesseract.js (OCR), pdfkit (report generation) |

## Architecture

```
client/                React frontend
├── src/
│   ├── context/        Global auth state
│   ├── services/        Axios instance + interceptors
│   ├── hooks/
│   ├── components/     Navbar, Toast, ResultPanel
│   └── pages/           Home, Dashboard, History, Profile, Auth

server/                 Express backend
├── config/db.js         MongoDB connection
├── controllers/         authController, analysisController
├── middleware/           JWT auth, error handler, upload, validation
├── models/               User, Analysis
├── routes/               auth, analysis
└── services/
    ├── trustEngine.js    NLP scoring engine
    └── urlScanner.js     URL risk analysis
```

## API reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Get profile |
| PUT | `/api/auth/update-profile` | Yes | Update name/email |
| PUT | `/api/auth/change-password` | Yes | Change password |
| DELETE | `/api/auth/delete-account` | Yes | Delete account |
| POST | `/api/analysis/scan` | No | Text scan |
| POST | `/api/analysis/scan-url` | No | URL scan |
| POST | `/api/analysis/scan-pdf` | No | PDF scan |
| POST | `/api/analysis/scan-image` | No | Image OCR scan |
| GET | `/api/analysis/history` | Yes | Paginated scan history |
| GET | `/api/analysis/dashboard` | Yes | Analytics data |
| GET | `/api/analysis/report/:id` | Yes | Download PDF report |

## Security implementation

- Password hashing with bcrypt
- JWT-based route protection
- Rate limiting on API routes (express-rate-limit)
- Security headers via Helmet
- CORS restricted to the deployed frontend origin
- Centralized error handling (no raw stack traces returned to the client)
- Environment variables for all secrets (`.env`, never committed — see note below)

## Setup

**Prerequisites:** Node.js v18+, MongoDB (local or Atlas)

**Backend**
```bash
cd server
npm install
cp .env.example .env   # fill in JWT_SECRET and MONGO_URI
npm run dev
```

**Frontend**
```bash
cd client
npm install
npm start
```
Open `http://localhost:3000`

### Environment variables (`server/.env`)

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `PORT` | Backend port (default 5000) |
| `CLIENT_URL` | Deployed frontend URL, for CORS |

## Known limitations

- The NLP trust-scoring engine uses weighted pattern matching rather than a trained ML/LLM classifier — it flags known scam-language patterns but won't generalize to novel phrasing the way a trained model would.
- OCR accuracy depends on image quality; low-resolution screenshots can reduce detection accuracy.
- No automated test suite yet (see Future Improvements).

## Future improvements

- Replace pattern-matching trust engine with a trained classifier (e.g. logistic regression or a small transformer) for better generalization
- Add unit/integration tests (Jest + Supertest for the API)
- Add a browser extension for real-time link checking
- Add CI (GitHub Actions) to run tests and lint on every push

## What I learned building this

- Structuring a multi-format file-analysis pipeline (text, URL, PDF, image) behind a single scoring engine
- Implementing JWT auth end-to-end, including refresh/expiry handling and protected routes
- Hardening an Express API (Helmet, rate limiting, centralized error handling, CORS)
- Debugging real production deployment issues (CORS, environment variable misconfiguration) after deploying to Vercel
