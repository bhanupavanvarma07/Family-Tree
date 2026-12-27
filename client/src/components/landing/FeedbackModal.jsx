import React, { useState, useEffect } from 'react';
import { X, Star, Send, MessageSquareHeart, CheckCircle2, AlertCircle } from 'lucide-react';
import { feedbackAPI } from '../../services/api.js';

export default function FeedbackModal({
  isOpen,
  onClose,
  defaultName = '',
  defaultCategory = 'testimonial',
  onSubmitted,
}) {
  const [name, setName] = useState(defaultName);
  const [location, setLocation] = useState('');
  const [badge, setBadge] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [allowPublicDisplay, setAllowPublicDisplay] = useState(defaultCategory === 'testimonial');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName((prev) => prev || defaultName || '');
      setCategory(defaultCategory || 'testimonial');
      setAllowPublicDisplay(defaultCategory === 'testimonial');
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen, defaultName, defaultCategory]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write at least 10 characters so we can understand your story or feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await feedbackAPI.submitFeedback({
        name: name.trim(),
        location: location.trim(),
        badge: badge.trim(),
        category,
        rating,
        message: message.trim(),
        allowPublicDisplay: category === 'testimonial' ? allowPublicDisplay : false,
      });

      setSuccessMsg(res.message || 'Thank you! Your feedback has been saved.');
      if (res.feedback && onSubmitted) {
        onSubmitted(res.feedback);
      }
      setMessage('');
      setBadge('');
    } catch (err) {
      setError(err?.message || 'Could not submit feedback right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share Family Story or Send Feedback"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 max-h-[90vh] flex flex-col"
      >
        <div className="p-6 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="absolute top-4 right-4 p-1.5 rounded-full bg-black/15 hover:bg-black/25 text-slate-950 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/30 flex items-center justify-center">
              <MessageSquareHeart className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">Share Feedback &amp; Family Stories</h3>
              <p className="text-xs text-slate-900/80 font-medium">
                Tell us how your family uses F@milyTree or request a feature.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 text-xs space-y-4">
          {successMsg ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Thank You!</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
                {successMsg}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Category Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'testimonial', label: 'Family Story' },
                  { id: 'feature', label: 'Feature Idea' },
                  { id: 'bug', label: 'Report Issue' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setCategory(opt.id);
                      setAllowPublicDisplay(opt.id === 'testimonial');
                    }}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all cursor-pointer ${
                      category === opt.id
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* 5-Star Rating */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Experience Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rajesh & Padma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    City / Region (Optional)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Hyderabad, India"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {category === 'testimonial' && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Family Milestone Highlight (Optional)
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. United 4 Generations Across 3 Countries"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {category === 'testimonial' ? 'Your Family Story *' : 'Feedback Details *'}
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    category === 'testimonial'
                      ? 'How did F@milyTree help your family preserve heritage or reunite relatives?'
                      : 'Describe your idea or issue cleanly...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {category === 'testimonial' && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowPublicDisplay}
                    onChange={(e) => setAllowPublicDisplay(e.target.checked)}
                    className="mt-0.5 rounded accent-amber-500"
                  />
                  <span className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                    Allow displaying my first name, city, and story on the public F@milyTree testimonials showcase.
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
