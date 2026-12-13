import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, setAccessToken, onSessionExpired } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSessionState = useCallback(() => {
    try {
      localStorage.removeItem('token');
    } catch {}
    setAccessToken(null);
    setUser(null);
  }, []);

  // Register single-flight refresh failure callback
  useEffect(() => {
    onSessionExpired(() => {
      clearSessionState();
    });
    return () => onSessionExpired(null);
  }, [clearSessionState]);

  // Restore session silently on boot using HTTP-only refresh cookie
  useEffect(() => {
    let active = true;

    async function initAuth() {
      // Remove legacy localStorage tokens from older client versions
      try {
        localStorage.removeItem('token');
      } catch {}

      try {
        const refreshed = await authAPI.refreshSession();
        if (!active) return;

        if (refreshed?.accessToken) {
          if (refreshed.user) {
            setUser(refreshed.user);
          } else {
            const meRes = await authAPI.getMe();
            if (active && meRes?.success && meRes.user) {
              setUser(meRes.user);
            } else if (active) {
              clearSessionState();
            }
          }
        }
      } catch (err) {
        if (active) clearSessionState();
      } finally {
        if (active) setLoading(false);
      }
    }

    initAuth();
    return () => {
      active = false;
    };
  }, [clearSessionState]);

  const handleLogin = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    if (res.success && res.accessToken) {
      setAccessToken(res.accessToken);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Login failed');
  }, []);

  const handleRegister = useCallback(async (name, email, password) => {
    const res = await authAPI.register({ name, email, password });
    if (res.success && res.accessToken) {
      setAccessToken(res.accessToken);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Registration failed');
  }, []);

  const handleGoogleLogin = useCallback(async (credential) => {
    const res = await authAPI.googleAuth(credential);
    if (res.success && res.accessToken) {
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
      // Ignore network/expired logout errors; always clear local state
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const setAuthenticatedSession = useCallback((nextUser, nextToken) => {
    if (nextToken) setAccessToken(nextToken);
    if (nextUser) setUser(nextUser);
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login: handleLogin,
    register: handleRegister,
    googleLogin: handleGoogleLogin,
    logout: handleLogout,
    setAuthenticatedSession,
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
