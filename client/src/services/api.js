// services/api.js
// WHY: Instead of using plain axios everywhere, we create a configured instance.
// This means we only set baseURL and auth headers once — DRY principle.
// The interceptor automatically attaches the JWT token to every request.
import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "https://ai-cyber-trust-shieldd.onrender.com",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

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