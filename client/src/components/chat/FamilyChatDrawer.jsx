import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  SendHorizontal,
  Image as ImageIcon,
  Mic,
  Square,
  Trash2,
  Smile,
  Check,
  CheckCheck,
  Reply,
  Pin,
  PinOff,
  Pencil,
  Search,
  ChevronLeft,
  Bell,
  BellOff,
  Play,
  Pause,
  Users,
  MessageCircle,
  Loader2,
  MoreVertical,
} from 'lucide-react';
import { chatAPI, pushAPI, uploadAPI } from '../../services/api.js';
import { connectChatSocket } from '../../services/socket.js';
import { compressAlbumPhoto } from '../../utils/imageUtils.js';
import {
  getWebPushCapabilities,
  getActivePushSubscription,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../../utils/notifications.js';

const QUICK_EMOJIS = ['❤️', '👍', '😂', '🙏', '🎉', '😢', '🔥', '🌳'];
const COMPOSER_EMOJIS = ['😊', '❤️', '🙏', '🎉', '🎂', '💍', '💐', '🌳', '😂', '👍', '🏡', '✨'];

function formatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatDayLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - target) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatLastSeen(lastSeenAt) {
  if (!lastSeenAt) return 'offline';
  const d = new Date(lastSeenAt);
  if (Number.isNaN(d.getTime())) return 'offline';
  const day = formatDayLabel(lastSeenAt);
  const time = formatTime(lastSeenAt);
  return `last seen ${day === 'Today' ? 'today' : day === 'Yesterday' ? 'yesterday' : `on ${day}`} at ${time}`;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function VoiceNotePlayer({ src, durationSec = 0, isOwn }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(durationSec || 0);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[190px] sm:min-w-[220px] py-0.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.target.duration) && e.target.duration > 0) {
            setDuration(e.target.duration);
          }
        }}
        onTimeUpdate={(e) => {
          if (e.target.duration > 0) {
            setProgress((e.target.currentTime / e.target.duration) * 100);
          }
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
          isOwn
            ? 'bg-emerald-600 text-white'
            : 'bg-indigo-600 text-white'
        }`}
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="h-1.5 rounded-full bg-slate-900/15 dark:bg-white/20 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              isOwn ? 'bg-emerald-600 dark:bg-emerald-300' : 'bg-indigo-600 dark:bg-indigo-400'
            }`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] opacity-75 font-medium">
          <span>Voice note</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  );
}

