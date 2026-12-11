import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const AcceptInvitePage = lazy(() => import('./pages/AcceptInvitePage.jsx'));
const FamilyTreeCanvas = lazy(() => import('./components/tree/FamilyTreeCanvas.jsx'));

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function PageFallback() {
  return (
    <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="flex items-center gap-2.5 animate-pulse select-none">
        <span className="text-3xl">🌳</span>
        <span className="font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
          F@milyTree
        </span>
      </div>
      <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
        Loading workspace...
      </p>
    </div>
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
