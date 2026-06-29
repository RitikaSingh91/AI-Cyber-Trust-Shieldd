import React, { useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Legend,
} from "recharts";
import api from "../../services/api";
import "./Dashboard.css";

const RISK_COLORS = { SAFE: "#22c55e", LOW: "#f59e0b", MEDIUM: "#f97316", HIGH: "#ef4444", CRITICAL: "#dc2626" };

const StatCard = ({ label, value, sub, color }) => (
  <div className="stat-card" style={{ borderTopColor: color }}>
    <div className="stat-val" style={{ color }}>{value}</div>
    <div className="stat-label">{label}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

const Dashboard = ({ addToast }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get("/api/analysis/dashboard");
        setData(res.data.data);
      } catch (err) {
        addToast("Failed to load dashboard", "error");
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <div className="loading-screen">Loading dashboard...</div>;
  if (!data) return null;

  const { stats, byType, dailyScans, recent } = data;

  // Format data for Pie chart — risk level distribution
  const riskPieData = [
    { name: "SAFE", value: stats.safeCount || 0 },
    { name: "LOW", value: stats.lowCount || 0 },
    { name: "MEDIUM", value: stats.mediumCount || 0 },
    { name: "HIGH", value: stats.highCount || 0 },
    { name: "CRITICAL", value: stats.criticalCount || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="dashboard-page">
      <h1>📊 Your Dashboard</h1>
      <p className="dash-sub">Overview of all your scans and security insights.</p>

      {/* Stat cards */}
      <div className="stats-grid">
        <StatCard label="Total Scans" value={stats.total || 0} color="#38bdf8" />
        <StatCard label="Avg Trust Score" value={`${Math.round(stats.avgTrustScore || 0)}%`} color="#a78bfa" />
        <StatCard label="Safe Scans" value={stats.safeCount || 0} color="#22c55e" />
        <StatCard label="Critical" value={stats.criticalCount || 0} color="#dc2626" />
      </div>

      <div className="charts-row">
        {/* Pie chart — risk level breakdown */}
        <div className="chart-card">
          <h2>Risk Level Distribution</h2>
          {riskPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={riskPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {riskPieData.map((entry) => (
                    <Cell key={entry.name} fill={RISK_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No data yet. Start scanning!</p>}
        </div>

        {/* Line chart — daily scans over last 7 days */}
        <div className="chart-card">
          <h2>Scans (Last 7 Days)</h2>
          {dailyScans.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyScans} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="_id" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                <Legend wrapperStyle={{ color: "#94a3b8" }} />
                <Line type="monotone" dataKey="count" stroke="#38bdf8" name="Scans" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="avgTrust" stroke="#a78bfa" name="Avg Trust" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="no-data">No scan data in last 7 days.</p>}
        </div>
      </div>

      {/* Recent scans table */}
      <div className="recent-card">
        <h2>🕐 Recent Scans</h2>
        {recent.length === 0 ? (
          <p className="no-data">No scans yet. Go to the Scan page to start.</p>
        ) : (
          <table className="recent-table">
            <thead>
              <tr><th>Type</th><th>Risk</th><th>Trust</th><th>Date</th></tr>
            </thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s._id}>
                  <td>{s.scanType}</td>
                  <td style={{ color: RISK_COLORS[s.riskLevel], fontWeight: 700 }}>{s.riskLevel}</td>
                  <td>{s.trustScore}/100</td>
                  <td>{new Date(s.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
