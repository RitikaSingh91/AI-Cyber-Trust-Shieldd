// context/AuthContext.js
// WHY React Context: Without context, you'd have to pass user data as props
// through every component (prop drilling). Context makes user state globally
// available — any component can access it with useAuth().
//
// INTERVIEW EXPLANATION:
// "I used React Context + useReducer for global auth state management.
//  The token is stored in localStorage and attached to every Axios request
//  via an interceptor, so all protected API calls are automatically authenticated."

import React, { createContext, useContext, useReducer, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext();

// Reducer: handles state transitions based on action type
// This pattern (dispatch actions) makes state changes predictable and debuggable
const authReducer = (state, action) => {
  switch (action.type) {
    case "LOGIN":
      return { ...state, user: action.payload.user, token: action.payload.token, loading: false };
    case "LOGOUT":
      return { ...state, user: null, token: null, loading: false };
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    token: localStorage.getItem("token"), // Persist login across page refresh
    loading: true,
  });

  // On app load: if there's a stored token, verify it with the server
  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("token");
      if (!token) return dispatch({ type: "SET_LOADING", payload: false });
      try {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        const res = await api.get("/api/auth/me");
        dispatch({ type: "LOGIN", payload: { user: res.data.user, token } });
      } catch {
        localStorage.removeItem("token");
        dispatch({ type: "LOGOUT" });
      }
    };
    verifyToken();
  }, []);

  const login = (user, token) => {
    localStorage.setItem("token", token);
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    dispatch({ type: "LOGIN", payload: { user, token } });
  };

  const logout = () => {
    localStorage.removeItem("token");
    delete api.defaults.headers.common["Authorization"];
    dispatch({ type: "LOGOUT" });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {!state.loading && children}
    </AuthContext.Provider>
  );
};

// Custom hook — cleaner than importing useContext everywhere
export const useAuth = () => useContext(AuthContext);
