// services/trustEngine.js
// WHY: This is the heart of the application — the Trust Score Engine.
// Separating it into a service means:
// - Controllers stay thin (just handle HTTP, call services)
// - The scoring logic is reusable across text, PDF, image, and URL scans
// - Easy to test and improve independently
//
// INTERVIEW EXPLANATION:
// "I built a weighted pattern-matching NLP engine. Each suspicious pattern
//  has a risk weight. The final risk score is summed up, then inverted to
//  a Trust Score (0-100). I used regex for pattern detection, which gives
//  O(n) performance per pattern across the text."

// ─── RISK PATTERNS (higher weight = more suspicious) ────────────────────────
const RISK_PATTERNS = [
  // Financial scams
  { pattern: /send money|wire transfer|western union|bitcoin|crypto|moneygram/i, weight: 30, flag: "💸 Financial transfer scam pattern detected" },
  { pattern: /\$\d+|\d+ dollars|₹\d+|\d+ rupees|prize money|cash reward/i, weight: 20, flag: "💰 Monetary reward lure detected" },
  { pattern: /bank account|account number|ifsc|routing number|swift code/i, weight: 25, flag: "🏦 Banking credential harvesting attempt" },

  // OTP / credential phishing
  { pattern: /\botp\b|one.?time.?password|verification code|enter your code/i, weight: 20, flag: "🔑 OTP phishing pattern detected" },
  { pattern: /password|login credentials|username and password|sign.?in details/i, weight: 25, flag: "🔐 Credential harvesting attempt" },
  { pattern: /credit card|cvv|card number|expiry date|debit card/i, weight: 30, flag: "💳 Credit card phishing detected" },

  // Urgency / pressure
  { pattern: /urgent|immediately|act now|expires (today|tonight|soon)|limited time|last chance/i, weight: 15, flag: "⚡ High-pressure urgency language" },
  { pattern: /within \d+ hours?|within \d+ minutes?|respond (now|immediately|asap)/i, weight: 15, flag: "⏰ Artificial deadline pressure" },
  { pattern: /account (suspended|blocked|closed|disabled|restricted)/i, weight: 20, flag: "🚫 Account suspension threat tactic" },

  // Fake rewards
  { pattern: /you (have won|are selected|are chosen|are a winner)|congratulations|lucky (winner|draw)/i, weight: 25, flag: "🎁 Fake prize/lottery scam pattern" },
  { pattern: /free (iphone|laptop|gift card|prize|vacation|trip)|claim your (prize|reward|gift)/i, weight: 25, flag: "🎰 Too-good-to-be-true reward bait" },

  // Fake jobs / internships
  { pattern: /guaranteed (job|placement|salary|income)|work from home earning|earn \$?\d+ (daily|weekly|monthly)/i, weight: 20, flag: "💼 Fake job/income scam pattern" },
  { pattern: /no experience (needed|required)|training fee|registration fee|joining fee|security deposit/i, weight: 25, flag: "💼 Fake internship/job fee scam" },

  // Suspicious links / CTAs
  { pattern: /click (here|this link|below|now)|tap here|visit this link/i, weight: 10, flag: "🔗 Suspicious CTA (call-to-action) detected" },
  { pattern: /verify (your account|now|immediately)|confirm your (details|identity|email)/i, weight: 20, flag: "✅ Fake verification scam" },
  { pattern: /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/i, weight: 30, flag: "🌐 IP-based URL detected (highly suspicious)" },

  // Personal info requests
  { pattern: /social security|ssn|aadhaar|pan (card|number)|passport number/i, weight: 30, flag: "🪪 Identity document harvesting attempt" },
  { pattern: /date of birth|mother'?s? maiden name|security question/i, weight: 20, flag: "🔍 Personal info phishing pattern" },

  // Generic impersonal greeting (sign of mass phishing)
  { pattern: /dear (user|customer|member|friend|sir|madam|valued customer)/i, weight: 10, flag: "📧 Generic impersonal salutation (mass phishing indicator)" },

  // Grammar / impersonation
  { pattern: /kindly do the needful|revert back|do the needful/i, weight: 8, flag: "✍️ Grammar anomaly detected" },
  { pattern: /i am (prince|minister|ceo|director) of|inheritance|unclaimed funds/i, weight: 30, flag: "👑 Classic advance-fee / inheritance scam pattern" },
];

// ─── SAFE SIGNALS (reduce risk score) ───────────────────────────────────────
const SAFE_PATTERNS = [
  { pattern: /\.edu|\.gov|\.ac\.in/i, weight: -15 },
  { pattern: /official (website|portal|channel)/i, weight: -10 },
  { pattern: /unsubscribe|privacy policy|terms of service/i, weight: -8 },
  { pattern: /do not (share|disclose) (your |this )?(otp|password|pin)/i, weight: -20 }, // Legit orgs warn you not to share OTPs
];

// ─── RISK LEVEL MAPPING ──────────────────────────────────────────────────────
// riskScore 0-20 → SAFE, 21-40 → LOW, 41-60 → MEDIUM, 61-80 → HIGH, 81-100 → CRITICAL
function getRiskLevel(riskScore) {
  if (riskScore <= 20) return "SAFE";
  if (riskScore <= 40) return "LOW";
  if (riskScore <= 60) return "MEDIUM";
  if (riskScore <= 80) return "HIGH";
  return "CRITICAL";
}

function getExplanation(riskLevel) {
  const map = {
    SAFE: "✅ No significant threats detected. This content appears legitimate.",
    LOW: "🟡 Minor suspicious elements found. Verify the sender before taking action.",
    MEDIUM: "🟠 Several phishing indicators detected. Do NOT share personal information.",
    HIGH: "🔴 Multiple high-risk patterns found. Very likely a scam. Avoid all links.",
    CRITICAL: "🚨 CRITICAL: Extremely high scam probability. Delete immediately. Report if possible.",
  };
  return map[riskLevel];
}

function getSuggestedAction(riskLevel) {
  const map = {
    SAFE: "No immediate action required. Stay alert.",
    LOW: "Verify the sender's identity before responding.",
    MEDIUM: "Do not click any links. Contact the sender through official channels.",
    HIGH: "Do not engage. Block the sender. Report as spam/phishing.",
    CRITICAL: "Delete immediately. Report to cybercrime authorities (cybercrime.gov.in).",
  };
  return map[riskLevel];
}

// ─── MAIN ANALYSIS FUNCTION ─────────────────────────────────────────────────
// This function is called by ALL scan types: text, PDF, image, URL
// It takes a plain string and returns a complete analysis result object

function analyzeText(text) {
  let riskScore = 0;
  const flags = [];

  // Check each risk pattern against the text
  for (const { pattern, weight, flag } of RISK_PATTERNS) {
    if (pattern.test(text)) {
      riskScore += weight;
      flags.push(flag);
    }
  }

  // Check safe signals — these reduce the risk score
  for (const { pattern, weight } of SAFE_PATTERNS) {
    if (pattern.test(text)) {
      riskScore += weight; // weight is negative here
    }
  }

  // Very short text = low context = higher suspicion
  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount < 15) {
    riskScore += 10;
    flags.push("📏 Very short content — insufficient context to verify");
  }

  // Clamp riskScore between 0 and 100
  riskScore = Math.max(0, Math.min(100, riskScore));

  // trustScore is the inverse — high trust = low risk
  const trustScore = 100 - riskScore;
  const riskLevel = getRiskLevel(riskScore);
  const explanation = getExplanation(riskLevel);
  const suggestedAction = getSuggestedAction(riskLevel);

  return {
    trustScore,
    riskScore,
    riskLevel,
    flags,
    explanation,
    suggestedAction,
    wordCount,
  };
}

module.exports = { analyzeText };
