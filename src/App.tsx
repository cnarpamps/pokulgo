import React, { useState, useEffect } from 'react';
import {
  Home,
  Plus,
  ChevronRight,
  FlaskConical,
  Trophy,
  HelpCircle,
  Camera,
  Clock,
  LayoutGrid,
  X,
  Bot,
  Sparkles,
  Moon,
  Sun,
  GraduationCap,
  Check,
  Rocket,
  FileUp,
  MailCheck,
  Palette,
  MessageSquareHeart,
  Users,
  AlertCircle,
  Gamepad2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { NAV_CATEGORIES } from './data/navCategories';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { AccountSecurityModal, AccountSecurityTab } from './components/AccountSecurityModal';
import { RobiAvatarStudioModal } from './components/RobiAvatarStudioModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { UltraModal } from './components/UltraModal';
import { IntroModal } from './components/IntroModal';
import { RobiChatWidget } from './components/RobiChatWidget';
import { ScheduleForm } from './components/ScheduleForm';
import { ScheduleView } from './components/ScheduleView';
import { PomodoroTimer } from './components/PomodoroTimer';
import { MebCurriculumGuide } from './components/MebCurriculumGuide';
import { Grade7GamesHub } from './components/Grade7GamesHub';
import { NotebookPanel } from './components/NotebookPanel';
import { RobiMascotIcon } from './components/RobiMascotIcon';
import { RobiPage } from './components/RobiPage';
import { AdminFilesPanel } from './components/AdminFilesPanel';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { PlansBlogPage } from './components/PlansBlogPage';
import { OpticalAnalysisPanel } from './components/OpticalAnalysisPanel';
import { AboutPage } from './components/AboutPage';
import { QuestionTrackerPanel } from './components/QuestionTrackerPanel';
import { ExamWeekPanel } from './components/ExamWeekPanel';
import { FlashcardsPanel } from './components/FlashcardsPanel';
import { TeacherResourcesPanel } from './components/TeacherResourcesPanel';
import { BetaTesterPanel } from './components/BetaTesterPanel';
import { ResourceLessonStudio } from './components/ResourceLessonStudio';
import { TrialReportPanel } from './components/TrialReportPanel';
import { PhotoSolverPanel } from './components/PhotoSolverPanel';
import { Recap2026Panel } from './components/Recap2026Panel';
import { FaqPage } from './components/FaqPage';
import { DirectMessagesPanel } from './components/DirectMessagesPanel';
import { SocialTunnelPanel } from './components/SocialTunnelPanel';
import { StandaloneMistakeBoxPage } from './components/MistakeBoxPanel';
import { publishFriendStudyActivityInFirestore } from './services/firestoreSocial';
import { FullScreenProfileModal } from './components/FullScreenProfileModal';
import { CategoryHubScreen } from './components/CategoryHubScreen';
import { HomePage, AppTab } from './components/HomePage';
import { RightProgressSidebar } from './components/RightProgressSidebar';
import { BannerPresetPayload } from './components/HomeBanners';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OkulGoStreakShareModal, triggerOkulGoStreakShareModal } from './components/OkulGoStreakShareModal';
import { SoftGlassColorOrbs } from './components/SoftGlassColorOrbs';
import { WelcomeLandingGate } from './components/WelcomeLandingGate';
import { AdminFileItem, AISchedule, SavedScheduleItem, User } from './types';
import { maskEmail } from './utils/maskSensitive';
import { deleteLocalSchedule, loadLocalSchedules } from './utils/localSchedules';
import {
  clearAuthSession,
  getAuthToken,
  getCachedUser,
  refreshStoredAuth,
} from './utils/authStorage';
import {
  applyStreakCheckInToUser,
  getEffectiveStreakState,
  getLocalDateKey,
  loadLocalStreak,
  recordLocalStreakDay,
} from './utils/streakStorage';
import { notifyLocalUsersUpdated } from './utils/liveUsersSync';
import { DEFAULT_ROBI_AVATAR_CONFIG, saveRobiAvatarConfigLocal } from './utils/robiAvatar';
import { MaarifGradeKey, normalizeGradeKey } from './data/maarifGamesRegistry';
import {
  getDueMistakesSummary,
  MISTAKES_UPDATED_EVENT,
  PHOTO_MISTAKES_UPDATED_EVENT,
} from './utils/mistakeBox';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  getUserProfileFromFirestore,
  savePublicProfileToFirestore,
  saveUserProfileToFirestore,
  syncUserProfileToFirestore,
  signOutFirebase,
} from './firebase';
import { subscribeDmConversationsFromFirestore } from './services/firestoreSocial';
import { joinClassLeagueByCodeInFirestore } from './services/firestoreClassLeague';

const VALID_URL_TABS: ReadonlySet<AppTab> = new Set<AppTab>([
  'home',
  'robi',
  'creator',
  'view',
  'pomodoro',
  'curriculum',
  'games',
  'notes',
  'leaderboard',
  'admin',
  'plans',
  'optical',
  'about',
  'tracker',
  'exams',
  'flashcards',
  'teacher',
  'beta',
  'resourceLesson',
  'trialReport',
  'solver',
  'recap',
  'faq',
  'dm',
  'social',
  'mistakes',
]);

