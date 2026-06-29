import React from "react";
import api from "../../services/api";
import "./ResultPanel.css";

const RISK_COLORS = {
  SAFE: "#22c55e", LOW: "#f59e0b", MEDIUM: "#f97316", HIGH: "#ef4444", CRITICAL: "#dc2626",
};
const RISK_BG = {
  SAFE: "#052e16", LOW: "#451a03", MEDIUM: "#431407", HIGH: "#3f0707", CRITICAL: "#2d0707",
};

const TrustMeter = ({ score }) => {
  const color = score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : score >= 40 ? "#f97316" : "#ef4444";
  return (
    <div className="trust-meter">
      <div className="trust-meter-labels">
        <span>Trust Score</span>
        <span style={{ color, fontWeight: 700 }}>{score}/100</span>
      </div>
      <div className="meter-bar">
        <div className="meter-fill" style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
};

const ResultPanel = ({ result, showDownload = false }) => {
  if (!result) return null;
  

  const handleDownload = async () => {
  try {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Login required to download reports.");
      return;
    }

    const response = await api.get(`/api/analysis/report/${result._id}`, {
      responseType: "blob",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const a = document.createElement("a");
    a.href = url;
    a.download = `scan-report-${result._id}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.log("REPORT DOWNLOAD ERROR:", err.response || err);
    alert("Unable to download report. Please try again.");
  }
};

  return (
    <div className="result-panel" style={{ borderColor: RISK_COLORS[result.riskLevel] }}>
      <div className="result-header" style={{ background: RISK_BG[result.riskLevel] }}>
        <div className="risk-badge" style={{ color: RISK_COLORS[result.riskLevel] }}>
          {result.riskLevel} RISK
        </div>
        <TrustMeter score={result.trustScore} />
      </div>

      <div className="result-body">
        <div className="explanation-box">
          <p>{result.explanation}</p>
        </div>

        {result.flags && result.flags.length > 0 && (
          <div className="flags-section">
            <h3>🚩 Detected Red Flags ({result.flags.length})</h3>
            <ul>
              {result.flags.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </div>
        )}

        <div className="action-box">
          <h3>💡 Suggested Action</h3>
          <p>{result.suggestedAction}</p>
        </div>

        {showDownload && result._id && (
          <button className="download-btn" onClick={handleDownload}>
            📄 Download PDF Report
          </button>
        )}
      </div>
    </div>
  );
};

export default ResultPanel;
