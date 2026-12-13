import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authAPI } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { AnimatedThemeToggler } from '../components/ui/animated-theme-toggler.jsx';
import GradientASCII from '../components/ui/GradientASCII.jsx';
import { usePageSeo } from '../utils/usePageSeo.js';

export default function ResetPasswordPage() {
  usePageSeo({
    title: 'Reset Password — F@milyTree',
    robots: 'noindex, nofollow',
  });
  const { token } = useParams();
  const navigate = useNavigate();
  const { setAuthenticatedSession } = useAuth();
  const { isDark } = useTheme();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authAPI.resetPassword(token, password);
      if (res.accessToken && res.user) {
        setAuthenticatedSession(res.user, res.accessToken);
      }
      setSuccess(true);
      setTimeout(() => {
        navigate('/tree', { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || 'Reset link is invalid or expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-slate-50 dark:bg-[#07090e] text-slate-900 dark:text-white relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif] transition-colors duration-500">
      <div className="fixed top-5 right-5 z-50">
        <AnimatedThemeToggler />
      </div>

      <div className="absolute inset-0 pointer-events-auto">
        <GradientASCII
          colors={
            isDark
              ? ['#312e81', '#4f46e5', '#06b6d4', '#10b981', '#f59e0b']
              : ['#c7d2fe', '#818cf8', '#38bdf8', '#34d399', '#fde68a']
          }
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={16}
          density={0.82}
          glyphOpacity={isDark ? 0.78 : 0.6}
          glow={isDark ? 0.28 : 0.16}
          flicker={0.15}
          softness={0.65}
          scale={1.05}
          speed={0.8}
          gradientOpacity={isDark ? 0.85 : 0.45}
          mouseInteraction={true}
          scrambleRadius={0.14}
          clickEffect="wave"
          lightMode={!isDark}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5 select-none">
            <span className="text-3xl">🌳</span>
            <span className="font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
              F@milyTree
            </span>
          </Link>
        </div>

        <div className="liquid-glass-card rounded-3xl p-7 sm:p-8 relative">
          <div className="mb-6 text-center">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Set a New Password
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Create a strong password to regain access to your family tree.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="py-6 text-center space-y-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-10 h-10 mx-auto" />
              <p className="font-bold text-sm">Password updated! Redirecting to your tree...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters (letters & numbers)"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white outline-none font-medium text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white outline-none font-medium text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-teal-500 hover:from-indigo-500 hover:to-teal-400 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Resetting...' : 'Reset Password'}</span>
                {!isSubmitting && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-slate-300/60 dark:border-white/10 text-center text-xs">
            <Link to="/login" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
              &larr; Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
