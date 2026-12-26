import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Paperclip,
  Square,
  X,
  Mic,
  AtSign,
  Calendar,
  BarChart2,
  Smile,
  Trash2,
  Send,
} from 'lucide-react';
import { cn } from '../../utils/utils.js';
import { KineticRingSpinner, WaveBarSpinner } from './MicroInteractions.jsx';

/**
 * Custom animated VoiceRecorder visualizer (matching @jahed/ai-prompt-box's VoiceRecorder section).
 */
function VoiceRecorder({
  isRecording,
  recordingSec = 0,
  formatDuration,
  onCancel,
  onConfirm,
}) {
  if (!isRecording) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      className="flex flex-col items-center justify-center w-full py-2.5 px-2"
    >
      <div className="w-full flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-80" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
          </span>
          <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            {formatDuration ? formatDuration(recordingSec) : `${recordingSec}s`}
          </span>
          <WaveBarSpinner size="sm" colorClass="bg-rose-500 dark:bg-rose-400" />
        </div>

        {/* Dynamic live audio bars across middle */}
        <div className="hidden sm:flex flex-1 h-7 items-center justify-center gap-0.5 px-3 overflow-hidden">
          {Array.from({ length: 24 }).map((_, i) => (
            <motion.div
              key={i}
              className="w-0.5 rounded-full bg-rose-500/60 dark:bg-rose-400/60"
              animate={{
                height: [`${22 + ((i * 19) % 45)}%`, `${55 + ((i * 31) % 45)}%`, `${20 + ((i * 13) % 35)}%`],
              }}
              transition={{
                duration: 0.55 + (i % 5) * 0.12,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Discard voice note"
            className="p-2 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-all active:scale-90 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onConfirm}
            aria-label="Send voice note"
            className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Voice</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Animated CustomDivider matching @jahed/ai-prompt-box pill toolbar rhythm.
 */
function CustomDivider() {
  return (
    <div className="relative h-5 w-[1px] mx-0.5 rounded-full bg-gradient-to-b from-transparent via-slate-300 dark:via-white/20 to-transparent" />
  );
}

/**
 * Tooltip Pill helper (lightweight animated label, no external Radix portal issues inside drawers).
 */
function HoverLabelButton({
  tooltip,
  active = false,
  activeClasses = '',
  inactiveClasses = '',
  onClick,
  disabled = false,
  ariaLabel,
  children,
}) {
  return (
    <button
      type="button"
      title={tooltip}
      aria-label={ariaLabel || tooltip}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'relative rounded-full transition-all duration-200 flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold cursor-pointer select-none active:scale-95 disabled:opacity-45',
        active ? activeClasses : inactiveClasses
      )}
    >
      {children}
    </button>
  );
}

/**
 * 21st.dev @jahed/ai-prompt-box (PromptInputBox):
 * Full-featured animated capsule prompt input with drag-drop/paste image staging,
 * lightbox preview, expanding Framer Motion action pills, live voice recorder waveform,
 * and morphing send / mic CTA.
 */
export const PromptInputBox = React.forwardRef(function PromptInputBox(
  {
    value = '',
    onChange,
    onSend,
    isLoading = false,
    placeholder = 'Message family (@ to tag, or drop a photo)...',
    className = '',
    // Family chat extensions
    composerLocked = false,
    isRecording = false,
    recordingSec = 0,
    formatDuration,
    onStartRecording,
    onFinishRecording,
    showEmojiComposer = false,
    onToggleEmoji,
    showEventPicker = false,
    onToggleEventPicker,
    onOpenPollModal,
    onQuickMention,
  },
  ref
) {
  const [stagedFiles, setStagedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const internalTextareaRef = useRef(null);
  const uploadInputRef = useRef(null);

  // Sync forwarded ref if provided
  useEffect(() => {
    if (!ref) return;
    if (typeof ref === 'function') ref(internalTextareaRef.current);
    else ref.current = internalTextareaRef.current;
  }, [ref]);

  // Auto-grow textarea between 40px and 160px
  useEffect(() => {
    const el = internalTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const stageImageFile = useCallback((file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      setStagedFiles([file]);
      setFilePreviews({ [file.name]: dataUrl });
    };
    reader.readAsDataURL(file);
  }, []);

  const clearStagedFile = useCallback((index) => {
    setStagedFiles((prev) => {
      const removed = prev[index];
      if (removed) {
        setFilePreviews((fp) => {
          const next = { ...fp };
          delete next[removed.name];
          return next;
        });
      }
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          stageImageFile(file);
          break;
        }
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer?.files || []);
    const img = files.find((f) => f.type.startsWith('image/'));
    if (img) stageImageFile(img);
  };

  const hasContent = Boolean(value.trim()) || stagedFiles.length > 0;

  const triggerSubmit = () => {
    if (isLoading || (!value.trim() && stagedFiles.length === 0)) return;
    const filesToSend = [...stagedFiles];
    onSend?.(value, filesToSend);
    setStagedFiles([]);
    setFilePreviews({});
  };

  if (composerLocked) {
    return (
      <div className="px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-slate-100/95 dark:bg-[#1F2023] border-t border-slate-200 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2 shrink-0">
        <span>Only Family Owners &amp; Editors can send messages right now.</span>
      </div>
    );
  }

  return (
    <div className="px-2.5 sm:px-3.5 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-slate-100 via-slate-100/95 to-transparent dark:from-[#0b141a] dark:via-[#0b141a]/95 dark:to-transparent shrink-0">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative rounded-3xl border p-2 transition-all duration-300 shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)]',
          'bg-white/95 dark:bg-[#1F2023] backdrop-blur-xl',
          isDragging
            ? 'border-emerald-500 ring-2 ring-emerald-500/30 scale-[1.005]'
            : isRecording
              ? 'border-rose-400/80 dark:border-rose-500/60 ring-2 ring-rose-500/15'
              : 'border-slate-200/90 dark:border-[#3A3B40] focus-within:border-emerald-500/70 dark:focus-within:border-emerald-400/60 focus-within:ring-2 focus-within:ring-emerald-500/15',
          className
        )}
      >
        {/* Drag Overlay */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 rounded-3xl bg-emerald-500/10 backdrop-blur-[2px] border-2 border-dashed border-emerald-500 flex items-center justify-center pointer-events-none"
            >
              <span className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-lg">
                Drop photo to attach memory 📸
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Staged Photo Preview Strip */}
        <AnimatePresence>
          {stagedFiles.length > 0 && !isRecording && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2 px-1.5 pb-2 pt-0.5"
            >
              {stagedFiles.map((file, idx) => (
                <motion.div
                  key={`${file.name}-${idx}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  className="relative group"
                >
                  {filePreviews[file.name] && (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(filePreviews[file.name])}
                      className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-white/15 shadow-sm block cursor-pointer hover:brightness-95 transition"
                    >
                      <img
                        src={filePreviews[file.name]}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => clearStagedFile(idx)}
                    aria-label="Remove attached photo"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900/90 text-white flex items-center justify-center shadow hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Textarea OR Voice Recorder */}
        <AnimatePresence mode="wait" initial={false}>
          {isRecording ? (
            <VoiceRecorder
              key="voice-rec"
              isRecording={isRecording}
              recordingSec={recordingSec}
              formatDuration={formatDuration}
              onCancel={() => onFinishRecording?.(false)}
              onConfirm={() => onFinishRecording?.(true)}
            />
          ) : (
            <motion.div
              key="prompt-body"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <textarea
                ref={internalTextareaRef}
                rows={1}
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    triggerSubmit();
                  }
                }}
                disabled={isLoading}
                placeholder={placeholder}
                className="flex w-full rounded-md border-none bg-transparent px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-gray-100 placeholder:text-slate-400 dark:placeholder:text-gray-400 focus-visible:outline-none disabled:opacity-50 min-h-[40px] max-h-[160px] resize-none leading-relaxed"
              />

              {/* Bottom Controls Row (@jahed/ai-prompt-box pill layout) */}
              <div className="flex items-center justify-between gap-2 pt-1 px-1">
                <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
                  <input
                    ref={uploadInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) stageImageFile(f);
                    }}
                    className="hidden"
                  />

                  <HoverLabelButton
                    tooltip="Attach photo memory (or drag & drop)"
                    ariaLabel="Attach photo"
                    disabled={isLoading}
                    onClick={() => uploadInputRef.current?.click()}
                    inactiveClasses="text-slate-500 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <Paperclip className="w-4 h-4" />
                  </HoverLabelButton>

                  <HoverLabelButton
                    tooltip="Insert emoji"
                    ariaLabel="Emoji picker"
                    active={showEmojiComposer}
                    onClick={onToggleEmoji}
                    activeClasses="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40"
                    inactiveClasses="text-slate-500 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <Smile className="w-4 h-4" />
                  </HoverLabelButton>

                  <CustomDivider />

                  {/* Expanding Mode Pills like Jahed's Search / Think / Canvas */}
                  {onQuickMention && (
                    <HoverLabelButton
                      tooltip="Tag a family member with @"
                      ariaLabel="Tag relative"
                      onClick={onQuickMention}
                      inactiveClasses="text-slate-600 dark:text-[#9CA3AF] hover:text-sky-600 dark:hover:text-[#1EAEDB] hover:bg-sky-500/10"
                    >
                      <AtSign className="w-3.5 h-3.5 text-sky-500" />
                      <span className="hidden sm:inline">Tag</span>
                    </HoverLabelButton>
                  )}

                  <HoverLabelButton
                    tooltip="Roll announcement or upcoming family milestone"
                    ariaLabel="Share family update or event"
                    active={showEventPicker}
                    onClick={onToggleEventPicker}
                    activeClasses="bg-purple-500/15 border border-purple-500/60 text-purple-600 dark:text-[#8B5CF6]"
                    inactiveClasses="text-slate-600 dark:text-[#9CA3AF] hover:text-purple-600 dark:hover:text-[#8B5CF6] hover:bg-purple-500/10"
                  >
                    <Calendar className="w-3.5 h-3.5 text-purple-500" />
                    <span className="hidden sm:inline">Event</span>
                  </HoverLabelButton>

                  <HoverLabelButton
                    tooltip="Create live family poll or reunion RSVP"
                    ariaLabel="Create family poll"
                    onClick={onOpenPollModal}
                    inactiveClasses="text-slate-600 dark:text-[#9CA3AF] hover:text-[#F97316] hover:bg-orange-500/10"
                  >
                    <BarChart2 className="w-3.5 h-3.5 text-[#F97316]" />
                    <span className="hidden sm:inline">Poll</span>
                  </HoverLabelButton>
                </div>

                {/* Morphing Submit / Stop / Voice Action Button */}
                <motion.button
                  type="button"
                  disabled={isLoading && !hasContent}
                  onClick={() => {
                    if (isLoading) return;
                    if (hasContent) triggerSubmit();
                    else onStartRecording?.();
                  }}
                  aria-label={
                    isLoading
                      ? 'Sending message'
                      : hasContent
                        ? 'Send message'
                        : 'Record voice message'
                  }
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.06 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                  className={cn(
                    'h-8 w-8 rounded-full flex items-center justify-center transition-colors shadow-sm cursor-pointer shrink-0',
                    isLoading
                      ? 'bg-emerald-600 text-white'
                      : hasContent
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-white dark:text-[#1F2023] dark:hover:bg-white/90'
                        : 'bg-slate-100 dark:bg-white/10 hover:bg-emerald-600 hover:text-white text-slate-600 dark:text-gray-300'
                  )}
                >
                  {isLoading ? (
                    <KineticRingSpinner size={15} colorClass="text-white" />
                  ) : hasContent ? (
                    <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Staged Image Preview Lightbox Dialog */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl w-full bg-[#1F2023] rounded-2xl p-2 border border-white/15 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={selectedImage}
                alt="Staged photo preview"
                className="w-full max-h-[75vh] object-contain rounded-xl"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default PromptInputBox;
