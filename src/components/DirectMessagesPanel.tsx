import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Download,
  ImagePlus,
  Loader2,
  MessageSquareHeart,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  AtSign,
  X,
  ZoomIn,
  Camera,
} from 'lucide-react';
import { DmContact, DmConversationSummary, DmMessage, User } from '../types';
import { checkProfanity } from '../utils/profanityFilter';
import { RobiUserAvatar } from './RobiMascotIcon';
import { auth } from '../firebase';
import {
  compressImageFileToDataUrl,
  deleteDmMessageInFirestore,
  fetchDmConversationsFromFirestore,
  fetchDmMessagesFromFirestore,
  getOrCreateDmConversationInFirestore,
  markDmConversationReadInFirestore,
  searchDmContactsInFirestore,
  sendDmMessageInFirestore,
  subscribeDmConversationsFromFirestore,
  subscribeDmMessagesFromFirestore,
} from '../services/firestoreSocial';

interface DirectMessagesPanelProps {
  user: User | null;
  initialTargetUserId?: string | null;
  onClearInitialTargetUser?: () => void;
  onUnreadCountChange?: (count: number) => void;
  onOpenAuth?: () => void;
  onOpenProfile?: (userId: string) => void;
}

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

function formatDmClock(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
}

function getRoleTag(contact: DmContact) {
  if (contact.role === 'admin') {
    return (
      <span className="px-2 py-0.5 rounded-lg bg-[#0D84FF] text-white text-[10px] font-bold">
        Super okulGO
      </span>
    );
  }
  if (contact.role === 'teacher') {
    return (
      <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
        Öğretmen{contact.branch ? ` · ${contact.branch}` : ''}
      </span>
    );
  }
  if (contact.subscriptionTier === 'pro') {
    return (
      <span className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[10px] font-bold">
        Pro
      </span>
    );
  }
  if (contact.subscriptionTier === 'plus') {
    return (
      <span className="px-2 py-0.5 rounded-lg bg-violet-100 dark:bg-[#231B3E] text-violet-600 dark:text-violet-300 text-[10px] font-bold">
        Plus
      </span>
    );
  }
  return null;
}

const DmPhotoBubbleImage: React.FC<{
  src: string;
  alt: string;
  isMine: boolean;
  onZoom: () => void;
}> = ({ src, alt, isMine, onZoom }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`rounded-2xl p-3 flex items-center gap-2 text-xs font-bold border ${
          isMine
            ? 'bg-white/15 border-white/25 text-white'
            : 'bg-slate-200/70 dark:bg-[#151F32] border-slate-300 dark:border-[#2D4060] text-slate-600 dark:text-slate-300'
        }`}
      >
        <Camera className="w-4 h-4 shrink-0" />
        <span>Fotoğraf yüklenemedi veya silindi.</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onZoom}
      className="group relative block rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 max-w-[260px] sm:max-w-[300px] cursor-pointer focus:outline-none"
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full max-h-[280px] object-cover block transition-transform duration-200 group-hover:scale-[1.02]"
      />
      <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
        <ZoomIn className="w-3.5 h-3.5" />
      </span>
    </button>
  );
};

