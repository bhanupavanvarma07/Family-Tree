import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, setAccessToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Initialize and check current user on app boot
  useEffect(() => {
    async function initAuth() {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        setAccessToken(savedToken);
        try {
          const res = await authAPI.getMe();
          if (res.success && res.user) {
            setUser(res.user);
          } else {
            handleLogout();
          }
        } catch (err) {
          console.warn('Session expired or invalid, clearing:', err);
          handleLogout();
        }
      }
      setLoading(false);
    }

    initAuth();
  }, []);

  const handleLogin = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    if (res.success && res.accessToken) {
      localStorage.setItem('token', res.accessToken);
      setToken(res.accessToken);
      setAccessToken(res.accessToken);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Login failed');
  }, []);

  const handleRegister = useCallback(async (name, email, password) => {
    const res = await authAPI.register({ name, email, password });
    if (res.success && res.accessToken) {
      localStorage.setItem('token', res.accessToken);
      setToken(res.accessToken);
      setAccessToken(res.accessToken);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Registration failed');
  }, []);

  const handleGoogleLogin = useCallback(async (credential) => {
    const res = await authAPI.googleAuth(credential);
    if (res.success && res.accessToken) {
      localStorage.setItem('token', res.accessToken);
      setToken(res.accessToken);
      setAccessToken(res.accessToken);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Google sign-in failed');
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch (e) {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('token');
      setToken(null);
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login: handleLogin,
    register: handleRegister,
    googleLogin: handleGoogleLogin,
    logout: handleLogout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}