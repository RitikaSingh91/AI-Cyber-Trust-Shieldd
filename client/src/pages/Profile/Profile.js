import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Profile.css";

const Profile = ({ addToast }) => {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpdateProfile = async () => {
    setLoading(true);
    try {
      const res = await api.put("/api/auth/update-profile", { name, email });
      login(res.data.user, localStorage.getItem("token"));
      addToast("Profile updated successfully", "success");
    } catch (err) {
      addToast(err.response?.data?.error || "Update failed", "error");
    } finally { setLoading(false); }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) return addToast("Fill in both password fields", "warning");
    setLoading(true);
    try {
      await api.put("/api/auth/change-password", { currentPassword, newPassword });
      addToast("Password changed successfully", "success");
      setCurrentPassword(""); setNewPassword("");
    } catch (err) {
      addToast(err.response?.data?.error || "Password change failed", "error");
    } finally { setLoading(false); }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Are you sure? This will permanently delete your account and all scan history.")) return;
    try {
      await api.delete("/api/auth/delete-account");
      logout();
      navigate("/");
      addToast("Account deleted", "info");
    } catch { addToast("Failed to delete account", "error"); }
  };

  return (
    <div className="profile-page">
      <h1>👤 My Profile</h1>

      <div className="profile-section">
        <h2>Account Details</h2>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="save-btn" onClick={handleUpdateProfile} disabled={loading}>
          {loading ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="profile-section">
        <h2>Change Password</h2>
        <input type="password" placeholder="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        <input type="password" placeholder="New Password (min 6 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <button className="save-btn" onClick={handleChangePassword} disabled={loading}>
          Update Password
        </button>
      </div>

      <div className="profile-section danger-zone">
        <h2>⚠️ Danger Zone</h2>
        <p>Once you delete your account, all your scan history will be permanently lost.</p>
        <button className="delete-btn" onClick={handleDeleteAccount}>Delete My Account</button>
      </div>
    </div>
  );
};

export default Profile;
