import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path ? "active" : "";

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">🛡️ CyberTrust</Link>

      <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>

      <div className={`navbar-links ${menuOpen ? "open" : ""}`}>
        <Link to="/" className={isActive("/")} onClick={() => setMenuOpen(false)}>Scan</Link>
        {user && (
          <>
            <Link to="/dashboard" className={isActive("/dashboard")} onClick={() => setMenuOpen(false)}>Dashboard</Link>
            <Link to="/history" className={isActive("/history")} onClick={() => setMenuOpen(false)}>History</Link>
            <Link to="/profile" className={isActive("/profile")} onClick={() => setMenuOpen(false)}>Profile</Link>
          </>
        )}
        {user ? (
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        ) : (
          <>
            <Link to="/login" className={isActive("/login")} onClick={() => setMenuOpen(false)}>Login</Link>
            <Link to="/register" className="btn-register" onClick={() => setMenuOpen(false)}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
