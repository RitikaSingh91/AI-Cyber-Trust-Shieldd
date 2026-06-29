// services/api.js
// WHY: Instead of using plain axios everywhere, we create a configured instance.
// This means we only set baseURL and auth headers once — DRY principle.
// The interceptor automatically attaches the JWT token to every request.

import axios from "axios";

const api = axios.create({
  baseURL: "", // Uses the proxy in package.json → http://localhost:5000
});

// Request interceptor: runs before every API call
// Reads token from localStorage and adds it to Authorization header
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: runs after every API response
// If server returns 401 (unauthorized), auto-logout
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
