import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  ShieldCheck,
  FileText,
  Image as ImageIcon,
  Download,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
  FolderOpen,
  File as FileIcon,
  Crown,
  RefreshCw,
  Moon,
  Sun,
  KeyRound,
  MailCheck,
  Users,
  UserPlus,
  LayoutGrid,
  Radio,
  Cloud,
  Calendar,
} from 'lucide-react';
import { ActiveSessionInfo, AdminFileItem, User } from '../types';
import {
  AdminUsersLiveSnapshot,
  StreamConnectionStatus,
  notifyLocalUsersUpdated,
  subscribeToLiveUsersUpdates,
} from '../utils/liveUsersSync';
import {
  adminDeleteUserInFirestore,
  adminUpdateUserInFirestore,
  auth,
  fetchAllFirestoreUsersForAdmin,
  signInWithGoogleAndSync,
  subscribeFirebaseAdminAuthState,
  subscribeToFirestoreUsers,
} from '../firebase';
import { NeoBanners, NeoBannerTarget } from './NeoBanners';
import { RegisteredUsersTable } from './RegisteredUsersTable';
import { AddMemberModal, CreateMemberPayload } from './AddMemberModal';
import { UpdateMemberPayload } from './MemberInspectorDrawer';
import { AccountSecurityTab } from './AccountSecurityModal';
import { exportOkulGo2027CalendarToPDF } from '../utils/pdfExport';

interface StoredAdminFileItem extends AdminFileItem {
  dataUrl?: string;
}

const ADMIN_FILES_STORAGE_KEY = 'okulgo_admin_files_v1';

