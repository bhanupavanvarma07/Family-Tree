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
  Star,
  Forward,
  Info,
  VolumeX,
  Volume2,
  Megaphone,
  Lock,
  Calendar,
  UserPlus,
  RefreshCw,
  Phone,
  Video,
  BarChart2,
  Images,
} from 'lucide-react';
import { chatAPI, pushAPI, uploadAPI } from '../../services/api.js';
import { connectChatSocket } from '../../services/socket.js';
import { compressAlbumPhoto } from '../../utils/imageUtils.js';
import { findRelationshipBetween } from '../../utils/relationshipFinder.js';
import CallOverlay from './CallOverlay.jsx';
import { AnimatePresence, motion } from 'framer-motion';
import {
  SquishSwitch,
  SlidingTabs,
  TypingDotsPill,
  KineticRingSpinner,
  WaveBarSpinner,
} from '../ui/MicroInteractions.jsx';
import PromptInputBox from '../ui/ai-prompt-box.jsx';
import {
  BlurText,
  SpotlightCard,
  StarBorder,
  Magnet,
  ClickSpark,
  AnimatedListRow,
  FloatingEmojiDock,
  OnlinePresencePill,
} from '../ui/ChatWowComponents.jsx';
import {
  getWebPushCapabilities,
  getActivePushSubscription,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../../utils/notifications.js';

const QUICK_EMOJIS = ['❤️', '👍', '😂', '🙏', '🎉', '😢', '🔥', '🌳'];
const COMPOSER_EMOJIS = ['😊', '❤️', '🙏', '🎉', '🎂', '💍', '💐', '🌳', '😂', '👍', '🏡', '✨'];
const WAVE_BARS = [35, 65, 90, 50, 80, 100, 60, 45, 85, 70, 95, 55, 75, 40, 65, 50];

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
  const [speed, setSpeed] = useState(1);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      el.playbackRate = speed;
      el.play().catch(() => {});
    }
  };

  const cycleSpeed = () => {
    const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const filledBars = Math.round((progress / 100) * WAVE_BARS.length);

  return (
    <div className="flex items-center gap-2 min-w-[205px] sm:min-w-[235px] py-0.5">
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
          isOwn ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
        }`}
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-end gap-0.5 h-4">
          {WAVE_BARS.map((heightPct, i) => (
            <span
              key={i}
              className={`flex-1 rounded-full transition-colors ${
                i < filledBars
                  ? isOwn
                    ? 'bg-emerald-600 dark:bg-emerald-300'
                    : 'bg-indigo-600 dark:bg-indigo-400'
                  : 'bg-slate-900/20 dark:bg-white/25'
              }`}
              style={{ height: `${Math.max(25, heightPct)}%` }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-[10px] opacity-80 font-medium">
          <span>{formatDuration(duration)}</span>
          <button
            type="button"
            onClick={cycleSpeed}
            title="Playback speed"
            className="px-1.5 py-0.2 rounded-md bg-black/10 dark:bg-white/15 font-bold cursor-pointer hover:bg-black/20"
          >
            {speed}x
          </button>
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
  initialDmUserId = null,
  onClearInitialTarget,
  familyMembers = [],
  familyUnions = [],
  familyRelationships = [],
  currentUserMemberId = null,
  milestones = [],
  onOpenInvite,
  onUnreadCountChange,
  onOnlineContactsChange,
  onTreeSyncEvent,
  onNotify,
}) {
  const currentUserId = (currentUser?._id || currentUser?.id || '').toString();

  const [familyGroup, setFamilyGroup] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [pinnedMessage, setPinnedMessage] = useState(null);

  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState(null);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [showEventPicker, setShowEventPicker] = useState(false);

  const [activeViewTab, setActiveViewTab] = useState('messages'); // 'messages' | 'media'
  const [mediaItems, setMediaItems] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);

  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollAllowMultiple, setPollAllowMultiple] = useState(false);

  const [callState, setCallState] = useState(null);

  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('all'); // 'all' | 'unread'
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [starredOnly, setStarredOnly] = useState(false);

  const [draft, setDraft] = useState('');
  const draftsByConvRef = useRef({});
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [activeMenuMsgId, setActiveMenuMsgId] = useState(null);
  const [showEmojiComposer, setShowEmojiComposer] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [infoMsg, setInfoMsg] = useState(null);
  const [forwardingMsg, setForwardingMsg] = useState(null);
  const [mentionQuery, setMentionQuery] = useState(null);
  const [hoveredMsgId, setHoveredMsgId] = useState(null);

  const [typingUsers, setTypingUsers] = useState({});

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartRef = useRef(0);

  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushConfigured, setPushConfigured] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const pushCaps = useMemo(() => getWebPushCapabilities(), []);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const activeConvIdRef = useRef(null);
  activeConvIdRef.current = activeConv?.id || null;

  const onTreeSyncEventRef = useRef(onTreeSyncEvent);
  onTreeSyncEventRef.current = onTreeSyncEvent;

  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const canPinFamily = userRole === 'owner' || userRole === 'editor';
  const isOwner = userRole === 'owner';

  const isValidObjectId = (val) => /^[a-fA-F0-9]{24}$/.test(String(val || ''));

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }, 40);
  }, []);

  // Compute relationship badge for each collaborator if they claimed a member profile on the tree
  const contactRelationByUserId = useMemo(() => {
    const map = {};
    if (!currentUserMemberId || !familyMembers.length) return map;
    const memberByUserId = new Map();
    familyMembers.forEach((m) => {
      if (m.userId && !m.isDeleted) {
        memberByUserId.set(m.userId.toString(), m);
      }
    });

    contacts.forEach((c) => {
      const m = memberByUserId.get(c.userId);
      if (!m) return;
      const rel = findRelationshipBetween(currentUserMemberId, m.id, {
        members: familyMembers,
        unions: familyUnions,
        relationships: familyRelationships,
      });
      if (rel?.found && rel.category !== 'self') {
        map[c.userId] = rel.teluguLabel ? `${rel.englishLabel} (${rel.teluguLabel})` : rel.englishLabel;
      }
    });
    return map;
  }, [contacts, currentUserMemberId, familyMembers, familyUnions, familyRelationships]);

  // Contact name lookup for Message Info read/delivered lists
  const userNameById = useMemo(() => {
    const map = { [currentUserId]: currentUser?.name || 'You' };
    contacts.forEach((c) => {
      map[c.userId] = c.name;
    });
    return map;
  }, [contacts, currentUserId, currentUser?.name]);

  const loadConversations = useCallback(async () => {
    if (isDemoMode || !currentUserId) return;
    setLoadingList(true);
    setListError(null);
    try {
      const res = await chatAPI.getConversations(isValidObjectId(familyId) ? familyId : null);
      if (res.success) {
        setFamilyGroup(res.familyGroup || null);
        setContacts(res.contacts || []);
        onUnreadCountChange?.(res.totalUnread || 0);
      } else {
        setListError(res?.message || 'Unable to load family chat conversations.');
      }
    } catch (err) {
      setListError(err?.message || 'Could not reach the family chat server.');
    } finally {
      setLoadingList(false);
    }
  }, [familyId, isDemoMode, currentUserId, onUnreadCountChange]);

  useEffect(() => {
    if (isDemoMode || !currentUserId) return;
    loadConversations();
    const socket = connectChatSocket();
    if (isValidObjectId(familyId)) {
      socket?.emit('family:subscribe', { familyId });
    }
  }, [isDemoMode, familyId, currentUserId, loadConversations]);

  // Propagate live online contacts up to TreeControls ("Viewing Now" pills)
  useEffect(() => {
    if (!onOnlineContactsChange) return;
    onOnlineContactsChange(contacts.filter((c) => c.isOnline));
  }, [contacts, onOnlineContactsChange]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    connectChatSocket();
    loadConversations();

    if (pushCaps.supported) {
      Promise.all([pushAPI.getVapidPublicKey().catch(() => null), getActivePushSubscription()])
        .then(([keyRes, sub]) => {
          setPushConfigured(Boolean(keyRes?.configured));
          setPushSubscribed(Boolean(sub));
        })
        .catch(() => {});
    }
  }, [isOpen, isDemoMode, loadConversations, pushCaps.supported]);

  const selectConversation = useCallback(
    async ({ id, type, title, subtitle, targetUserId = null, participantCount = 2, isMuted = false, announcementsOnly = false }) => {
      if (!id) return;
      if (activeConvIdRef.current && !editingMsg) {
        draftsByConvRef.current[activeConvIdRef.current] = draft;
      }

      setActiveConv({ id, type, title, subtitle, targetUserId, participantCount, isMuted, announcementsOnly });
      setDraft(draftsByConvRef.current[id] || '');
      setLoadingMsgs(true);
      setReplyTo(null);
      setEditingMsg(null);
      setActiveMenuMsgId(null);
      setStarredOnly(false);
      setActiveViewTab('messages');
      setMediaItems([]);
      setMentionQuery(null);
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
    [scrollToBottom, onNotify, draft, editingMsg]
  );

  const handleSelectRelativeDM = useCallback(
    async (contact) => {
      if (contact.conversationId) {
        selectConversation({
          id: contact.conversationId,
          type: 'dm',
          title: contact.name,
          subtitle: contact.isOnline ? 'online' : formatLastSeen(contact.lastSeenAt),
          targetUserId: contact.userId,
          participantCount: 2,
          isMuted: Boolean(contact.isMuted),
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
            isMuted: false,
          });
        }
      } catch (err) {
        onNotify?.(err.message || 'Could not open direct message.');
      }
    },
    [familyId, selectConversation, onNotify]
  );

  // Auto-open initialConversationId (Web Push click) OR initialDmUserId (ProfileDrawer Message button)
  useEffect(() => {
    if (!isOpen || isDemoMode) return;

    if (initialDmUserId && contacts.length > 0) {
      const targetContact = contacts.find((c) => c.userId === initialDmUserId.toString());
      if (targetContact) {
        handleSelectRelativeDM(targetContact);
        onClearInitialTarget?.();
        return;
      }
    }

    if (initialConversationId && familyGroup) {
      if (familyGroup._id === initialConversationId) {
        selectConversation({
          id: familyGroup._id,
          type: 'family',
          title: familyGroup.title,
          subtitle: familyGroup.subtitle,
          participantCount: familyGroup.participantCount,
          isMuted: Boolean(familyGroup.isMuted),
          announcementsOnly: Boolean(familyGroup.announcementsOnly),
        });
        onClearInitialTarget?.();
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
          isMuted: Boolean(dmContact.isMuted),
        });
        onClearInitialTarget?.();
        return;
      }
    }

    // Auto-open Family Group Chat on desktop so chat is immediately usable like WhatsApp
    if (
      familyGroup &&
      !activeConv &&
      !initialConversationId &&
      !initialDmUserId &&
      typeof window !== 'undefined' &&
      window.innerWidth >= 768
    ) {
      selectConversation({
        id: familyGroup._id,
        type: 'family',
        title: familyGroup.title,
        subtitle: familyGroup.subtitle,
        participantCount: familyGroup.participantCount,
        isMuted: Boolean(familyGroup.isMuted),
        announcementsOnly: Boolean(familyGroup.announcementsOnly),
      });
    }
  }, [
    isOpen,
    isDemoMode,
    initialConversationId,
    initialDmUserId,
    familyGroup,
    contacts,
    activeConv,
    selectConversation,
    handleSelectRelativeDM,
    onClearInitialTarget,
  ]);

  useEffect(() => {
    if (isDemoMode) return;
    const total =
      (familyGroup?.unreadCount || 0) +
      contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    onUnreadCountChange?.(total);
  }, [familyGroup?.unreadCount, contacts, isDemoMode, onUnreadCountChange]);

  // Real-time Socket.io listeners (active whenever authenticated on /tree)
  useEffect(() => {
    if (isDemoMode || !currentUserId) return;
    const socket = connectChatSocket();
    if (!socket) return;

    const handleConnect = () => {
      setSocketConnected(true);
      setSocketError(null);
      if (isValidObjectId(familyId)) {
        socket.emit('family:subscribe', { familyId });
      }
      if (activeConvIdRef.current) {
        socket.emit('chat:join', { conversationId: activeConvIdRef.current });
      }
    };
    const handleDisconnect = () => setSocketConnected(false);
    const handleConnectError = (err) => {
      setSocketConnected(false);
      setSocketError(err?.message || 'Connection blocked or server restarting');
    };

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
        let isChatMuted = false;

        setFamilyGroup((prev) => {
          if (prev && prev._id === conversationId) {
            isChatMuted = Boolean(prev.isMuted);
            return {
              ...prev,
              unreadCount: (prev.unreadCount || 0) + 1,
              lastMessageAt: message?.createdAt || new Date().toISOString(),
              lastMessageText: preview,
              lastMessageType: type,
              lastMessageSenderId: senderId,
            };
          }
          return prev;
        });

        let matchedContact = false;
        setContacts((prev) =>
          prev.map((c) => {
            if (c.conversationId === conversationId || (!c.conversationId && c.userId === senderId)) {
              matchedContact = true;
              isChatMuted = Boolean(c.isMuted);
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

        if (!isChatMuted) {
          onNotifyRef.current?.(`💬 ${senderName}: ${preview}`);
        }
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

    const handleSettingsUpdated = ({ conversationId, announcementsOnly }) => {
      setFamilyGroup((prev) =>
        prev && prev._id === conversationId ? { ...prev, announcementsOnly } : prev
      );
      setActiveConv((prev) =>
        prev && prev.id === conversationId ? { ...prev, announcementsOnly } : prev
      );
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

    const handleTreeUpdated = (payload) => {
      onTreeSyncEventRef.current?.(payload);
    };

    const handleIncomingCall = ({ fromUserId, fromName, mode, sdp }) => {
      setCallState((prev) => {
        if (prev) return prev; // Busy in another call
        return {
          status: 'incoming',
          peerUserId: fromUserId,
          peerName: fromName || 'Family Member',
          mode: mode === 'video' ? 'video' : 'audio',
          offer: sdp,
          onAccept: () =>
            setCallState((cur) => (cur ? { ...cur, status: 'active' } : cur)),
        };
      });
    };

    setSocketConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('chat:new_message', handleNewMessage);
    socket.on('chat:unread_bump', handleUnreadBump);
    socket.on('chat:message_updated', handleMessageUpdated);
    socket.on('chat:receipt_update', handleReceiptUpdate);
    socket.on('chat:pin_updated', handlePinUpdated);
    socket.on('chat:settings_updated', handleSettingsUpdated);
    socket.on('chat:typing', handleTyping);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('tree:updated', handleTreeUpdated);
    socket.on('call:offer', handleIncomingCall);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('chat:new_message', handleNewMessage);
      socket.off('chat:unread_bump', handleUnreadBump);
      socket.off('chat:message_updated', handleMessageUpdated);
      socket.off('chat:receipt_update', handleReceiptUpdate);
      socket.off('chat:pin_updated', handlePinUpdated);
      socket.off('chat:settings_updated', handleSettingsUpdated);
      socket.off('chat:typing', handleTyping);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('tree:updated', handleTreeUpdated);
      socket.off('call:offer', handleIncomingCall);
    };
  }, [isDemoMode, currentUserId, familyId, isOpen, scrollToBottom, loadConversations]);

  const emitTyping = (isTyping) => {
    if (!activeConv?.id) return;
    const now = Date.now();
    if (isTyping && now - lastTypingEmitRef.current < 1500) return;
    lastTypingEmitRef.current = isTyping ? now : 0;
    const socket = connectChatSocket();
    socket?.emit('chat:typing', { conversationId: activeConv.id, isTyping });
  };

  const handleDraftChange = (val) => {
    setDraft(val);
    if (activeConv?.id && !editingMsg) {
      draftsByConvRef.current[activeConv.id] = val;
    }
    emitTyping(Boolean(val.trim()));

    const mentionMatch = val.match(/@([^\s@]*)$/);
    if (mentionMatch && activeConv?.type === 'family') {
      setMentionQuery(mentionMatch[1].toLowerCase());
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (name) => {
    const updated = draft.replace(/@([^\s@]*)$/, `@${name} `);
    setDraft(updated);
    if (activeConv?.id) draftsByConvRef.current[activeConv.id] = updated;
    setMentionQuery(null);
  };

  const handleSendText = async (e) => {
    if (e) e.preventDefault();
    if (!activeConv?.id || sending) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    emitTyping(false);
    setMentionQuery(null);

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
        draftsByConvRef.current[activeConv.id] = '';
        setReplyTo(null);
        setShowEmojiComposer(false);
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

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
      draftsByConvRef.current[activeConv.id] = '';
      setReplyTo(null);
    } catch (err) {
      onNotify?.(err.message || 'Could not send image.');
    } finally {
      setSending(false);
    }
  };

  const handlePromptSend = async (messageText, stagedFiles = []) => {
    if (!activeConv?.id || sending) return;
    const textToSend = (messageText ?? draft).trim();

    if (stagedFiles && stagedFiles.length > 0) {
      const file = stagedFiles[0];
      setSending(true);
      emitTyping(false);
      setMentionQuery(null);
      try {
        const { file: compressed } = await compressAlbumPhoto(file, 1280, 0.84);
        const uploadRes = await uploadAPI.uploadChatMedia(compressed, compressed.name || 'photo.jpg');
        const res = await chatAPI.sendMessage(activeConv.id, {
          type: 'image',
          text: textToSend,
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
        draftsByConvRef.current[activeConv.id] = '';
        setReplyTo(null);
        setShowEmojiComposer(false);
      } catch (err) {
        onNotify?.(err.message || 'Could not send image.');
      } finally {
        setSending(false);
      }
      return;
    }

    if (textToSend) {
      await handleSendText();
    }
  };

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
    } catch {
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

  const handleReact = async (msgId, emoji) => {
    setActiveMenuMsgId(null);
    try {
      const res = await chatAPI.reactToMessage(msgId, emoji);
      if (res.success && res.message) {
        setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
      }
    } catch {}
  };

  const handleToggleStar = async (msgId) => {
    setActiveMenuMsgId(null);
    try {
      const res = await chatAPI.toggleStarMessage(msgId);
      if (res.success && res.message) {
        setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
      }
    } catch {}
  };

  const handleForwardTo = async (targetConvId, targetLabel) => {
    if (!forwardingMsg) return;
    try {
      await chatAPI.forwardMessage(forwardingMsg._id, targetConvId);
      setForwardingMsg(null);
      onNotify?.(`↪ Forwarded to ${targetLabel}`);
    } catch (err) {
      onNotify?.(err.message || 'Could not forward message.');
    }
  };

  const handleForwardToContact = async (contact) => {
    try {
      let convId = contact.conversationId;
      if (!convId) {
        const dmRes = await chatAPI.openOrCreateDM(contact.userId, familyId);
        convId = dmRes?.conversation?._id;
      }
      if (convId) {
        await handleForwardTo(convId, contact.name);
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not forward message.');
    }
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

  const handleToggleMuteActive = async () => {
    if (!activeConv?.id) return;
    try {
      const res = await chatAPI.toggleMuteConversation(activeConv.id);
      if (res.success) {
        const nextMuted = Boolean(res.isMuted);
        setActiveConv((prev) => (prev ? { ...prev, isMuted: nextMuted } : prev));
        if (activeConv.type === 'family') {
          setFamilyGroup((prev) => (prev ? { ...prev, isMuted: nextMuted } : prev));
        } else {
          setContacts((prev) =>
            prev.map((c) => (c.conversationId === activeConv.id ? { ...c, isMuted: nextMuted } : c))
          );
        }
        onNotify?.(nextMuted ? '🔇 Notifications muted for this chat.' : '🔔 Notifications unmuted for this chat.');
      }
    } catch {}
  };

  const handleToggleAnnouncementsOnly = async () => {
    if (!activeConv?.id || activeConv.type !== 'family' || !isOwner) return;
    try {
      const nextVal = !activeConv.announcementsOnly;
      const res = await chatAPI.updateConversationSettings(activeConv.id, { announcementsOnly: nextVal });
      if (res.success) {
        setActiveConv((prev) => (prev ? { ...prev, announcementsOnly: res.announcementsOnly } : prev));
        setFamilyGroup((prev) => (prev ? { ...prev, announcementsOnly: res.announcementsOnly } : prev));
        onNotify?.(
          res.announcementsOnly
            ? '📢 Announcements-Only enabled: only Owners & Editors can post.'
            : '💬 All family members can send messages again.'
        );
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not update group settings.');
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

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    if (!activeConv?.id || sending) return;
    const q = pollQuestion.trim();
    const opts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!q || opts.length < 2) {
      onNotify?.('Please enter a poll question and at least 2 options.');
      return;
    }

    setSending(true);
    try {
      const res = await chatAPI.sendMessage(activeConv.id, {
        type: 'poll',
        poll: {
          question: q,
          options: opts,
          allowMultiple: pollAllowMultiple,
        },
      });
      if (res.success && res.message) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
        );
        scrollToBottom('smooth');
      }
      setShowPollModal(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      setPollAllowMultiple(false);
    } catch (err) {
      onNotify?.(err.message || 'Could not create poll.');
    } finally {
      setSending(false);
    }
  };

  const handleVotePoll = async (msgId, optionId) => {
    try {
      const res = await chatAPI.votePoll(msgId, optionId);
      if (res.success && res.message) {
        setMessages((prev) => prev.map((m) => (m._id === res.message._id ? res.message : m)));
      }
    } catch (err) {
      onNotify?.(err.message || 'Could not record vote.');
    }
  };

  const handleOpenMediaGallery = async () => {
    if (!activeConv?.id) return;
    if (activeViewTab === 'media') {
      setActiveViewTab('messages');
      return;
    }
    setActiveViewTab('media');
    setLoadingMedia(true);
    try {
      const res = await chatAPI.getMedia(activeConv.id);
      if (res.success) {
        setMediaItems(res.media || []);
      }
    } catch {
      onNotify?.('Could not load shared media gallery.');
    } finally {
      setLoadingMedia(false);
    }
  };

  const startCall = (mode) => {
    if (!activeConv || activeConv.type !== 'dm' || !activeConv.targetUserId) return;
    setCallState({
      status: 'outgoing',
      peerUserId: activeConv.targetUserId,
      peerName: activeConv.title,
      mode,
    });
  };

  const filteredContacts = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      if (sidebarFilter === 'unread' && !(c.unreadCount > 0)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (contactRelationByUserId[c.userId] || '').toLowerCase().includes(q)
      );
    });
  }, [contacts, sidebarSearch, sidebarFilter, contactRelationByUserId]);

  const visibleMessages = useMemo(() => {
    let list = messages;
    if (starredOnly) {
      list = list.filter((m) => (m.starredBy || []).some((u) => u.toString() === currentUserId));
    }
    const q = chatSearchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((m) => (m.text || '').toLowerCase().includes(q));
    }
    return list;
  }, [messages, chatSearchQuery, starredOnly, currentUserId]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    return contacts.filter((c) => c.name.toLowerCase().includes(mentionQuery)).slice(0, 5);
  }, [mentionQuery, contacts]);

  if (!isOpen && !callState) return null;

  const typingList = Object.values(typingUsers);
  const onlineCount = contacts.filter((c) => c.isOnline).length;
  const composerLocked =
    activeConv?.type === 'family' && activeConv?.announcementsOnly && !canPinFamily;

  return (
    <>
      <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Family Messaging"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center sm:p-4"
          onClick={onClose}
        >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-[88dvh] sm:max-w-5xl bg-white dark:bg-slate-900 sm:rounded-3xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.45)] overflow-hidden flex text-slate-900 dark:text-slate-100"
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
              <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-emerald-500/[0.06] via-slate-50/90 to-indigo-500/[0.06] dark:from-emerald-500/[0.09] dark:via-[#202c33] dark:to-indigo-500/[0.08]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm shadow-emerald-500/25">
                    {currentUser?.name?.[0] || 'F'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-sm font-bold truncate">
                        <BlurText text="Family Chat" delayStep={0.05} />
                      </h2>
                      <OnlinePresencePill count={onlineCount} />
                    </div>
                    <p className="text-[10px] flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          socketConnected
                            ? 'bg-emerald-500 animate-pulse'
                            : socketError
                              ? 'bg-rose-500'
                              : 'bg-amber-400 animate-pulse'
                        }`}
                      />
                      {socketConnected ? (
                        <span>Live Connected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => connectChatSocket()}
                          title={socketError || 'Connecting to real-time chat server'}
                          className="hover:underline text-left truncate cursor-pointer"
                        >
                          {socketError ? 'Disconnected • Retry' : 'Connecting live chat...'}
                        </button>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {pushCaps.supported && (
                    <Magnet strength={0.22}>
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={handleToggleWebPush}
                        title={
                          pushSubscribed
                            ? 'Background notifications active (click to disable)'
                            : 'Enable background push notifications'
                        }
                        className={`p-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer active:scale-90 ${
                          pushSubscribed
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {pushSubscribed ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                      </button>
                    </Magnet>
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

              <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#202c33]">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="Search chats, names, relations..."
                    className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                  />
                </div>
                <SlidingTabs
                  layoutId="chat-sidebar-filter"
                  variant="emerald"
                  fullWidth
                  size="sm"
                  activeTab={sidebarFilter}
                  onChange={setSidebarFilter}
                  tabs={[
                    { id: 'all', label: 'All Chats' },
                    {
                      id: 'unread',
                      label:
                        (familyGroup?.unreadCount || 0) +
                          contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0) >
                        0
                          ? `Unread (${
                              (familyGroup?.unreadCount || 0) +
                              contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
                            })`
                          : 'Unread',
                    },
                  ]}
                />
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                {listError && (
                  <div className="m-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                    <p className="font-semibold leading-snug">{listError}</p>
                    <button
                      type="button"
                      onClick={loadConversations}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Retry Connection
                    </button>
                  </div>
                )}

                {loadingList && !familyGroup && !listError && (
                  <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2.5">
                    <WaveBarSpinner size="sm" colorClass="bg-emerald-500" />
                    <span>Loading family chats...</span>
                  </div>
                )}

                {familyGroup && (sidebarFilter !== 'unread' || familyGroup.unreadCount > 0) && (
                  <AnimatedListRow index={0}>
                    <SpotlightCard spotlightColor="rgba(16, 185, 129, 0.16)">
                      <button
                        type="button"
                        onClick={() =>
                          selectConversation({
                            id: familyGroup._id,
                            type: 'family',
                            title: familyGroup.title,
                            subtitle: familyGroup.subtitle,
                            participantCount: familyGroup.participantCount,
                            isMuted: Boolean(familyGroup.isMuted),
                            announcementsOnly: Boolean(familyGroup.announcementsOnly),
                          })
                        }
                        className="relative w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
                      >
                        {activeConv?.id === familyGroup._id && (
                          <motion.span
                            layoutId="active-chat-highlight"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="pointer-events-none absolute inset-0 bg-emerald-50/90 dark:bg-[#2a3942]/95 border-l-4 border-emerald-500 z-0"
                          />
                        )}
                        <div className="relative z-10 w-11 h-11 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-lg shadow-sm shrink-0">
                          🌳
                        </div>
                        <div className="relative z-10 flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs truncate flex items-center gap-1">
                              {familyGroup.title}
                              {familyGroup.isMuted && <VolumeX className="w-3 h-3 text-slate-400" />}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatTime(familyGroup.lastMessageAt)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {familyGroup.lastMessageText || `${familyName || 'Family'} group chat`}
                            </p>
                            {familyGroup.unreadCount > 0 && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                              >
                                {familyGroup.unreadCount}
                              </motion.span>
                            )}
                          </div>
                        </div>
                      </button>
                    </SpotlightCard>
                  </AnimatedListRow>
                )}

                <div className="px-3.5 py-2 bg-slate-50/70 dark:bg-[#0b141a]/40 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Direct Messages ({filteredContacts.length})
                </div>

                {filteredContacts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-2.5">
                    <Users className="w-5 h-5 mx-auto opacity-60" />
                    <p>
                      {sidebarFilter === 'unread'
                        ? 'No unread messages right now.'
                        : 'Invite family members so they can chat in the Family Group & 1-on-1 DMs.'}
                    </p>
                    {sidebarFilter !== 'unread' && onOpenInvite && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenInvite();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Invite Family Members
                      </button>
                    )}
                  </div>
                ) : (
                  filteredContacts.map((contact, idx) => {
                    const relationLabel = contactRelationByUserId[contact.userId];
                    const isActiveDm = activeConv?.targetUserId === contact.userId;
                    return (
                      <AnimatedListRow key={contact.userId} index={idx + 1}>
                        <SpotlightCard spotlightColor="rgba(99, 102, 241, 0.14)">
                          <button
                            type="button"
                            onClick={() => handleSelectRelativeDM(contact)}
                            className="relative w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
                          >
                            {isActiveDm && (
                              <motion.span
                                layoutId="active-chat-highlight"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="pointer-events-none absolute inset-0 bg-emerald-50/90 dark:bg-[#2a3942]/95 border-l-4 border-emerald-500 z-0"
                              />
                            )}
                            <div className="relative z-10 shrink-0">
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

                            <div className="relative z-10 flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-xs truncate flex items-center gap-1">
                                  {contact.name}
                                  {contact.isMuted && <VolumeX className="w-3 h-3 text-slate-400" />}
                                </span>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {formatTime(contact.lastMessageAt)}
                                </span>
                              </div>
                              {relationLabel && (
                                <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                                  {relationLabel}
                                </p>
                              )}
                              <div className="flex items-center justify-between gap-2 mt-0.5">
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {contact.lastMessageText ||
                                    (contact.isOnline ? 'Online now — tap to message' : formatLastSeen(contact.lastSeenAt))}
                                </p>
                                {contact.unreadCount > 0 && (
                                  <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                                  >
                                    {contact.unreadCount}
                                  </motion.span>
                                )}
                              </div>
                            </div>
                          </button>
                        </SpotlightCard>
                      </AnimatedListRow>
                    );
                  })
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
                <div className="relative flex-1 flex flex-col items-center justify-center p-8 text-center space-y-5 bg-slate-50/90 dark:bg-[#222e35] overflow-hidden">
                  {/* Ambient floating aura orbs */}
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -top-20 right-10 w-64 h-64 rounded-full bg-emerald-400/20 blur-3xl"
                  />
                  <motion.div
                    animate={{ scale: [1.1, 0.95, 1.1], opacity: [0.25, 0.45, 0.25] }}
                    transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -bottom-16 left-10 w-64 h-64 rounded-full bg-indigo-400/20 blur-3xl"
                  />

                  <div className="relative">
                    <motion.div
                      animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.4, 0, 0.4] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-3xl border-2 border-emerald-400/50"
                    />
                    <motion.div
                      whileHover={{ scale: 1.08, rotate: 4 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                      className="relative w-20 h-20 rounded-3xl bg-white/95 dark:bg-[#202c33] shadow-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-4xl"
                    >
                      💬
                    </motion.div>
                  </div>

                  <div className="space-y-2 relative z-10">
                    <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                      <BlurText text="F@milyTree Live Messenger" delayStep={0.05} />
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                      Connect your generations in real time with voice notes, photo memories, live family polls, and 1-on-1 audio or video calls.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 max-w-md w-full relative z-10">
                    {[
                      { emoji: '🎙️', title: 'Voice Notes', sub: 'Waveform audio' },
                      { emoji: '📊', title: 'Family Polls', sub: 'Reunion RSVPs' },
                      { emoji: '📹', title: 'HD Calls', sub: '1-on-1 WebRTC' },
                    ].map((card, i) => (
                      <AnimatedListRow key={card.title} index={i}>
                        <SpotlightCard
                          spotlightColor="rgba(16, 185, 129, 0.16)"
                          className="p-3 rounded-2xl bg-white/85 dark:bg-[#1f2c34]/90 border border-slate-200/80 dark:border-slate-700/60 shadow-sm text-center"
                        >
                          <div className="text-xl mb-1">{card.emoji}</div>
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{card.title}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{card.sub}</p>
                        </SpotlightCard>
                      </AnimatedListRow>
                    ))}
                  </div>

                  {familyGroup && (
                    <Magnet strength={0.2}>
                      <button
                        type="button"
                        onClick={() =>
                          selectConversation({
                            id: familyGroup._id,
                            type: 'family',
                            title: familyGroup.title,
                            subtitle: familyGroup.subtitle,
                            participantCount: familyGroup.participantCount,
                            isMuted: Boolean(familyGroup.isMuted),
                            announcementsOnly: Boolean(familyGroup.announcementsOnly),
                          })
                        }
                        className="relative z-10 px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                      >
                        <span>🌳 Open {familyGroup.title}</span>
                      </button>
                    </Magnet>
                  )}
                </div>
              ) : (
                <>
                  {/* Conversation Top Bar */}
                  <div className="px-3 sm:px-4 py-2.5 bg-gradient-to-r from-white/95 via-emerald-50/35 to-white/95 dark:from-[#202c33] dark:via-[#1d2e32] dark:to-[#202c33] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveConv(null)}
                        aria-label="Back to conversations"
                        className="md:hidden p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer active:scale-90 transition-transform"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>

                      <motion.div
                        key={`avatar-${activeConv.id}`}
                        initial={{ scale: 0.85, opacity: 0.6 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm"
                      >
                        {activeConv.type === 'family' ? '🌳' : activeConv.title?.[0] || 'U'}
                      </motion.div>

                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold truncate">
                          <BlurText key={activeConv.id} text={activeConv.title || 'Family Chat'} delayStep={0.035} />
                        </h3>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 truncate font-medium">
                          {typingList.length > 0
                            ? `${typingList.slice(0, 2).join(', ')} typing...`
                            : activeConv.type === 'dm' && contactRelationByUserId[activeConv.targetUserId]
                              ? `${contactRelationByUserId[activeConv.targetUserId]} • ${activeConv.subtitle}`
                              : activeConv.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {activeConv.type === 'dm' && activeConv.targetUserId && (
                        <>
                          <Magnet strength={0.22}>
                            <button
                              type="button"
                              onClick={() => startCall('audio')}
                              title="Voice call"
                              aria-label="Voice call"
                              className="p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 cursor-pointer active:scale-90 transition-transform"
                            >
                              <Phone className="w-4 h-4" />
                            </button>
                          </Magnet>
                          <Magnet strength={0.22}>
                            <button
                              type="button"
                              onClick={() => startCall('video')}
                              title="Video call"
                              aria-label="Video call"
                              className="p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 cursor-pointer active:scale-90 transition-transform"
                            >
                              <Video className="w-4 h-4" />
                            </button>
                          </Magnet>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleOpenMediaGallery}
                        title={activeViewTab === 'media' ? 'Back to messages' : 'Shared media & voice notes'}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          activeViewTab === 'media'
                            ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Images className="w-4 h-4" />
                      </button>

                      {activeConv.type === 'family' && isOwner && (
                        <button
                          type="button"
                          onClick={handleToggleAnnouncementsOnly}
                          title={
                            activeConv.announcementsOnly
                              ? 'Announcements-Only ON (click to unlock for all members)'
                              : 'Lock group chat to Owner/Editor Announcements-Only'
                          }
                          className={`p-2 rounded-xl transition-colors cursor-pointer ${
                            activeConv.announcementsOnly
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Megaphone className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleToggleMuteActive}
                        title={activeConv.isMuted ? 'Unmute chat' : 'Mute chat notifications'}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          activeConv.isMuted
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {activeConv.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setStarredOnly((prev) => !prev)}
                        title={starredOnly ? 'Show all messages' : 'Show starred messages'}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          starredOnly
                            ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${starredOnly ? 'fill-current' : ''}`} />
                      </button>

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

                  {pinnedMessage && (
                    <StarBorder
                      glowColor="from-amber-400 via-emerald-400 to-amber-300"
                      innerClassName="px-3.5 py-2 bg-amber-50/95 dark:bg-[#182229] flex items-center justify-between gap-2 text-xs"
                      className="shrink-0 border-b border-amber-200/70 dark:border-slate-800"
                    >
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
                    </StarBorder>
                  )}

                  {/* Shared Media Gallery View OR Message Timeline */}
                  {activeViewTab === 'media' ? (
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white/80 dark:bg-[#0b141a]">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Shared Photos &amp; Voice Notes
                        </h4>
                        <button
                          type="button"
                          onClick={() => setActiveViewTab('messages')}
                          className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                        >
                          Back to Chat
                        </button>
                      </div>

                      {loadingMedia ? (
                        <div className="py-12 flex items-center justify-center gap-2.5 text-xs text-slate-400">
                          <WaveBarSpinner size="sm" colorClass="bg-emerald-500" />
                          <span>Loading shared media...</span>
                        </div>
                      ) : mediaItems.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                          No photos or voice notes have been shared in this chat yet.
                        </div>
                      ) : (
                        <>
                          {mediaItems.some((m) => m.type === 'image') && (
                            <div className="space-y-2">
                              <p className="text-[11px] font-bold text-slate-500">Photos</p>
                              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {mediaItems
                                  .filter((m) => m.type === 'image')
                                  .map((m) => (
                                    <button
                                      key={m._id}
                                      type="button"
                                      onClick={() => setLightboxImage(m.mediaUrl)}
                                      className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 cursor-pointer hover:opacity-90"
                                    >
                                      <img
                                        src={m.mediaUrl}
                                        alt={m.text || 'Family memory'}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}

                          {mediaItems.some((m) => m.type === 'audio') && (
                            <div className="space-y-2">
                              <p className="text-[11px] font-bold text-slate-500">Voice Notes</p>
                              <div className="space-y-2">
                                {mediaItems
                                  .filter((m) => m.type === 'audio')
                                  .map((m) => (
                                    <div
                                      key={m._id}
                                      className="p-2.5 rounded-2xl bg-slate-100 dark:bg-[#202c33] flex flex-col gap-1"
                                    >
                                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                                        <span className="font-bold">{m.senderId?.name || 'Family Member'}</span>
                                        <span>{formatDayLabel(m.createdAt)} • {formatTime(m.createdAt)}</span>
                                      </div>
                                      <VoiceNotePlayer
                                        src={m.mediaUrl}
                                        durationSec={m.mediaDurationSec}
                                        isOwn={false}
                                      />
                                    </div>
                                  ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                  <div
                    className="flex-1 overflow-y-auto px-3 sm:px-5 py-3 space-y-2"
                    onClick={() => setActiveMenuMsgId(null)}
                  >
                    {hasMore && !starredOnly && (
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
                      <div className="h-full flex items-center justify-center">
                        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/90 dark:bg-[#202c33] shadow-sm border border-slate-200/70 dark:border-slate-700/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                          <KineticRingSpinner size={18} colorClass="text-emerald-500" />
                          <span>Loading conversation...</span>
                        </div>
                      </div>
                    ) : visibleMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                        <motion.div
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="bg-white/95 dark:bg-[#202c33] px-5 py-4 rounded-3xl shadow-sm border border-slate-200/70 dark:border-slate-700/70 text-xs text-slate-500 dark:text-slate-300 max-w-sm space-y-2"
                        >
                          <p className="font-bold text-slate-800 dark:text-white text-sm">
                            {starredOnly
                              ? 'No starred messages yet'
                              : `Start chatting in ${activeConv.title}`}
                          </p>
                          <p>
                            {starredOnly
                              ? 'Star any special photo, quote, or message to bookmark it here.'
                              : 'Tap a quick icebreaker below or drop a photo directly into the prompt box.'}
                          </p>
                        </motion.div>
                        {!starredOnly && !composerLocked && (
                          <div className="flex flex-wrap items-center justify-center gap-2 max-w-md">
                            {[
                              '👋 Hey everyone! How is everyone doing?',
                              '📸 Sharing a quick family update!',
                              '🎂 Let’s plan for upcoming family birthdays!',
                            ].map((starter) => (
                              <SpotlightCard
                                key={starter}
                                spotlightColor="rgba(16, 185, 129, 0.2)"
                                className="rounded-full bg-white/90 dark:bg-[#1F2023] border border-slate-200/80 dark:border-white/10 shadow-sm"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleDraftChange(starter)}
                                  className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                                >
                                  {starter}
                                </button>
                              </SpotlightCard>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      visibleMessages.map((msg, idx) => {
                        const senderObj = msg.senderId || {};
                        const senderIdStr = (senderObj._id || senderObj || '').toString();
                        const isOwn = senderIdStr === currentUserId;
                        const isStarred = (msg.starredBy || []).some((u) => u.toString() === currentUserId);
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

                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.97 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                              onMouseEnter={() => setHoveredMsgId(msg._id)}
                              onMouseLeave={() => setHoveredMsgId((cur) => (cur === msg._id ? null : cur))}
                              className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group relative`}
                            >
                              {/* Floating 21st.dev Quick-Reaction Emoji Dock on Desktop Hover */}
                              <AnimatePresence>
                                {hoveredMsgId === msg._id && !msg.deletedForEveryone && activeMenuMsgId !== msg._id && (
                                  <div
                                    className={`hidden sm:block absolute -top-9 z-30 ${
                                      isOwn ? 'right-1' : 'left-1'
                                    }`}
                                  >
                                    <ClickSpark sparkColor="#10b981">
                                      <FloatingEmojiDock
                                        emojis={QUICK_EMOJIS.slice(0, 6)}
                                        onPick={(em) => handleReact(msg._id, em)}
                                      />
                                    </ClickSpark>
                                  </div>
                                )}
                              </AnimatePresence>

                              <div
                                className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-3 py-2 shadow-sm transition-shadow hover:shadow-md text-xs leading-relaxed ${
                                  isOwn
                                    ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-900 dark:text-slate-100 rounded-tr-sm'
                                    : 'bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 rounded-tl-sm'
                                }`}
                              >
                                {activeConv.type === 'family' && !isOwn && (
                                  <p className="text-[11px] font-bold text-indigo-600 dark:text-emerald-300 mb-0.5">
                                    {senderObj.name || 'Family Member'}
                                  </p>
                                )}

                                {msg.forwarded && !msg.deletedForEveryone && (
                                  <p className="text-[10px] italic text-slate-500 dark:text-slate-300/80 flex items-center gap-1 mb-0.5">
                                    <Forward className="w-3 h-3" /> Forwarded
                                  </p>
                                )}

                                {msg.replyTo?.messageId && !msg.deletedForEveryone && (
                                  <div className="mb-1.5 pl-2.5 pr-2 py-1 rounded-lg bg-black/5 dark:bg-black/25 border-l-4 border-emerald-600 text-[11px]">
                                    <p className="font-bold text-emerald-700 dark:text-emerald-300 truncate">
                                      {msg.replyTo.senderName || 'Relative'}
                                    </p>
                                    <p className="opacity-75 truncate">{msg.replyTo.text}</p>
                                  </div>
                                )}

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

                                    {msg.type === 'poll' && msg.poll?.options?.length > 0 && (() => {
                                      const totalVotes = msg.poll.options.reduce(
                                        (sum, o) => sum + (o.votes?.length || 0),
                                        0
                                      );
                                      return (
                                        <div className="min-w-[220px] sm:min-w-[250px] space-y-2 py-0.5">
                                          <p className="font-bold text-xs flex items-center gap-1.5">
                                            <BarChart2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300 shrink-0" />
                                            <span>{msg.poll.question}</span>
                                          </p>
                                          <div className="space-y-1.5">
                                            {msg.poll.options.map((opt) => {
                                              const votes = opt.votes || [];
                                              const votedByMe = votes.some((v) => v.toString() === currentUserId);
                                              const pct = totalVotes > 0 ? Math.round((votes.length / totalVotes) * 100) : 0;
                                              return (
                                                <ClickSpark key={opt.id} className="w-full" sparkColor="#10b981">
                                                  <button
                                                    type="button"
                                                    onClick={() => handleVotePoll(msg._id, opt.id)}
                                                    className={`w-full relative overflow-hidden rounded-xl border px-2.5 py-1.5 text-left transition-all active:scale-[0.98] cursor-pointer ${
                                                      votedByMe
                                                        ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/50'
                                                        : 'border-black/10 dark:border-white/15 bg-white/60 dark:bg-black/20 hover:bg-white/90'
                                                    }`}
                                                  >
                                                    <div
                                                      className="absolute inset-y-0 left-0 bg-emerald-500/20 dark:bg-emerald-400/20 transition-all duration-300"
                                                      style={{ width: `${pct}%` }}
                                                    />
                                                    <div className="relative flex items-center justify-between gap-2 text-[11px] font-semibold">
                                                      <span className="flex items-center gap-1.5 truncate">
                                                        {votedByMe && <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-300 shrink-0" />}
                                                        <span className="truncate">{opt.text}</span>
                                                      </span>
                                                      <span className="text-[10px] opacity-80 shrink-0">
                                                        {votes.length} ({pct}%)
                                                      </span>
                                                    </div>
                                                  </button>
                                                </ClickSpark>
                                              );
                                            })}
                                          </div>
                                          <p className="text-[10px] opacity-70">
                                            {totalVotes} vote{totalVotes === 1 ? '' : 's'}
                                            {msg.poll.allowMultiple ? ' • Multiple allowed' : ' • Single choice'}
                                          </p>
                                        </div>
                                      );
                                    })()}

                                    {msg.text && msg.type !== 'poll' && (
                                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                    )}
                                  </>
                                )}

                                <div className="flex items-center justify-end gap-1 mt-0.5 text-[10px] text-slate-500 dark:text-slate-300/75 select-none">
                                  {isStarred && <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />}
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

                                {Object.keys(reactionCounts).length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1 -mb-1">
                                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                                      <ClickSpark key={emoji} sparkColor="#10b981">
                                        <motion.button
                                          type="button"
                                          initial={{ scale: 0.7 }}
                                          animate={{ scale: 1 }}
                                          whileTap={{ scale: 0.85 }}
                                          onClick={() => handleReact(msg._id, emoji)}
                                          className="px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] shadow-sm flex items-center gap-0.5 cursor-pointer"
                                        >
                                          <span>{emoji}</span>
                                          {count > 1 && <span className="text-[10px] font-bold">{count}</span>}
                                        </motion.button>
                                      </ClickSpark>
                                    ))}
                                  </div>
                                )}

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
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setForwardingMsg(msg);
                                        setActiveMenuMsgId(null);
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                    >
                                      <Forward className="w-3.5 h-3.5" /> Forward
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStar(msg._id)}
                                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                    >
                                      <Star className="w-3.5 h-3.5" /> {isStarred ? 'Unstar' : 'Star message'}
                                    </button>
                                    {isOwn && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setInfoMsg(msg);
                                          setActiveMenuMsgId(null);
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-medium cursor-pointer"
                                      >
                                        <Info className="w-3.5 h-3.5" /> Message info
                                      </button>
                                    )}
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
                                    {(isOwn || (activeConv.type === 'family' && isOwner)) && (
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
                            </motion.div>
                          </React.Fragment>
                        );
                      })
                    )}
                    <AnimatePresence>
                      {typingList.length > 0 && (
                        <div className="flex justify-start pt-1">
                          <TypingDotsPill namesText={typingList.slice(0, 2).join(', ')} />
                        </div>
                      )}
                    </AnimatePresence>
                    <div ref={messagesEndRef} />
                  </div>
                  )}

                  {/* @Mention Suggestions Strip */}
                  {mentionSuggestions.length > 0 && (
                    <div className="px-3 py-1.5 bg-white dark:bg-[#1f2c34] border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
                      <span className="text-[10px] font-bold text-slate-400 shrink-0">Tag:</span>
                      {mentionSuggestions.map((c) => (
                        <button
                          key={c.userId}
                          type="button"
                          onClick={() => insertMention(c.name)}
                          className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold shrink-0 cursor-pointer hover:bg-indigo-100"
                        >
                          @{c.name}
                        </button>
                      ))}
                    </div>
                  )}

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

                  {showEmojiComposer && !composerLocked && (
                    <div className="px-3 py-2 bg-white dark:bg-[#202c33] border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 shrink-0">
                      {COMPOSER_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => handleDraftChange(`${draft}${em}`)}
                          className="text-lg hover:scale-125 transition-transform cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  {showEventPicker && !composerLocked && (
                    <div className="px-3 py-2 bg-amber-50/90 dark:bg-[#1b272e] border-t border-amber-200/70 dark:border-slate-800 space-y-1.5 shrink-0 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px] text-amber-800 dark:text-amber-300">
                          Roll Family Info / Upcoming Events
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowEventPicker(false)}
                          className="text-[11px] text-slate-500 hover:text-slate-700"
                        >
                          Close
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleDraftChange('📢 Family Announcement: ');
                            setShowEventPicker(false);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 font-semibold text-[11px] cursor-pointer hover:bg-amber-100/60"
                        >
                          📢 Family Announcement
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleDraftChange('🏡 Family Gathering / Reunion Update: ');
                            setShowEventPicker(false);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 font-semibold text-[11px] cursor-pointer hover:bg-amber-100/60"
                        >
                          🏡 Reunion Update
                        </button>
                        {milestones.slice(0, 3).map((ms) => (
                          <button
                            key={ms.id}
                            type="button"
                            onClick={() => {
                              const emoji = ms.type === 'birthday' ? '🎂' : ms.type === 'anniversary' ? '💍' : '🕯️';
                              const when = ms.daysUntil === 0 ? 'Today!' : ms.daysUntil === 1 ? 'Tomorrow' : `on ${ms.dateLabel}`;
                              handleDraftChange(`${emoji} Reminder: ${ms.title} — ${ms.subtitle} (${when})`);
                              setShowEventPicker(false);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 font-semibold text-[11px] cursor-pointer hover:bg-emerald-50"
                          >
                            {ms.type === 'birthday' ? '🎂' : ms.type === 'anniversary' ? '💍' : '🕯️'} {ms.title} ({ms.dateLabel})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <PromptInputBox
                    value={draft}
                    onChange={handleDraftChange}
                    onSend={handlePromptSend}
                    isLoading={sending}
                    composerLocked={composerLocked}
                    isRecording={isRecording}
                    recordingSec={recordingSec}
                    formatDuration={formatDuration}
                    onStartRecording={startVoiceRecording}
                    onFinishRecording={finishVoiceRecording}
                    showEmojiComposer={showEmojiComposer}
                    onToggleEmoji={() => setShowEmojiComposer((prev) => !prev)}
                    showEventPicker={showEventPicker}
                    onToggleEventPicker={() => setShowEventPicker((prev) => !prev)}
                    onOpenPollModal={() => setShowPollModal(true)}
                    onQuickMention={
                      activeConv?.type === 'family'
                        ? () =>
                            handleDraftChange(
                              draft && !draft.endsWith(' ') ? `${draft} @` : `${draft}@`
                            )
                        : undefined
                    }
                  />
                </>
              )}
            </section>
          </>
        )}
      </motion.div>

      {/* Photo Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
        >
          <img src={lightboxImage} alt="Preview" className="max-w-full max-h-[90dvh] rounded-2xl object-contain" />
        </div>
      )}

      {/* Message Info Modal (Read / Delivered breakdown) */}
      {infoMsg && (
        <div
          onClick={() => setInfoMsg(null)}
          className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Message Info</h4>
              <button type="button" onClick={() => setInfoMsg(null)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className="font-bold text-sky-500 flex items-center gap-1.5 mb-1">
                <CheckCheck className="w-4 h-4" /> Read by
              </p>
              <div className="space-y-1 text-slate-600 dark:text-slate-300">
                {(infoMsg.readBy || []).filter((u) => u.toString() !== currentUserId).length === 0 ? (
                  <p className="text-slate-400 italic">No one has read this yet.</p>
                ) : (
                  (infoMsg.readBy || [])
                    .filter((u) => u.toString() !== currentUserId)
                    .map((u) => <p key={u}>• {userNameById[u.toString()] || 'Family Member'}</p>)
                )}
              </div>
            </div>
            <div>
              <p className="font-bold text-slate-500 flex items-center gap-1.5 mb-1">
                <CheckCheck className="w-4 h-4" /> Delivered to
              </p>
              <div className="space-y-1 text-slate-600 dark:text-slate-300">
                {(infoMsg.deliveredTo || []).filter((u) => u.toString() !== currentUserId).length === 0 ? (
                  <p className="text-slate-400 italic">Waiting for recipient device...</p>
                ) : (
                  (infoMsg.deliveredTo || [])
                    .filter((u) => u.toString() !== currentUserId)
                    .map((u) => <p key={u}>• {userNameById[u.toString()] || 'Family Member'}</p>)
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forward Message Modal */}
      {forwardingMsg && (
        <div
          onClick={() => setForwardingMsg(null)}
          className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Forward Message To</h4>
              <button type="button" onClick={() => setForwardingMsg(null)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {familyGroup && (
                <button
                  type="button"
                  onClick={() => handleForwardTo(familyGroup._id, familyGroup.title)}
                  className="w-full py-2.5 px-2 flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-left font-bold cursor-pointer"
                >
                  <span>🌳</span>
                  <span>{familyGroup.title}</span>
                </button>
              )}
              {contacts.map((c) => (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => handleForwardToContact(c)}
                  className="w-full py-2.5 px-2 flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-left font-semibold cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-[10px] font-bold">
                    {c.name?.[0] || 'U'}
                  </span>
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Family Poll Modal */}
      {showPollModal && (
        <div
          onClick={() => setShowPollModal(false)}
          className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreatePoll}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-emerald-600" />
                <span>Create Family Poll / RSVP</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowPollModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500">Question</label>
              <input
                type="text"
                required
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="e.g. Which date works best for our reunion?"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500">Options</label>
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    required={idx < 2}
                    value={opt}
                    onChange={(e) => {
                      const next = [...pollOptions];
                      next[idx] = e.target.value;
                      setPollOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 6 && (
                <button
                  type="button"
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  + Add option
                </button>
              )}
            </div>

            <div className="pt-0.5">
              <SquishSwitch
                size="sm"
                checked={pollAllowMultiple}
                onChange={setPollAllowMultiple}
                label="Allow multiple answers"
                activeColor="bg-emerald-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPollModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                Post Poll
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
      )}
      </AnimatePresence>

      {/* 1-on-1 WebRTC Voice / Video Call Overlay (active anywhere on /tree) */}
      <CallOverlay
        callState={callState}
        onClose={() => setCallState(null)}
        onNotify={onNotify}
      />
    </>
  );
}
