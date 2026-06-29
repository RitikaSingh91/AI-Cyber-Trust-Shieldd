// services/urlScanner.js
// WHY: URL scanning needs different logic from text scanning.
// URLs have specific red flags: IP addresses, shortened links,
// suspicious TLDs, too many subdomains, etc.
// Separating this keeps trustEngine.js focused on text only.

// Known URL shortener domains — these hide the real destination
const URL_SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly",
  "short.link", "rb.gy", "cutt.ly", "shorturl.at", "is.gd",
];

// Suspicious keywords that often appear in phishing URLs
const SUSPICIOUS_KEYWORDS = [
  "login", "signin", "verify", "account", "secure", "update",
  "confirm", "banking", "paypal", "amazon", "apple", "microsoft",
  "google", "netflix", "free", "win", "prize", "click",
];

// Known legitimate TLDs vs suspicious ones
const SUSPICIOUS_TLDS = [".xyz", ".top", ".club", ".online", ".site", ".pw", ".tk"];

function analyzeUrl(rawUrl) {
  const flags = [];
  let riskScore = 0;

  // Normalize: add protocol if missing so URL() constructor works
  const urlString = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;

  let parsed;
  try {
    parsed = new URL(urlString);
  } catch {
    return {
      trustScore: 0,
      riskScore: 100,
      riskLevel: "CRITICAL",
      flags: ["❌ Invalid URL format — cannot parse"],
      explanation: "This is not a valid URL.",
      suggestedAction: "Do not visit this URL.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const fullUrl = rawUrl.toLowerCase();

  // 1. IP-based URL (e.g. http://192.168.1.1/login)
  // Legitimate sites use domain names, not raw IPs
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    riskScore += 40;
    flags.push("🌐 IP-based URL detected — legitimate sites use domain names");
  }

  // 2. URL shortener — hides true destination
  if (URL_SHORTENERS.some((s) => hostname.includes(s))) {
    riskScore += 25;
    flags.push("🔗 URL shortener detected — real destination is hidden");
  }

  // 3. Too many subdomains (e.g. secure.login.bank.verify.evil.com)
  const subdomainCount = hostname.split(".").length - 2;
  if (subdomainCount > 2) {
    riskScore += 20;
    flags.push(`🔀 Excessive subdomains (${subdomainCount}) — common in phishing URLs`);
  }

  // 4. Suspicious keywords in the URL itself
  const matchedKeywords = SUSPICIOUS_KEYWORDS.filter((kw) => fullUrl.includes(kw));
  if (matchedKeywords.length > 0) {
    riskScore += matchedKeywords.length * 8;
    flags.push(`⚠️ Suspicious keywords in URL: ${matchedKeywords.join(", ")}`);
  }

  // 5. Suspicious TLD
  if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
    riskScore += 20;
    flags.push("🌍 Suspicious top-level domain (TLD) detected");
  }

  // 6. HTTPS check — HTTP is unencrypted (minor risk signal)
  if (parsed.protocol === "http:") {
    riskScore += 10;
    flags.push("🔓 Non-HTTPS URL — connection is not encrypted");
  }

  // 7. Very long URL — phishing URLs often pad with random chars to confuse users
  if (rawUrl.length > 100) {
    riskScore += 10;
    flags.push(`📏 Unusually long URL (${rawUrl.length} chars) — common obfuscation technique`);
  }

  // 8. @ symbol in URL — tricks users: http://google.com@evil.com → goes to evil.com
  if (rawUrl.includes("@")) {
    riskScore += 30;
    flags.push("@ symbol in URL — classic misdirection trick");
  }

  // 9. Double slashes after domain
  if (/https?:\/\/[^/]+\/\//.test(rawUrl)) {
    riskScore += 15;
    flags.push("🔀 Double slashes detected — URL obfuscation technique");
  }

  riskScore = Math.max(0, Math.min(100, riskScore));
  const trustScore = 100 - riskScore;

  let riskLevel;
  if (riskScore <= 20) riskLevel = "SAFE";
  else if (riskScore <= 40) riskLevel = "LOW";
  else if (riskScore <= 60) riskLevel = "MEDIUM";
  else if (riskScore <= 80) riskLevel = "HIGH";
  else riskLevel = "CRITICAL";

  const explanations = {
    SAFE: "✅ URL appears legitimate. No major red flags detected.",
    LOW: "🟡 Minor concerns. Verify this URL before visiting.",
    MEDIUM: "🟠 Several suspicious signals. Avoid entering personal information.",
    HIGH: "🔴 High-risk URL. Likely phishing or malware distribution site.",
    CRITICAL: "🚨 CRITICAL: This URL shows multiple phishing indicators. Do NOT visit.",
  };

  const actions = {
    SAFE: "You can visit this URL, but always stay vigilant.",
    LOW: "Double-check the domain name matches the official website.",
    MEDIUM: "Do not enter credentials. Visit the official site directly.",
    HIGH: "Do not visit. Block and report this URL.",
    CRITICAL: "Do not visit under any circumstances. Report to cybercrime.gov.in",
  };

  return {
    trustScore,
    riskScore,
    riskLevel,
    flags: flags.length > 0 ? flags : ["✅ No suspicious patterns found"],
    explanation: explanations[riskLevel],
    suggestedAction: actions[riskLevel],
    parsedDomain: hostname,
  };
}

module.exports = { analyzeUrl };
