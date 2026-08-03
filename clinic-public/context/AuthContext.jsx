'use client';

import { createContext, useContext, useEffect, useState } from "react";
import { getToken, setToken as persistToken } from "../api/client";
import { loginUser, registerUser, fetchMe } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, if a token is already stored, try to restore the session.
  useEffect(() => {
    async function restoreSession() {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { user } = await fetchMe();
        setUser(user);
      } catch {
        persistToken(null);
      } finally {
        setLoading(false);
      }
    }
    restoreSession();
  }, []);

  async function login({ identifier, password }) {
    const { user, token } = await loginUser({ identifier, password });
    persistToken(token);
    setUser(user);
    return user;
  }

  async function register({ name, email, phone, password, role, department, qualification, experience, fee, bio, photo }) {
    const { user, token } = await registerUser({ name, email, phone, password, role, department, qualification, experience, fee, bio, photo });
    persistToken(token);
    setUser(user);
    return user;
  }

  function logout() {
    persistToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