export default function FamilyChatDrawer({
  isOpen,
  onClose,
  familyId,
  familyName,
  currentUser,
  userRole = 'viewer',
  isDemoMode = false,
  initialConversationId = null,
  onUnreadCountChange,
  onNotify,
}) {
  const currentUserId = (currentUser?._id || currentUser?.id || '').toString();

  const [familyGroup, setFamilyGroup] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [activeConv, setActiveConv] = useState(null); // { id, type, title, subtitle, targetUserId, participantCount }
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [pinnedMessage, setPinnedMessage] = useState(null);

  const [loadingList, setLoadingList] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const [sidebarSearch, setSidebarSearch] = useState('');
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');

  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [activeMenuMsgId, setActiveMenuMsgId] = useState(null);
  const [showEmojiComposer, setShowEmojiComposer] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  // Typing users map: { [userId]: userName }
  const [typingUsers, setTypingUsers] = useState({});

  // Voice Note Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartRef = useRef(0);

  // Background Web Push state
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushConfigured, setPushConfigured] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const pushCaps = useMemo(() => getWebPushCapabilities(), []);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const activeConvIdRef = useRef(null);
  activeConvIdRef.current = activeConv?.id || null;

  const canPinFamily = userRole === 'owner' || userRole === 'editor';

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }, 40);
  }, []);

  // Load conversations & check Web Push status
  const isValidObjectId = (val) => /^[a-fA-F0-9]{24}$/.test(String(val || ''));

  const loadConversations = useCallback(async () => {
    if (!isValidObjectId(familyId) || isDemoMode || !currentUserId) return;
    setLoadingList(true);
    try {
      const res = await chatAPI.getConversations(familyId);
      if (res.success) {
        setFamilyGroup(res.familyGroup || null);
        setContacts(res.contacts || []);
        onUnreadCountChange?.(res.totalUnread || 0);
      }
    } catch (err) {
      // Quiet fail if offline
    } finally {
      setLoadingList(false);
    }
  }, [familyId, isDemoMode, currentUserId, onUnreadCountChange]);

  // Fetch initial conversations & unread counts as soon as user/family is active
  useEffect(() => {
    if (isDemoMode || !isValidObjectId(familyId) || !currentUserId) return;
    loadConversations();
  }, [isDemoMode, familyId, currentUserId, loadConversations]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    loadConversations();

    // Check push config + existing device subscription
    if (pushCaps.supported) {
      Promise.all([pushAPI.getVapidPublicKey().catch(() => null), getActivePushSubscription()])
        .then(([keyRes, sub]) => {
          setPushConfigured(Boolean(keyRes?.configured));
          setPushSubscribed(Boolean(sub));
        })
        .catch(() => {});
    }
  }, [isOpen, isDemoMode, loadConversations, pushCaps.supported]);

  // Select conversation & fetch message history
  const selectConversation = useCallback(
    async ({ id, type, title, subtitle, targetUserId = null, participantCount = 2 }) => {
      if (!id) return;
      setActiveConv({ id, type, title, subtitle, targetUserId, participantCount });
      setLoadingMsgs(true);
      setReplyTo(null);
      setEditingMsg(null);
      setActiveMenuMsgId(null);
      setTypingUsers({});

      const socket = connectChatSocket();
      socket?.emit('chat:join', { conversationId: id });

      try {
        const res = await chatAPI.getMessages(id, { limit: 50 });
        if (res.success) {
          setMessages(res.messages || []);
          setHasMore(Boolean(res.hasMore));
          setPinnedMessage(res.pinnedMessage || null);
          scrollToBottom('auto');
        }
        await chatAPI.markRead(id).catch(() => {});
        socket?.emit('chat:mark_read', { conversationId: id });

        // Clear local unread counter for this chat immediately
        if (type === 'family') {
          setFamilyGroup((prev) => (prev ? { ...prev, unreadCount: 0 } : prev));
        } else if (targetUserId) {
          setContacts((prev) =>
            prev.map((c) => (c.userId === targetUserId ? { ...c, unreadCount: 0 } : c))
          );
        }
      } catch (err) {
        onNotify?.(err.message || 'Could not load messages.');
      } finally {
        setLoadingMsgs(false);
      }
    },
    [scrollToBottom, onNotify]
  );

  // Auto-open initialConversationId (e.g., from background Web Push click) or Family Group on desktop
  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    if (initialConversationId && familyGroup) {
      if (familyGroup._id === initialConversationId) {
        selectConversation({
          id: familyGroup._id,
          type: 'family',
          title: familyGroup.title,
          subtitle: familyGroup.subtitle,
          participantCount: familyGroup.participantCount,
        });
        return;
      }
      const dmContact = contacts.find((c) => c.conversationId === initialConversationId);
      if (dmContact) {
        selectConversation({
          id: dmContact.conversationId,
          type: 'dm',
          title: dmContact.name,
          subtitle: dmContact.isOnline ? 'online' : formatLastSeen(dmContact.lastSeenAt),
          targetUserId: dmContact.userId,
          participantCount: 2,
        });
      }
    }
  }, [isOpen, isDemoMode, initialConversationId, familyGroup, contacts, selectConversation]);

  // Open or create DM with a relative
  const handleSelectRelativeDM = async (contact) => {
    if (contact.conversationId) {
      selectConversation({
        id: contact.conversationId,
        type: 'dm',
        title: contact.name,
        subtitle: contact.isOnline ? 'online' : formatLastSeen(contact.lastSeenAt),
        targetUserId: contact.userId,
        participantCount: 2,
      });
      return;
    }

    try {
      const res = await chatAPI.openOrCreateDM(contact.userId, familyId);
      if (res.success && res.conversation?._id) {
        const convId = res.conversation._id;
        setContacts((prev) =>
          prev.map((c) => (c.userId === contact.userId ? { ...c, conversationId: convId } : c))
        );
        selectConversation({
          id: convId,
          type: 'dm',
          title: contact.name,
          subtitle: contact.isOnline ? 'online' : formatLastSeen(contact.lastSeenAt),
          targetUserId: contact.userId,
          participantCount: 2,
        });
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not open direct message.');
    }
  };

  // Recompute total unread count whenever group/contact unread counts update
  useEffect(() => {
    if (isDemoMode) return;
    const total =
      (familyGroup?.unreadCount || 0) +
      contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    onUnreadCountChange?.(total);
  }, [familyGroup?.unreadCount, contacts, isDemoMode, onUnreadCountChange]);

  // Real-time Socket.io listeners (active whenever authenticated on /tree, even before drawer opens!)
  useEffect(() => {
    if (isDemoMode || !currentUserId) return;
    const socket = connectChatSocket();
    if (!socket) return;

    const handleConnect = () => {
      setSocketConnected(true);
      if (activeConvIdRef.current) {
        socket.emit('chat:join', { conversationId: activeConvIdRef.current });
      }
    };
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewMessage = ({ conversationId, message }) => {
      if (!message) return;
      const msgSenderId = (message.senderId?._id || message.senderId || '').toString();

      if (activeConvIdRef.current === conversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        scrollToBottom('smooth');

        if (isOpen && msgSenderId !== currentUserId) {
          chatAPI.markRead(conversationId).catch(() => {});
          socket.emit('chat:mark_read', { conversationId });
        }
      }

      // Update sidebar preview
      const preview =
        message.type === 'image'
          ? message.text
            ? `📷 ${message.text}`
            : '📷 Photo'
          : message.type === 'audio'
            ? '🎤 Voice message'
            : message.text;

      setFamilyGroup((prev) =>
        prev && prev._id === conversationId
          ? {
              ...prev,
              lastMessageAt: message.createdAt,
              lastMessageText: preview,
              lastMessageType: message.type,
              lastMessageSenderId: msgSenderId,
            }
          : prev
      );

      setContacts((prev) =>
        prev.map((c) =>
          c.conversationId === conversationId
            ? {
                ...c,
                lastMessageAt: message.createdAt,
                lastMessageText: preview,
                lastMessageType: message.type,
                lastMessageSenderId: msgSenderId,
              }
            : c
        )
      );
    };

    const handleUnreadBump = ({ conversationId, senderId, senderName, preview, type, message }) => {
      if (senderId === currentUserId) return;

      const isCurrentlyViewing = isOpen && activeConvIdRef.current === conversationId;
      if (!isCurrentlyViewing) {
        setFamilyGroup((prev) =>
          prev && prev._id === conversationId
            ? {
                ...prev,
                unreadCount: (prev.unreadCount || 0) + 1,
                lastMessageAt: message?.createdAt || new Date().toISOString(),
                lastMessageText: preview,
                lastMessageType: type,
                lastMessageSenderId: senderId,
              }
            : prev
        );

        let matchedContact = false;
        setContacts((prev) =>
          prev.map((c) => {
            if (c.conversationId === conversationId || (!c.conversationId && c.userId === senderId)) {
              matchedContact = true;
              return {
                ...c,
                conversationId,
                unreadCount: (c.unreadCount || 0) + 1,
                lastMessageAt: message?.createdAt || new Date().toISOString(),
                lastMessageText: preview,
                lastMessageType: type,
                lastMessageSenderId: senderId,
              };
            }
            return c;
          })
        );

        if (!matchedContact) {
          loadConversations();
        }

        onNotify?.(`💬 ${senderName}: ${preview}`);
      }
    };

    const handleMessageUpdated = ({ conversationId, message }) => {
      if (activeConvIdRef.current !== conversationId || !message) return;
      setMessages((prev) => prev.map((m) => (m._id === message._id ? message : m)));
    };

    const handleReceiptUpdate = ({ conversationId, userId, delivered, read }) => {
      if (activeConvIdRef.current !== conversationId || !userId) return;
      setMessages((prev) =>
        prev.map((m) => {
          const dSet = new Set((m.deliveredTo || []).map((x) => x.toString()));
          const rSet = new Set((m.readBy || []).map((x) => x.toString()));
          if (delivered) dSet.add(userId);
          if (read) {
            dSet.add(userId);
            rSet.add(userId);
          }
          return { ...m, deliveredTo: Array.from(dSet), readBy: Array.from(rSet) };
        })
      );
    };

    const handlePinUpdated = ({ conversationId, pinnedMessage: nextPin }) => {
      if (activeConvIdRef.current !== conversationId) return;
      setPinnedMessage(nextPin || null);
    };

    const handleTyping = ({ conversationId, userId, userName, isTyping }) => {
      if (activeConvIdRef.current !== conversationId || userId === currentUserId) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (isTyping) next[userId] = userName || 'Relative';
        else delete next[userId];
        return next;
      });
    };

    const handlePresenceUpdate = ({ userId, isOnline, lastSeenAt }) => {
      setContacts((prev) =>
        prev.map((c) => (c.userId === userId ? { ...c, isOnline, lastSeenAt } : c))
      );
      setActiveConv((prev) => {
        if (prev && prev.type === 'dm' && prev.targetUserId === userId) {
          return {
            ...prev,
            subtitle: isOnline ? 'online' : formatLastSeen(lastSeenAt),
          };
        }
        return prev;
      });
    };

    setSocketConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('chat:new_message', handleNewMessage);
    socket.on('chat:unread_bump', handleUnreadBump);
    socket.on('chat:message_updated', handleMessageUpdated);
    socket.on('chat:receipt_update', handleReceiptUpdate);
    socket.on('chat:pin_updated', handlePinUpdated);
    socket.on('chat:typing', handleTyping);
    socket.on('presence:update', handlePresenceUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('chat:new_message', handleNewMessage);
      socket.off('chat:unread_bump', handleUnreadBump);
      socket.off('chat:message_updated', handleMessageUpdated);
      socket.off('chat:receipt_update', handleReceiptUpdate);
      socket.off('chat:pin_updated', handlePinUpdated);
      socket.off('chat:typing', handleTyping);
      socket.off('presence:update', handlePresenceUpdate);
    };
  }, [isDemoMode, currentUserId, isOpen, scrollToBottom, loadConversations, onNotify]);

  // Emit typing status cleanly
  const emitTyping = (isTyping) => {
    if (!activeConv?.id) return;
    const now = Date.now();
    if (isTyping && now - lastTypingEmitRef.current < 1500) return;
    lastTypingEmitRef.current = isTyping ? now : 0;
    const socket = connectChatSocket();
    socket?.emit('chat:typing', { conversationId: activeConv.id, isTyping });
  };

  // Send text OR save edited message
  const handleSendText = async (e) => {
    if (e) e.preventDefault();
    if (!activeConv?.id || sending) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    emitTyping(false);

    try {
      if (editingMsg) {
        const res = await chatAPI.editMessage(editingMsg._id, trimmed);
        if (res.success && res.message) {
          setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
        }
        setEditingMsg(null);
        setDraft('');
      } else {
        const res = await chatAPI.sendMessage(activeConv.id, {
          type: 'text',
          text: trimmed,
          replyToId: replyTo?._id || null,
        });
        if (res.success && res.message) {
          setMessages((prev) =>
            prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
          );
          scrollToBottom('smooth');
        }
        setDraft('');
        setReplyTo(null);
        setShowEmojiComposer(false);
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  // Photo attachment handler
  const handlePickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeConv?.id) return;

    setSending(true);
    try {
      const { file: compressed } = await compressAlbumPhoto(file, 1280, 0.84);
      const uploadRes = await uploadAPI.uploadChatMedia(compressed, compressed.name || 'photo.jpg');
      const res = await chatAPI.sendMessage(activeConv.id, {
        type: 'image',
        text: draft.trim(),
        mediaUrl: uploadRes.mediaUrl,
        replyToId: replyTo?._id || null,
      });
      if (res.success && res.message) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
        );
        scrollToBottom('smooth');
      }
      setDraft('');
      setReplyTo(null);
    } catch (err) {
      onNotify?.(err.message || 'Could not send image.');
    } finally {
      setSending(false);
    }
  };

  // Voice Note recording
  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onNotify?.('Voice notes are not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      mediaRecorderRef.current = { recorder, stream };
      recordStartRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);
      recorder.start();

      recordTimerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - recordStartRef.current) / 1000);
        setRecordingSec(secs);
        if (secs >= 180) {
          finishVoiceRecording(true);
        }
      }, 300);
    } catch (err) {
      onNotify?.('Microphone permission denied or unavailable.');
    }
  };

  const finishVoiceRecording = (shouldSend) => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const activeRec = mediaRecorderRef.current;
    if (!activeRec) {
      setIsRecording(false);
      return;
    }

    const durationSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
    const { recorder, stream } = activeRec;
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSec(0);

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!shouldSend || !activeConv?.id || audioChunksRef.current.length === 0) return;

      const rawType = (recorder.mimeType || 'audio/webm').split(';')[0];
      const ext = rawType.includes('mp4') ? 'm4a' : rawType.includes('ogg') ? 'ogg' : 'webm';
      const blob = new Blob(audioChunksRef.current, { type: rawType });

      setSending(true);
      try {
        const uploadRes = await uploadAPI.uploadChatMedia(blob, `voice-note.${ext}`);
        const res = await chatAPI.sendMessage(activeConv.id, {
          type: 'audio',
          mediaUrl: uploadRes.mediaUrl,
          mediaDurationSec: durationSec,
          replyToId: replyTo?._id || null,
        });
        if (res.success && res.message) {
          setMessages((prev) =>
            prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
          );
          scrollToBottom('smooth');
        }
        setReplyTo(null);
      } catch (err) {
        onNotify?.(err.message || 'Could not send voice note.');
      } finally {
        setSending(false);
      }
    };

    if (recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stream.getTracks().forEach((t) => t.stop());
    }
  };

  // Reaction, delete, pin handlers
  const handleReact = async (msgId, emoji) => {
    setActiveMenuMsgId(null);
    try {
      const res = await chatAPI.reactToMessage(msgId, emoji);
      if (res.success && res.message) {
        setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
      }
    } catch {}
  };

  const handleDelete = async (msgId, scope) => {
    setActiveMenuMsgId(null);
    try {
      const res = await chatAPI.deleteMessage(msgId, scope);
      if (scope === 'me') {
        setMessages((prev) => prev.filter((m) => m._id !== msgId));
      } else if (res.success && res.message) {
        setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not delete message.');
    }
  };

  const handlePin = async (messageId = null) => {
    setActiveMenuMsgId(null);
    if (!activeConv?.id) return;
    try {
      const res = await chatAPI.togglePinMessage(activeConv.id, messageId);
      if (res.success) {
        setPinnedMessage(res.pinnedMessage || null);
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not pin message.');
    }
  };

  const handleLoadOlder = async () => {
    if (!activeConv?.id || messages.length === 0) return;
    const oldest = messages[0].createdAt;
    try {
      const res = await chatAPI.getMessages(activeConv.id, { before: oldest, limit: 40 });
      if (res.success) {
        setMessages((prev) => [...(res.messages || []), ...prev]);
        setHasMore(Boolean(res.hasMore));
      }
    } catch {}
  };

  const handleToggleWebPush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      if (pushSubscribed) {
        await unsubscribeFromWebPush();
        setPushSubscribed(false);
        onNotify?.('🔕 Background push notifications turned off for this device.');
      } else {
        await subscribeToWebPush();
        setPushSubscribed(true);
        await pushAPI.sendTest().catch(() => {});
        onNotify?.('🔔 Background chat notifications enabled! You will be notified even when the tab is closed.');
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not update background notification settings.');
    } finally {
      setPushBusy(false);
    }
  };

  const filteredContacts = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [contacts, sidebarSearch]);

  const visibleMessages = useMemo(() => {
    const q = chatSearchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => (m.text || '').toLowerCase().includes(q));
  }, [messages, chatSearchQuery]);

  if (!isOpen) return null;

  const typingList = Object.values(typingUsers);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Family Messaging"
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-[88dvh] sm:max-w-5xl bg-white dark:bg-slate-900 sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex text-slate-900 dark:text-slate-100"
      >
        {isDemoMode ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600">
              <MessageCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold">Real-Time Family Messaging</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
              Sign in or create a free account to unlock real-time family group chat, private 1-on-1 DMs, voice notes, read receipts, and background phone notifications.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        ) : (
          <>
            {/* LEFT PANE: Chat List (WhatsApp Sidebar) */}
            <aside
              className={`w-full md:w-[320px] lg:w-[340px] border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-[#111b21] shrink-0 ${
                activeConv ? 'hidden md:flex' : 'flex'
              }`}
            >
              {/* Sidebar Header */}
              <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-[#202c33]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {currentUser?.name?.[0] || 'F'}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold truncate">Family Chat</h2>
                    <p className="text-[10px] flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          socketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                        }`}
                      />
                      <span>{socketConnected ? 'Live Connected' : 'Connecting...'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {pushCaps.supported && (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={handleToggleWebPush}
                      title={
                        pushSubscribed
                          ? 'Background notifications active (click to disable)'
                          : 'Enable background push notifications'
                      }
                      className={`p-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        pushSubscribed
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {pushSubscribed ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close chat"
                    className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Background Push Banner if supported + configured + not subscribed */}
              {pushCaps.supported && !pushSubscribed && (
                <div className="mx-3 mt-2.5 p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 truncate">
                      {pushCaps.needsInstallForIOS
                        ? 'Install PWA for Background Alerts'
                        : pushConfigured
                          ? 'Get WhatsApp-style Background Alerts'
                          : 'Web Push Ready (Needs Server VAPID Keys)'}
                    </p>
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate">
                      {pushCaps.needsInstallForIOS
                        ? 'Tap Share → Add to Home Screen'
                        : 'Receive messages even when app is closed'}
                    </p>
                  </div>
                  {!pushCaps.needsInstallForIOS && pushConfigured && (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={handleToggleWebPush}
                      className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      {pushBusy ? '...' : 'Turn On'}
                    </button>
                  )}
                </div>
              )}

              {/* Search Input */}
              <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#202c33]">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="Search family chats or relatives..."
                    className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Conversation Rows */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                {loadingList && !familyGroup && (
                  <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading family chats...
                  </div>
                )}

                {/* Family Group Chat Row */}
                {familyGroup && (
                  <button
                    type="button"
                    onClick={() =>
                      selectConversation({
                        id: familyGroup._id,
                        type: 'family',
                        title: familyGroup.title,
                        subtitle: familyGroup.subtitle,
                        participantCount: familyGroup.participantCount,
                      })
                    }
                    className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      activeConv?.id === familyGroup._id
                        ? 'bg-emerald-50/80 dark:bg-[#2a3942]'
                        : 'hover:bg-slate-50 dark:hover:bg-[#202c33]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-lg shadow-sm shrink-0">
                      🌳
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs truncate">{familyGroup.title}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTime(familyGroup.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {familyGroup.lastMessageText || `${familyName || 'Family'} group chat`}
                        </p>
                        {familyGroup.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {familyGroup.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )}

                {/* Direct Message Relatives Section */}
                <div className="px-3.5 py-2 bg-slate-50/70 dark:bg-[#0b141a]/40 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Direct Messages ({filteredContacts.length})
                </div>

                {filteredContacts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                    <Users className="w-5 h-5 mx-auto opacity-60" />
                    <p>Invite family members to message them 1-on-1 here.</p>
                  </div>
                ) : (
                  filteredContacts.map((contact) => (
                    <button
                      key={contact.userId}
                      type="button"
                      onClick={() => handleSelectRelativeDM(contact)}
                      className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        activeConv?.targetUserId === contact.userId
                          ? 'bg-emerald-50/80 dark:bg-[#2a3942]'
                          : 'hover:bg-slate-50 dark:hover:bg-[#202c33]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        {contact.avatarUrl ? (
                          <img
                            src={contact.avatarUrl}
                            alt={contact.name}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center">
                            {contact.name?.[0] || 'U'}
                          </div>
                        )}
                        {contact.isOnline && (
                          <span
                            title="Online"
                            className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#111b21]"
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs truncate">{contact.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatTime(contact.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {contact.lastMessageText ||
                              (contact.isOnline ? 'Online now — tap to message' : formatLastSeen(contact.lastSeenAt))}
                          </p>
                          {contact.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {contact.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </aside>

            {/* RIGHT PANE: Conversation Window */}
            <section
              className={`flex-1 flex flex-col min-w-0 bg-[#efeae2] dark:bg-[#0b141a] ${
                activeConv ? 'flex' : 'hidden md:flex'
              }`}
            >
              {!activeConv ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-slate-50/90 dark:bg-[#222e35]">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl shadow-sm">
                    💬
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    F@milyTree Messenger
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                    Select the Family Group Chat or any relative on the left to send instant messages, photos, and voice notes with live read receipts.
                  </p>
                </div>
              ) : (
                <>
                  {/* Conversation Top Bar */}
                  <div className="px-3 sm:px-4 py-2.5 bg-white/95 dark:bg-[#202c33] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveConv(null)}
                        aria-label="Back to conversations"
                        className="md:hidden p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>

                      <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {activeConv.type === 'family' ? '🌳' : activeConv.title?.[0] || 'U'}
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold truncate">{activeConv.title}</h3>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate font-medium">
                          {typingList.length > 0
                            ? `${typingList.slice(0, 2).join(', ')} typing...`
                            : activeConv.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setChatSearchOpen((prev) => !prev);
                          setChatSearchQuery('');
                        }}
                        title="Search in conversation"
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Search className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close messenger"
                        className="hidden md:flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* In-chat Search Strip */}
                  {chatSearchOpen && (
                    <div className="px-3 py-2 bg-white dark:bg-[#111b21] border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        autoFocus
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        placeholder="Search messages in this chat..."
                        className="flex-1 bg-transparent text-xs outline-none"
                      />
                      {chatSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setChatSearchQuery('')}
                          className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  )}

                  {/* Pinned Announcement Banner */}
                  {pinnedMessage && (
                    <div className="px-3.5 py-2 bg-amber-50/95 dark:bg-[#182229] border-b border-amber-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Pin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                          <strong className="font-bold">{pinnedMessage.senderId?.name}: </strong>
                          {pinnedMessage.text || (pinnedMessage.type === 'image' ? 'Photo' : 'Voice message')}
                        </span>
                      </div>
                      {(activeConv.type === 'dm' || canPinFamily) && (
                        <button
                          type="button"
                          onClick={() => handlePin(null)}
                          title="Unpin message"
                          className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-slate-700 text-slate-500 cursor-pointer shrink-0"
                        >
                          <PinOff className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Message Timeline */}
                  <div
                    className="flex-1 overflow-y-auto px-3 sm:px-5 py-3 space-y-2"
                    onClick={() => setActiveMenuMsgId(null)}
                  >
                    {hasMore && (
                      <div className="text-center pb-2">
                        <button
                          type="button"
                          onClick={handleLoadOlder}
                          className="px-3 py-1 rounded-full bg-white/80 dark:bg-[#202c33] text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-sm cursor-pointer"
                        >
                          Load older messages
                        </button>
                      </div>
                    )}

                    {loadingMsgs ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-500 gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading conversation...
                      </div>
                    ) : visibleMessages.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-center">
                        <div className="bg-white/90 dark:bg-[#202c33] px-4 py-3 rounded-2xl shadow-sm text-xs text-slate-500 dark:text-slate-300 max-w-xs">
                          No messages yet. Say hello to start the conversation!
                        </div>
                      </div>
                    ) : (
                      visibleMessages.map((msg, idx) => {
                        const senderObj = msg.senderId || {};
                        const senderIdStr = (senderObj._id || senderObj || '').toString();
                        const isOwn = senderIdStr === currentUserId;
                        const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
                        const dayLabel = formatDayLabel(msg.createdAt);
                        const prevDayLabel = prevMsg ? formatDayLabel(prevMsg.createdAt) : '';
                        const showDayDivider = dayLabel !== prevDayLabel;

                        const otherReaders = (msg.readBy || []).filter(
                          (uid) => uid.toString() !== currentUserId
                        );
                        const otherDelivered = (msg.deliveredTo || []).filter(
                          (uid) => uid.toString() !== currentUserId
                        );
                        const isRead = otherReaders.length > 0;
                        const isDelivered = isRead || otherDelivered.length > 0;

                        // Group identical emoji counts cleanly
                        const reactionCounts = {};
                        (msg.reactions || []).forEach((r) => {
                          reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1;
                        });

                        return (
                          <React.Fragment key={msg._id}>
                            {showDayDivider && (
                              <div className="flex justify-center my-2">
                                <span className="px-3 py-0.5 rounded-lg bg-white/90 dark:bg-[#182229] text-[10px] font-bold text-slate-500 dark:text-slate-400 shadow-sm">
                                  {dayLabel}
                                </span>
                              </div>
                            )}

                            <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group relative`}>
                              <div
                                className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-3 py-2 shadow-sm text-xs leading-relaxed ${
                                  isOwn
                                    ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-900 dark:text-slate-100 rounded-tr-sm'
                                    : 'bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 rounded-tl-sm'
                                }`}
                              >
                                {/* Group sender name */}
                                {activeConv.type === 'family' && !isOwn && (
                                  <p className="text-[11px] font-bold text-indigo-600 dark:text-emerald-300 mb-0.5">
                                    {senderObj.name || 'Family Member'}
                                  </p>
                                )}

                                {/* Quote Reply block */}
                                {msg.replyTo?.messageId && !msg.deletedForEveryone && (
                                  <div className="mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/5 dark:bg-black/25 border-l-4 border-emerald-600 text-[11px]">
                                    <p className="font-bold text-emerald-700 dark:text-emerald-300 truncate">
                                      {msg.replyTo.senderName || 'Relative'}
                                    </p>
                                    <p className="opacity-75 truncate">{msg.replyTo.text}</p>
                                  </div>
                                )}

                                {/* Content */}
                                {msg.deletedForEveryone ? (
                                  <p className="italic text-slate-500 dark:text-slate-400">
                                    🚫 This message was deleted
                                  </p>
                                ) : (
                                  <>
                                    {msg.type === 'image' && msg.mediaUrl && (
                                      <img
                                        src={msg.mediaUrl}
                                        alt="Shared attachment"
                                        onClick={() => setLightboxImage(msg.mediaUrl)}
                                        className="max-h-64 rounded-xl object-cover cursor-pointer mb-1.5 border border-black/5"
                                      />
                                    )}

                                    {msg.type === 'audio' && msg.mediaUrl && (
                                      <VoiceNotePlayer
                                        src={msg.mediaUrl}
                                        durationSec={msg.mediaDurationSec}
                                        isOwn={isOwn}
                                      />
                                    )}

                                    {msg.text && (
                                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                    )}
                                  </>
                                )}

                                {/* Timestamp + Edited + Ticks */}
                                <div className="flex items-center justify-end gap-1 mt-0.5 text-[10px] text-slate-500 dark:text-slate-300/75 select-none">
                                  {msg.editedAt && !msg.deletedForEveryone && <span>edited •</span>}
                                  <span>{formatTime(msg.createdAt)}</span>
                                  {isOwn && !msg.deletedForEveryone && (
                                    isRead ? (
                                      <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
                                    ) : isDelivered ? (
                                      <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5 text-slate-400" />
                                    )
                                  )}
                                </div>

                                {/* Reactions pill */}
                                {Object.keys(reactionCounts).length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1 -mb-1">
                                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => handleReact(msg._id, emoji)}
                                        className="px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] shadow-sm flex items-center gap-0.5 cursor-pointer"
                                      >
                                        <span>{emoji}</span>
                                        {count > 1 && <span className="text-[10px] font-bold">{count}</span>}
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {/* Context Actions Trigger */}
                                {!msg.deletedForEveryone && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveMenuMsgId((prev) => (prev === msg._id ? null : msg._id));
                                    }}
                                    aria-label="Message actions"
                                    className={`absolute top-1 ${
                                      isOwn ? '-left-7' : '-right-7'
                                    } p-1 rounded-full bg-white/80 dark:bg-slate-800/90 text-slate-500 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-sm cursor-pointer`}
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Floating Action Popover */}
                                {activeMenuMsgId === msg._id && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className={`absolute z-30 top-7 ${
                                      isOwn ? 'right-0' : 'left-0'
                                    } w-52 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 text-xs space-y-1`}
                                  >
                                    <div className="flex items-center justify-around py-1 border-b border-slate-100 dark:border-slate-800">
                                      {QUICK_EMOJIS.slice(0, 6).map((em) => (
                                        <button
                                          key={em}
                                          type="button"
                                          onClick={() => handleReact(msg._id, em)}
                                          className="hover:scale-125 transition-transform text-sm cursor-pointer"
                                        >
                                          {em}
                                        </button>
                                      ))}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyTo(msg);
                                        setEditingMsg(null);
                                        setActiveMenuMsgId(null);
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                    >
                                      <Reply className="w-3.5 h-3.5" /> Reply
                                    </button>
                                    {isOwn && msg.type === 'text' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingMsg(msg);
                                          setDraft(msg.text);
                                          setReplyTo(null);
                                          setActiveMenuMsgId(null);
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" /> Edit message
                                      </button>
                                    )}
                                    {(activeConv.type === 'dm' || canPinFamily) && (
                                      <button
                                        type="button"
                                        onClick={() => handlePin(msg._id)}
                                        className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                      >
                                        <Pin className="w-3.5 h-3.5" /> Pin message
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(msg._id, 'me')}
                                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 flex items-center gap-2 font-medium cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Delete for me
                                    </button>
                                    {(isOwn || (activeConv.type === 'family' && userRole === 'owner')) && (
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(msg._id, 'everyone')}
                                        className="w-full px-2.5 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 flex items-center gap-2 font-bold cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" /> Delete for everyone
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Reply / Edit Banner */}
                  {(replyTo || editingMsg) && (
                    <div className="px-3.5 py-2 bg-slate-100 dark:bg-[#1f2c34] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs shrink-0">
                      <div className="border-l-4 border-emerald-600 pl-2.5 min-w-0">
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">
                          {editingMsg
                            ? 'Editing message'
                            : `Replying to ${replyTo.senderId?.name || 'Relative'}`}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {editingMsg
                            ? editingMsg.text
                            : replyTo.text || (replyTo.type === 'image' ? '📷 Photo' : '🎤 Voice message')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(null);
                          setEditingMsg(null);
                          if (editingMsg) setDraft('');
                        }}
                        className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Quick Emoji Tray */}
                  {showEmojiComposer && (
                    <div className="px-3 py-2 bg-white dark:bg-[#202c33] border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 shrink-0">
                      {COMPOSER_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setDraft((prev) => `${prev}${em}`)}
                          className="text-lg hover:scale-125 transition-transform cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Bottom Message Composer (WhatsApp Style) */}
                  <form
                    onSubmit={handleSendText}
                    className="px-2.5 sm:px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-slate-100/95 dark:bg-[#202c33] border-t border-slate-200 dark:border-slate-800 flex items-end gap-2 shrink-0 relative"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePickPhoto}
                      className="hidden"
                    />

                    {isRecording ? (
                      <div className="flex-1 flex items-center justify-between gap-3 bg-white dark:bg-[#2a3942] px-3.5 py-2 rounded-2xl border border-rose-300 dark:border-rose-700">
                        <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                          <span>Recording {formatDuration(recordingSec)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => finishVoiceRecording(false)}
                            aria-label="Cancel voice recording"
                            className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => finishVoiceRecording(true)}
                            aria-label="Send voice note"
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3 h-3 fill-current" /> Send
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowEmojiComposer((prev) => !prev)}
                          aria-label="Emoji picker"
                          className="p-2.5 rounded-full text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                        >
                          <Smile className="w-5 h-5" />
                        </button>

                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Attach photo"
                          className="p-2.5 rounded-full text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                        >
                          <ImageIcon className="w-5 h-5" />
                        </button>

                        <textarea
                          rows={1}
                          value={draft}
                          onChange={(e) => {
                            setDraft(e.target.value);
                            emitTyping(Boolean(e.target.value.trim()));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendText();
                            }
                          }}
                          placeholder="Type a message..."
                          className="flex-1 max-h-28 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#2a3942] text-xs sm:text-sm outline-none resize-none placeholder:text-slate-400"
                        />

                        {draft.trim() ? (
                          <button
                            type="submit"
                            disabled={sending}
                            aria-label="Send message"
                            className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {sending ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                              <SendHorizontal className="w-5 h-5" />
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={startVoiceRecording}
                            aria-label="Record voice message"
                            className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            <Mic className="w-5 h-5" />
                          </button>
                        )}
                      </>
                    )}
                  </form>
                </>
              )}
            </section>
          </>
        )}
      </div>

      {/* Photo Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
        >
          <img src={lightboxImage} alt="Preview" className="max-w-full max-h-[90dvh] rounded-2xl object-contain" />
        </div>
      )}
    </div>
  );
}
