import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { authAPI } from '../services/api.js';
import { AnimatedThemeToggler } from '../components/ui/animated-theme-toggler.jsx';
import GradientASCII from '../components/ui/GradientASCII.jsx';
import { usePageSeo } from '../utils/usePageSeo.js';

export default function LoginPage() {
  usePageSeo({
    title: 'Sign In — F@milyTree',
    description: 'Sign in to access your collaborative F@milyTree ancestry canvas.',
    robots: 'noindex, nofollow',
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');
  const [forgotDevUrl, setForgotDevUrl] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);

  const { login, googleLogin } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const fromObj = location.state?.from;
  const joinParam = new URLSearchParams(location.search).get('join');
  const from = fromObj
    ? `${fromObj.pathname || '/tree'}${fromObj.search || ''}${fromObj.hash || ''}`
    : joinParam
      ? `/tree?join=${encodeURIComponent(joinParam.toUpperCase())}`
      : '/tree';
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    try {
      await googleLogin(credentialResponse.credential);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    }
  };

  const handleGoogleError = () => {
    setError('Google authentication was cancelled or failed.');
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setForgotStatus('');
    setForgotDevUrl('');
    setIsSendingReset(true);
    try {
      const res = await authAPI.forgotPassword(forgotEmail || email);
      setForgotStatus(res.message || 'If an account exists, a password reset link has been sent.');
      if (res.resetToken) {
        setForgotDevUrl(`/reset-password/${res.resetToken}`);
      }
    } catch (err) {
      setError(err.message || 'Could not process password reset request.');
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-slate-50 dark:bg-[#07090e] text-slate-900 dark:text-white relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif] transition-colors duration-500">
      {/* Top Floating Theme Toggler */}
      <div className="fixed top-5 right-5 z-50">
        <AnimatedThemeToggler />
      </div>

      {/* Interactive React Bits Gradient ASCII Background */}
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

      {/* Subtle Depth Shadow Vignette */}
      <div className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-slate-950/20 dark:to-black/40 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md">
        {/* Top Brand Logo matching Image 2 */}
        <div className="text-center mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 group cursor-pointer select-none hover:opacity-90 transition-opacity"
          >
            <span className="text-3xl select-none group-hover:scale-105 transition-transform">
              🌳
            </span>
            <span className="font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
              F@milyTree
            </span>
          </Link>
        </div>

        {/* Liquid Glass Login Card */}
        <div className="liquid-glass-card rounded-3xl p-7 sm:p-8 relative">
          <div className="mb-6 text-center">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {joinParam ? `Sign in to join ${joinParam.toUpperCase()}` : 'Welcome back'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Sign in to manage and collaborate on your family tree
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-300 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Google Sign In */}
          <div className="mb-5">
            {googleClientId ? (
              <div className="flex justify-center w-full">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="continue_with"
                  width="100%"
                />
              </div>
            ) : (
              <div
                title="Add VITE_GOOGLE_CLIENT_ID to client/.env to activate Google OAuth"
                className="w-full py-2.5 px-4 rounded-2xl liquid-glass-input text-slate-500 dark:text-slate-400 text-xs flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.2s.7 5.5 1.9 7.9l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.9C3.7 20.6 7.5 23.5 12 23.5z"
                  />
                </svg>
                <span>Google Sign-In (Set Client ID to enable)</span>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-300/60 dark:border-white/10" />
            </div>
            <span className="relative px-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Or with email & password
            </span>
          </div>

          {/* Form */}
          {forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
              <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-800 dark:text-indigo-200">
                Enter your account email and we will generate a 15-minute password reset link.
              </div>

              {forgotStatus && (
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 space-y-2">
                  <p>{forgotStatus}</p>
                  {forgotDevUrl && (
                    <Link
                      to={forgotDevUrl}
                      className="inline-flex items-center gap-1 font-bold underline text-indigo-600 dark:text-indigo-400"
                    >
                      Open Reset Link ➔
                    </Link>
                  )}
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none font-medium text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSendingReset}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-teal-500 hover:from-indigo-500 hover:to-teal-400 text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{isSendingReset ? 'Sending reset link...' : 'Send Reset Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError('');
                  setForgotStatus('');
                }}
                className="w-full py-2 text-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-semibold cursor-pointer"
              >
                &larr; Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none font-medium text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotMode(true);
                      setError('');
                    }}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none font-medium text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-teal-500 hover:from-indigo-500 hover:to-teal-400 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
                {!isSubmitting && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>
          )}

          {/* Quick Demo Test Credential Helper (local dev only) */}
          {!import.meta.env.PROD && (
            <div className="mt-5 p-3 rounded-2xl bg-white/40 dark:bg-white/[0.04] border border-white/60 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-400 text-center backdrop-blur-sm">
              <span>Dev test account: </span>
              <button
                type="button"
                onClick={() => {
                  setEmail('bhanu@example.com');
                  setPassword('password123');
                }}
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-semibold underline ml-1 cursor-pointer"
              >
                Fill test account
              </button>
            </div>
          )}

          {/* Footer links */}
          <div className="mt-6 pt-5 border-t border-slate-300/60 dark:border-white/10 text-center text-xs text-slate-600 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link
              to={joinParam ? `/signup?join=${encodeURIComponent(joinParam)}` : '/signup'}
              state={location.state}
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 underline ml-1"
            >
              Sign up
            </Link>
          </div>
        </div>

        {/* Demo Link */}
        <div className="text-center mt-5">
          <Link
            to="/demo"
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 transition-colors px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/5 backdrop-blur-md border border-white/40 dark:border-white/10"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
            <span>Try interactive demo without signing in &rarr;</span>
          </Link>
        </div>
      </div>
    </div>
  );
}