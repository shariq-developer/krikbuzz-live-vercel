
import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await API.get("/auth/me");
        setUser(response.data.user);
      } catch (error) {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Login
  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email,
      password,
    });

    localStorage.setItem("token", response.data.token);
    setUser(response.data.user);

    return response.data.user;
  };

  // Signup
  const signup = async (name, email, password) => {
    const response = await API.post("/auth/signup", {
      name,
      email,
      password,
    });

    localStorage.setItem("token", response.data.token);
    setUser(response.data.user);

    return response.data.user;
  };

  // Update profile
  const updateProfile = async (name, email) => {
    const response = await API.put("/auth/profile", {
      name,
      email,
    });

    setUser(response.data.user);

    return response.data.user;
  };

  // Change password
 const changePassword = async (currentPassword, newPassword) => {
    const response = await API.put("/auth/change-password", {
      currentPassword,
      newPassword,
    });

    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
    }

    return response.data;
  };

  // Logout - release server session and clear local login
  const logout = async () => {
    try {
      await API.post("/auth/logout");
    } catch (error) {
      console.error(
        "Server logout failed:",
        error.response?.data?.message || error.message
      );
    } finally {
      localStorage.removeItem("token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
