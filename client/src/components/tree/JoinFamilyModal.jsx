import React, { useState, useEffect } from 'react';
import { X, KeyRound, ArrowRight, Sparkles, Check, AlertCircle } from 'lucide-react';

export default function JoinFamilyModal({
  isOpen,
  onClose,
  onJoinFamily,
  initialCode = '',
}) {
  const [familyCode, setFamilyCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCode) {
      setFamilyCode(initialCode.toUpperCase());
    }
  }, [initialCode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = familyCode.trim().toUpperCase();
    if (!clean) {
      setError('Please enter a Family ID or Code.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      await onJoinFamily(clean);
      setFamilyCode('');
      onClose();
    } catch (err) {
      console.error('Failed to join family tree:', err);
      setError(err.message || 'Family ID not found. Please verify with your family member.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">Shared Heritage</span>
              <h3 className="text-base font-bold text-white">Join Existing Family Tree</h3>
            </div>
          </div>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Enter the unique Family ID given to you by a relative to instantly access and collaborate on your shared family tree.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs bg-white dark:bg-slate-900">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <p className="text-xs leading-tight">{error}</p>
            </div>
          )}

          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Family ID / Access Code *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                autoFocus
                value={familyCode}
                onChange={(e) => {
                  setError('');
                  setFamilyCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''));
                }}
                placeholder="e.g. SURYA-4829 or custom ID"
                maxLength={24}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-mono text-sm tracking-wider uppercase text-slate-900 dark:text-slate-100 font-bold bg-slate-50/50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              💡 Case-insensitive. Example: <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">SURYA-4829</span>
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100/80 dark:border-indigo-900/50 text-slate-600 dark:text-slate-300 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-indigo-900 dark:text-indigo-300">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>What happens when you join?</span>
            </div>
            <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
              <li>This tree will appear in your top tree switcher menu.</li>
              <li>You can view ancestors, add your children/spouse, and claim your own profile.</li>
              <li>All updates synchronize automatically with other family members.</li>
            </ul>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !familyCode.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold flex items-center gap-2 shadow-md shadow-indigo-500/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <span>Connecting...</span>
              ) : (
                <>
                  <span>Access Tree</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
