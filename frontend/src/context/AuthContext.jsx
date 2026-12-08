import { createContext, useState, useEffect } from "react";
import api from "../api/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user_info");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("access_token"));
  const [loading, setLoading] = useState(true);

  // Sync / verify current user on startup
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const storedToken = localStorage.getItem("access_token");
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/students/me");
        setUser(response.data);
        localStorage.setItem("user_info", JSON.stringify(response.data));
      } catch (err) {
        // If token is invalid or expired, clear auth
        if (err.response?.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user_info");
          setUser(null);
          setToken(null);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, [token]);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    const accessToken = response.data.access_token;
    const userData = response.data.user || null;

    localStorage.setItem("access_token", accessToken);
    setToken(accessToken);

    if (userData) {
      localStorage.setItem("user_info", JSON.stringify(userData));
      setUser(userData);
    } else {
      // Fallback: fetch profile from /students/me
      try {
        const profileRes = await api.get("/students/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        localStorage.setItem("user_info", JSON.stringify(profileRes.data));
        setUser(profileRes.data);
      } catch {
        // ignore fallback error
      }
    }

    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_info");
    setUser(null);
    setToken(null);
  };

  const updateUser = (updatedData) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedData };
      localStorage.setItem("user_info", JSON.stringify(merged));
      return merged;
    });
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token),
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
