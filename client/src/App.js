// App.js — root component, sets up routing and global providers
// WHY react-router-dom: Gives us client-side navigation — pages change without
// full page reload. <Routes> matches the URL to a component.
// <Navigate> redirects users who aren't logged in away from protected pages.

import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useToast } from "./hooks/useToast";
import Navbar from "./components/Navbar/Navbar";
import Toast from "./components/Toast/Toast";
import Home from "./pages/Home/Home";
import Dashboard from "./pages/Dashboard/Dashboard";
import History from "./pages/History/History";
import Profile from "./pages/Profile/Profile";
import Auth from "./pages/Auth/Auth";
import "./App.css";

// ProtectedRoute: if not logged in, redirect to /login
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
};

function AppRoutes() {
  const { toasts, addToast, removeToast } = useToast();

  return (
    <>
      <Navbar />
      <Toast toasts={toasts} removeToast={removeToast} />
      <Routes>
        <Route path="/" element={<Home addToast={addToast} />} />
        <Route path="/login" element={<Auth mode="login" addToast={addToast} />} />
        <Route path="/register" element={<Auth mode="register" addToast={addToast} />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard addToast={addToast} /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History addToast={addToast} /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile addToast={addToast} /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