function getInitialTabFromUrl(): AppTab {
  if (typeof window === 'undefined') return 'home';
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param && VALID_URL_TABS.has(param as AppTab)) {
      return param as AppTab;
    }
  } catch {
    // ignore URL parsing issues
  }
  return 'home';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => getInitialTabFromUrl());
  const [user, setUser] = useState<User | null>(() => getCachedUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState<'student' | 'teacher'>('student');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isUltraModalOpen, setIsUltraModalOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [isRobiChatOpen, setIsRobiChatOpen] = useState(false);
  const [currentSchedule, setCurrentSchedule] = useState<AISchedule | null>(null);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [savedSchedules, setSavedSchedules] = useState<SavedScheduleItem[]>([]);
  const [selectedAdminFile, setSelectedAdminFile] = useState<AdminFileItem | null>(null);
  const [pendingBannerPreset, setPendingBannerPreset] = useState<BannerPresetPayload | null>(null);
  const [pendingOpenTemplate, setPendingOpenTemplate] = useState(false);
  const [pendingGameId, setPendingGameId] = useState<string | null>(null);
  const [pendingHubMode, setPendingHubMode] = useState<'games' | 'tests' | 'mistakes' | 'duel' | null>(null);
  const [changingGrade, setChangingGrade] = useState(false);
  const [streakRefreshTick, setStreakRefreshTick] = useState(0);
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [accountSecurityTab, setAccountSecurityTab] = useState<AccountSecurityTab | null>(null);
  const [isAvatarStudioOpen, setIsAvatarStudioOpen] = useState(false);
  const [dismissedVerifyNotice, setDismissedVerifyNotice] = useState(false);
  const [pendingDmTargetUserId, setPendingDmTargetUserId] = useState<string | null>(null);
  const [dmUnreadCount, setDmUnreadCount] = useState(0);
  const [firebaseAuthUid, setFirebaseAuthUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const [activeProfileUserId, setActiveProfileUserId] = useState<string | null>(null);
  const [pendingShareBadgeId, setPendingShareBadgeId] = useState<string | null>(null);
  const [pendingClassInviteCode, setPendingClassInviteCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = (params.get('sinif') || params.get('sinifKodu') || '').trim().toUpperCase();
      if (/^SL-[A-Z0-9]{6}$/.test(raw)) {
        sessionStorage.setItem('okulgo_pending_class_invite', raw);
        return raw;
      }
      const stored = (sessionStorage.getItem('okulgo_pending_class_invite') || '').trim().toUpperCase();
      return /^SL-[A-Z0-9]{6}$/.test(stored) ? stored : null;
    } catch {
      return null;
    }
  });
  const [classInviteNotice, setClassInviteNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [joiningClassFromLink, setJoiningClassFromLink] = useState(false);
  const [mistakeSummary, setMistakeSummary] = useState(() =>
    getDueMistakesSummary(user?.id, user ? normalizeGradeKey(user.grade) : '7. Sınıf')
  );
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const v4 = localStorage.getItem('okulgo_theme_v4');
      if (v4 === 'light' || v4 === 'dark') return v4 === 'dark';
      return false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('winter', 'newyear');
    root.classList.toggle('dark', isDarkMode);
    root.style.colorScheme = isDarkMode ? 'dark' : 'light';
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDarkMode ? '#070B14' : '#EEF4FC');
    }
    try {
      localStorage.setItem('okulgo_theme_v4', isDarkMode ? 'dark' : 'light');
      localStorage.removeItem('okulgo_theme_v3');
      localStorage.removeItem('okulgo_theme_v2');
      localStorage.removeItem('okulgo_theme');
      localStorage.removeItem('okulgo_winter_theme');
      localStorage.removeItem('okulgo_newyear_theme');
      localStorage.removeItem('okulgo_newyear_mode_v1');
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenCategoryId(null);
        setMobileSheetOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (user?.avatarConfig) {
      saveRobiAvatarConfigLocal(user.avatarConfig);
    } else if (!user) {
      saveRobiAvatarConfigLocal(DEFAULT_ROBI_AVATAR_CONFIG);
    }
  }, [user?.id, user?.avatarConfig]);

  const handleUserUpdated = (updatedUser: User) => {
    setUser(updatedUser);
    if (updatedUser.avatarConfig) {
      saveRobiAvatarConfigLocal(updatedUser.avatarConfig);
    }
    refreshStoredAuth(getAuthToken() || undefined, updatedUser);
    notifyLocalUsersUpdated('user-updated');
    setStreakRefreshTick((prev) => prev + 1);
  };

  const handleTouchStreak = () => {
    const todayKey = getLocalDateKey();
    const prevLocal = loadLocalStreak();
    const wasActiveToday =
      prevLocal.lastActiveDate === todayKey || user?.lastActiveDate === todayKey;
    const nextLocal = recordLocalStreakDay(todayKey);
    setStreakRefreshTick((prev) => prev + 1);
    let nextCount = nextLocal.currentStreak || 1;
    if (user && user.lastActiveDate !== todayKey) {
      const updatedUser = applyStreakCheckInToUser(user, todayKey);
      nextCount = updatedUser.currentStreak || nextCount;
      handleUserUpdated(updatedUser);
      void syncUserProfileToFirestore(updatedUser);
      void publishFriendStudyActivityInFirestore({
        user: updatedUser,
        activityType: 'streak',
        title: `${updatedUser.currentStreak || 1} Günlük okulGO Streak`,
        detail: 'Günlük çalışma hedefini aktif tuttu!',
        statBadge: `${updatedUser.currentStreak || 1} Gün`,
      }).catch(() => {});
    }
    if (!wasActiveToday) {
      triggerOkulGoStreakShareModal({ streakCount: nextCount, isNewCheckIn: true });
    }
  };

  // Real Firebase Auth listener: seamlessly restores session and pulls live profile directly from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseAuthUid(fbUser ? fbUser.uid : null);
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          const firestoreUser = await getUserProfileFromFirestore(fbUser.uid);
          if (firestoreUser) {
            setUser(firestoreUser);
            refreshStoredAuth(idToken, firestoreUser);
            void savePublicProfileToFirestore(firestoreUser);
            fetchUserSchedules(idToken, false, firestoreUser.id);
          } else {
            const cleanEmail = (fbUser.email || '').trim().toLowerCase();
            const isCoreAdmin = ['cnarniz@gmail.com', 'admin@okulgo.com'].includes(cleanEmail);
            const initialUser: User = {
              id: fbUser.uid,
              firebaseUid: fbUser.uid,
              name: fbUser.displayName || cleanEmail.split('@')[0] || 'okulGO Üyesi',
              email: cleanEmail,
              role: isCoreAdmin ? 'admin' : 'student',
              grade: '7. Sınıf',
              subscriptionTier: 'free',
              authProvider: fbUser.providerData[0]?.providerId === 'google.com' ? 'google' : 'password',
              emailVerified: Boolean(fbUser.emailVerified),
              createdAt: new Date().toISOString(),
              lastLoginAt: new Date().toISOString(),
            };
            void saveUserProfileToFirestore(initialUser);
            setUser(initialUser);
            refreshStoredAuth(idToken, initialUser);
            fetchUserSchedules(idToken, false, initialUser.id);
          }
        } catch (err) {
          console.warn('Firebase auth state sync error:', err);
        }
      } else {
        const cached = getCachedUser();
        if (
          cached &&
          (cached.id.startsWith('user_off_') ||
            cached.id === 'user_guest' ||
            cached.id === 'user_fallback' ||
            cached.email === 'misafir@okulgo.com')
        ) {
          clearAuthSession();
          setUser(null);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Clean ?sinif= / ?sinifKodu= from URL after capturing into state/sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('sinif') || url.searchParams.has('sinifKodu')) {
        url.searchParams.delete('sinif');
        url.searchParams.delete('sinifKodu');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore URL cleanup issues
    }
  }, []);

  // Auto-join Class League from invite link once Firebase Auth is ready
  useEffect(() => {
    if (!pendingClassInviteCode || !firebaseAuthUid || joiningClassFromLink) return;
    let cancelled = false;
    setJoiningClassFromLink(true);
    void joinClassLeagueByCodeInFirestore(pendingClassInviteCode)
      .then((joined) => {
        if (cancelled) return;
        try {
          sessionStorage.removeItem('okulgo_pending_class_invite');
        } catch {
          // ignore
        }
        setPendingClassInviteCode(null);
        setClassInviteNotice({
          type: 'ok',
          text: `"${joined.leagueName}" Sınıf Ligine davet linkiyle katıldın!`,
        });
        setActiveTab('home');
        window.setTimeout(() => setClassInviteNotice(null), 5000);
      })
      .catch((err: any) => {
        if (cancelled) return;
        try {
          sessionStorage.removeItem('okulgo_pending_class_invite');
        } catch {
          // ignore
        }
        setPendingClassInviteCode(null);
        setClassInviteNotice({
          type: 'err',
          text: err?.message || 'Davet linki geçersiz veya artık kullanılamıyor.',
        });
        window.setTimeout(() => setClassInviteNotice(null), 5000);
      })
      .finally(() => {
        if (!cancelled) setJoiningClassFromLink(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pendingClassInviteCode, firebaseAuthUid]);

  // Real-time Firestore DM unread badge counter (re-attaches automatically once Firebase Auth resolves)
  useEffect(() => {
    if (!user || !firebaseAuthUid) {
      setDmUnreadCount(0);
      return;
    }
    const unsubscribe = subscribeDmConversationsFromFirestore(firebaseAuthUid, (_convs, unread) => {
      setDmUnreadCount(unread);
    });
    return () => {
      unsubscribe();
    };
  }, [user?.id, firebaseAuthUid]);

  // Live Hata Kutusu review/count badge updates
  useEffect(() => {
    const gradeKey = user ? normalizeGradeKey(user.grade) : '7. Sınıf';
    const refreshSummary = () => {
      setMistakeSummary(getDueMistakesSummary(user?.id, gradeKey));
    };
    refreshSummary();
    window.addEventListener(PHOTO_MISTAKES_UPDATED_EVENT, refreshSummary);
    window.addEventListener(MISTAKES_UPDATED_EVENT, refreshSummary);
    return () => {
      window.removeEventListener(PHOTO_MISTAKES_UPDATED_EVENT, refreshSummary);
      window.removeEventListener(MISTAKES_UPDATED_EVENT, refreshSummary);
    };
  }, [user?.id, user?.grade]);

  const fetchUserSchedules = async (_token: string, preserveActive = false, userIdOverride?: string) => {
    try {
      const targetUserId = userIdOverride || user?.id;
      const list: SavedScheduleItem[] = loadLocalSchedules(targetUserId);
      setSavedSchedules(list);
      if (!preserveActive && list.length > 0 && !currentSchedule) {
        const latest = list[list.length - 1];
        setCurrentSchedule(latest.aiSchedule);
        setActiveScheduleId(latest.id);
      }
    } catch (err) {
      console.error('Failed to load local schedules:', err);
    }
  };

  const handleLoginSuccess = (loggedInUser: User, token: string) => {
    setUser(loggedInUser);
    refreshStoredAuth(token, loggedInUser);
    notifyLocalUsersUpdated('auth-success');
    fetchUserSchedules(token, false, loggedInUser.id);
  };

  const handleLogout = () => {
    clearAuthSession();
    notifyLocalUsersUpdated('logout');
    void signOutFirebase();
    setUser(null);
    setSavedSchedules([]);
    setCurrentSchedule(null);
    setActiveScheduleId(null);
    setScheduleNotice(null);
    setPendingGameId(null);
    setPendingDmTargetUserId(null);
    setDmUnreadCount(0);
  };

  const handleChangeGrade = async (newGrade: MaarifGradeKey | 'Tüm Sınıflar'): Promise<boolean> => {
    if (!user || changingGrade) return false;

    setChangingGrade(true);
    try {
      const updatedUser: User = { ...user, grade: newGrade };
      refreshStoredAuth(getAuthToken() || undefined, updatedUser);
      setUser(updatedUser);
      notifyLocalUsersUpdated('grade-change');
      setPendingGameId(null);
      await syncUserProfileToFirestore(updatedUser);
      return true;
    } catch {
      return false;
    } finally {
      setChangingGrade(false);
    }
  };

  const navigateToTab = (tab: AppTab) => {
    setOpenCategoryId(null);
    setMobileSheetOpen(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScheduleGenerated = (schedule: AISchedule, scheduleId: string, notice?: string) => {
    setCurrentSchedule(schedule);
    setActiveScheduleId(scheduleId);
    setScheduleNotice(notice || null);
    setSavedSchedules(loadLocalSchedules(user?.id));
    navigateToTab('view');
  };

  const handleSelectSavedSchedule = (item: SavedScheduleItem) => {
    setCurrentSchedule(item.aiSchedule);
    setActiveScheduleId(item.id);
    setScheduleNotice(null);
    navigateToTab('view');
  };

  const handleDeleteSchedule = async (id: string) => {
    const remaining = deleteLocalSchedule(user?.id, id);
    setSavedSchedules(remaining);
    if (activeScheduleId === id) {
      const next = remaining[remaining.length - 1] || null;
      setCurrentSchedule(next ? next.aiSchedule : null);
      setActiveScheduleId(next ? next.id : null);
    }
  };

  const handleUseAdminFileInGenerator = (file: AdminFileItem) => {
    setSelectedAdminFile(file);
    navigateToTab('creator');
  };

  const handleApplyBannerPresetFromHome = (preset: BannerPresetPayload) => {
    setPendingBannerPreset(preset);
    navigateToTab('creator');
  };

  const handleOpenTemplateFromHome = () => {
    setPendingOpenTemplate(true);
    navigateToTab('creator');
  };

  const handleOpenDuel = () => {
    setPendingHubMode('duel');
    navigateToTab('games');
  };

  const handleStartDm = (targetUserId: string) => {
    setPendingDmTargetUserId(targetUserId);
    navigateToTab('dm');
  };

  const railCategories = NAV_CATEGORIES;
  const activeCategory = railCategories.find((cat) => cat.id === openCategoryId) || null;

  const todayKey = getLocalDateKey();
  const localStreak = streakRefreshTick >= 0 ? loadLocalStreak() : loadLocalStreak();
  const effectiveStreak = getEffectiveStreakState(user, localStreak, todayKey);
  const streakActiveToday = effectiveStreak.lastActiveDate === todayKey;

  const openAuthModalWith = (
    mode: 'login' | 'register',
    role: 'student' | 'teacher' = 'student'
  ) => {
    setAuthInitialMode(mode);
    setAuthInitialRole(role);
    setIsAuthModalOpen(true);
  };

  return (
    <>
      {!user ? (
        <WelcomeLandingGate
          onOpenAuth={openAuthModalWith}
          onOpenUltra={() => setIsUltraModalOpen(true)}
          onGoogleLoginSuccess={handleLoginSuccess}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        />
      ) : (
        <div className="soft-glass-app min-h-screen relative text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <SoftGlassColorOrbs />

      {/* Top Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        user={user}
        onOpenAuth={() => {
          setAuthInitialRole('student');
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        onChangeGrade={handleChangeGrade}
        changingGrade={changingGrade}
        hasSchedule={!!currentSchedule}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        onOpenRobiChat={() => setIsRobiChatOpen(true)}
        onSelectGame={(gameId) => {
          setPendingGameId(gameId);
          navigateToTab('games');
        }}
        onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
        onOpenUltra={() => setIsUltraModalOpen(true)}
        onOpenDuel={handleOpenDuel}
        onOpenOtherPanel={() => setMobileSheetOpen(true)}
        onOpenAccountSecurity={(tab) => setAccountSecurityTab(tab)}
        onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
        onOpenProfile={(uid) => setActiveProfileUserId(uid)}
        streakCount={effectiveStreak.currentStreak}
        streakActiveToday={streakActiveToday}
        dmUnreadCount={dmUnreadCount}
      />

      {/* Class League Invite Link Banner */}
      {(classInviteNotice || (pendingClassInviteCode && !user)) && (
        <div className="relative z-30 max-w-[1400px] w-full mx-auto px-3 sm:px-5 pt-2.5 print:hidden">
          {classInviteNotice ? (
            <div
              className={`rounded-full border px-4 py-2.5 text-xs font-extrabold flex items-center justify-between gap-3 hyper-glass shadow-lg ${
                classInviteNotice.type === 'ok'
                  ? 'border-emerald-400/70 text-emerald-800 dark:text-emerald-200'
                  : 'border-rose-400/70 text-rose-800 dark:text-rose-200'
              }`}
            >
              <span>{classInviteNotice.text}</span>
              <button
                type="button"
                onClick={() => setClassInviteNotice(null)}
                aria-label="Kapat"
                className="p-1 rounded-full soft-glass-sub cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : pendingClassInviteCode && !user ? (
            <div className="rounded-full border border-[#0D84FF]/60 px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2.5 hyper-glass shadow-lg">
              <span className="text-slate-900 dark:text-white">
                Sınıf Ligi davetin hazır (<strong className="text-[#0D84FF] dark:text-sky-300">{pendingClassInviteCode}</strong>). Katılmak için giriş yap!
              </span>
              <button
                type="button"
                onClick={() => openAuthModalWith('login', 'student')}
                className="px-4 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Giriş Yap ve Katıl
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* Desktop Shell: Soft Glass Left Rail + Center Canvas + Right Progress Sidebar */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto flex items-start gap-4 lg:px-5 lg:pt-5">
        <div className="hidden lg:flex flex-col sticky top-[88px] z-30 shrink-0 print:hidden w-[204px] xl:w-[214px]">
          <aside
            aria-label="Ana Gezinme Çubuğu"
            className="flex flex-col w-full p-3 rounded-[30px] hyper-glass gap-1.5"
          >
            <nav className="flex flex-col gap-1 w-full">
              <button
                type="button"
                onClick={() => navigateToTab('home')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'home' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'home' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <Home className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  Ana Sayfa
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('robi')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'robi' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'robi' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <Bot className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap flex items-center gap-1.5">
                  <span>Robi AI</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-sky-200/80 dark:bg-sky-900/60 text-[#0D84FF] dark:text-sky-300 font-extrabold">Yeni</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('resourceLesson')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'resourceLesson' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'resourceLesson' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-emerald-100 dark:bg-[#133227] text-emerald-600 dark:text-emerald-400'
                }`}>
                  <FileUp className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  Kaynaktan Ders
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('solver')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'solver' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'solver' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <Camera className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  Soru Çözücü
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('leaderboard')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'leaderboard' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'leaderboard' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-amber-100 dark:bg-[#2D2212] text-amber-600 dark:text-amber-400'
                }`}>
                  <Trophy className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  Ligler
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('social')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'social' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'social' && !openCategoryId
                    ? 'bg-[#005ECA] text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <Users className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold whitespace-nowrap">
                  Sosyal Tünel
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('dm')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'dm' && !openCategoryId
                    ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    activeTab === 'dm' && !openCategoryId
                      ? 'bg-[#005ECA] text-white'
                      : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                  }`}>
                    <MessageSquareHeart className="w-4 h-4" />
                  </span>
                  <span className="text-[13px] font-bold whitespace-nowrap truncate">
                    Mesajlar (DM)
                  </span>
                </span>
                {dmUnreadCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                      activeTab === 'dm' && !openCategoryId
                        ? 'bg-white text-[#0D84FF]'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {dmUnreadCount > 99 ? '99+' : dmUnreadCount}
                  </span>
                )}
              </button>

              <div className="h-px bg-slate-200 dark:bg-[#1F2A3E] my-1 mx-2" />

              {railCategories.map((cat) => {
                const CatIcon = cat.icon;
                const hasActiveChild = cat.items.some((i) => i.id === activeTab);
                const isExpanded = openCategoryId === cat.id;
                const highlighted = openCategoryId ? isExpanded : hasActiveChild;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      setOpenCategoryId((prev) => (prev === cat.id ? null : cat.id));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                      highlighted
                        ? 'bg-gradient-to-r from-[#0D84FF]/95 to-[#2563EB]/95 border-white/30 text-white shadow-[0_8px_20px_-6px_rgba(13,132,255,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
                        : 'border-transparent hover:bg-white/65 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full ${cat.accentGradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
                      >
                        <CatIcon className="w-4 h-4" />
                      </span>
                      <span className="text-[13px] font-bold truncate">
                        {cat.label}
                      </span>
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        highlighted ? 'translate-x-0.5 text-white' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}

              <div className="h-px bg-slate-200 dark:bg-[#1F2A3E] my-1 mx-2" />

              <button
                type="button"
                onClick={() => navigateToTab('recap')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'recap' && !openCategoryId
                    ? 'bg-gradient-to-r from-[#0D84FF]/95 to-[#2563EB]/95 border-white/30 text-white shadow-[0_8px_20px_-6px_rgba(13,132,255,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'border-transparent hover:bg-white/65 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'recap' && !openCategoryId
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <Sparkles className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold whitespace-nowrap">
                  2026 Recap
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('faq')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'faq' && !openCategoryId
                    ? 'bg-gradient-to-r from-[#0D84FF]/95 to-[#2563EB]/95 border-white/30 text-white shadow-[0_8px_20px_-6px_rgba(13,132,255,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'border-transparent hover:bg-white/65 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'faq' && !openCategoryId
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400'
                }`}>
                  <HelpCircle className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold whitespace-nowrap">
                  SSS
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToTab('beta')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                  activeTab === 'beta' && !openCategoryId
                    ? 'bg-gradient-to-r from-[#0D84FF]/95 to-[#2563EB]/95 border-white/30 text-white shadow-[0_8px_20px_-6px_rgba(13,132,255,0.5),inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'border-transparent hover:bg-white/65 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  activeTab === 'beta' && !openCategoryId
                    ? 'bg-white/20 text-white'
                    : 'bg-violet-100 dark:bg-[#231C3A] text-violet-600 dark:text-violet-400'
                }`}>
                  <FlaskConical className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold whitespace-nowrap">
                  Beta Tester
                </span>
              </button>
            </nav>

            <button
              type="button"
              onClick={() => navigateToTab('creator')}
              className={`mt-1.5 w-full py-2.5 px-4 rounded-full flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-colors shadow-[0_10px_24px_-6px_rgba(13,132,255,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] border border-white/25 ${
                activeTab === 'creator' && !openCategoryId
                  ? 'bg-[#005ECA] text-white'
                  : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Program Kur</span>
            </button>
          </aside>
        </div>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 lg:rounded-[34px] lg:border lg:mb-6 pb-24 lg:pb-16 min-h-[calc(100vh-140px)] overflow-x-clip hyper-canvas">
          {user && user.emailVerified === false && !dismissedVerifyNotice && (
            <div className="mx-3 sm:mx-6 mt-4 p-3 sm:px-4 rounded-2xl bg-amber-50/70 dark:bg-[#2B2010]/70 backdrop-blur-md border border-amber-300/80 dark:border-amber-700/70 flex flex-wrap items-center justify-between gap-2.5 text-xs shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <MailCheck className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-semibold text-amber-900 dark:text-amber-100">
                  <strong>{maskEmail(user.email)}</strong> adresin henüz doğrulanmadı. Hesap güvenliği için e-postanı doğrula.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAccountSecurityTab('verify')}
                  className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  E-postamı Doğrula
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedVerifyNotice(true)}
                  aria-label="Uyarıyı gizle"
                  className="p-1 rounded-full text-amber-700 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-800/40 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          {activeCategory ? (
            <CategoryHubScreen
              category={activeCategory}
              allCategories={railCategories}
              activeTab={activeTab}
              onSwitchCategory={(catId) => setOpenCategoryId(catId)}
              onSelectTab={navigateToTab}
              onClose={() => setOpenCategoryId(null)}
            />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomePage
                  user={user}
                  hasSchedule={!!currentSchedule}
                  currentSchedule={currentSchedule}
                  savedCount={savedSchedules.length}
                  isDarkMode={isDarkMode}
                  onNavigate={navigateToTab}
                  onApplyBannerPreset={handleApplyBannerPresetFromHome}
                  onOpenTemplateFromBanner={handleOpenTemplateFromHome}
                  onOpenRobiChat={() => setIsRobiChatOpen(true)}
                  onPlayGame={(gameId) => {
                    setPendingGameId(gameId);
                    navigateToTab('games');
                  }}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
                  onOpenTeacherAuth={() => {
                    setAuthInitialRole('teacher');
                    setIsAuthModalOpen(true);
                  }}
                  onUserUpdated={handleUserUpdated}
                  onStreakTouch={handleTouchStreak}
                  onShareAchievement={(badge) => {
                    setPendingShareBadgeId(badge.id);
                    navigateToTab('social');
                  }}
                  onOpenDuel={handleOpenDuel}
                  onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
                  onStartDm={handleStartDm}
                  onOpenProfile={(uid) => setActiveProfileUserId(uid)}
                  onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
                  streakRefreshTick={streakRefreshTick}
                />
              )}

              {activeTab === 'creator' && (
                <ScheduleForm
                  user={user}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onScheduleGenerated={handleScheduleGenerated}
                  selectedAdminFile={selectedAdminFile}
                  onClearAdminFile={() => setSelectedAdminFile(null)}
                  onOpenAdminPanel={() => navigateToTab('admin')}
                  pendingPreset={pendingBannerPreset}
                  onClearPendingPreset={() => setPendingBannerPreset(null)}
                  pendingOpenTemplate={pendingOpenTemplate}
                  onClearPendingOpenTemplate={() => setPendingOpenTemplate(false)}
                  onBackToHome={() => navigateToTab('home')}
                />
              )}

              {activeTab === 'view' && (
                <ScheduleView
                  schedule={currentSchedule}
                  activeScheduleId={activeScheduleId}
                  notice={scheduleNotice}
                  onDismissNotice={() => setScheduleNotice(null)}
                  user={user}
                  savedSchedules={savedSchedules}
                  onSelectSavedSchedule={handleSelectSavedSchedule}
                  onDeleteSchedule={handleDeleteSchedule}
                  onGoToCreator={() => navigateToTab('creator')}
                  isDarkMode={isDarkMode}
                />
              )}

              {activeTab === 'pomodoro' && (
                <PomodoroTimer
                  user={user}
                  onUserUpdated={handleUserUpdated}
                />
              )}

              {activeTab === 'curriculum' && (
                <MebCurriculumGuide
                  user={user}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onChangeGrade={handleChangeGrade}
                  changingGrade={changingGrade}
                  onPlayTopicGame={(gameId) => {
                    setPendingGameId(gameId);
                    navigateToTab('games');
                  }}
                />
              )}

              {activeTab === 'games' && (
                <Grade7GamesHub
                  user={user}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onChangeGrade={handleChangeGrade}
                  changingGrade={changingGrade}
                  initialGameId={pendingGameId}
                  onClearInitialGameId={() => setPendingGameId(null)}
                  initialMode={pendingHubMode}
                  onClearInitialMode={() => setPendingHubMode(null)}
                  onUserUpdated={handleUserUpdated}
                  onStreakTouch={handleTouchStreak}
                  onNavigate={navigateToTab}
                />
              )}

              {activeTab === 'tracker' && (
                <QuestionTrackerPanel
                  user={user}
                  isDarkMode={isDarkMode}
                  onUserUpdated={handleUserUpdated}
                  onStreakTouch={handleTouchStreak}
                  onOpenOptical={() => navigateToTab('optical')}
                />
              )}

              {activeTab === 'exams' && (
                <ExamWeekPanel
                  user={user}
                  onStreakTouch={handleTouchStreak}
                />
              )}

              {activeTab === 'flashcards' && (
                <FlashcardsPanel
                  user={user}
                  onStreakTouch={handleTouchStreak}
                />
              )}

              {activeTab === 'leaderboard' && (
                <LeaderboardPanel
                  user={user}
                  onNavigate={navigateToTab}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
                  onStartDm={handleStartDm}
                  onOpenProfile={(uid) => setActiveProfileUserId(uid)}
                />
              )}

              {activeTab === 'plans' && (
                <PlansBlogPage
                  user={user}
                  onNavigate={navigateToTab}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
                />
              )}

              {activeTab === 'notes' && <NotebookPanel user={user} />}

              {activeTab === 'teacher' && (
                <TeacherResourcesPanel
                  user={user}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
                  onOpenTeacherAuth={() => {
                    setAuthInitialRole('teacher');
                    setIsAuthModalOpen(true);
                  }}
                  onStreakTouch={handleTouchStreak}
                />
              )}

              {activeTab === 'optical' && (
                <OpticalAnalysisPanel user={user} onUserUpdated={handleUserUpdated} />
              )}

              {activeTab === 'about' && (
                <AboutPage onNavigate={navigateToTab} />
              )}

              {activeTab === 'faq' && (
                <FaqPage
                  onNavigate={navigateToTab}
                  onOpenRobiChat={() => setIsRobiChatOpen(true)}
                />
              )}

              {activeTab === 'admin' && (
                <AdminFilesPanel
                  user={user}
                  onAuthUpdated={handleLoginSuccess}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
                  onUseInGenerator={handleUseAdminFileInGenerator}
                  onOpenAccountSecurity={(tab) => setAccountSecurityTab(tab)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
                />
              )}

              {activeTab === 'beta' && <BetaTesterPanel user={user} />}

              {activeTab === 'resourceLesson' && (
                <ResourceLessonStudio
                  user={user}
                  onStreakTouch={handleTouchStreak}
                  onOpenRobiChat={() => setIsRobiChatOpen(true)}
                  onNavigate={navigateToTab}
                />
              )}

              {activeTab === 'trialReport' && (
                <TrialReportPanel
                  user={user}
                  onNavigate={navigateToTab}
                  onStreakTouch={handleTouchStreak}
                  onScheduleSaved={(saved) => {
                    setSavedSchedules((prev) => [
                      saved,
                      ...prev.filter((item) => item.id !== saved.id),
                    ]);
                    setCurrentSchedule(saved.aiSchedule);
                    setActiveScheduleId(saved.id);
                  }}
                />
              )}

              {activeTab === 'robi' && (
                <RobiPage
                  user={user}
                  currentSchedule={currentSchedule}
                  onNavigate={navigateToTab}
                  onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
                  onOpenDuel={handleOpenDuel}
                  onStreakTouch={handleTouchStreak}
                />
              )}

              {activeTab === 'solver' && (
                <PhotoSolverPanel
                  user={user}
                  onStreakTouch={handleTouchStreak}
                  onOpenRobiChat={() => setIsRobiChatOpen(true)}
                />
              )}

              {activeTab === 'mistakes' && (
                <StandaloneMistakeBoxPage
                  user={user}
                  onBackHome={() => navigateToTab('home')}
                  onGoToGames={() => {
                    setPendingHubMode('games');
                    navigateToTab('games');
                  }}
                  onGoToTests={() => {
                    setPendingHubMode('tests');
                    navigateToTab('games');
                  }}
                  onStreakTouch={handleTouchStreak}
                />
              )}

              {activeTab === 'recap' && (
                <Recap2026Panel
                  user={user}
                  onNavigate={navigateToTab}
                  onOpenRobiChat={() => setIsRobiChatOpen(true)}
                  onOpenDuel={handleOpenDuel}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'social' && (
                <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
                  <SocialTunnelPanel
                    user={user}
                    token={getAuthToken()}
                    initialShareBadgeId={pendingShareBadgeId}
                    onClearInitialShareBadge={() => setPendingShareBadgeId(null)}
                    onOpenAuth={() => {
                      setAuthInitialRole('student');
                      setIsAuthModalOpen(true);
                    }}
                    onOpenProfile={(uid) => setActiveProfileUserId(uid)}
                    onUserUpdated={handleUserUpdated}
                  />
                </div>
              )}

              {activeTab === 'dm' && (
                <DirectMessagesPanel
                  user={user}
                  initialTargetUserId={pendingDmTargetUserId}
                  onClearInitialTargetUser={() => setPendingDmTargetUserId(null)}
                  onUnreadCountChange={setDmUnreadCount}
                  onOpenProfile={(uid) => setActiveProfileUserId(uid)}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}
            </>
          )}
        </main>

        {/* Right Progress Sidebar ("İlerleme Paneli") on Desktop Home */}
        {activeTab === 'home' && !activeCategory && (
          <div className="hidden xl:flex flex-col sticky top-[88px] z-20 shrink-0 print:hidden w-[264px]">
            <RightProgressSidebar
              user={user}
              currentSchedule={currentSchedule}
              onNavigate={navigateToTab}
              onUserUpdated={handleUserUpdated}
              streakRefreshTick={streakRefreshTick}
              onStreakTouch={handleTouchStreak}
              variant="sidebar"
            />
          </div>
        )}
      </div>

      <footer className="relative z-10 print:hidden border-t hyper-glass pt-5 pb-36 lg:pb-14 text-center text-xs text-slate-600 dark:text-slate-300">
        <div className="max-w-[1440px] mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            © 2026 okulGO AI · Türkiye Yüzyılı Maarif Modeli Uyumlu Ortaokul Çalışma Platformu
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium">
            <span>Bcrypt Güvenli Hesap</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateToTab('faq')}
              className="font-bold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Sıkça Sorulan Sorular (SSS)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateToTab('about')}
              className="font-bold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Hakkımızda, Kurucular &amp; Tasarımcılarımız
            </button>
            <span aria-hidden="true">·</span>
            <a
              href="/gizlilik.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Gizlilik Politikası
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="px-4 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white font-bold cursor-pointer transition-colors shadow-sm"
            >
              okulGO Tanıtımını İzle
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Rounded Solid Bottom Dock (< lg) */}
      <nav
        aria-label="Mobil Alt Gezinme Çubuğu"
        className="lg:hidden fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-3 right-3 max-w-lg mx-auto z-50 print:hidden hyper-glass border rounded-full px-3 py-2 shadow-2xl"
      >
        <div className="grid grid-cols-5 items-center h-[54px] gap-0.5">
          {[
            { id: 'home' as const, label: 'Ana Sayfa', icon: Home },
            { id: 'social' as const, label: 'Sosyal', icon: Users },
            { id: 'robi' as const, label: 'Robi', icon: Bot, featured: true },
            {
              id: 'dm' as const,
              label: 'DM',
              icon: MessageSquareHeart,
              badge: dmUnreadCount > 0 ? dmUnreadCount : 0,
            },
            {
              id: 'more' as const,
              label: 'Diğer',
              icon: LayoutGrid,
              badge: mistakeSummary.totalDue > 0 ? mistakeSummary.totalDue : 0,
            },
          ].map((item) => {
            const Icon = item.icon;
            const isMore = item.id === 'more';
            const isActive = isMore
              ? mobileSheetOpen
              : !openCategoryId && activeTab === item.id;
            if (item.featured) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[46px] py-1 px-1 rounded-full transition-colors cursor-pointer group ${
                    isActive
                      ? 'bg-sky-100/80 dark:bg-sky-500/20'
                      : 'bg-transparent border-transparent hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  <span
                    className={`w-9 h-7 rounded-full flex items-center justify-center transition-all p-0.5 ${
                      isActive
                        ? 'bg-[#0D84FF] text-white shadow-md scale-105'
                        : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 group-hover:bg-[#0D84FF] group-hover:text-white'
                    }`}
                  >
                    {item.id === 'robi' ? (
                      <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-5 h-5" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold mt-0.5 truncate max-w-full ${
                      isActive ? 'text-[#0D84FF] dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isMore) {
                    setMobileSheetOpen(true);
                  } else {
                    navigateToTab(item.id);
                  }
                }}
                className={`relative flex flex-col items-center justify-center min-h-[46px] py-1 px-1 rounded-full transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white bg-gradient-to-b from-[#0D84FF] to-[#006EE6] shadow-[0_6px_18px_-4px_rgba(13,132,255,0.5),inset_0_1px_0_rgba(255,255,255,0.4)]'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-[18px] h-[18px] mb-0.5" />
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`absolute top-1 right-2 px-1 min-w-[14px] h-[14px] rounded-full text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums ${
                      item.id === 'dm' ? 'bg-rose-500' : 'bg-amber-500'
                    }`}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
                <span className="text-[10px] font-bold truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* "Diğer" All Tools Panel Drawer / Modal (Accessible from Top Bar on all screens) */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 print:hidden flex flex-col justify-end lg:items-center lg:justify-center lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="okulGO Tüm Araçlar Menüsü"
        >
          <div
            onClick={() => setMobileSheetOpen(false)}
            className="absolute inset-0 bg-[#070B14]"
          />
          <div className="relative z-10 w-full lg:max-w-3xl rounded-t-[32px] lg:rounded-[32px] ultra-solid-panel border shadow-2xl max-h-[86dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
            {/* Drag Handle & Header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-slate-200 dark:border-[#1F2A3E] shrink-0 space-y-2.5">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-[#2D4060] mx-auto" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Tüm Ders ve Sınav Araçları
                  </h2>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {user?.grade || '7. Sınıf'} · Maarif Modeli Çalışma Merkezi
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Menüyü kapat"
                  className="w-9 h-9 rounded-full soft-glass-sub flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4">
              {/* Mobile Account Bar (Profile, Super okulGO & Logout) */}
              {user && (
                <div className="lg:hidden rounded-3xl soft-glass-sub p-3 flex items-center justify-between gap-2.5 border">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setActiveProfileUserId(auth.currentUser?.uid || user.firebaseUid || user.id);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#0D84FF] text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">
                      {(user.name || 'O').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {user.username ? `@${user.username}` : user.name}
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {user.role === 'admin'
                          ? 'Super okulGO · Profili Aç'
                          : user.role === 'teacher'
                          ? `Öğretmen · ${user.branch || user.grade}`
                          : `${user.grade}${user.section ? ` · ${user.section}` : ''} · Profil`}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileSheetOpen(false);
                        setIsUltraModalOpen(true);
                      }}
                      title="Super okulGO"
                      aria-label="Super okulGO"
                      className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                        user.role === 'admin'
                          ? 'bg-[#0D84FF] text-white shadow-sm'
                          : 'soft-glass-card text-slate-700 dark:text-slate-200 border'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileSheetOpen(false);
                        handleLogout();
                      }}
                      title="Çıkış Yap"
                      aria-label="Çıkış Yap"
                      className="w-9 h-9 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Actions Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => navigateToTab('mistakes')}
                  className="relative min-h-[54px] p-2.5 rounded-2xl bg-amber-50 dark:bg-[#2B2010] text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span className="truncate max-w-full">Hata Kutusu</span>
                  {mistakeSummary.totalDue > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {mistakeSummary.totalDue > 99 ? '99+' : mistakeSummary.totalDue}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('teacher')}
                  className="min-h-[54px] p-2.5 rounded-2xl bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span className="truncate max-w-full">Öğretmen</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('leaderboard')}
                  className="min-h-[54px] p-2.5 rounded-2xl bg-sky-50 dark:bg-[#192C4A] text-[#0D84FF] dark:text-sky-300 border border-sky-300 dark:border-sky-700 text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <Trophy className="w-4 h-4" />
                  <span className="truncate max-w-full">Ligler</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('dm')}
                  className="relative min-h-[54px] p-2.5 rounded-2xl bg-sky-50 dark:bg-[#192C4A] text-[#0D84FF] dark:text-sky-300 border border-sky-300 dark:border-sky-700 text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <MessageSquareHeart className="w-4 h-4" />
                  <span className="truncate max-w-full">Mesajlar (DM)</span>
                  {dmUnreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {dmUnreadCount > 99 ? '99+' : dmUnreadCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('creator')}
                  className="min-h-[54px] p-2.5 rounded-2xl bg-[#0D84FF] text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer shadow-sm"
                >
                  <Rocket className="w-4 h-4" />
                  <span className="truncate max-w-full">Program Kur</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setIsRobiChatOpen(true);
                  }}
                  className="min-h-[54px] p-2.5 rounded-2xl bg-[#102A4C] dark:bg-[#173054] text-[#0D84FF] dark:text-sky-300 border border-[#0D84FF] text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-sky-300" />
                  <span className="truncate max-w-full text-white">Robi AI</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    setIsAvatarStudioOpen(true);
                  }}
                  className="min-h-[54px] p-2.5 rounded-2xl soft-glass-sub text-slate-800 dark:text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer border"
                >
                  <Palette className="w-4 h-4 text-[#0D84FF]" />
                  <span className="truncate max-w-full">Robi Avatar</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab('curriculum')}
                  className="col-span-2 sm:col-span-1 min-h-[54px] p-2.5 rounded-2xl soft-glass-sub text-slate-800 dark:text-white text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span className="truncate max-w-full">Müfredat</span>
                </button>
              </div>

              {/* Quick Grade Switcher */}
              {user && (
                <div className="rounded-3xl soft-glass-sub p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600 dark:text-slate-300">
                    <GraduationCap className="w-3.5 h-3.5 text-[#0D84FF]" />
                    <span>Hızlı Sınıf Değiştir</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'] as MaarifGradeKey[]).map((gr) => {
                      const active = user.grade === gr;
                      return (
                        <button
                          key={gr}
                          type="button"
                          disabled={changingGrade}
                          onClick={() => handleChangeGrade(gr)}
                          className={`min-h-[38px] px-2 rounded-full text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-[#0D84FF] text-white shadow-xs'
                              : 'bg-slate-200 dark:bg-[#151F32] text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span>{gr.replace(' (LGS)', '')}</span>
                          {active && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Appearance Mode Toggle */}
              <button
                type="button"
                onClick={() => setIsDarkMode((prev) => !prev)}
                className="w-full min-h-[44px] px-4 rounded-2xl soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-xs font-bold flex items-center justify-between cursor-pointer border"
              >
                <span className="inline-flex items-center gap-2">
                  {isDarkMode ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#0D84FF]" />
                  )}
                  <span>Görünüm Teması</span>
                </span>
                <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300">
                  {isDarkMode ? 'Koyu Mod · Açık Moda Geç' : 'Açık Mod · Koyu Moda Geç'}
                </span>
              </button>

              {/* Categorized Navigation Grid */}
              <div className="space-y-3">
                {NAV_CATEGORIES.map((cat) => {
                  const CatIcon = cat.icon;
                  return (
                    <div key={cat.id} className="rounded-3xl soft-glass-sub p-3 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-2xl ${cat.accentGradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
                        >
                          <CatIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {cat.title}
                          </div>
                          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {cat.subtitle}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {cat.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isCurrent = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => navigateToTab(item.id)}
                              className={`w-full min-h-[48px] p-2.5 rounded-2xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#0D84FF] text-white border border-[#0D84FF]'
                                  : 'soft-glass-card hover:border-[#0D84FF]'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 ${item.iconTint}`}
                              >
                                <ItemIcon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-xs font-bold truncate ${
                                    isCurrent
                                      ? 'text-white'
                                      : 'text-slate-900 dark:text-white'
                                  }`}
                                >
                                  {item.label}
                                </div>
                                <div className={`text-[10px] font-medium truncate ${isCurrent ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                  {item.description}
                                </div>
                              </div>
                              <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isCurrent ? 'text-white' : 'text-slate-400'}`} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Robi AI Assistant (shown on other pages when not on dedicated Robi page) */}
      {!showIntro && activeTab !== 'robi' && (
        <RobiChatWidget
          isOpen={isRobiChatOpen}
          onOpenChange={setIsRobiChatOpen}
          user={user}
          currentSchedule={currentSchedule}
          onNavigateToRobiPage={() => {
            setIsRobiChatOpen(false);
            navigateToTab('robi');
          }}
        />
      )}

      {/* Startup Intro Overlay */}
      <IntroModal
        isOpen={showIntro}
        onClose={() => setShowIntro(false)}
      />
        </div>
      )}

      {/* Auth Modal (Shared across pre-login gate and authenticated session) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        initialRegisterRole={authInitialRole}
        initialMode={authInitialMode}
      />

      {/* Subscription Modal */}
      {user && (
        <SubscriptionModal
          isOpen={isSubscriptionModalOpen}
          onClose={() => setIsSubscriptionModalOpen(false)}
          user={user}
          onAuthUpdated={handleLoginSuccess}
          onOpenAuth={() => {
            setIsSubscriptionModalOpen(false);
            openAuthModalWith('login', 'student');
          }}
          onOpenPlansPage={() => {
            setIsSubscriptionModalOpen(false);
            navigateToTab('plans');
          }}
        />
      )}

      {/* Ultra Modal (Shared across pre-login gate and authenticated session) */}
      <UltraModal
        isOpen={isUltraModalOpen}
        onClose={() => setIsUltraModalOpen(false)}
        user={user}
        onAuthUpdated={handleLoginSuccess}
        onGoToUltraPanel={() => navigateToTab('admin')}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />

      {/* Account Security Modal (Password Change & Email Verification) */}
      {user && (
        <AccountSecurityModal
          isOpen={accountSecurityTab !== null}
          initialTab={accountSecurityTab || 'password'}
          onClose={() => setAccountSecurityTab(null)}
          user={user}
          onUserUpdated={handleUserUpdated}
        />
      )}

      {/* Robi Avatar & Username Studio Modal */}
      {user && (
        <RobiAvatarStudioModal
          isOpen={isAvatarStudioOpen}
          onClose={() => setIsAvatarStudioOpen(false)}
          user={user}
          onUserUpdated={handleUserUpdated}
        />
      )}

      {/* Full-Screen User Profile Modal */}
      {activeProfileUserId && (
        <FullScreenProfileModal
          targetUserId={activeProfileUserId}
          currentUser={user}
          token={getAuthToken()}
          isDarkMode={isDarkMode}
          onClose={() => setActiveProfileUserId(null)}
          onSelectProfile={(uid) => setActiveProfileUserId(uid)}
          onUserUpdated={handleUserUpdated}
          onOpenAuth={() => {
            setAuthInitialRole('student');
            setIsAuthModalOpen(true);
          }}
          onOpenDmWithUser={(target) => {
            setPendingDmTargetUserId(target.id);
            navigateToTab('dm');
          }}
          onOpenSocialTunnel={() => navigateToTab('social')}
          onChangeGrade={handleChangeGrade}
          changingGrade={changingGrade}
          onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
          onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
          onOpenAccountSecurity={(tab) => setAccountSecurityTab(tab)}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
          onLogout={handleLogout}
        />
      )}

      {/* okulGO Streak Celebration & Share Modal */}
      <OkulGoStreakShareModal user={user} streakRefreshTick={streakRefreshTick} />

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </>
  );
}
