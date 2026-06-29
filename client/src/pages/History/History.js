import React, { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import "./History.css";

const RISK_COLORS = { SAFE: "#22c55e", LOW: "#f59e0b", MEDIUM: "#f97316", HIGH: "#ef4444", CRITICAL: "#dc2626" };

const History = ({ addToast }) => {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ riskLevel: "", scanType: "", search: "" });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchHistory = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10, ...filters });
      // Remove empty filters from query string
      Object.keys(filters).forEach((k) => { if (!filters[k]) params.delete(k); });
      const res = await api.get(`/api/analysis/history?${params}`);
      setScans(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      addToast("Failed to load history", "error");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchHistory(1); }, [fetchHistory]);

  const handleDownload = async (id) => {
    try {
      const res = await api.get(`/api/analysis/report/${id}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = `report-${id}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
    } catch { addToast("Download failed", "error"); }
  };

  return (
    <div className="history-page">
      <h1>📋 Scan History</h1>

      {/* Filters */}
      <div className="filters-bar">
        <input
          placeholder="Search scanned text..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select value={filters.riskLevel} onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}>
          <option value="">All Risk Levels</option>
          {["SAFE", "LOW", "MEDIUM", "HIGH", "CRITICAL"].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select value={filters.scanType} onChange={(e) => setFilters({ ...filters, scanType: e.target.value })}>
          <option value="">All Types</option>
          {["text", "email", "job_offer", "message", "pdf", "image", "url"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button onClick={() => setFilters({ riskLevel: "", scanType: "", search: "" })}>Clear</button>
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : scans.length === 0 ? (
        <div className="empty">No scans found. Try different filters.</div>
      ) : (
        <>
          <p className="total-count">{pagination.total} scans found</p>
          <div className="scan-list">
            {scans.map((s) => (
              <div key={s._id} className="scan-item">
                <div className="scan-meta">
                  <span className="scan-type">{s.scanType.toUpperCase()}</span>
                  <span className="risk-tag" style={{ color: RISK_COLORS[s.riskLevel] }}>
                    {s.riskLevel}
                  </span>
                  <span className="trust-score">Trust: {s.trustScore}/100</span>
                  <span className="scan-date">{new Date(s.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="scan-preview">
                  {s.scannedUrl || s.fileName || s.inputText?.substring(0, 120)}...
                </p>
                <div className="scan-flags">
                  {s.flags?.slice(0, 2).map((f, i) => <span key={i} className="flag-chip">{f}</span>)}
                </div>
                <button className="dl-btn" onClick={() => handleDownload(s._id)}>📄 Report</button>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button disabled={pagination.page <= 1} onClick={() => fetchHistory(pagination.page - 1)}>← Prev</button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button disabled={pagination.page >= pagination.pages} onClick={() => fetchHistory(pagination.page + 1)}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
};

export default History;
