import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import FamilyTreeCanvas from './components/tree/FamilyTreeCanvas.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function App() {
  const appContent = (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Authentication Pages */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Interactive Guest Demo Mode (Varma Dynasty Benchmark) */}
          <Route
            path="/demo"
            element={
              <main className="w-full h-screen overflow-hidden">
                <FamilyTreeCanvas isDemoMode={true} />
              </main>
            }
          />

          {/* Protected Family Tree Application (MongoDB Live Persistence) */}
          <Route
            path="/tree"
            element={
              <ProtectedRoute>
                <main className="w-full h-screen overflow-hidden">
                  <FamilyTreeCanvas isDemoMode={false} />
                </main>
              </ProtectedRoute>
            }
          />

          {/* Alias /app to /tree */}
          <Route path="/app" element={<Navigate to="/tree" replace />} />

          {/* Catch-all redirect to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);

  if (GOOGLE_CLIENT_ID) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        {appContent}
      </GoogleOAuthProvider>
    );
  }

  return appContent;
}