function readStoredAdminFiles(): StoredAdminFileItem[] {
  try {
    const raw = localStorage.getItem(ADMIN_FILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredAdminFiles(items: StoredAdminFileItem[]): void {
  try {
    localStorage.setItem(ADMIN_FILES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function readFileDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

interface AdminFilesPanelProps {
  user: User | null;
  onAuthUpdated: (user: User, token: string) => void;
  onOpenAuth: () => void;
  onUseInGenerator: (file: AdminFileItem) => void;
  onOpenAccountSecurity?: (tab: AccountSecurityTab) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const CATEGORIES = ['Tümü', 'Ders Programı', 'Çalışma Föyü / Not', 'Ödev', 'Ders Notu', 'Deneme Sınavı', 'MEB Müfredat'];
const GRADES = ['Tümü', 'Tüm Sınıflar', '5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];

export const AdminFilesPanel: React.FC<AdminFilesPanelProps> = ({
  user,
  onAuthUpdated,
  onOpenAuth,
  onUseInGenerator,
  onOpenAccountSecurity,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const [files, setFiles] = useState<StoredAdminFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [filterGrade, setFilterGrade] = useState('Tümü');
  const [filterCategory, setFilterCategory] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const [passcode, setPasscode] = useState('');
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockSuccess, setUnlockSuccess] = useState<string | null>(null);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Ders Programı');
  const [grade, setGrade] = useState('8. Sınıf (LGS)');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLDivElement | null>(null);
  const unlockSectionRef = useRef<HTMLDivElement | null>(null);
  const usersSectionRef = useRef<HTMLDivElement | null>(null);
  const filesSectionRef = useRef<HTMLDivElement | null>(null);

  const [previewFile, setPreviewFile] = useState<StoredAdminFileItem | null>(null);

  const [managedUsers, setManagedUsers] = useState<User[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSessionInfo[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantTierChoice, setGrantTierChoice] = useState<'pro' | 'plus' | 'ultra' | 'teacher'>('pro');
  const [grantingUserId, setGrantingUserId] = useState<string | null>(null);
  const [grantFeedback, setGrantFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [adminTab, setAdminTab] = useState<'members' | 'files' | 'overview'>('members');
  const [streamStatus, setStreamStatus] = useState<StreamConnectionStatus>('connecting');
  const [fbAuthState, setFbAuthState] = useState<{
    email: string | null;
    isSignedIn: boolean;
    emailVerified: boolean;
  }>(() => ({
    email: auth.currentUser?.email || null,
    isSignedIn: Boolean(auth.currentUser),
    emailVerified: Boolean(auth.currentUser?.emailVerified),
  }));
  const [cloudConnecting, setCloudConnecting] = useState(false);
  const [freshUserIds, setFreshUserIds] = useState<Set<string>>(() => new Set());
  const [liveArrivalNotice, setLiveArrivalNotice] = useState<string | null>(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  const knownUserIdsRef = useRef<Set<string>>(new Set());
  const initialUsersLoadedRef = useRef(false);
  const serverSnapshotRef = useRef<AdminUsersLiveSnapshot>({
    users: [],
    activeSessions: [],
    onlineCount: 0,
  });
  const firestoreUsersRef = useRef<User[]>([]);
  const syncedFirestoreSignaturesRef = useRef<Map<string, string>>(new Map());
  const arrivalNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isTeacher = user?.role === 'teacher';
  const isPro = user?.role === 'admin' || isTeacher || user?.subscriptionTier === 'pro';
  const isAdmin = user?.role === 'admin';
  const guestCount = activeSessions.filter((s) => s.isGuest).length;

  const handleJumpToSection = (target: NeoBannerTarget) => {
    if (isAdmin) {
      if (target === 'users') setAdminTab('members');
      if (target === 'upload' || target === 'files') setAdminTab('files');
    }
    setTimeout(() => {
      const refMap: Record<NeoBannerTarget, React.RefObject<HTMLDivElement | null>> = {
        upload: uploadSectionRef,
        unlock: unlockSectionRef,
        users: usersSectionRef,
        files: filesSectionRef,
      };
      refMap[target]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const fetchFiles = async () => {
    setLoadingFiles(true);
    try {
      setFiles(readStoredAdminFiles());
    } finally {
      setLoadingFiles(false);
    }
  };

  const mergeServerAndFirestoreUsers = (serverUsers: User[], fsUsers: User[]): User[] => {
    const byEmail = new Map<string, User>();
    serverUsers.forEach((u) => {
      const key = (u.email || u.id || '').trim().toLowerCase();
      if (key) byEmail.set(key, u);
    });
    fsUsers.forEach((fsUser) => {
      const key = (fsUser.email || fsUser.id || '').trim().toLowerCase();
      if (!key) return;
      const existing = byEmail.get(key);
      if (!existing) {
        byEmail.set(key, fsUser);
      } else {
        const existingLoginMs = new Date(existing.lastLoginAt || 0).getTime();
        const fsLoginMs = new Date(fsUser.lastLoginAt || 0).getTime();
        byEmail.set(key, {
          ...existing,
          firebaseUid: existing.firebaseUid || fsUser.firebaseUid,
          emailVerified: Boolean(existing.emailVerified || fsUser.emailVerified),
          emailVerifiedAt: existing.emailVerifiedAt || fsUser.emailVerifiedAt,
          lastLoginAt: fsLoginMs > existingLoginMs ? fsUser.lastLoginAt : existing.lastLoginAt,
        });
      }
    });
    return Array.from(byEmail.values());
  };

  const applyIncomingSnapshot = (snapshot: AdminUsersLiveSnapshot) => {
    const incomingUsers = Array.isArray(snapshot.users) ? snapshot.users : [];
    const incomingSessions = Array.isArray(snapshot.activeSessions) ? snapshot.activeSessions : [];
    const computedOnline =
      typeof snapshot.onlineCount === 'number'
        ? snapshot.onlineCount
        : incomingUsers.filter((u) => u.isOnline).length;

    if (initialUsersLoadedRef.current) {
      const newlyArrived = incomingUsers.filter((u) => !knownUserIdsRef.current.has(u.id));
      if (newlyArrived.length > 0) {
        setFreshUserIds((prev) => {
          const next = new Set(prev);
          newlyArrived.forEach((u) => next.add(u.id));
          return next;
        });
        const newest = newlyArrived[0];
        setLiveArrivalNotice(
          newlyArrived.length === 1
            ? `Az önce katıldı: ${newest.name} (${newest.grade || 'Öğrenci'})`
            : `${newlyArrived.length} yeni üye anlık olarak listeye eklendi`
        );
        if (arrivalNoticeTimerRef.current) clearTimeout(arrivalNoticeTimerRef.current);
        arrivalNoticeTimerRef.current = setTimeout(() => {
          setLiveArrivalNotice(null);
        }, 9000);
      }
    } else if (incomingUsers.length > 0) {
      initialUsersLoadedRef.current = true;
    }

    knownUserIdsRef.current = new Set(incomingUsers.map((u) => u.id));

    setManagedUsers(incomingUsers);
    setActiveSessions(incomingSessions);
    setOnlineCount(computedOnline);
    setUsersError(null);
    setLoadingUsers(false);
  };

  const applyServerSnapshot = (snapshot: AdminUsersLiveSnapshot) => {
    serverSnapshotRef.current = snapshot;
    const merged = mergeServerAndFirestoreUsers(snapshot.users || [], firestoreUsersRef.current);
    applyIncomingSnapshot({
      users: merged,
      activeSessions: snapshot.activeSessions || [],
      onlineCount: snapshot.onlineCount,
    });
  };

  const fetchManagedUsers = async (silent = false) => {
    if (!isAdmin) return;
    if (!auth.currentUser) {
      setUsersError('Bulut (Firestore) yönetici listesini görmek için Google ile bulut bağlantısını açın.');
      setStreamStatus('offline');
      setLoadingUsers(false);
      return;
    }
    if (!silent) {
      setLoadingUsers(true);
    }
    try {
      const firestoreUsers = await fetchAllFirestoreUsersForAdmin();
      firestoreUsersRef.current = firestoreUsers;
      applyServerSnapshot({
        users: firestoreUsers,
        activeSessions: [],
        onlineCount: firestoreUsers.filter((u) => u.isOnline).length,
      });
      setStreamStatus('live');
    } catch (err) {
      console.error('Failed to fetch Firestore users:', err);
      setStreamStatus('offline');
      if (!silent) {
        setUsersError('Firestore kullanıcı listesi alınamadı.');
      }
    } finally {
      if (!silent) {
        setLoadingUsers(false);
      }
    }
  };

  const handleConnectCloudSync = async () => {
    if (cloudConnecting) return;
    setCloudConnecting(true);
    setGrantFeedback(null);
    try {
      const result = await signInWithGoogleAndSync({ rememberMe: true });
      if (result?.user && result?.token) {
        onAuthUpdated(result.user, result.token);
      }
      setGrantFeedback({
        type: 'success',
        text: 'Bulut (Firestore) canlı senkronizasyonu bağlandı!',
      });
      await fetchManagedUsers(true);
    } catch (err: any) {
      setGrantFeedback({
        type: 'error',
        text: err?.message || 'Google bulut bağlantısı tamamlanamadı.',
      });
    } finally {
      setCloudConnecting(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  useEffect(() => {
    const unsubscribeFbAuth = subscribeFirebaseAdminAuthState((nextState) => {
      setFbAuthState(nextState);
    });
    return () => unsubscribeFbAuth();
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setManagedUsers([]);
      setActiveSessions([]);
      setOnlineCount(0);
      setUsersError(null);
      setStreamStatus('offline');
      initialUsersLoadedRef.current = false;
      knownUserIdsRef.current.clear();
      serverSnapshotRef.current = { users: [], activeSessions: [], onlineCount: 0 };
      firestoreUsersRef.current = [];
      syncedFirestoreSignaturesRef.current.clear();
      return;
    }

    void fetchManagedUsers();

    // Cross-tab BroadcastChannel / storage updates
    const unsubscribeLive = subscribeToLiveUsersUpdates(() => {
      void fetchManagedUsers(true);
    });

    // Direct Firestore real-time onSnapshot listener (zero backend HTTP polling)
    const unsubscribeFirestore = subscribeToFirestoreUsers(
      (fsUsers) => {
        firestoreUsersRef.current = fsUsers;
        setStreamStatus('live');
        applyIncomingSnapshot({
          users: fsUsers,
          activeSessions: [],
          onlineCount: fsUsers.filter((u) => u.isOnline).length,
        });
      },
      () => {
        setStreamStatus('offline');
      }
    );

    return () => {
      unsubscribeLive();
      unsubscribeFirestore();
      if (arrivalNoticeTimerRef.current) {
        clearTimeout(arrivalNoticeTimerRef.current);
      }
    };
  }, [isAdmin, user?.id]);

  const handleGrantTier = async (params: {
    userId?: string;
    email?: string;
    tier: 'pro' | 'plus' | 'ultra' | 'teacher' | 'free';
    makeAdmin?: boolean;
  }) => {
    const busyKey = params.userId || params.email || 'form';
    setGrantingUserId(busyKey);
    setGrantFeedback(null);

    try {
      const targetEmail = (params.email || '').trim().toLowerCase();
      const target = managedUsers.find(
        (u) =>
          (params.userId && (u.id === params.userId || u.firebaseUid === params.userId)) ||
          (targetEmail && u.email.trim().toLowerCase() === targetEmail)
      );
      if (!target) {
        throw new Error('Belirtilen kullanıcı Firestore üye listesinde bulunamadı.');
      }

      const nextRole: User['role'] =
        params.makeAdmin || params.tier === 'ultra'
          ? 'admin'
          : params.tier === 'teacher'
          ? 'teacher'
          : target.role === 'admin'
          ? 'admin'
          : 'student';
      const nextTier: User['subscriptionTier'] =
        params.tier === 'ultra' || params.tier === 'pro' || params.tier === 'teacher'
          ? 'pro'
          : params.tier === 'plus'
          ? 'plus'
          : 'free';

      await adminUpdateUserInFirestore({
        ...target,
        role: nextRole,
        subscriptionTier: nextTier,
      });

      setGrantFeedback({
        type: 'success',
        text: `${target.name} için yetki Firestore üzerinde güncellendi.`,
      });
      if (params.email) {
        setGrantEmail('');
      }
      notifyLocalUsersUpdated('grant-tier');
      await fetchManagedUsers(true);
    } catch (err: any) {
      setGrantFeedback({
        type: 'error',
        text: err.message || 'Yetki güncellenirken bir hata oluştu.',
      });
    } finally {
      setGrantingUserId(null);
    }
  };

  const handleVerifyUser = async (userId: string, verified: boolean) => {
    setGrantingUserId(userId);
    setGrantFeedback(null);
    try {
      const target = managedUsers.find((u) => u.id === userId || u.firebaseUid === userId);
      if (!target) {
        throw new Error('Kullanıcı bulunamadı.');
      }
      await adminUpdateUserInFirestore({
        ...target,
        emailVerified: verified,
        emailVerifiedAt: verified ? new Date().toISOString() : undefined,
      });
      setGrantFeedback({
        type: 'success',
        text: 'E-posta doğrulama durumu güncellendi.',
      });
      notifyLocalUsersUpdated('admin-verify-user');
      await fetchManagedUsers(true);
    } catch (err: any) {
      setGrantFeedback({
        type: 'error',
        text: err?.message || 'Doğrulama güncellenemedi.',
      });
    } finally {
      setGrantingUserId(null);
    }
  };

  const handleResetUserPassword = async (_userId: string, _newPassword: string): Promise<boolean> => {
    setGrantFeedback({
      type: 'error',
      text: 'Statik hosting modunda şifre sıfırlama Firebase Console veya kullanıcının kendi e-posta doğrulama akışından yapılır.',
    });
    return false;
  };

  const handleCreateMember = async (
    _payload: CreateMemberPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    return {
      ok: false,
      error: 'Statik hosting modunda yeni üyeler kayıt ekranından veya Firebase Console üzerinden eklenir.',
    };
  };

  const handleUpdateMember = async (
    userId: string,
    payload: UpdateMemberPayload
  ): Promise<boolean> => {
    setGrantingUserId(userId);
    setGrantFeedback(null);
    try {
      const target = managedUsers.find((u) => u.id === userId || u.firebaseUid === userId);
      if (!target) {
        throw new Error('Kullanıcı bulunamadı.');
      }
      await adminUpdateUserInFirestore({
        ...target,
        ...payload,
      });
      setGrantFeedback({
        type: 'success',
        text: 'Üye bilgileri Firestore üzerinde güncellendi.',
      });
      notifyLocalUsersUpdated('admin-update-user');
      await fetchManagedUsers(true);
      return true;
    } catch (err: any) {
      setGrantFeedback({
        type: 'error',
        text: err?.message || 'Bilgiler güncellenemedi.',
      });
      return false;
    } finally {
      setGrantingUserId(null);
    }
  };

  const handleDeleteMember = async (userId: string): Promise<boolean> => {
    setGrantingUserId(userId);
    setGrantFeedback(null);
    try {
      await adminDeleteUserInFirestore(userId);
      setGrantFeedback({
        type: 'success',
        text: 'Üye kaydı Firestore üzerinden kaldırıldı.',
      });
      notifyLocalUsersUpdated('admin-delete-user');
      await fetchManagedUsers(true);
      return true;
    } catch (err: any) {
      setGrantFeedback({
        type: 'error',
        text: err?.message || 'Üye silinemedi.',
      });
      return false;
    } finally {
      setGrantingUserId(null);
    }
  };

  const handleAdminUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlockSuccess(null);
    setUnlockLoading(true);

    try {
      setUnlockError(
        'Statik hosting (Netlify) modunda yönetici yetkisi yalnızca Firebase Auth yönetici hesabıyla (cnarniz@gmail.com veya Firestore admin rolü) açılır.'
      );
    } finally {
      setUnlockLoading(false);
    }
  };

  const handleFileSelection = (incoming: FileList | null) => {
    if (!incoming) return;
    const arr = Array.from(incoming);
    setSelectedFiles((prev) => [...prev, ...arr]);
    setUploadFeedback(null);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelection(e.dataTransfer.files);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setUploadFeedback({ type: 'error', text: 'Lütfen yüklemek için en az bir dosya seçin.' });
      return;
    }

    setUploading(true);
    setUploadFeedback(null);

    try {
      const newItems: StoredAdminFileItem[] = [];
      for (const f of selectedFiles) {
        const isSmall = f.size <= 1.2 * 1024 * 1024;
        const dataUrl = isSmall ? await readFileDataUrl(f) : undefined;
        let textPreview: string | undefined;
        if ((f.type.startsWith('text/') || f.name.endsWith('.txt') || f.name.endsWith('.md')) && f.size <= 300000) {
          textPreview = (await f.text()).slice(0, 8000);
        }
        newItems.push({
          id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: title.trim() || f.name,
          description: description.trim() || `${grade} · ${category}`,
          category,
          grade,
          originalName: f.name,
          storedName: f.name,
          mimeType: f.type || 'application/octet-stream',
          size: f.size,
          uploadedBy: user?.name || 'Yönetici',
          uploadedByEmail: user?.email || '',
          uploadedByUserId: user?.id,
          uploadedByRole: user?.role || 'admin',
          downloadCount: 0,
          textPreview,
          createdAt: new Date().toISOString(),
          dataUrl,
        });
      }

      const nextFiles = [...newItems, ...files];
      writeStoredAdminFiles(nextFiles);
      setFiles(nextFiles);
      setUploadFeedback({
        type: 'success',
        text: `${newItems.length} dosya yerel arşive kaydedildi.`,
      });
      setSelectedFiles([]);
      setTitle('');
      setDescription('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      setUploadFeedback({ type: 'error', text: err.message || 'Yükleme sırasında bir hata oluştu.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (id: string) => {
    const nextFiles = files.filter((f) => f.id !== id);
    writeStoredAdminFiles(nextFiles);
    setFiles(nextFiles);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (mimeType: string, originalName: string) => {
    if (mimeType.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5 text-white" />;
    }
    if (mimeType.includes('pdf') || originalName.toLowerCase().endsWith('.pdf')) {
      return <FileText className="w-5 h-5 text-white" />;
    }
    return <FileIcon className="w-5 h-5 text-white" />;
  };

  const filteredFiles = files.filter((f) => {
    const matchGrade =
      filterGrade === 'Tümü' || f.grade === filterGrade || f.grade === 'Tüm Sınıflar';
    const matchCategory = filterCategory === 'Tümü' || f.category === filterCategory;
    const matchSearch =
      !searchQuery.trim() ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.originalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchGrade && matchCategory && matchSearch;
  });

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6 text-slate-900 dark:text-slate-100">
      {/* Admin Workspace Switcher Bar */}
      {isAdmin ? (
        <div className="soft-glass-card rounded-[28px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminTab('members')}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                adminTab === 'members'
                  ? 'bg-[#0D84FF] text-white shadow-md'
                  : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Üye Yönetimi</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                  adminTab === 'members'
                    ? 'bg-[#006EE6] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300'
                }`}
              >
                {managedUsers.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('files')}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                adminTab === 'files'
                  ? 'bg-[#0D84FF] text-white shadow-md'
                  : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Dosyalar &amp; Kaynaklar</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                  adminTab === 'files'
                    ? 'bg-[#006EE6] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300'
                }`}
              >
                {files.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('overview')}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                adminTab === 'overview'
                  ? 'bg-[#0D84FF] text-white shadow-md'
                  : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Genel Bakış</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && onOpenAccountSecurity && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAccountSecurity('password')}
                  className="px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs inline-flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#0D84FF]" />
                  <span>Şifrem</span>
                </button>
                {user.emailVerified === false && (
                  <button
                    type="button"
                    onClick={() => onOpenAccountSecurity('verify')}
                    className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs inline-flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
                  >
                    <MailCheck className="w-3.5 h-3.5" />
                    <span>E-posta Doğrula</span>
                  </button>
                )}
              </>
            )}

            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="px-3.5 py-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs inline-flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
              >
                {isDarkMode ? (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#0D84FF]" />
                )}
                <span>{isDarkMode ? 'Açık Mod' : 'Koyu Mod'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <NeoBanners
            isAdmin={isAdmin}
            isPro={isPro}
            onlineCount={onlineCount}
            guestCount={guestCount}
            totalUsers={managedUsers.length}
            fileCount={files.length}
            onJumpToSection={handleJumpToSection}
          />

          <div className="soft-glass-card rounded-[30px] p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
                <div className="px-4 h-9 rounded-full bg-[#0D84FF] shadow-md text-white flex items-center justify-center shrink-0 whitespace-nowrap">
                  <span className="text-xs sm:text-sm font-bold tracking-tight">Super okulGO</span>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Super okulGO Kaynak Merkezi</span>
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {isTeacher
                    ? 'Öğretmen Yükleme Yetkisi Aktif'
                    : isPro
                    ? 'okulGO Pro Yetkisi Aktif'
                    : 'Öğrenci Görünümü'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Super okulGO Paneli &amp; Ders Kaynakları
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 max-w-2xl">
                Öğretmenler, okulGO Pro ve Super okulGO üyeleri okul ders programlarını, PDF çalışma föylerini, ödev ve ders notlarını yükleyebilir; öğrenciler bu kaynakları indirip çalışma programlarında kullanabilir.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {user && onOpenAccountSecurity && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAccountSecurity('password')}
                    className="px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs flex items-center gap-2 font-bold cursor-pointer transition-colors"
                  >
                    <KeyRound className="w-4 h-4 text-[#0D84FF]" />
                    <span>Şifre Değiştir</span>
                  </button>
                  {user.emailVerified === false && (
                    <button
                      type="button"
                      onClick={() => onOpenAccountSecurity('verify')}
                      className="px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs flex items-center gap-2 font-bold cursor-pointer transition-colors shadow-sm"
                    >
                      <MailCheck className="w-4 h-4" />
                      <span>E-posta Doğrula</span>
                    </button>
                  )}
                </>
              )}
              {onToggleDarkMode && (
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs flex items-center gap-2 font-bold cursor-pointer transition-colors"
                >
                  {isDarkMode ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#0D84FF]" />
                  )}
                  <span>{isDarkMode ? 'Site Açık Modu' : 'Site Koyu Modu'}</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* ADMIN TAB 3: OVERVIEW / NEO BANNERS */}
      {isAdmin && adminTab === 'overview' && (
        <NeoBanners
          isAdmin={isAdmin}
          isPro={isPro}
          onlineCount={onlineCount}
          guestCount={guestCount}
          totalUsers={managedUsers.length}
          fileCount={files.length}
          onJumpToSection={handleJumpToSection}
        />
      )}

      {/* ADMIN TAB 1: REAL-TIME MEMBER MANAGEMENT CONSOLE */}
      {isAdmin && adminTab === 'members' && (
        <div
          ref={usersSectionRef}
          className="scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-[#26354E] pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Üye Yönetim Merkezi
                </h1>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border ${
                    streamStatus === 'live'
                      ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-[#2B2010] border-amber-200 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <Radio
                    className={`w-3 h-3 ${streamStatus === 'live' ? 'animate-pulse' : ''}`}
                  />
                  <span>
                    {streamStatus === 'live'
                      ? 'Canlı WS + SSE Aktif'
                      : streamStatus === 'reconnecting'
                      ? 'Yeniden Bağlanıyor'
                      : 'Bağlanıyor'}
                  </span>
                </span>

                {fbAuthState.isSignedIn ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 bg-sky-50 dark:bg-[#192C4A] border border-sky-200 dark:border-sky-700 text-[#0D84FF] dark:text-sky-300">
                    <Cloud className="w-3 h-3" />
                    <span>Bulut Firestore Bağlı</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleConnectCloudSync}
                    disabled={cloudConnecting}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white cursor-pointer transition-colors shadow-sm"
                  >
                    <Cloud className="w-3 h-3" />
                    <span>
                      {cloudConnecting ? 'Bağlanıyor...' : 'Bulut Akışını Bağla (Google)'}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Yeni kayıt olan, Google veya e-posta ile giriş yapan tüm üyeler WebSocket + Bulut akışı üzerinden saniyesinde ekrana düşer.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchManagedUsers(false)}
                disabled={loadingUsers}
                className="px-3.5 py-2.5 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#0D84FF] ${loadingUsers ? 'animate-spin' : ''}`}
                />
                <span>Yenile</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddMemberModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-[#0D84FF] hover:bg-[#006EE6] shadow-md text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>Yeni Üye Ekle</span>
              </button>
            </div>
          </div>

          {liveArrivalNotice && (
            <div className="p-3 rounded-2xl bg-sky-50 dark:bg-[#192C4A] border border-sky-300 dark:border-sky-700 text-xs font-bold text-[#0D84FF] dark:text-sky-300 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{liveArrivalNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setLiveArrivalNotice(null)}
                className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {grantFeedback && (
            <div
              className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2.5 ${
                grantFeedback.type === 'success'
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {grantFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{grantFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setGrantFeedback(null)}
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Quick E-posta Tier Grant Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!grantEmail.trim()) return;
              handleGrantTier({ email: grantEmail.trim(), tier: grantTierChoice });
            }}
            className="flex flex-col md:flex-row gap-2.5"
          >
            <input
              type="email"
              required
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="Hızlı yetki ver: Kayıtlı üye e-posta adresi..."
              className="flex-1 px-4 py-2 text-xs sm:text-sm font-medium soft-glass-sub rounded-2xl focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400 masked-email-input"
            />
            <select
              value={grantTierChoice}
              onChange={(e) => setGrantTierChoice(e.target.value as 'pro' | 'plus' | 'ultra' | 'teacher')}
              aria-label="Verilecek paket"
              className="px-3.5 py-2 text-xs sm:text-sm soft-glass-sub rounded-2xl focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white font-bold cursor-pointer"
            >
              <option value="pro">okulGO Pro (Sonsuz)</option>
              <option value="plus">okulGO Plus (Sonsuz)</option>
              <option value="teacher">Öğretmen Yetkisi</option>
              <option value="ultra">Super okulGO (Tam Yetki)</option>
            </select>
            <button
              type="submit"
              disabled={grantingUserId !== null}
              className="rounded-2xl px-5 py-2 bg-slate-900 dark:bg-white hover:bg-[#0D84FF] dark:hover:bg-[#0D84FF] disabled:bg-slate-400 text-white dark:text-slate-900 dark:hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Hızlı Tanımla</span>
            </button>
          </form>

          {activeSessions.filter((s) => s.isGuest).length > 0 && (
            <div className="px-3.5 py-2.5 rounded-2xl soft-glass-sub flex flex-wrap items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
              <span className="font-bold inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0D84FF] animate-pulse" />
                <span>Aktif Misafir Oturumları:</span>
              </span>
              {activeSessions
                .filter((s) => s.isGuest)
                .map((guest, idx, arr) => (
                  <span key={guest.sessionId} className="font-semibold tabular-nums">
                    {guest.grade} ({new Date(guest.lastSeenAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })})
                    {idx < arr.length - 1 ? ' · ' : ''}
                  </span>
                ))}
            </div>
          )}

          <RegisteredUsersTable
            users={managedUsers}
            activeSessions={activeSessions}
            onlineCount={onlineCount}
            freshUserIds={freshUserIds}
            currentAdminId={user?.id}
            loading={loadingUsers}
            error={usersError}
            searchQuery={userSearchQuery}
            onSearchChange={setUserSearchQuery}
            grantingUserId={grantingUserId}
            onGrantTier={handleGrantTier}
            onVerifyUser={handleVerifyUser}
            onResetUserPassword={handleResetUserPassword}
            onUpdateMember={handleUpdateMember}
            onDeleteMember={handleDeleteMember}
            onOpenAddMember={() => setShowAddMemberModal(true)}
          />

          <AddMemberModal
            isOpen={showAddMemberModal}
            onClose={() => setShowAddMemberModal(false)}
            onCreateMember={handleCreateMember}
          />
        </div>
      )}

      {/* PRO / TEACHER / NEO UPLOAD SECTION */}
      {(!isAdmin || adminTab === 'files') && (isPro ? (
        <div
          ref={uploadSectionRef}
          className="scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-8 space-y-5 sm:space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#26354E] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] shadow-sm text-white flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Yeni Dosya Yükle ({isTeacher ? 'Öğretmen / Kaynak Paneli' : 'Super okulGO Paneli'})
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PDF, Görsel (PNG/JPG), Word, Excel, CSV, TXT veya JSON dosyaları yükleyebilirsiniz (Maks. 20 MB).
                </p>
              </div>
            </div>
          </div>

          {uploadFeedback && (
            <div
              className={`p-3.5 rounded-3xl border text-xs font-bold flex items-center gap-2.5 ${
                uploadFeedback.type === 'success'
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
              }`}
            >
              {uploadFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Dosya Başlığı (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: 7-A Sınıfı Güncel Haftalık Ders Programı"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white"
                >
                  {CATEGORIES.filter((c) => c !== 'Tümü').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Hedef Sınıf
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white"
                >
                  {GRADES.filter((g) => g !== 'Tümü').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Açıklama / Öğrenci Notu (Opsiyonel)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Örn: 2026-2027 eğitim dönemi resmi okul ders programı ve çalışma föyü."
                className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`p-8 rounded-[28px] border-2 border-dashed transition-colors text-center space-y-3 ${
                isDragging
                  ? 'border-[#0D84FF] bg-sky-100 dark:bg-[#1D2A42]'
                  : 'border-slate-300 dark:border-[#2D4060] soft-glass-sub hover:border-[#0D84FF]'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-[#0D84FF] shadow-sm text-white flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Dosyaları buraya sürükleyip bırakın veya bilgisayarınızdan seçin
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                  Çoklu yükleme desteklenir · PDF, PNG, JPG, DOCX, XLSX, TXT, CSV, JSON (Maks. 20 MB)
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.doc,.docx,.xls,.xlsx"
                onChange={(e) => handleFileSelection(e.target.files)}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#0D84FF] file:text-white hover:file:bg-[#006EE6] cursor-pointer"
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Yüklenmeye Hazır Dosyalar ({selectedFiles.length})
                </span>
                <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-3xl overflow-hidden soft-glass-sub">
                  {selectedFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-2xl bg-[#0D84FF] flex items-center justify-center shrink-0">
                          {getFileIcon(f.type, f.name)}
                        </span>
                        <span className="text-slate-900 dark:text-white font-bold truncate">
                          {f.name}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium shrink-0">
                          · {formatSize(f.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(idx)}
                        className="p-1.5 rounded-full soft-glass-sub hover:bg-rose-100 dark:hover:bg-[#3A1624] text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Kaldır"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading || selectedFiles.length === 0}
                className="rounded-full px-6 py-3 bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-md text-white text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Yükleniyor...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Seçili Dosyaları Yükle</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div
          ref={unlockSectionRef}
          className="scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="px-4 h-11 rounded-full bg-[#0D84FF] shadow-md text-white flex items-center justify-center shrink-0 whitespace-nowrap">
                <span className="text-xs sm:text-sm font-bold tracking-tight">Super okulGO</span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Super okulGO &amp; Pro Dosya Yükleme Yetkisi
                </h2>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                  Dosya yükleyebilmek için <strong className="text-slate-900 dark:text-white">okulGO Pro</strong> veya <strong className="text-slate-900 dark:text-white">Super okulGO</strong> yetkisine sahip olmalısınız. Sağ üstteki <strong className="text-[#0D84FF] dark:text-sky-400">Super okulGO</strong> butonundan ya da aşağıdan Super okulGO kodunu girin, veya <strong className="text-slate-900 dark:text-white">Ligler sıralamasında 1. olarak</strong> 1 aylık Pro kazanın!
                </p>
              </div>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-5 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 shadow-sm text-white rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                okulGO Plus&apos;lı Ol!
              </button>
            )}
          </div>

          {unlockError && (
            <div className="p-3.5 bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 rounded-3xl text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{unlockError}</span>
            </div>
          )}

          {unlockSuccess && (
            <div className="p-3.5 bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 rounded-3xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{unlockSuccess}</span>
            </div>
          )}

          <form onSubmit={handleAdminUnlock} className="flex flex-col sm:flex-row gap-3">
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Super okulGO kodunu giriniz"
              className="flex-1 px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={unlockLoading}
              className="rounded-full px-6 py-2.5 bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-md text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {unlockLoading ? 'Doğrulanıyor...' : 'Super okulGO Yetkisini Aç'}
            </button>
          </form>
        </div>
      ))}

      {/* FILES LIBRARY SECTION */}
      {(!isAdmin || adminTab === 'files') && (
      <div
        ref={filesSectionRef}
        className="scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#26354E] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Yüklenen Dosyalar &amp; Ders Kaynakları ({filteredFiles.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Öğretmenler, Super okulGO yetkilileri ve Pro üyeler tarafından yüklenen tüm ders programları ve çalışma materyalleri.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* 2027 Calendar PDF Download Feature Card with Robi */}
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-indigo-500/10 border border-sky-300/40 dark:border-sky-800/50 shadow-sm shrink-0">
              <div className="w-10 h-10 rounded-xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>Robi 2027 Takvimi</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] font-bold">PDF</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Müfredat, Yazılı &amp; LGS Günleri
                </p>
              </div>
              <button
                type="button"
                onClick={() => void exportOkulGo2027CalendarToPDF()}
                className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95 inline-flex items-center gap-1.5 shrink-0 ml-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>İndir</span>
              </button>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Dosya veya konu ara..."
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1.5 soft-glass-sub rounded-full overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-4 py-2 text-xs font-bold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#26354E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            className="px-4 py-2.5 text-xs font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white cursor-pointer"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Sınıf: {g}
              </option>
            ))}
          </select>
        </div>

        {/* File List */}
        {loadingFiles ? (
          <div className="py-12 text-center text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Dosyalar yükleniyor...
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2.5 soft-glass-sub rounded-3xl">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300 flex items-center justify-center mx-auto">
              <FolderOpen className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Henüz yüklenmiş bir dosya bulunmuyor.
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {isPro
                ? 'Yukarıdaki yükleme alanından ders programı, ödev veya çalışma dosyaları yükleyebilirsiniz.'
                : 'Öğretmenler, Super okulGO veya Pro kullanıcılar tarafından dosya yüklendiğinde burada görüntülenecektir.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-[28px] overflow-hidden soft-glass-sub">
            {filteredFiles.map((file) => {
              const canPreview =
                file.mimeType.startsWith('image/') ||
                file.mimeType.includes('pdf') ||
                Boolean(file.textPreview);
              const canUseInGenerator =
                Boolean(file.textPreview) || file.mimeType.startsWith('image/');
              const canDeleteThisFile =
                isAdmin ||
                (isPro &&
                  user &&
                  ((file.uploadedByUserId && file.uploadedByUserId === user.id) ||
                    file.uploadedByEmail?.toLowerCase() === user.email.toLowerCase()));

              return (
                <div
                  key={file.id}
                  className="p-4 sm:p-5 hover:bg-slate-100 dark:hover:bg-[#26354E] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] shadow-sm flex items-center justify-center shrink-0 mt-0.5">
                      {getFileIcon(file.mimeType, file.originalName)}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {file.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
                        {file.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 font-bold">
                          {file.grade}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{file.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.uploadedBy}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.originalName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatSize(file.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(file.createdAt).toLocaleDateString('tr-TR')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.downloadCount} İndirme</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {canUseInGenerator && (
                      <button
                        type="button"
                        onClick={() => onUseInGenerator(file)}
                        className="px-4 py-2 bg-indigo-100 dark:bg-[#1E1F3A] hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white border border-indigo-200 dark:border-indigo-700 text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Programda Kullan</span>
                      </button>
                    )}

                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        className="px-4 py-2 soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0D84FF]" />
                        <span>Önizle</span>
                      </button>
                    )}

                    {file.dataUrl ? (
                      <a
                        href={file.dataUrl}
                        download={file.originalName}
                        className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>İndir</span>
                      </a>
                    ) : (
                      <span className="px-4 py-2 bg-slate-200 dark:bg-[#1D2A42] text-slate-500 dark:text-slate-400 text-xs font-bold rounded-full flex items-center gap-1.5 whitespace-nowrap">
                        <Download className="w-3.5 h-3.5" />
                        <span>Yerel Kayıt Yok</span>
                      </span>
                    )}

                    {canDeleteThisFile && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(file.id)}
                        title="Dosyayı Sil"
                        className="p-2 soft-glass-sub hover:bg-rose-100 dark:hover:bg-[#3A1624] hover:border-rose-400 text-slate-500 hover:text-rose-600 rounded-full transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950">
          <div className="w-full max-w-4xl bg-white dark:bg-[#151F32] rounded-[32px] border border-slate-200 dark:border-[#26354E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#26354E] bg-slate-100 dark:bg-[#0F172A] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {previewFile.title}
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {previewFile.originalName} · {formatSize(previewFile.size)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewFile.dataUrl && (
                  <a
                    href={previewFile.dataUrl}
                    download={previewFile.originalName}
                    className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>İndir</span>
                  </a>
                )}
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-2 rounded-full soft-glass-sub text-slate-500 dark:text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 bg-slate-50 dark:bg-[#0B1220]">
              {previewFile.mimeType.startsWith('image/') && previewFile.dataUrl ? (
                <img
                  src={previewFile.dataUrl}
                  alt={previewFile.title}
                  className="max-w-full max-h-[70vh] mx-auto rounded-3xl border border-slate-200 dark:border-[#26354E]"
                />
              ) : previewFile.mimeType.includes('pdf') && previewFile.dataUrl ? (
                <iframe
                  src={previewFile.dataUrl}
                  title={previewFile.title}
                  className="w-full h-[70vh] rounded-3xl border border-slate-200 dark:border-[#26354E] bg-white"
                />
              ) : previewFile.textPreview ? (
                <pre className="p-5 soft-glass-sub rounded-3xl text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-pre-wrap overflow-x-auto">
                  {previewFile.textPreview}
                </pre>
              ) : (
                <div className="text-center py-12 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Bu dosya türü veya boyutu için tarayıcı önizlemesi bulunmuyor.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