export const DirectMessagesPanel: React.FC<DirectMessagesPanelProps> = ({
  user,
  initialTargetUserId,
  onClearInitialTargetUser,
  onUnreadCountChange,
  onOpenAuth,
  onOpenProfile,
}) => {
  const [sidebarMode, setSidebarMode] = useState<'chats' | 'search'>('chats');
  const [searchQuery, setSearchQuery] = useState('');
  const [usernameSearchQuery, setUsernameSearchQuery] = useState('');
  const [searchingUsername, setSearchingUsername] = useState(false);
  const [conversations, setConversations] = useState<DmConversationSummary[]>([]);
  const [contacts, setContacts] = useState<DmContact[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [peerTypingConvId, setPeerTypingConvId] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    name?: string;
    senderName: string;
    createdAt: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeConvIdRef = useRef<string | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const peerTypingTimeoutRef = useRef<number | null>(null);
  const lastTypingSentAtRef = useRef<number>(0);

  activeConvIdRef.current = activeConvId;

  const liveProfanityCheck = useMemo(() => checkProfanity(draftText), [draftText]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const scrollToBottom = useCallback((smooth = true) => {
    window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    });
  }, []);

  const myUid = user ? auth.currentUser?.uid || user.firebaseUid || user.id : '';

  const fetchConversations = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoadingList(true);
      try {
        const { conversations: list, unreadCount } = await fetchDmConversationsFromFirestore(user);
        setConversations(list);
        if (onUnreadCountChange) onUnreadCountChange(unreadCount);
      } catch (err) {
        console.error('Failed to load DM conversations:', err);
      } finally {
        if (!silent) setLoadingList(false);
      }
    },
    [user, onUnreadCountChange]
  );

  const searchContactsByUsername = useCallback(
    async (rawQuery: string) => {
      const cleaned = rawQuery.trim().replace(/^@+/, '');
      if (!user || cleaned.length < 2) {
        setContacts([]);
        setSearchingUsername(false);
        return;
      }
      setSearchingUsername(true);
      try {
        const found = await searchDmContactsInFirestore(cleaned, user);
        setContacts(found);
      } catch (err) {
        console.error('Failed to search DM contacts:', err);
        setContacts([]);
      } finally {
        setSearchingUsername(false);
      }
    },
    [user]
  );

  const markConversationRead = useCallback(
    async (convId: string) => {
      if (!myUid) return;
      try {
        await markDmConversationReadInFirestore(convId, myUid);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
      } catch {
        // ignore transient read receipt error
      }
    },
    [myUid]
  );

  const openConversationById = useCallback(
    async (convId: string) => {
      setActiveConvId(convId);
      setErrorBanner(null);
      setLoadingMessages(true);
      try {
        const msgs = await fetchDmMessagesFromFirestore(convId);
        setMessages(msgs);
        scrollToBottom(false);
        await markConversationRead(convId);
      } catch (err) {
        console.error('Failed to fetch DM messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    },
    [markConversationRead, scrollToBottom]
  );

  const startConversationWithUser = useCallback(
    async (targetUserId: string) => {
      if (!user || targetUserId === myUid || targetUserId === user.id) return;
      setErrorBanner(null);
      try {
        const conv = await getOrCreateDmConversationInFirestore(user, targetUserId);
        setConversations((prev) => {
          const rest = prev.filter((c) => c.id !== conv.id);
          return [conv, ...rest];
        });
        setSidebarMode('chats');
        await openConversationById(conv.id);
      } catch (err: any) {
        setErrorBanner(err?.message || 'Sohbet başlatılamadı.');
      }
    },
    [user, myUid, openConversationById]
  );

  // Initial load + live Firestore conversations subscription
  useEffect(() => {
    if (!user || !myUid) return;
    setLoadingList(true);
    setWsConnected(true);
    const unsub = subscribeDmConversationsFromFirestore(myUid, (list, unreadCount) => {
      setConversations(list);
      setLoadingList(false);
      if (onUnreadCountChange) onUnreadCountChange(unreadCount);
    });
    return () => {
      unsub();
    };
  }, [user?.id, myUid, onUnreadCountChange]);

  // Debounced username-only search
  useEffect(() => {
    if (sidebarMode !== 'search') return;
    const cleaned = usernameSearchQuery.trim().replace(/^@+/, '');
    if (cleaned.length < 2) {
      setContacts([]);
      setSearchingUsername(false);
      return;
    }
    setSearchingUsername(true);
    const timer = window.setTimeout(() => {
      searchContactsByUsername(cleaned);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [sidebarMode, usernameSearchQuery, searchContactsByUsername]);

  // Handle jump from leaderboard or notification
  useEffect(() => {
    if (!user || !initialTargetUserId) return;
    startConversationWithUser(initialTargetUserId).finally(() => {
      if (onClearInitialTargetUser) onClearInitialTargetUser();
    });
  }, [user?.id, initialTargetUserId, startConversationWithUser, onClearInitialTargetUser]);

  // Cleanup preview blob URL
  useEffect(() => {
    return () => {
      if (pendingPhotoPreview) {
        URL.revokeObjectURL(pendingPhotoPreview);
      }
    };
  }, [pendingPhotoPreview]);

  // Real-time Firestore listener for active conversation messages (no WebSocket backend needed!)
  useEffect(() => {
    if (!user || !activeConvId) return;
    const unsub = subscribeDmMessagesFromFirestore(activeConvId, (liveMsgs) => {
      setMessages(liveMsgs);
      setLoadingMessages(false);
      scrollToBottom(true);
      if (myUid && liveMsgs.some((m) => m.recipientId === myUid && !m.readAt)) {
        void markConversationRead(activeConvId);
      }
    });
    return () => {
      unsub();
    };
  }, [user?.id, myUid, activeConvId, markConversationRead, scrollToBottom]);

  // Lightbox Escape key
  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

  const attachPhotoFile = (file: File | null | undefined) => {
    if (!file) return;
    setErrorBanner(null);
    if (!ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())) {
      setErrorBanner('Yalnızca JPEG, PNG, WEBP veya GIF formatında fotoğraflar gönderebilirsiniz.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setErrorBanner('Gönderilecek fotoğraf boyutu en fazla 8 MB olabilir.');
      return;
    }
    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }
    setPendingPhotoFile(file);
    setPendingPhotoPreview(URL.createObjectURL(file));
  };

  const clearPendingPhoto = () => {
    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }
    setPendingPhotoFile(null);
    setPendingPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const notifyTyping = (isTyping: boolean) => {
    if (!activeConvId || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    if (isTyping && now - lastTypingSentAtRef.current < 1200) return;
    lastTypingSentAtRef.current = now;
    try {
      wsRef.current.send(
        JSON.stringify({
          type: 'dm:typing',
          conversationId: activeConvId,
          isTyping,
        })
      );
    } catch {
      // ignore
    }
  };

  const handleDraftChange = (val: string) => {
    setDraftText(val);
    if (errorBanner) setErrorBanner(null);
    if (val.trim()) {
      notifyTyping(true);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => {
        notifyTyping(false);
      }, 2200);
    } else {
      notifyTyping(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user || !activeConvId || sending) return;

    const trimmed = draftText.trim();
    if (!trimmed && !pendingPhotoFile) return;

    if (trimmed) {
      const check = checkProfanity(trimmed);
      if (check.hasProfanity) {
        setErrorBanner(
          check.reason ||
            'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.'
        );
        return;
      }
    }

    setSending(true);
    setErrorBanner(null);
    notifyTyping(false);

    try {
      const recipientId = activeConversation?.otherUser.id || '';
      if (!recipientId) {
        setErrorBanner('Alıcı bulunamadı.');
        return;
      }
      let imageUrl: string | undefined;
      let imageName: string | undefined;
      if (pendingPhotoFile) {
        imageUrl = await compressImageFileToDataUrl(pendingPhotoFile);
        imageName = pendingPhotoFile.name;
      }
      const savedMsg = await sendDmMessageInFirestore({
        convId: activeConvId,
        sender: user,
        recipientId,
        text: trimmed,
        imageUrl,
        imageName,
      });
      setMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) return prev;
        return [...prev, savedMsg];
      });
      setDraftText('');
      clearPendingPhoto();
      scrollToBottom(true);
      void fetchConversations(true);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Bağlantı hatası nedeniyle mesaj gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeConvId) return;
    try {
      await deleteDmMessageInFirestore(activeConvId, messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      void fetchConversations(true);
    } catch {
      // ignore
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          attachPhotoFile(file);
          break;
        }
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    if (!activeConvId) return;
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      attachPhotoFile(file);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return conversations;
    return conversations.filter((c) => {
      const u = c.otherUser;
      return (
        u.name.toLocaleLowerCase('tr-TR').includes(q) ||
        (u.username || '').toLocaleLowerCase('tr-TR').includes(q) ||
        (u.grade || '').toLocaleLowerCase('tr-TR').includes(q) ||
        (u.school || '').toLocaleLowerCase('tr-TR').includes(q) ||
        c.lastMessageText.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [conversations, searchQuery]);

  const cleanUsernameSearch = usernameSearchQuery.trim().replace(/^@+/, '');

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-[30px] soft-glass-card p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#0D84FF]/15 text-[#0D84FF] mx-auto flex items-center justify-center">
            <MessageSquareHeart className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            okulGO Direkt Mesajlar (DM)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Arkadaşlarınla ve öğretmenlerinle güvenli şekilde mesajlaşmak ve soru fotoğrafı paylaşmak için giriş yap.
          </p>
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-sm font-bold cursor-pointer shadow-md"
            >
              Giriş Yap / Kayıt Ol
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-4">
      {/* Header Strip */}
      <div className="rounded-[28px] soft-glass-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-md">
            <MessageSquareHeart className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                Direkt Mesajlar (DM)
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${
                  wsConnected
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-200 dark:bg-[#1D2A42] text-slate-600 dark:text-slate-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                {wsConnected ? 'Canlı' : 'Bağlanıyor'}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Arkadaşlarınla ders notu ve soru fotoğrafı paylaş · E-posta adresleri gizlidir
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50/90 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Tüm Dillerde Küfür &amp; Hakaret Koruması Aktif</span>
        </div>
      </div>

      {/* Main Split Container */}
      <div className="rounded-[30px] soft-glass-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px] h-[calc(100dvh-235px)] max-h-[760px]">
        {/* Left Sidebar: Conversations & Members */}
        <div
          className={`md:col-span-5 lg:col-span-4 border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-[#24344E] flex flex-col min-h-0 ${
            activeConvId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Search + Segmented Switcher */}
          <div className="p-3.5 space-y-2.5 border-b border-slate-200/70 dark:border-[#24344E]">
            {sidebarMode === 'chats' ? (
              <div className="flex items-center gap-2 px-3.5 h-10 rounded-2xl soft-glass-sub">
                <Search className="w-4 h-4 text-[#0D84FF] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Sohbetlerinde ara..."
                  aria-label="Mevcut sohbetlerde ara"
                  className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3.5 h-10 rounded-2xl soft-glass-sub border border-[#0D84FF]/40">
                <AtSign className="w-4 h-4 text-[#0D84FF] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={usernameSearchQuery}
                  onChange={(e) => setUsernameSearchQuery(e.target.value)}
                  placeholder="@kullanıcı_adı yazarak ara..."
                  aria-label="Kullanıcı adıyla üye ara"
                  className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {usernameSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setUsernameSearchQuery('');
                      setContacts([]);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl soft-glass-sub">
              <button
                type="button"
                onClick={() => setSidebarMode('chats')}
                className={`h-8 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  sidebarMode === 'chats'
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <MessageSquareHeart className="w-3.5 h-3.5" />
                <span>Sohbetler ({conversations.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarMode('search')}
                className={`h-8 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  sidebarMode === 'search'
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <AtSign className="w-3.5 h-3.5" />
                <span>@Kullanıcı Ara</span>
              </button>
            </div>
          </div>

          {/* List Body */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {loadingList && sidebarMode === 'chats' ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#0D84FF]" />
                <span>Sohbetler yükleniyor...</span>
              </div>
            ) : sidebarMode === 'chats' ? (
              filteredConversations.length > 0 ? (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConvId;
                  const peer = conv.otherUser;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => openConversationById(conv.id)}
                      className={`w-full p-2.5 rounded-2xl text-left flex items-center gap-3 transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-md'
                          : 'border-transparent hover:bg-white/70 dark:hover:bg-white/5 text-slate-900 dark:text-white'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <RobiUserAvatar avatarConfig={peer.avatarConfig} sizeClass="w-11 h-11 rounded-2xl" />
                        {peer.isOnline && (
                          <span
                            title="Çevrimiçi"
                            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#151F32]"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold truncate">{peer.name}</span>
                          <span
                            className={`text-[10px] font-bold shrink-0 tabular-nums ${
                              isActive ? 'text-sky-100' : 'text-slate-400'
                            }`}
                          >
                            {formatDmClock(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span
                            className={`text-[11px] font-medium truncate flex items-center gap-1 ${
                              isActive ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {conv.lastMessageHasImage && <Camera className="w-3 h-3 shrink-0" />}
                            <span className="truncate">
                              {conv.lastMessageText
                                ? conv.lastMessageText
                                : conv.lastMessageHasImage
                                ? 'Fotoğraf'
                                : peer.username
                                ? `@${peer.username} · Sohbete başla`
                                : 'Sohbete başla'}
                            </span>
                          </span>
                          {conv.unreadCount > 0 && (
                            <span
                              className={`px-1.5 min-w-[20px] h-5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums shrink-0 ${
                                isActive ? 'bg-white text-[#0D84FF]' : 'bg-[#0D84FF] text-white'
                              }`}
                            >
                              {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="py-10 px-4 text-center space-y-3">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {searchQuery
                      ? 'Aramana uygun sohbet bulunamadı.'
                      : 'Henüz direkt mesaj sohbetin yok.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSidebarMode('search')}
                    className="px-4 py-2 rounded-2xl bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <AtSign className="w-3.5 h-3.5" />
                    <span>@KullanıcıAdı ile Mesaj Başlat</span>
                  </button>
                </div>
              )
            ) : cleanUsernameSearch.length < 2 ? (
              <div className="py-10 px-4 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] mx-auto flex items-center justify-center">
                  <AtSign className="w-5 h-5" />
                </div>
                <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                  Kullanıcı Adı ile Ara
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  Üye gizliliği gereği tüm üyeler listelenmez. Mesaj atmak istediğin kişinin{' '}
                  <strong className="text-[#0D84FF] dark:text-sky-300">@kullanıcı_adını</strong>{' '}
                  yukarıya yaz (en az 2 karakter).
                </p>
              </div>
            ) : searchingUsername ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#0D84FF]" />
                <span>@{cleanUsernameSearch} aranıyor...</span>
              </div>
            ) : contacts.length > 0 ? (
              contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => startConversationWithUser(contact.id)}
                  className="w-full p-2.5 rounded-2xl text-left flex items-center gap-3 transition-all cursor-pointer border border-transparent hover:bg-white/70 dark:hover:bg-white/5"
                >
                  <div className="relative shrink-0">
                    <RobiUserAvatar avatarConfig={contact.avatarConfig} sizeClass="w-11 h-11 rounded-2xl" />
                    {contact.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#151F32]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-300 truncate">
                        @{contact.username || 'uye'}
                      </span>
                      {getRoleTag(contact)}
                    </div>
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                      {contact.name} · {contact.grade}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[11px] font-bold shrink-0">
                    Mesaj
                  </span>
                </button>
              ))
            ) : (
              <div className="py-10 px-4 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                <span className="text-[#0D84FF]">@{cleanUsernameSearch}</span> ile eşleşen kullanıcı bulunamadı.
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Active Chat Thread */}
        <div
          onDragOver={(e) => {
            if (!activeConvId) return;
            e.preventDefault();
            setIsDraggingPhoto(true);
          }}
          onDragLeave={() => setIsDraggingPhoto(false)}
          onDrop={handleDrop}
          className={`md:col-span-7 lg:col-span-8 flex flex-col min-h-0 relative ${
            activeConvId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {isDraggingPhoto && activeConvId && (
            <div className="absolute inset-0 z-30 bg-[#0D84FF]/20 backdrop-blur-sm border-2 border-dashed border-[#0D84FF] rounded-3xl m-2 flex flex-col items-center justify-center gap-2 pointer-events-none">
              <ImagePlus className="w-10 h-10 text-[#0D84FF]" />
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                Fotoğrafı buraya bırakarak ekle
              </span>
            </div>
          )}

          {activeConversation ? (
            <>
              {/* Conversation Peer Header */}
              <div className="px-4 py-3 border-b border-slate-200/80 dark:border-[#24344E] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConvId(null);
                      setMessages([]);
                    }}
                    aria-label="Sohbet listesine dön"
                    className="md:hidden w-9 h-9 rounded-xl soft-glass-sub flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenProfile?.(activeConversation.otherUser.id)}
                    className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                    title="Tam Ekran Profili Gör"
                  >
                    <div className="relative shrink-0">
                      <RobiUserAvatar
                        avatarConfig={activeConversation.otherUser.avatarConfig}
                        sizeClass="w-10 h-10 rounded-2xl"
                      />
                      {activeConversation.otherUser.isOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#151F32]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-[#0D84FF] transition-colors truncate">
                          {activeConversation.otherUser.name}
                        </h2>
                        {activeConversation.otherUser.username && (
                          <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300">
                            @{activeConversation.otherUser.username}
                          </span>
                        )}
                        {getRoleTag(activeConversation.otherUser)}
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {peerTypingConvId === activeConversation.id ? (
                          <span className="text-[#0D84FF] font-bold">Yazıyor...</span>
                        ) : activeConversation.otherUser.isOnline ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            Çevrimiçi · {activeConversation.otherUser.grade}
                          </span>
                        ) : (
                          <span>
                            {activeConversation.otherUser.grade}
                            {activeConversation.otherUser.school
                              ? ` · ${activeConversation.otherUser.school}`
                              : ''}
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl soft-glass-sub text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  <Sparkles className="w-3 h-3 text-[#0D84FF]" />
                  <span>Fotoğraf &amp; Metin</span>
                </span>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-3">
                {loadingMessages ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0D84FF]" />
                    <span>Mesajlar yükleniyor...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] flex items-center justify-center">
                      <MessageSquareHeart className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {activeConversation.otherUser.name} ile sohbet başlat!
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-sm">
                      Ders sorusu, not veya fotoğraf paylaşabilirsin. Her dildeki küfür ve hakaretler otomatik engellenir.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === user.id;
                    const canDelete = isMine || user.role === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`group max-w-[85%] sm:max-w-[74%] rounded-[22px] px-3.5 py-2.5 shadow-sm space-y-2 ${
                            isMine
                              ? 'bg-[#0D84FF] text-white rounded-br-md'
                              : 'soft-glass-sub text-slate-900 dark:text-white rounded-bl-md'
                          }`}
                        >
                          {msg.imageUrl && (
                            <DmPhotoBubbleImage
                              src={msg.imageUrl}
                              alt={msg.imageName || 'Gönderilen fotoğraf'}
                              isMine={isMine}
                              onZoom={() =>
                                setLightboxImage({
                                  url: msg.imageUrl!,
                                  name: msg.imageName,
                                  senderName: msg.senderName,
                                  createdAt: msg.createdAt,
                                })
                              }
                            />
                          )}

                          {msg.text && (
                            <p className="text-[13px] font-medium whitespace-pre-wrap break-words leading-relaxed">
                              {msg.text}
                            </p>
                          )}

                          <div
                            className={`flex items-center justify-end gap-1.5 text-[10px] font-bold ${
                              isMine ? 'text-sky-100' : 'text-slate-400'
                            }`}
                          >
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(msg.id)}
                                title="Mesajı sil"
                                aria-label="Mesajı sil"
                                className={`opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-0.5 rounded cursor-pointer ${
                                  isMine
                                    ? 'hover:bg-white/20 text-white'
                                    : 'hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500'
                                }`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                            <span className="tabular-nums">{formatDmClock(msg.createdAt)}</span>
                            {isMine && (
                              <span title={msg.readAt ? 'Görüldü' : 'Gönderildi'}>
                                {msg.readAt ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-white" />
                                ) : (
                                  <Check className="w-3.5 h-3.5 text-sky-100/80" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {peerTypingConvId === activeConversation.id && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl soft-glass-sub px-4 py-2 text-xs font-bold text-[#0D84FF] inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D84FF] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D84FF] animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D84FF] animate-bounce [animation-delay:300ms]" />
                      <span className="ml-1">{activeConversation.otherUser.name.split(' ')[0]} yazıyor</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Moderation / Error Warning */}
              {(liveProfanityCheck.hasProfanity || errorBanner) && (
                <div className="mx-3.5 sm:mx-5 mb-2 px-3.5 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2 shrink-0">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
                  <span className="flex-1">
                    {errorBanner || liveProfanityCheck.reason}
                  </span>
                </div>
              )}

              {/* Pending Photo Attachment Preview */}
              {pendingPhotoPreview && pendingPhotoFile && (
                <div className="mx-3.5 sm:mx-5 mb-2 p-2.5 rounded-2xl soft-glass-sub flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={pendingPhotoPreview}
                      alt="Seçilen fotoğraf"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-300 dark:border-[#2D4060] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {pendingPhotoFile.name || 'fotoğraf.png'}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {(pendingPhotoFile.size / (1024 * 1024)).toFixed(2)} MB · Gönderilmeye hazır
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearPendingPhoto}
                    aria-label="Fotoğrafı kaldır"
                    className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-[#24344E] flex items-end gap-2 shrink-0"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => attachPhotoFile(e.target.files?.[0])}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Fotoğraf Gönder (En fazla 8 MB · Sürükle veya Yapıştır)"
                  aria-label="Fotoğraf Ekle"
                  className="w-11 h-11 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-[#0D84FF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <ImagePlus className="w-5 h-5" />
                </button>

                <div className="flex-1 rounded-2xl soft-glass-sub px-3.5 py-2 flex items-center">
                  <textarea
                    rows={1}
                    value={draftText}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    onPaste={handlePaste}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    maxLength={2000}
                    placeholder="Mesajını yaz veya fotoğraf yapıştır..."
                    className="w-full max-h-28 bg-transparent text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none resize-none leading-snug"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    sending ||
                    liveProfanityCheck.hasProfanity ||
                    (!draftText.trim() && !pendingPhotoFile)
                  }
                  aria-label="Mesajı gönder"
                  className="w-11 h-11 rounded-2xl bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors shadow-md"
                >
                  {sending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] flex items-center justify-center shadow-sm">
                <MessageSquareHeart className="w-8 h-8" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Bir Sohbet Seç veya @KullanıcıAdı Ara
                </h2>
                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                  Sol taraftan mevcut bir sohbete tıkla ya da &quot;@Kullanıcı Ara&quot; sekmesinden mesaj atmak istediğin kişinin kullanıcı adını yaz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarMode('search')}
                className="px-5 py-2.5 rounded-2xl bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <AtSign className="w-4 h-4" />
                <span>@KullanıcıAdı ile Bul</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Fotoğraf Önizleme"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-4xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white px-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">{lightboxImage.senderName}</p>
                <p className="text-[11px] text-slate-300 truncate">
                  {lightboxImage.name || 'Fotoğraf'} · {formatDmClock(lightboxImage.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  download={lightboxImage.name || 'okulgo-dm-foto'}
                  className="px-3.5 py-2 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>İndir</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Önizlemeyi kapat"
                  className="w-9 h-9 rounded-2xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.name || 'Büyütülmüş fotoğraf'}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
};
