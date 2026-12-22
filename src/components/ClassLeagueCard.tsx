import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquareHeart,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
  ArrowRight,
  KeyRound,
  Link2,
  Share2,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import { ClassLeague, ClassLeagueMember, ClassLeagueMessage, PublicUserCard, User } from '../types';
import {
  canCreateClassLeague,
  createClassLeagueInFirestore,
  deleteClassLeagueInFirestore,
  deleteClassLeagueMessageInFirestore,
  fetchClassLeagueMembers,
  inviteUserToClassLeagueInFirestore,
  joinClassLeagueByCodeInFirestore,
  removeOrLeaveClassLeagueInFirestore,
  respondClassLeagueInviteInFirestore,
  sendClassLeagueMessageInFirestore,
  subscribeClassLeagueMessagesFromFirestore,
  subscribeMyClassLeaguesFromFirestore,
} from '../services/firestoreClassLeague';
import {
  fetchFollowingUsersFromFirestore,
  searchPublicUsersInFirestore,
} from '../services/firestoreSocial';
import { checkProfanity } from '../utils/profanityFilter';
import { RobiUserAvatar } from './RobiMascotIcon';

interface ClassLeagueCardProps {
  user: User | null;
  variant?: 'home' | 'leaderboard';
  onOpenAuth?: () => void;
  onOpenSubscription?: () => void;
  onOpenLeaderboard?: () => void;
  onStartDm?: (userId: string) => void;
  onOpenProfile?: (userId: string) => void;
}

const GRADE_OPTIONS = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)', 'Tüm Sınıflar'];

