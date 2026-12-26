import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import { HeritageOrbitalLoader } from './components/ui/MicroInteractions.jsx';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const AcceptInvitePage = lazy(() => import('./pages/AcceptInvitePage.jsx'));
const FamilyTreeCanvas = lazy(() => import('./components/tree/FamilyTreeCanvas.jsx'));

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function PageFallback() {
  return (
    <HeritageOrbitalLoader
      label="F@milyTree"
      sublabel="Preparing your heritage workspace..."
    />
  );
}

export default function App() {
  const appContent = (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Landing Page */}
              <Route path="/" element={<LandingPage />} />

              {/* Authentication Pages */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* Accept Family Invitation Link */}
              <Route path="/invite/:token" element={<AcceptInvitePage />} />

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
          </Suspense>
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
