import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Shield } from 'lucide-react';
import { invitationAPI } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageSeo } from '../utils/usePageSeo.js';
import { KineticRingSpinner, SpringCheck } from '../components/ui/MicroInteractions.jsx';

export default function AcceptInvitePage() {
  usePageSeo({
    title: 'Family Tree Invitation — F@milyTree',
    robots: 'noindex, nofollow',
  });
  const { token } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [inviteInfo, setInviteInfo] = useState(null);
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'ready' | 'accepting' | 'accepted' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const res = await invitationAPI.verifyInvitation(token);
        if (!active) return;
        if (res.success && res.invitation) {
          setInviteInfo(res.invitation);
          setStatus('ready');
        } else {
          setErrorMsg('Invitation link is invalid or expired.');
          setStatus('error');
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(err.message || 'Invitation link is invalid or expired.');
        setStatus('error');
      }
    }
    if (token) verify();
    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async () => {
    setStatus('accepting');
    try {
      const res = await invitationAPI.acceptInvitation(token);
      if (res.success) {
        const targetFamilyId = (res.familyId?._id || res.familyId || '').toString();
        try {
          if (targetFamilyId) {
            localStorage.setItem('familytree_active_family_id', targetFamilyId);
          }
        } catch {}
        setStatus('accepted');
        setTimeout(
          () => navigate(targetFamilyId ? `/tree?familyId=${encodeURIComponent(targetFamilyId)}` : '/tree'),
          1000
        );
      } else {
        setErrorMsg(res.message || 'Could not accept invitation.');
        setStatus('error');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not accept invitation.');
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-7 text-center space-y-5 text-slate-900 dark:text-slate-100">
        <Link to="/" className="inline-flex items-center gap-2 select-none">
          <span className="text-2xl">🌳</span>
          <span className="font-bold text-2xl tracking-tight">F@milyTree</span>
        </Link>

        {status === 'verifying' && (
          <div className="py-8 flex flex-col items-center gap-3">
            <KineticRingSpinner size={34} colorClass="text-indigo-600 dark:text-indigo-400" />
            <p className="text-xs text-slate-500 font-medium">Verifying invitation link...</p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Invitation Unavailable</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{errorMsg}</p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold"
            >
              Return Home
            </Link>
          </div>
        )}

        {(status === 'ready' || status === 'accepting') && inviteInfo && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Family Invitation
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {inviteInfo.familyId?.familyName || 'Family Tree'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Invited by <span className="font-semibold text-slate-700 dark:text-slate-200">{inviteInfo.invitedBy?.name || 'a relative'}</span>
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 capitalize">
                  <Shield className="w-3 h-3" /> Role: {inviteInfo.role}
                </span>
              </div>
            </div>

            {!authLoading && !isAuthenticated ? (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Please sign in or create a free account to accept this invitation.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    state={{ from: { pathname: `/invite/${token}` } }}
                    className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    state={{ from: { pathname: `/invite/${token}` } }}
                    className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    Sign Up
                  </Link>
                </div>
              </div>
            ) : (
              <button
                onClick={handleAccept}
                disabled={status === 'accepting'}
                className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60"
              >
                {status === 'accepting' ? (
                  <>
                    <KineticRingSpinner size={16} colorClass="text-white" />
                    <span>Joining Tree...</span>
                  </>
                ) : (
                  <>
                    <span>Accept &amp; Open Family Tree</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {status === 'accepted' && (
          <div className="py-6 space-y-3">
            <SpringCheck size={48} className="text-emerald-500 mx-auto" />
            <h2 className="text-lg font-bold">Welcome to the Family!</h2>
            <p className="text-xs text-slate-500">Redirecting you to the tree canvas...</p>
          </div>
        )}
      </div>
    </div>
  );
}
