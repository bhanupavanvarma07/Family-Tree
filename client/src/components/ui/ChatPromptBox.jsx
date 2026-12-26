import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Smile,
  Image as ImageIcon,
  Calendar,
  BarChart2,
  SendHorizontal,
  Mic,
  Trash2,
  Square,
  Lock,
} from 'lucide-react';
import { KineticRingSpinner, WaveBarSpinner } from './MicroInteractions.jsx';

/**
 * 21st.dev @jahed/ai-prompt-box-inspired floating capsule composer
 * tailored for F@milyTree Messenger (text, @mentions, photos, events, polls, and voice notes).
 */
export default function ChatPromptBox({
  draft,
  onDraftChange,
  onSendText,
  sending = false,
  composerLocked = false,
  isRecording = false,
  recordingSec = 0,
  formatDuration,
  onStartRecording,
  onFinishRecording,
  onPickPhotoClick,
  showEmojiComposer = false,
  onToggleEmoji,
  showEventPicker = false,
  onToggleEventPicker,
  onOpenPollModal,
  placeholder = 'Message family (@ to tag)...',
}) {
  const textareaRef = useRef(null);

  // Auto-grow textarea cleanly like modern AI / messenger prompt boxes
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  if (composerLocked) {
    return (
      <div className="px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-slate-100/95 dark:bg-[#202c33] border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2 shrink-0">
        <Lock className="w-3.5 h-3.5 text-amber-500" />
        <span>Only Family Owners &amp; Editors can send messages right now.</span>
      </div>
    );
  }

  return (
    <div className="px-2.5 sm:px-3.5 py-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-slate-100/90 dark:bg-[#162127]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 shrink-0">
      <form
        onSubmit={onSendText}
        className={`relative rounded-[24px] transition-all duration-200 border shadow-sm ${
          isRecording
            ? 'bg-rose-50/90 dark:bg-[#281b22] border-rose-300 dark:border-rose-700/80 shadow-rose-500/10'
            : 'bg-white dark:bg-[#202c33] border-slate-200/90 dark:border-slate-700/80 focus-within:border-emerald-500/70 dark:focus-within:border-emerald-400/60 focus-within:shadow-md focus-within:shadow-emerald-500/10'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isRecording ? (
            <motion.div
              key="voice-recorder"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex items-center gap-2.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
                </span>
                <WaveBarSpinner colorClass="bg-rose-500 dark:bg-rose-400" size="sm" />
                <span className="tabular-nums">Recording {formatDuration(recordingSec)}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onFinishRecording(false)}
                  aria-label="Cancel voice recording"
                  className="p-2 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 border border-slate-200 dark:border-slate-700 transition-all active:scale-90 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onFinishRecording(true)}
                  aria-label="Send voice note"
                  className="px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Send Voice</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="text-composer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="px-3.5 pt-2.5 pb-2 space-y-1.5"
            >
              {/* Expandable Prompt Textarea */}
              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSendText();
                  }
                }}
                placeholder={placeholder}
                className="w-full max-h-32 min-h-[24px] px-1 py-0.5 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 outline-none resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed"
              />

              {/* Bottom Utility Bar + Morphing Send / Voice CTA */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onToggleEmoji}
                    aria-label="Emoji picker"
                    title="Insert emoji"
                    className={`p-1.5 rounded-full transition-all active:scale-90 cursor-pointer ${
                      showEmojiComposer
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={sending}
                    onClick={onPickPhotoClick}
                    aria-label="Attach photo"
                    title="Share photo"
                    className="p-1.5 rounded-full text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-all active:scale-90 cursor-pointer disabled:opacity-50"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>

                  <div className="h-3.5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

                  <button
                    type="button"
                    onClick={onToggleEventPicker}
                    aria-label="Share family update or event"
                    title="Roll announcement or upcoming family date"
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                      showEventPicker
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/60'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Event</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPollModal}
                    aria-label="Create family poll"
                    title="Create a poll or event RSVP"
                    className="px-2 py-1 rounded-full text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/70 flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Poll</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {draft.trim() ? (
                    <span className="hidden sm:inline text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      ↵ Send
                    </span>
                  ) : (
                    <span className="hidden sm:inline text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      @ Tag
                    </span>
                  )}

                  {draft.trim() ? (
                    <motion.button
                      key="send-btn"
                      type="submit"
                      disabled={sending}
                      aria-label="Send message"
                      whileTap={{ scale: 0.9 }}
                      initial={{ scale: 0.85, opacity: 0.7 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                      className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25 flex items-center justify-center cursor-pointer disabled:opacity-60"
                    >
                      {sending ? (
                        <KineticRingSpinner size={16} colorClass="text-white" />
                      ) : (
                        <SendHorizontal className="w-4 h-4" />
                      )}
                    </motion.button>
                  ) : (
                    <motion.button
                      key="mic-btn"
                      type="button"
                      disabled={sending}
                      onClick={onStartRecording}
                      aria-label="Record voice message"
                      whileTap={{ scale: 0.9 }}
                      initial={{ scale: 0.85, opacity: 0.7 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                      className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25 flex items-center justify-center cursor-pointer disabled:opacity-60"
                    >
                      <Mic className="w-4 h-4" />
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
}
