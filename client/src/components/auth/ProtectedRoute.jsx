import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="flex items-center gap-2.5 animate-pulse select-none">
          <span className="text-3xl">🌳</span>
          <span className="font-bold text-3xl text-slate-900 dark:text-white tracking-tight">F@milyTree</span>
        </div>
        <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
          Verifying session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}