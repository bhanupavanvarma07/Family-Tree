import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { AnimatedThemeToggler } from '../components/ui/animated-theme-toggler.jsx';
import GradientASCII from '../components/ui/GradientASCII.jsx';
import { usePageSeo } from '../utils/usePageSeo.js';

export default function SignupPage() {
  usePageSeo({
    title: 'Create Account — F@milyTree',
    description: 'Create a free F@milyTree account to preserve your interactive family tree.',
    robots: 'noindex, nofollow',
  });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, googleLogin } = useAuth();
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

    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) {
      setError('Password must be at least 8 characters long and contain both letters and numbers.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name, email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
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
              ? ['#0f766e', '#06b6d4', '#6366f1', '#a855f7', '#f59e0b']
              : ['#ccfbf1', '#a5f3fc', '#c7d2fe', '#e9d5ff', '#fef08a']
          }
          shape="rise"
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

        {/* Liquid Glass Signup Card */}
        <div className="liquid-glass-card rounded-3xl p-7 sm:p-8 relative">
          <div className="mb-6 text-center">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {joinParam ? `Join Family ${joinParam.toUpperCase()}` : 'Create your account'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {joinParam
                ? '10-second free signup — you will enter your shared tree immediately'
                : 'Your personal family tree is ready the moment you sign up'}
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
                  text="signup_with"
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
                <span>Google Sign-Up (Set Client ID to enable)</span>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-300/60 dark:border-white/10" />
            </div>
            <span className="relative px-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md rounded-full text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Or with email
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anand Sharma"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl liquid-glass-input text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none font-medium text-xs"
                />
              </div>
            </div>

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
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters (letters & numbers)"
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
              className="w-full mt-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500 via-teal-600 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-teal-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Creating account...' : 'Create Free Account'}</span>
              {!isSubmitting && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </form>

          {/* Footer links */}
          <div className="mt-6 pt-5 border-t border-slate-300/60 dark:border-white/10 text-center text-xs text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to={joinParam ? `/login?join=${encodeURIComponent(joinParam)}` : '/login'}
              state={location.state}
              className="font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 dark:hover:text-teal-300 underline ml-1"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Demo Link */}
        <div className="text-center mt-5">
          <Link
            to="/demo"
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 transition-colors px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/5 backdrop-blur-md border border-white/40 dark:border-white/10"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>Try interactive demo without signing in &rarr;</span>
          </Link>
        </div>
      </div>
    </div>
  );
}