export const ClassLeagueCard: React.FC<ClassLeagueCardProps> = ({
  user,
  variant = 'home',
  onOpenAuth,
  onOpenSubscription,
  onOpenLeaderboard,
  onStartDm,
  onOpenProfile,
}) => {
  const [joinedLeagues, setJoinedLeagues] = useState<ClassLeague[]>([]);
  const [pendingInvites, setPendingInvites] = useState<ClassLeague[]>([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>('');
  const [membersMap, setMembersMap] = useState<Record<string, ClassLeagueMember[]>>({});
  const [loading, setLoading] = useState(true);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(() => auth.currentUser?.uid || null);

  // Toast feedback
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create form modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGrade, setNewGrade] = useState(user?.grade || '7. Sınıf');
  const [newSection, setNewSection] = useState(user?.section || '');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  // Join by code
  const [joinCodeOpen, setJoinCodeOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);

  // Invite panel
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteResults, setInviteResults] = useState<PublicUserCard[]>([]);
  const [inviteSearching, setInviteSearching] = useState(false);
  const [followingList, setFollowingList] = useState<PublicUserCard[]>([]);
  const [busyAction, setBusyAction] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmLeaveId, setConfirmLeaveId] = useState<string | null>(null);

  // Class chat state
  const [leagueTab, setLeagueTab] = useState<'ranking' | 'chat'>('ranking');
  const [chatMessages, setChatMessages] = useState<ClassLeagueMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isSuperOrPro = canCreateClassLeague(user);
  const myUid = firebaseUid || auth.currentUser?.uid || user?.firebaseUid || user?.id || '';

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUid(fbUser ? fbUser.uid : null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setJoinedLeagues([]);
      setPendingInvites([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeMyClassLeaguesFromFirestore(
      (joined, invites) => {
        setJoinedLeagues(joined);
        setPendingInvites(invites);
        setLoading(false);
        setSelectedLeagueId((prev) =>
          prev && joined.some((l) => l.id === prev) ? prev : joined[0]?.id || ''
        );
      },
      (msg) => {
        setLoading(false);
        showToast('err', msg);
      }
    );
    return () => unsub();
  }, [user?.id, firebaseUid]);

  const activeLeague = useMemo(
    () => joinedLeagues.find((l) => l.id === selectedLeagueId) || joinedLeagues[0] || null,
    [joinedLeagues, selectedLeagueId]
  );

  useEffect(() => {
    if (!activeLeague) return;
    let cancelled = false;
    void fetchClassLeagueMembers(activeLeague).then((members) => {
      if (!cancelled) {
        setMembersMap((prev) => ({ ...prev, [activeLeague.id]: members }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeLeague?.id, activeLeague?.memberIds.join(','), firebaseUid]);

  useEffect(() => {
    if (!activeLeague || !user) {
      setChatMessages([]);
      setChatLoading(false);
      setChatError(null);
      return;
    }
    setChatMessages([]);
    setChatError(null);
    setChatLoading(true);
    const unsub = subscribeClassLeagueMessagesFromFirestore(
      activeLeague.id,
      (msgs) => {
        setChatMessages(msgs);
        setChatLoading(false);
        setChatError(null);
      },
      (msg) => {
        setChatLoading(false);
        setChatError(msg);
      }
    );
    return () => unsub();
  }, [activeLeague?.id, user?.id, firebaseUid]);

  useEffect(() => {
    if (leagueTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [leagueTab, chatMessages.length]);

  useEffect(() => {
    if (!inviteOpen || !user) return;
    let cancelled = false;
    void fetchFollowingUsersFromFirestore(user).then((list) => {
      if (!cancelled) setFollowingList(list);
    });
    return () => {
      cancelled = true;
    };
  }, [inviteOpen, user]);

  useEffect(() => {
    if (!inviteOpen || !user) return;
    const cleaned = inviteSearch.trim().replace(/^@+/, '');
    if (cleaned.length < 2) {
      setInviteResults([]);
      setInviteSearching(false);
      return;
    }
    let cancelled = false;
    setInviteSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const list = await searchPublicUsersInFirestore(cleaned, user);
        if (!cancelled) setInviteResults(list);
      } finally {
        if (!cancelled) setInviteSearching(false);
      }
    }, 240);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [inviteOpen, inviteSearch, user]);

  const activeMembers = activeLeague ? membersMap[activeLeague.id] || [] : [];
  const isOwner = Boolean(activeLeague && myUid && activeLeague.ownerId === myUid);

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || creating) return;
    setCreating(true);
    try {
      const created = await createClassLeagueInFirestore({
        user,
        name: newName,
        grade: newGrade,
        section: newSection,
        description: newDesc,
      });
      setNewName('');
      setNewDesc('');
      setCreateOpen(false);
      setSelectedLeagueId(created.id);
      setInviteOpen(true);
      showToast('ok', `"${created.name}" Sınıf Ligi oluşturuldu! Davet kodun hazır.`);
    } catch (err: any) {
      showToast('err', err?.message || 'Sınıf Ligi oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || joiningCode) return;
    setJoiningCode(true);
    try {
      const joined = await joinClassLeagueByCodeInFirestore(joinCodeInput);
      setJoinCodeInput('');
      setJoinCodeOpen(false);
      setSelectedLeagueId(joined.leagueId);
      showToast('ok', `"${joined.leagueName}" Sınıf Ligine katıldın!`);
    } catch (err: any) {
      showToast('err', err?.message || 'Davet kodu geçersiz.');
    } finally {
      setJoiningCode(false);
    }
  };

  const handleRespondInvite = async (league: ClassLeague, action: 'accept' | 'decline') => {
    const key = `inv_${league.id}`;
    if (busyAction[key]) return;
    setBusyAction((p) => ({ ...p, [key]: true }));
    try {
      await respondClassLeagueInviteInFirestore(league.id, action);
      if (action === 'accept') {
        setSelectedLeagueId(league.id);
        showToast('ok', `"${league.name}" Sınıf Ligine katıldın!`);
      } else {
        showToast('ok', 'Davet reddedildi.');
      }
    } catch (err: any) {
      showToast('err', err?.message || 'İşlem tamamlanamadı.');
    } finally {
      setBusyAction((p) => ({ ...p, [key]: false }));
    }
  };

  const handleInviteMember = async (target: PublicUserCard) => {
    if (!activeLeague) return;
    const key = `send_${target.id}`;
    if (busyAction[key]) return;
    setBusyAction((p) => ({ ...p, [key]: true }));
    try {
      await inviteUserToClassLeagueInFirestore(activeLeague.id, target.id);
      showToast('ok', `${target.name} sınıf ligine davet edildi!`);
    } catch (err: any) {
      showToast('err', err?.message || 'Davet gönderilemedi.');
    } finally {
      setBusyAction((p) => ({ ...p, [key]: false }));
    }
  };

  const getInviteLink = (code?: string) => {
    if (!code || typeof window === 'undefined') return '';
    return `${window.location.origin}/?sinif=${encodeURIComponent(code)}`;
  };

  const handleCopyCode = async () => {
    if (!activeLeague?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(activeLeague.inviteCode);
      setCopiedCode(true);
      showToast('ok', `Davet kodu kopyalandı: ${activeLeague.inviteCode}`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('ok', `Davet kodu: ${activeLeague.inviteCode}`);
    }
  };

  const handleCopyLink = async () => {
    const link = getInviteLink(activeLeague?.inviteCode);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      showToast('ok', 'Davet linki kopyalandı! Arkadaşlarına gönderebilirsin.');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      showToast('ok', `Davet linki: ${link}`);
    }
  };

  const handleShareLink = async () => {
    if (!activeLeague?.inviteCode) return;
    const link = getInviteLink(activeLeague.inviteCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${activeLeague.name} · Sınıf Ligi Daveti`,
          text: `"${activeLeague.name}" Sınıf Ligine katılmak için linke tıkla veya kodu gir: ${activeLeague.inviteCode}`,
          url: link,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopyLink();
  };

  const handleRemoveMember = async (memberId: string, label: string) => {
    if (!activeLeague) return;
    const key = `rm_${memberId}`;
    if (busyAction[key]) return;
    setBusyAction((p) => ({ ...p, [key]: true }));
    try {
      await removeOrLeaveClassLeagueInFirestore(activeLeague.id, memberId);
      setConfirmLeaveId(null);
      showToast('ok', memberId === myUid ? 'Sınıf liginden ayrıldın.' : `${label} çıkarıldı.`);
    } catch (err: any) {
      showToast('err', err?.message || 'İşlem tamamlanamadı.');
    } finally {
      setBusyAction((p) => ({ ...p, [key]: false }));
    }
  };

  const handleDeleteLeague = async (league: ClassLeague) => {
    const key = `del_${league.id}`;
    if (busyAction[key]) return;
    setBusyAction((p) => ({ ...p, [key]: true }));
    try {
      await deleteClassLeagueInFirestore(league.id, league.inviteCode);
      setConfirmDeleteId(null);
      setInviteOpen(false);
      showToast('ok', `"${league.name}" Sınıf Ligi silindi.`);
    } catch (err: any) {
      showToast('err', err?.message || 'Sınıf Ligi silinemedi.');
    } finally {
      setBusyAction((p) => ({ ...p, [key]: false }));
    }
  };

  const chatProfanity = useMemo(() => checkProfanity(chatDraft), [chatDraft]);

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeague || !user || chatSending) return;
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    if (chatProfanity.hasProfanity) {
      setChatError(chatProfanity.reason || 'Uygunsuz ifade tespit edildi.');
      return;
    }
    setChatSending(true);
    setChatError(null);
    try {
      await sendClassLeagueMessageInFirestore({
        leagueId: activeLeague.id,
        sender: user,
        text: trimmed,
      });
      setChatDraft('');
    } catch (err: any) {
      setChatError(err?.message || 'Mesaj gönderilemedi.');
    } finally {
      setChatSending(false);
    }
  };

  const handleDeleteChatMessage = async (messageId: string) => {
    if (!activeLeague) return;
    const key = `delmsg_${messageId}`;
    if (busyAction[key]) return;
    setBusyAction((p) => ({ ...p, [key]: true }));
    try {
      await deleteClassLeagueMessageInFirestore(activeLeague.id, messageId);
    } catch (err: any) {
      setChatError(err?.message || 'Mesaj silinemedi.');
    } finally {
      setBusyAction((p) => ({ ...p, [key]: false }));
    }
  };

  const formatChatTime = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  const maxVisibleMembers = variant === 'home' ? 5 : 50;
  const visibleMembers = activeMembers.slice(0, maxVisibleMembers);

  const inviteCandidates = inviteSearch.trim().length >= 2 ? inviteResults : followingList;

  return (
    <section
      aria-label="Sınıf Ligi"
      className="rounded-[28px] soft-glass-card border p-4 sm:p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0D84FF] to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Sınıf Ligi
              </h2>
              {isSuperOrPro && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[10px] font-extrabold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Ultra · Super okulGO</span>
                </span>
              )}
            </div>
            <p className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300 truncate">
              Ultra (Super okulGO) üyelerin kurduğu özel sınıf sıralaması ve davet merkezi
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && (
            <button
              type="button"
              onClick={() => {
                setJoinCodeOpen((prev) => !prev);
                setCreateOpen(false);
              }}
              className="px-3.5 py-2 rounded-full soft-glass-sub hover:border-[#0D84FF] border text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#0D84FF]" />
              <span>Kodla Katıl</span>
            </button>
          )}
          {user && isSuperOrPro && (
            <button
              type="button"
              onClick={() => {
                setCreateOpen((prev) => !prev);
                setJoinCodeOpen(false);
                setNewGrade(user.grade || '7. Sınıf');
                setNewSection(user.section || '');
              }}
              className="px-3.5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Sınıf Oluştur</span>
            </button>
          )}
          {!user && onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer shadow-sm"
            >
              Giriş Yap
            </button>
          )}
        </div>
      </div>

      {/* Inline Toast */}
      {toast && (
        <div
          className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold border ${
            toast.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Pending Invites Banner */}
      {pendingInvites.length > 0 && (
        <div className="space-y-2">
          {pendingInvites.map((inv) => (
            <div
              key={inv.id}
              className="rounded-2xl bg-sky-50 dark:bg-[#192C4A] border border-sky-300 dark:border-sky-700 p-3 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {inv.name} · Sınıf Ligi Daveti
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {inv.ownerName} seni davet etti ({inv.grade}
                  {inv.section ? ` · ${inv.section}` : ''})
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busyAction[`inv_${inv.id}`]}
                  onClick={() => handleRespondInvite(inv, 'accept')}
                  className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Katıl</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction[`inv_${inv.id}`]}
                  onClick={() => handleRespondInvite(inv, 'decline')}
                  className="px-3 py-1.5 rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Reddet
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Join By Invite Code Form */}
      {joinCodeOpen && (
        <form
          onSubmit={handleJoinByCode}
          className="rounded-2xl soft-glass-sub border p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="Davet kodu (örnek: SL-AB12CD)"
            maxLength={12}
            className="flex-1 h-10 px-3.5 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-extrabold tracking-wider text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={joiningCode || joinCodeInput.trim().length < 5}
              className="h-10 px-4 rounded-xl bg-[#0D84FF] hover:bg-[#006EE6] disabled:opacity-50 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              {joiningCode && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Sınıfa Katıl</span>
            </button>
            <button
              type="button"
              onClick={() => setJoinCodeOpen(false)}
              aria-label="Kapat"
              className="w-10 h-10 rounded-xl soft-glass-card flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Create Class League Form (Super/Pro Only) */}
      {createOpen && isSuperOrPro && (
        <form
          onSubmit={handleCreateLeague}
          className="rounded-2xl soft-glass-sub border border-[#0D84FF]/40 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              Yeni Sınıf Ligi Oluştur
            </h3>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label="Formu kapat"
              className="p-1 rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              maxLength={80}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Sınıf Ligi Adı (ör. 7-A Şampiyonları)"
              className="sm:col-span-2 h-10 px-3.5 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
            />
            <select
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              maxLength={40}
              value={newSection}
              onChange={(e) => setNewSection(e.target.value)}
              placeholder="Şube (isteğe bağlı, ör. A Şubesi)"
              className="h-10 px-3.5 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
            />
            <input
              type="text"
              maxLength={200}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Kısa açıklama veya hedef (isteğe bağlı)"
              className="sm:col-span-2 h-10 px-3.5 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl soft-glass-card text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={creating || newName.trim().length < 2}
              className="px-5 py-2 rounded-xl bg-[#0D84FF] hover:bg-[#006EE6] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Oluştur ve Davet Kodu Al</span>
            </button>
          </div>
        </form>
      )}

      {/* Main Content Area */}
      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-[#0D84FF]" />
          <span>Sınıf ligleri yükleniyor...</span>
        </div>
      ) : joinedLeagues.length === 0 ? (
        <div className="rounded-2xl soft-glass-sub p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                Henüz bir Sınıf Liginde değilsin
              </p>
              <p className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                {isSuperOrPro
                  ? 'Hemen bir Sınıf Ligi oluşturup arkadaşlarını davet koduyla veya @kullanıcıadıyla ekleyebilirsin.'
                  : 'Ultra (Super okulGO) üyelerin paylaştığı davet koduyla sınıfına hemen katılabilirsin.'}
              </p>
            </div>
          </div>
        </div>
      ) : activeLeague ? (
        <div className="space-y-3.5">
          {/* League Selector Pills (when in multiple leagues) */}
          {joinedLeagues.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {joinedLeagues.map((lg) => {
                const selected = lg.id === activeLeague.id;
                return (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => {
                      setSelectedLeagueId(lg.id);
                      setLeagueTab('ranking');
                      setInviteOpen(false);
                      setConfirmDeleteId(null);
                      setConfirmLeaveId(null);
                      setChatError(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#26354E]'
                    }`}
                  >
                    {lg.name} ({lg.memberIds.length})
                  </button>
                );
              })}
            </div>
          )}

          {/* Active League Banner */}
          <div className="rounded-2xl soft-glass-sub p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {activeLeague.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-[#0F172A] text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  {activeLeague.grade}
                  {activeLeague.section ? ` · ${activeLeague.section}` : ''}
                </span>
                <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300">
                  {activeLeague.memberIds.length} Üye
                </span>
              </div>
              {activeLeague.description && (
                <p className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                  {activeLeague.description}
                </p>
              )}
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Kuran: <strong className="text-slate-700 dark:text-slate-200">{activeLeague.ownerName}</strong>
                {activeLeague.inviteCode && (
                  <>
                    {' '}
                    · Kod:{' '}
                    <span className="font-extrabold tracking-wider text-[#0D84FF] dark:text-sky-300">
                      {activeLeague.inviteCode}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                title="Davet Kodunu Kopyala"
                className="px-3 py-1.5 rounded-full soft-glass-card border text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0D84FF]"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#0D84FF]" />
                )}
                <span>{copiedCode ? 'Kod Kopyalandı' : activeLeague.inviteCode}</span>
              </button>

              {activeLeague.inviteCode && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    title="Davet Linkini Kopyala"
                    className="px-3 py-1.5 rounded-full soft-glass-card border text-xs font-bold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0D84FF]"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedLink ? 'Link Kopyalandı' : 'Davet Linki'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareLink}
                    title="Davet Linkini Paylaş"
                    aria-label="Davet Linkini Paylaş"
                    className="w-8 h-8 rounded-full soft-glass-card border text-[#0D84FF] dark:text-sky-300 flex items-center justify-center cursor-pointer hover:border-[#0D84FF]"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setInviteOpen((p) => !p)}
                    className="px-3 py-1.5 rounded-xl bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Üye Davet Et</span>
                  </button>

                  {confirmDeleteId === activeLeague.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteLeague(activeLeague)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Silmeyi Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 rounded-xl soft-glass-card text-[11px] font-bold cursor-pointer"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeLeague.id)}
                      title="Sınıf Ligini Sil"
                      aria-label="Sınıf Ligini Sil"
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}

              {!isOwner && myUid && (
                confirmLeaveId === activeLeague.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(myUid, 'Kendin')}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Ayrıl
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLeaveId(null)}
                      className="px-2 py-1.5 rounded-xl soft-glass-card text-[11px] font-bold cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLeaveId(activeLeague.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Ayrıl</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Owner Invite Panel */}
          {isOwner && inviteOpen && (
            <div className="rounded-2xl soft-glass-sub border border-[#0D84FF]/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Arkadaşlarını veya Öğrencilerini Davet Et
                </span>
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  aria-label="Davet panelini kapat"
                  className="p-1 rounded-full text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeLeague.inviteCode && (
                <div className="rounded-2xl soft-glass-card border p-2.5 flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[160px] flex items-center gap-2 px-2">
                    <Link2 className="w-3.5 h-3.5 text-[#0D84FF] shrink-0" />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                      {getInviteLink(activeLeague.inviteCode)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLink ? 'Kopyalandı' : 'Linki Kopyala'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="px-2.5 py-1.5 rounded-full soft-glass-sub border text-[11px] font-bold text-slate-800 dark:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Share2 className="w-3 h-3 text-[#0D84FF]" />
                      <span>Paylaş</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-white/80 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060]">
                <Search className="w-4 h-4 text-[#0D84FF] shrink-0" />
                <input
                  type="text"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                  placeholder="@kullanıcıadı veya ad ara..."
                  className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {inviteSearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D84FF]" />}
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {inviteCandidates.length === 0 ? (
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 py-2 text-center">
                    {inviteSearch.trim().length >= 2
                      ? 'Eşleşen üye bulunamadı.'
                      : 'Takip ettiğin arkadaşların burada listelenir; yukarıdan @kullanıcıadı ile de arayabilirsin.'}
                  </p>
                ) : (
                  inviteCandidates.map((cand) => {
                    const alreadyMember = activeLeague.memberIds.includes(cand.id);
                    const alreadyInvited = activeLeague.invitedUserIds.includes(cand.id);
                    return (
                      <div
                        key={cand.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl soft-glass-card"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RobiUserAvatar avatarConfig={cand.avatarConfig} sizeClass="w-7 h-7" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {cand.name}
                            </div>
                            <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                              {cand.username ? `@${cand.username} · ` : ''}
                              {cand.grade}
                            </div>
                          </div>
                        </div>
                        {alreadyMember ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold shrink-0">
                            Üye
                          </span>
                        ) : alreadyInvited ? (
                          <span className="px-2.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[10.5px] font-bold shrink-0">
                            Davet Edildi
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyAction[`send_${cand.id}`]}
                            onClick={() => handleInviteMember(cand)}
                            className="px-3 py-1 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            Davet Et
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Ranking / Class Chat Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl soft-glass-sub border">
            <button
              type="button"
              onClick={() => setLeagueTab('ranking')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leagueTab === 'ranking'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-[#1D2A42]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Sıralama ({activeLeague.memberIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeagueTab('chat')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leagueTab === 'chat'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-[#1D2A42]'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Sınıf Sohbeti</span>
              {chatMessages.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    leagueTab === 'chat'
                      ? 'bg-white/25 text-white'
                      : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300'
                  }`}
                >
                  {chatMessages.length}
                </span>
              )}
            </button>
          </div>

          {leagueTab === 'ranking' ? (
            <>
              {/* Member Rankings List */}
              <div className="space-y-1.5">
                {visibleMembers.map((member) => {
                  const isMe = myUid === member.id;
                  const medalColor =
                    member.rank === 1
                      ? 'bg-amber-400 text-amber-950'
                      : member.rank === 2
                      ? 'bg-slate-300 text-slate-900'
                      : member.rank === 3
                      ? 'bg-orange-400 text-orange-950'
                      : 'bg-slate-200/80 dark:bg-[#1D2A42] text-slate-700 dark:text-slate-300';

                  return (
                    <div
                      key={member.id}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border transition-colors ${
                        isMe
                          ? 'bg-sky-50/80 dark:bg-[#192C4A] border-[#0D84FF]/60'
                          : 'soft-glass-sub border-transparent hover:border-slate-300 dark:hover:border-[#2D4060]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${medalColor}`}
                        >
                          {member.rank}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenProfile?.(member.id)}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <RobiUserAvatar avatarConfig={member.avatarConfig} sizeClass="w-8 h-8" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white truncate">
                                {member.name}
                              </span>
                              {member.isOwner && (
                                <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              )}
                              {isMe && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-[9px] font-extrabold">
                                  Sen
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                              {member.username ? `@${member.username} · ` : ''}
                              {member.grade}
                              {member.section ? ` · ${member.section}` : ''}
                            </div>
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div className="text-xs sm:text-sm font-extrabold text-[#0D84FF] dark:text-sky-300 tabular-nums">
                            {member.totalScore} P
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hidden sm:block">
                            {member.pomodoroCount} Pom · {member.testsCompletedCount} Test
                          </div>
                        </div>

                        {!isMe && onStartDm && (
                          <button
                            type="button"
                            onClick={() => onStartDm(member.id)}
                            title="Mesaj Gönder"
                            aria-label={`${member.name} kullanıcısına mesaj gönder`}
                            className="w-8 h-8 rounded-full soft-glass-card flex items-center justify-center text-[#0D84FF] cursor-pointer hover:border-[#0D84FF] border"
                          >
                            <MessageSquareHeart className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isOwner && !member.isOwner && (
                          <button
                            type="button"
                            disabled={busyAction[`rm_${member.id}`]}
                            onClick={() => handleRemoveMember(member.id, member.name)}
                            title="Sınıftan Çıkar"
                            aria-label={`${member.name} kullanıcısını çıkar`}
                            className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Home Variant Footer Link */}
              {variant === 'home' && onOpenLeaderboard && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {activeMembers.length > maxVisibleMembers
                      ? `İlk ${maxVisibleMembers} üye gösteriliyor (${activeMembers.length} toplam)`
                      : `Toplam ${activeMembers.length} üye yarışıyor`}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Tüm Ligleri Gör</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Class Group Chat Panel */
            <div className="rounded-2xl soft-glass-sub border overflow-hidden flex flex-col">
              <div
                className={`p-3 space-y-2.5 overflow-y-auto ${
                  variant === 'home' ? 'max-h-[300px] min-h-[180px]' : 'max-h-[420px] min-h-[240px]'
                }`}
              >
                {chatLoading ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0D84FF]" />
                    <span>Sınıf sohbeti yükleniyor...</span>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="py-10 flex flex-col items-center justify-center text-center gap-2 px-4">
                    <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Henüz mesaj yok
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Sadece bu sınıf liginin üyeleri bu sohbeti görebilir. İlk selamı sen ver!
                    </p>
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const isMine = msg.senderId === myUid || msg.senderId === user?.id;
                    const msgIsOwner = msg.senderId === activeLeague.ownerId;
                    const canDelete = isMine || isOwner || user?.role === 'admin';

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile?.(msg.senderId)}
                            className="shrink-0 cursor-pointer mb-0.5"
                            title={msg.senderName}
                          >
                            <RobiUserAvatar avatarConfig={msg.senderAvatarConfig} sizeClass="w-7 h-7" />
                          </button>
                        )}

                        <div
                          className={`group max-w-[82%] rounded-2xl px-3 py-2 border space-y-1 ${
                            isMine
                              ? 'bg-[#0D84FF] text-white border-[#0D84FF] rounded-br-md shadow-sm'
                              : 'soft-glass-card text-slate-900 dark:text-slate-100 border-slate-200/70 dark:border-[#2D4060] rounded-bl-md'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className={`text-[10.5px] font-extrabold truncate ${
                                  isMine ? 'text-sky-100' : 'text-[#0D84FF] dark:text-sky-300'
                                }`}
                              >
                                {isMine ? 'Sen' : msg.senderName}
                              </span>
                              {msgIsOwner && (
                                <Crown
                                  className={`w-3 h-3 shrink-0 ${
                                    isMine ? 'text-amber-200' : 'text-amber-500'
                                  }`}
                                />
                              )}
                              {!isMine && msg.senderRole === 'admin' && (
                                <span className="px-1 py-0.5 rounded bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[9px] font-extrabold shrink-0">
                                  Ultra
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span
                                className={`text-[9.5px] font-semibold tabular-nums ${
                                  isMine ? 'text-sky-100/90' : 'text-slate-400 dark:text-slate-400'
                                }`}
                              >
                                {formatChatTime(msg.createdAt)}
                              </span>
                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={busyAction[`delmsg_${msg.id}`]}
                                  onClick={() => handleDeleteChatMessage(msg.id)}
                                  title="Mesajı Sil"
                                  aria-label="Mesajı Sil"
                                  className={`p-0.5 rounded opacity-70 hover:opacity-100 cursor-pointer transition-opacity ${
                                    isMine
                                      ? 'text-white hover:bg-white/20'
                                      : 'text-rose-500 hover:bg-rose-500/15'
                                  }`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs font-medium leading-relaxed whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {chatError && (
                <div className="mx-3 mb-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-[11px] font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{chatError}</span>
                </div>
              )}

              {chatProfanity.hasProfanity && chatDraft.trim().length > 0 && (
                <div className="mx-3 mb-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-[11px] font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{chatProfanity.reason || 'Lütfen saygılı bir dil kullan.'}</span>
                </div>
              )}

              <form
                onSubmit={handleSendChatMessage}
                className="p-2.5 border-t border-slate-200/70 dark:border-[#2D4060] bg-white/50 dark:bg-[#0F172A]/60 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => {
                    setChatDraft(e.target.value);
                    if (chatError) setChatError(null);
                  }}
                  maxLength={1000}
                  placeholder="Sınıfına mesaj yaz..."
                  className="flex-1 h-10 px-3.5 rounded-xl bg-white/90 dark:bg-[#0F172A] border border-slate-300 dark:border-[#2D4060] text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D84FF]"
                />
                <button
                  type="submit"
                  disabled={chatSending || !chatDraft.trim() || chatProfanity.hasProfanity}
                  aria-label="Mesaj Gönder"
                  className="h-10 px-3.5 rounded-xl bg-[#0D84FF] hover:bg-[#006EE6] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
                >
                  {chatSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">Gönder</span>
                </button>
              </form>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
};
