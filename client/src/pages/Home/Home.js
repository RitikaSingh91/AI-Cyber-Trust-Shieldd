import React, { useState } from "react";
import api from "../../services/api";
import ResultPanel from "../../components/ResultPanel/ResultPanel";
import "./Home.css";

const SCAN_TABS = [
  { id: "text", label: "📝 Text / Email" },
  { id: "url", label: "🔗 URL Scanner" },
  { id: "pdf", label: "📄 PDF Upload" },
  { id: "image", label: "🖼️ Image OCR" },
];

const Home = ({ addToast }) => {
  const [activeTab, setActiveTab] = useState("text");
  const [inputText, setInputText] = useState("");
  const [scanType, setScanType] = useState("email");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const reset = () => setResult(null);

  const handleScan = async () => {
    setLoading(true);
    setResult(null);
    try {
      let res;
      if (activeTab === "text") {
        if (!inputText.trim()) { addToast("Please enter some text.", "warning"); return; }
        res = await api.post("/api/analysis/scan", { inputText, scanType });
      } else if (activeTab === "url") {
        if (!url.trim()) { addToast("Please enter a URL.", "warning"); return; }
        res = await api.post("/api/analysis/scan-url", { url });
      } else if (activeTab === "pdf" || activeTab === "image") {
        if (!file) { addToast("Please select a file.", "warning"); return; }
        const formData = new FormData();
        formData.append("file", file);
        const endpoint = activeTab === "pdf" ? "/api/analysis/scan-pdf" : "/api/analysis/scan-image";
        res = await api.post(endpoint, formData, { headers: { "Content-Type": "multipart/form-data" } });
      }
      setResult(res.data.data);
      addToast("Scan complete!", "success");
    } catch (err) {
      addToast(err.response?.data?.error || "Scan failed. Check server.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home-page">
      <div className="hero">
        <h1>🛡️ AI Cyber Trust Shield</h1>
        <p>Detect phishing, scams, and fraud in emails, PDFs, images, and URLs in real time.</p>
      </div>

      <div className="scan-card">
        {/* Tab selector */}
        <div className="tabs">
          {SCAN_TABS.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => { setActiveTab(tab.id); reset(); }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Text / Email */}
        {activeTab === "text" && (
          <div className="input-section">
            <select value={scanType} onChange={(e) => setScanType(e.target.value)}>
              <option value="email">Email</option>
              <option value="job_offer">Job / Internship Offer</option>
              <option value="message">Chat Message</option>
              <option value="text">General Text</option>
            </select>
            <textarea
              rows={8}
              placeholder="Paste suspicious email, message, or job offer here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
          </div>
        )}

        {/* URL */}
        {activeTab === "url" && (
          <div className="input-section">
            <input
              type="text"
              placeholder="Enter URL to scan (e.g. http://suspicious-site.xyz/login)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
        )}

        {/* PDF / Image */}
        {(activeTab === "pdf" || activeTab === "image") && (
          <div className="input-section">
            <div className="file-drop">
              <input
                type="file"
                accept={activeTab === "pdf" ? ".pdf" : ".png,.jpg,.jpeg"}
                onChange={(e) => setFile(e.target.files[0])}
                id="file-input"
              />
              <label htmlFor="file-input">
                {file ? `📎 ${file.name}` : `Click to upload ${activeTab === "pdf" ? "PDF" : "Image (PNG/JPG)"}`}
              </label>
            </div>
            {activeTab === "image" && (
              <p className="hint">OCR will extract text from the image and analyze it for scams.</p>
            )}
          </div>
        )}

        <button className="scan-btn" onClick={handleScan} disabled={loading}>
          {loading ? <span className="spinner" /> : "🔍 Scan Now"}
        </button>
      </div>

      <ResultPanel result={result} showDownload={true} />
    </div>
  );
};

export default Home;
