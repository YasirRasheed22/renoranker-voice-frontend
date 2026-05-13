// src/context/AuthContext.tsx
// @ts-nocheck

import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";



const AuthContext = createContext<any>(null);

export const AuthProvider = ({ children }: any) => {
  
  const [user, setUser] = useState(() => {
    const u = localStorage.getItem("user");
    return u ? JSON.parse(u) : null;
  });

  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [isLoading, setIsLoading] = useState(true);
  const fetchUser = async () => {
    const savedToken = localStorage.getItem("token");
    if (!savedToken) {
      setIsLoading(false);
      return;
    }

    try {
      setToken(savedToken);
      const res = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${savedToken}` },
      });
      if (res.data?.user) {
        const normalizedUser = {
          ...res.data.user,
          role: res.data.user.role?.toUpperCase(),
        };
        setUser(normalizedUser);
        localStorage.setItem("user", JSON.stringify(normalizedUser));

      }
    } catch (err) {
      console.error("Failed to fetch user:", err);
      // Invalid token? Clear everything
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // On mount: restore session
  useEffect(() => {
    fetchUser();
  }, []);
  const refetchUser = async () => {
    setIsLoading(true);
    await fetchUser(); // fetchUser already calls setIsLoading(false) in its finally block
  };
  const login = async (email: string, password: string) => {
    try {
      const res = await api.post("/auth/login", { email, password });

      if (res.data?.token) {
        setToken(res.data.token);
        setUser(res.data.user);
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        // window.location.href = "/dashboard";
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const logout = (navigate) => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate("/login", { replace: true });
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refetchUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
