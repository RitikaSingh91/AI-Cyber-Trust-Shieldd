import React from "react";
import "./Toast.css";

const ICONS = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };

const Toast = ({ toasts, removeToast }) => (
  <div className="toast-container">
    {toasts.map((t) => (
      <div key={t.id} className={`toast toast-${t.type}`}>
        <span>{ICONS[t.type] || "ℹ️"}</span>
        <span className="toast-msg">{t.message}</span>
        <button onClick={() => removeToast(t.id)}>×</button>
      </div>
    ))}
  </div>
);

export default Toast;
