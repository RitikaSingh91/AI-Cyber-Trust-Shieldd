import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Auth.css";

const Auth = ({ mode = "login", addToast }) => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    setLoading(true);

    try {
      // baseURL no longer contains /api — every call must include it explicitly
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";

      const payload = isLogin
        ? {
            email: form.email,
            password: form.password,
          }
        : {
            name: form.name,
            email: form.email,
            password: form.password,
          };

      const res = await api.post(endpoint, payload);

      login(res.data.user, res.data.token);

      addToast(`Welcome, ${res.data.user.name}!`, "success");

      navigate("/dashboard");
    } catch (err) {
      addToast(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Authentication failed",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🛡️</div>

        <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>

        <p className="auth-sub">
          {isLogin
            ? "Sign in to your account"
            : "Start protecting yourself today"}
        </p>

        {!isLogin && (
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
          />
        )}

        <input
          type="email"
          name="email"
          placeholder="Email Address"
          value={form.email}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />

        <button
          className="auth-btn"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading
            ? "Please wait..."
            : isLogin
            ? "Sign In"
            : "Create Account"}
        </button>

        <p className="auth-switch">
          {isLogin
            ? "Don't have an account? "
            : "Already have an account? "}

          <span
            style={{ cursor: "pointer" }}
            onClick={() =>
              navigate(isLogin ? "/register" : "/login")
            }
          >
            {isLogin ? "Register" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Auth;