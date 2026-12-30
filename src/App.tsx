import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import {
  Home,
  Plus,
  ChevronRight,
  Trophy,
  Clock,
  LayoutGrid,
  X,
  Bot,
  Moon,
  Sun,
  GraduationCap,
  Check,
  Rocket,
  MailCheck,
  Palette,
  ScanLine,
  Users,
  AlertCircle,
  Gamepad2,
  LogOut,
  ShieldCheck,
  FolderOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Camera,
  Snowflake,
} from 'lucide-react';
import { NAV_CATEGORIES } from './data/navCategories';
import { Navbar } from './components/Navbar';
import type { AccountSecurityTab } from './components/AccountSecurityModal';
import { RobiMascotIcon } from './components/RobiMascotIcon';
import { publishFriendStudyActivityInFirestore } from './services/firestoreSocial';
import { HomePage, AppTab } from './components/HomePage';
import { RightProgressSidebar } from './components/RightProgressSidebar';
import type { BannerPresetPayload } from './components/HomeBanners';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OkulGoStreakShareModal, triggerOkulGoStreakShareModal } from './components/OkulGoStreakShareModal';
import { SoftGlassColorOrbs } from './components/SoftGlassColorOrbs';
import { NewYearAtmosphere } from './components/NewYearAtmosphere';
import { M3ExpressiveLoader } from './components/M3Expressive';
import { AndroidSplashScreen, isAndroidDevice } from './components/AndroidSplashScreen';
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
import { settleUserWeeklyLeague } from './utils/weeklyLeague';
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
import { joinClassLeagueByCodeInFirestore } from './services/firestoreClassLeague';

// Lazy-loaded pages & modals (cuts initial JS parse & memory dramatically on budget phones)
const AuthModal = lazy(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));
const AccountSecurityModal = lazy(() => import('./components/AccountSecurityModal').then((m) => ({ default: m.AccountSecurityModal })));
const RobiAvatarStudioModal = lazy(() => import('./components/RobiAvatarStudioModal').then((m) => ({ default: m.RobiAvatarStudioModal })));
const SubscriptionModal = lazy(() => import('./components/SubscriptionModal').then((m) => ({ default: m.SubscriptionModal })));
const UltraModal = lazy(() => import('./components/UltraModal').then((m) => ({ default: m.UltraModal })));
const IntroModal = lazy(() => import('./components/IntroModal').then((m) => ({ default: m.IntroModal })));
const RobiChatWidget = lazy(() => import('./components/RobiChatWidget').then((m) => ({ default: m.RobiChatWidget })));
const ScheduleForm = lazy(() => import('./components/ScheduleForm').then((m) => ({ default: m.ScheduleForm })));
const ScheduleView = lazy(() => import('./components/ScheduleView').then((m) => ({ default: m.ScheduleView })));
const PomodoroTimer = lazy(() => import('./components/PomodoroTimer').then((m) => ({ default: m.PomodoroTimer })));
const MebCurriculumGuide = lazy(() => import('./components/MebCurriculumGuide').then((m) => ({ default: m.MebCurriculumGuide })));
const Grade7GamesHub = lazy(() => import('./components/Grade7GamesHub').then((m) => ({ default: m.Grade7GamesHub })));
const NotebookPanel = lazy(() => import('./components/NotebookPanel').then((m) => ({ default: m.NotebookPanel })));
const RobiPage = lazy(() => import('./components/RobiPage').then((m) => ({ default: m.RobiPage })));
const RobiFilesPanel = lazy(() => import('./components/RobiFilesPanel').then((m) => ({ default: m.RobiFilesPanel })));
const AdminFilesPanel = lazy(() => import('./components/AdminFilesPanel').then((m) => ({ default: m.AdminFilesPanel })));
const LeaderboardPanel = lazy(() => import('./components/LeaderboardPanel').then((m) => ({ default: m.LeaderboardPanel })));
const PlansBlogPage = lazy(() => import('./components/PlansBlogPage').then((m) => ({ default: m.PlansBlogPage })));
const OpticalAnalysisPanel = lazy(() => import('./components/OpticalAnalysisPanel').then((m) => ({ default: m.OpticalAnalysisPanel })));
const AboutPage = lazy(() => import('./components/AboutPage').then((m) => ({ default: m.AboutPage })));
const QuestionTrackerPanel = lazy(() => import('./components/QuestionTrackerPanel').then((m) => ({ default: m.QuestionTrackerPanel })));
const ExamWeekPanel = lazy(() => import('./components/ExamWeekPanel').then((m) => ({ default: m.ExamWeekPanel })));
const FlashcardsPanel = lazy(() => import('./components/FlashcardsPanel').then((m) => ({ default: m.FlashcardsPanel })));
const TeacherResourcesPanel = lazy(() => import('./components/TeacherResourcesPanel').then((m) => ({ default: m.TeacherResourcesPanel })));
const BetaTesterPanel = lazy(() => import('./components/BetaTesterPanel').then((m) => ({ default: m.BetaTesterPanel })));
const ResourceLessonStudio = lazy(() => import('./components/ResourceLessonStudio').then((m) => ({ default: m.ResourceLessonStudio })));
const TrialReportPanel = lazy(() => import('./components/TrialReportPanel').then((m) => ({ default: m.TrialReportPanel })));
const PhotoSolverPanel = lazy(() => import('./components/PhotoSolverPanel').then((m) => ({ default: m.PhotoSolverPanel })));
const Recap2026Panel = lazy(() => import('./components/Recap2026Panel').then((m) => ({ default: m.Recap2026Panel })));
const FaqPage = lazy(() => import('./components/FaqPage').then((m) => ({ default: m.FaqPage })));
const SocialTunnelPanel = lazy(() => import('./components/SocialTunnelPanel').then((m) => ({ default: m.SocialTunnelPanel })));
const StandaloneMistakeBoxPage = lazy(() => import('./components/MistakeBoxPanel').then((m) => ({ default: m.StandaloneMistakeBoxPage })));
const FullScreenProfileModal = lazy(() => import('./components/FullScreenProfileModal').then((m) => ({ default: m.FullScreenProfileModal })));
const CategoryHubScreen = lazy(() => import('./components/CategoryHubScreen').then((m) => ({ default: m.CategoryHubScreen })));
const MaintenanceNotice = lazy(() => import('./components/MaintenanceNotice').then((m) => ({ default: m.MaintenanceNotice })));

// Temporarily close Games & Leagues behind an under-maintenance screen
const GAMES_UNDER_MAINTENANCE = true;
const LEAGUES_UNDER_MAINTENANCE = true;

const TabLoadingFallback: React.FC = () => (
  <div className="w-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
    <M3ExpressiveLoader size="md" label="Yükleniyor..." />
  </div>
);

const VALID_URL_TABS: ReadonlySet<AppTab> = new Set<AppTab>([
  'home',
  'robi',
  'creator',
  'view',
  'pomodoro',
  'curriculum',
  'games',
  'notes',
  'robiFiles',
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
  const [showAndroidSplash, setShowAndroidSplash] = useState<boolean>(() => isAndroidDevice());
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
  const [navRailCollapsed, setNavRailCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('okulgo_nav_rail_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [fabMenuOpen, setFabMenuOpen] = useState(false);
  const [accountSecurityTab, setAccountSecurityTab] = useState<AccountSecurityTab | null>(null);
  const [isAvatarStudioOpen, setIsAvatarStudioOpen] = useState(false);
  const [dismissedVerifyNotice, setDismissedVerifyNotice] = useState(false);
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
      const v6 = localStorage.getItem('okulgo_theme_v6');
      if (v6 === 'light' || v6 === 'dark') return v6 === 'dark';
      return false;
    } catch {
      return false;
    }
  });
  const [isNewYearMode, setIsNewYearMode] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('okulgo_newyear_mode_v3');
      if (stored === '1' || stored === 'true') return true;
      return false;
    } catch {
      return false;
    }
  });

  const userRef = useRef<User | null>(user);
  userRef.current = user;
  const fabMenuRef = useRef<HTMLDivElement>(null);

  const handleAndroidSplashComplete = useCallback(() => {
    setShowAndroidSplash(false);
    if (!userRef.current) {
      setAuthInitialMode('login');
      setAuthInitialRole('student');
      setIsAuthModalOpen(true);
    }
  }, []);

  const handleToggleNewYearMode = useCallback(() => {
    setIsNewYearMode((prev) => !prev);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('winter');
    root.classList.toggle('dark', isDarkMode);
    root.classList.toggle('newyear', isNewYearMode);
    root.style.colorScheme = isDarkMode ? 'dark' : 'light';
    window.dispatchEvent(new CustomEvent('okulgo:newyear-changed', { detail: isNewYearMode }));
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      const nextColor = isNewYearMode
        ? isDarkMode
          ? '#140F10'
          : '#FFF8F6'
        : isDarkMode
        ? '#081326'
        : '#DCEBFF';
      themeColorMeta.setAttribute('content', nextColor);
    }
    try {
      localStorage.setItem('okulgo_theme_v6', isDarkMode ? 'dark' : 'light');
      localStorage.setItem('okulgo_newyear_mode_v3', isNewYearMode ? '1' : '0');
      localStorage.removeItem('okulgo_theme_v5');
      localStorage.removeItem('okulgo_theme_v4');
      localStorage.removeItem('okulgo_theme_v3');
      localStorage.removeItem('okulgo_theme_v2');
      localStorage.removeItem('okulgo_theme');
      localStorage.removeItem('okulgo_winter_theme');
      localStorage.removeItem('okulgo_newyear_theme');
      localStorage.removeItem('okulgo_newyear_mode_v1');
      localStorage.removeItem('okulgo_newyear_mode_v2');
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode, isNewYearMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenCategoryId(null);
        setMobileSheetOpen(false);
        setFabMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('okulgo_nav_rail_collapsed', navRailCollapsed ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [navRailCollapsed]);

  useEffect(() => {
    if (!fabMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (fabMenuRef.current && !fabMenuRef.current.contains(e.target as Node)) {
        setFabMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [fabMenuOpen]);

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
            const { user: settledUser, changed } = settleUserWeeklyLeague(firestoreUser);
            setUser(settledUser);
            refreshStoredAuth(idToken, settledUser);
            if (changed) {
              void saveUserProfileToFirestore(settledUser);
            } else {
              void savePublicProfileToFirestore(settledUser);
            }
            fetchUserSchedules(idToken, false, settledUser.id);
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
      <NewYearAtmosphere enabled={isNewYearMode} />
      {showAndroidSplash && (
        <AndroidSplashScreen durationMs={2200} onComplete={handleAndroidSplashComplete} />
      )}
      {!user ? (
        <WelcomeLandingGate
          onOpenAuth={openAuthModalWith}
          onOpenUltra={() => setIsUltraModalOpen(true)}
          onGoogleLoginSuccess={handleLoginSuccess}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
          isNewYearMode={isNewYearMode}
          onToggleNewYearMode={handleToggleNewYearMode}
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
        isNewYearMode={isNewYearMode}
        onToggleNewYearMode={handleToggleNewYearMode}
        onOpenRobiChat={() => navigateToTab('robi')}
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

      {/* Desktop Shell: Soft Glass Navigation Rail + Center Canvas */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto flex items-start gap-3 lg:px-4 lg:pt-3.5">
        <div
          className={`hidden lg:flex flex-col sticky top-[76px] z-30 shrink-0 print:hidden transition-[width] duration-200 ${
            navRailCollapsed ? 'w-[78px]' : 'w-[198px]'
          }`}
        >
          <aside
            aria-label="Ana Gezinme Çubuğu"
            className="flex flex-col w-full p-2 rounded-[26px] hyper-glass border gap-1"
          >
            {/* Soft Glass Rail Collapse/Expand Toggle Header */}
            <div className={`flex items-center ${navRailCollapsed ? 'justify-center' : 'justify-between px-1.5'} pb-1`}>
              {!navRailCollapsed && (
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#415572] dark:text-[#B4C8E6]">
                  Menü
                </span>
              )}
              <button
                type="button"
                onClick={() => setNavRailCollapsed((prev) => !prev)}
                aria-expanded={!navRailCollapsed}
                aria-label={navRailCollapsed ? 'Gezinme çubuğunu genişlet' : 'Gezinme çubuğunu daralt'}
                title={navRailCollapsed ? 'Menüyü Genişlet' : 'Menüyü Daralt'}
                className="w-9 h-9 rounded-full hover:bg-white/60 dark:hover:bg-white/10 text-[#415572] dark:text-[#B4C8E6] flex items-center justify-center cursor-pointer transition-colors"
              >
                {navRailCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            <nav className="flex flex-col gap-1 w-full">
              {[
                {
                  id: 'home' as const,
                  label: 'Ana Sayfa',
                  shortLabel: 'Ana Sayfa',
                  icon: Home,
                  activeWrap: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                  activeIcon: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
                  idleIcon: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                },
                {
                  id: 'robi' as const,
                  label: 'Robi AI',
                  shortLabel: 'Robi AI',
                  icon: Bot,
                  activeWrap: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
                  activeIcon: 'bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767]',
                  idleIcon: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
                },
                {
                  id: 'robiFiles' as const,
                  label: 'Robi Files',
                  shortLabel: 'Dosyalar',
                  icon: FolderOpen,
                  activeWrap: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
                  activeIcon: 'bg-[#435E91] dark:bg-[#ADC6FF] text-white dark:text-[#112F60]',
                  idleIcon: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
                },
                {
                  id: 'social' as const,
                  label: 'Sosyal Tünel',
                  shortLabel: 'Sosyal',
                  icon: Users,
                  activeWrap: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                  activeIcon: 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]',
                  idleIcon: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                },
              ].map((navItem) => {
                const Icon = navItem.icon;
                const isActive = activeTab === navItem.id && !openCategoryId;
                return (
                  <button
                    key={navItem.id}
                    type="button"
                    title={navItem.label}
                    onClick={() => navigateToTab(navItem.id)}
                    className={`w-full cursor-pointer transition-colors ${
                      navRailCollapsed
                        ? 'flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-[24px]'
                        : 'flex items-center gap-2.5 px-2.5 py-2 rounded-full text-left'
                    } ${
                      isActive
                        ? `${navRailCollapsed ? 'text-[#041E49] dark:text-[#D3E3FD]' : navItem.activeWrap} font-extrabold`
                        : 'hover:bg-white/60 dark:hover:bg-white/10 text-[#0F1E36] dark:text-[#EAF2FF] font-semibold'
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center shrink-0 rounded-full transition-colors border border-white/55 dark:border-[#82BFFF]/25 ${
                        navRailCollapsed
                          ? `w-14 h-8 ${isActive ? navItem.activeWrap : 'text-[#415572] dark:text-[#B4C8E6]'}`
                          : `w-8 h-8 ${isActive ? navItem.activeIcon : navItem.idleIcon}`
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span
                      className={
                        navRailCollapsed
                          ? 'text-[10px] leading-tight text-center truncate max-w-full'
                          : 'text-[13px] whitespace-nowrap'
                      }
                    >
                      {navRailCollapsed ? navItem.shortLabel : navItem.label}
                    </span>
                  </button>
                );
              })}

              <div className="h-px bg-white/55 dark:bg-[#82BFFF]/18 my-1 mx-2" />

              {railCategories
                .filter((cat) => ['study', 'exams', 'maarif'].includes(cat.id))
                .map((cat) => {
                  const CatIcon = cat.icon;
                  const hasActiveChild = cat.items.some((i) => i.id === activeTab);
                  const isExpanded = openCategoryId === cat.id;
                  const highlighted = openCategoryId ? isExpanded : hasActiveChild;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      title={cat.label}
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setOpenCategoryId((prev) => (prev === cat.id ? null : cat.id));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full cursor-pointer transition-colors ${
                        navRailCollapsed
                          ? 'flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-[24px]'
                          : 'flex items-center justify-between gap-2 px-2.5 py-2 rounded-full text-left'
                      } ${
                        highlighted
                          ? `${navRailCollapsed ? 'text-[#041E49] dark:text-[#D3E3FD]' : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'} font-extrabold`
                          : 'hover:bg-white/60 dark:hover:bg-white/10 text-[#0F1E36] dark:text-[#EAF2FF] font-semibold'
                      }`}
                    >
                      <span className={navRailCollapsed ? 'flex flex-col items-center gap-1 min-w-0 w-full' : 'flex items-center gap-2.5 min-w-0'}>
                        <span
                          className={
                            navRailCollapsed
                              ? `w-14 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                  highlighted
                                    ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF]'
                                    : 'text-[#415572] dark:text-[#B4C8E6]'
                                }`
                              : `w-8 h-8 rounded-full border border-white/45 ${cat.accentGradient} text-white flex items-center justify-center shrink-0`
                          }
                        >
                          <CatIcon className="w-4 h-4" />
                        </span>
                        <span
                          className={
                            navRailCollapsed
                              ? 'text-[10px] leading-tight text-center truncate max-w-full'
                              : 'text-[13px] truncate'
                          }
                        >
                          {cat.label}
                        </span>
                      </span>
                      {!navRailCollapsed && (
                        <ChevronRight
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            highlighted ? 'translate-x-0.5 text-[#041E49] dark:text-[#D3E3FD]' : 'text-[#415572] dark:text-[#B4C8E6]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
            </nav>

            <button
              type="button"
              onClick={() => navigateToTab('creator')}
              title="Program Kur"
              aria-label="Program Kur"
              className={`mt-2 rounded-full border border-white/45 flex items-center justify-center gap-2 text-[13px] font-extrabold cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.48),0_8px_20px_-6px_rgba(11,105,227,0.32)] transition-transform active:scale-95 ${
                navRailCollapsed ? 'w-12 h-12 mx-auto p-0' : 'w-full h-11 px-4'
              } ${
                activeTab === 'creator' && !openCategoryId
                  ? 'bg-[#0854BA] dark:bg-[#A8D2FF] text-white dark:text-[#06285A]'
                  : 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              {!navRailCollapsed && <span>Program Kur</span>}
            </button>
          </aside>
        </div>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 lg:rounded-[30px] lg:border lg:mb-5 pb-24 lg:pb-14 min-h-[calc(100vh-132px)] overflow-x-clip hyper-canvas">
          {user && user.emailVerified === false && !dismissedVerifyNotice && (
            <div className="mx-3 sm:mx-6 mt-4 p-3 sm:px-4 rounded-[24px] bg-[#FFDEAA] dark:bg-[#5E4200] border border-[#E5C17A] dark:border-[#846016] flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <MailCheck className="w-4 h-4 text-[#7D5700] dark:text-[#F4BF50] shrink-0" />
                <span className="font-semibold text-[#281800] dark:text-[#FFDEAA]">
                  <strong>{maskEmail(user.email)}</strong> adresin henüz doğrulanmadı. Hesap güvenliği için e-postanı doğrula.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAccountSecurityTab('verify')}
                  className="px-3.5 py-1.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-[11px] font-bold cursor-pointer transition-colors"
                >
                  E-postamı Doğrula
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedVerifyNotice(true)}
                  aria-label="Uyarıyı gizle"
                  className="p-1 rounded-full text-[#6B4A00] dark:text-[#FFDEAA] hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          <Suspense fallback={<TabLoadingFallback />}>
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
                  isNewYearMode={isNewYearMode}
                  onToggleNewYearMode={handleToggleNewYearMode}
                  onNavigate={navigateToTab}
                  onApplyBannerPreset={handleApplyBannerPresetFromHome}
                  onOpenTemplateFromBanner={handleOpenTemplateFromHome}
                  onOpenRobiChat={() => navigateToTab('robi')}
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

              {activeTab === 'games' &&
                (GAMES_UNDER_MAINTENANCE ? (
                  <MaintenanceNotice section="games" onNavigate={navigateToTab} />
                ) : (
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
                ))}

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

              {activeTab === 'leaderboard' &&
                (LEAGUES_UNDER_MAINTENANCE ? (
                  <MaintenanceNotice section="leagues" onNavigate={navigateToTab} />
                ) : (
                  <LeaderboardPanel
                    user={user}
                    onNavigate={navigateToTab}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenSubscription={() => setIsSubscriptionModalOpen(true)}
                    onOpenProfile={(uid) => setActiveProfileUserId(uid)}
                  />
                ))}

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
                  onOpenRobiChat={() => navigateToTab('robi')}
                />
              )}

              {activeTab === 'robiFiles' && (
                <RobiFilesPanel
                  user={user}
                  onUseInGenerator={handleUseAdminFileInGenerator}
                  onNavigate={navigateToTab}
                  onOpenAuth={() => {
                    setAuthInitialRole('student');
                    setIsAuthModalOpen(true);
                  }}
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
                  onOpenRobiChat={() => navigateToTab('robi')}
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
                  onOpenRobiChat={() => navigateToTab('robi')}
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
                  onOpenRobiChat={() => navigateToTab('robi')}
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
            </>
          )}
          </Suspense>
        </main>

        {/* Right Progress Sidebar ("İlerleme Paneli") on Desktop Home */}
        {activeTab === 'home' && !activeCategory && (
          <div className="hidden xl:flex flex-col sticky top-[76px] z-20 shrink-0 print:hidden w-[254px]">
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

      <footer className="relative z-10 print:hidden border-t hyper-glass pt-5 pb-36 lg:pb-14 text-center text-xs text-[#415572] dark:text-[#B4C8E6]">
        <div className="max-w-[1440px] mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-bold text-[#0F1E36] dark:text-[#EAF2FF]">
            © 2026 okulGO AI · Türkiye Yüzyılı Maarif Modeli Uyumlu Ortaokul Çalışma Platformu
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
            <span className="px-3 py-1 rounded-full hyper-capsule-glass text-[#415572] dark:text-[#B4C8E6]">
              Bcrypt Güvenli Hesap
            </span>
            <button
              type="button"
              onClick={() => navigateToTab('faq')}
              className="px-3.5 py-1.5 rounded-full hyper-capsule-glass text-[#0B69E3] dark:text-[#82BFFF] cursor-pointer"
            >
              SSS
            </button>
            <button
              type="button"
              onClick={() => navigateToTab('about')}
              className="px-3.5 py-1.5 rounded-full hyper-capsule-glass text-[#0B69E3] dark:text-[#82BFFF] cursor-pointer"
            >
              Hakkımızda &amp; Kurucular
            </button>
            <a
              href="/gizlilik.html"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-full hyper-capsule-glass text-[#0B69E3] dark:text-[#82BFFF] cursor-pointer"
            >
              Gizlilik Politikası
            </a>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="px-4 py-1.5 rounded-full bg-[#0B69E3]/90 hover:bg-[#0854BA] border border-white/45 text-white font-bold cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_12px_-4px_rgba(11,105,227,0.34)]"
            >
              okulGO Tanıtımını İzle
            </button>
          </div>
        </div>
      </footer>

      {/* Unified Mobile Soft Glass Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobil Alt Gezinme Çubuğu"
        className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-50 print:hidden flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto hyper-dock w-full max-w-[440px] h-[64px] px-1.5 sm:px-2 grid grid-cols-5 items-center gap-0.5 sm:gap-1">
          {[
            {
              id: 'home' as const,
              label: 'Ana Sayfa',
              icon: Home,
              activeBg:
                'bg-gradient-to-b from-[#D8EAFF]/90 to-[#B7D7FF]/75 dark:from-[#1658BF]/80 dark:to-[#0C3B8B]/72 border border-white/90 dark:border-[#82BFFF]/45 text-[#041E49] dark:text-[#EAF2FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_4px_12px_-3px_rgba(11,105,227,0.28)]',
            },
            {
              id: 'social' as const,
              label: 'Sosyal',
              icon: Users,
              activeBg:
                'bg-gradient-to-b from-[#EAE4FF]/90 to-[#D4C9FF]/75 dark:from-[#574DA6]/80 dark:to-[#3E3580]/72 border border-white/90 dark:border-[#C9BFFF]/40 text-[#1A124F] dark:text-[#F0ECFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_4px_12px_-3px_rgba(94,86,153,0.28)]',
            },
            {
              id: 'robi' as const,
              label: 'Robi',
              isRobi: true,
              activeBg:
                'bg-gradient-to-b from-[#1A84FF]/92 to-[#095AD1]/86 dark:from-[#96CBFF]/90 dark:to-[#6FAFF8]/82 border border-white/75 text-white dark:text-[#06285A] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_6px_16px_-4px_rgba(11,105,227,0.38)]',
            },
            {
              id: 'pomodoro' as const,
              label: 'Odak',
              icon: Clock,
              activeBg:
                'bg-gradient-to-b from-[#D8EAFF]/90 to-[#B7D7FF]/75 dark:from-[#1658BF]/80 dark:to-[#0C3B8B]/72 border border-white/90 dark:border-[#82BFFF]/45 text-[#041E49] dark:text-[#EAF2FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_4px_12px_-3px_rgba(11,105,227,0.28)]',
            },
            {
              id: 'more' as const,
              label: 'Diğer',
              icon: LayoutGrid,
              activeBg:
                'bg-gradient-to-b from-[#D8EAFF]/90 to-[#B7D7FF]/75 dark:from-[#1658BF]/80 dark:to-[#0C3B8B]/72 border border-white/90 dark:border-[#82BFFF]/45 text-[#041E49] dark:text-[#EAF2FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_4px_12px_-3px_rgba(11,105,227,0.28)]',
              badge: mistakeSummary.totalDue > 0 ? mistakeSummary.totalDue : 0,
            },
          ].map((item) => {
            const Icon = item.icon;
            const isMore = item.id === 'more';
            const isActive = isMore
              ? mobileSheetOpen
              : !openCategoryId && activeTab === item.id;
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
                aria-label={item.isRobi ? 'Robi AI' : item.label}
                className={`relative flex flex-col items-center justify-center h-[50px] min-h-[44px] w-full min-w-0 px-0.5 rounded-full hyper-pill-btn cursor-pointer transition-[transform,background-color,box-shadow] ${
                  isActive
                    ? item.activeBg
                    : item.isRobi
                    ? 'border border-transparent hover:border-white/75 dark:hover:border-[#82BFFF]/25 text-[#0B69E3] dark:text-[#82BFFF] hover:bg-white/55 dark:hover:bg-white/10'
                    : 'border border-transparent hover:border-white/75 dark:hover:border-[#82BFFF]/25 text-[#223654] dark:text-[#C4D6F2] hover:bg-white/55 dark:hover:bg-white/10'
                }`}
              >
                {item.isRobi ? (
                  <RobiMascotIcon avatarConfig={user?.avatarConfig} className="w-[22px] h-[22px] shrink-0" />
                ) : (
                  Icon && <Icon className={`w-[19px] h-[19px] shrink-0 ${isActive ? 'stroke-[2.4]' : 'stroke-[2]'}`} />
                )}
                <span className="text-[9.5px] sm:text-[10px] leading-tight mt-0.5 whitespace-nowrap font-bold">
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-0.5 right-2 px-1 min-w-[16px] h-[16px] rounded-full text-[9px] font-extrabold flex items-center justify-center tabular-nums border-2 border-white dark:border-[#272A33] bg-[#7D5700] text-white dark:bg-[#F4BF50] dark:text-[#281800]">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* "Diğer" All Tools Panel — Soft & Capsule Glass Directory */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 print:hidden flex flex-col justify-end lg:items-center lg:justify-center lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="okulGO Tüm Araçlar Menüsü"
        >
          <div
            onClick={() => setMobileSheetOpen(false)}
            className="absolute inset-0 bg-[#0B0E14]/70"
          />
          <div className="relative z-10 w-full lg:max-w-[780px] rounded-t-[30px] lg:rounded-[30px] ultra-solid-panel border text-[#0F1E36] dark:text-[#EAF2FF] shadow-xl max-h-[86dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
            {/* Sheet Header */}
            <div className="px-4 sm:px-5 pt-2.5 pb-3 shrink-0 space-y-2.5 border-b border-white/60 dark:border-white/10">
              <div className="w-10 h-1 rounded-full bg-[#415572]/35 dark:bg-[#B4C8E6]/40 mx-auto lg:hidden" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF] border border-white/80 dark:border-[#82BFFF]/25 flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#0F1E36] dark:text-[#EAF2FF] truncate">
                      Tüm Araçlar
                    </h2>
                    <p className="text-[11px] font-semibold text-[#415572] dark:text-[#B4C8E6] truncate">
                      {user?.grade || '7. Sınıf'} · Maarif Çalışma Merkezi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Menüyü kapat"
                  className="w-10 h-10 rounded-full hyper-capsule-glass flex items-center justify-center text-[#0F1E36] dark:text-[#EAF2FF] cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-6 space-y-4">
              {/* Mobile Account Strip Capsule */}
              {user && (
                <div className="lg:hidden rounded-full hyper-capsule-glass p-2.5 pl-3 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setActiveProfileUserId(auth.currentUser?.uid || user.firebaseUid || user.id);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] font-extrabold text-sm flex items-center justify-center shrink-0 border border-white/50">
                      {(user.name || 'O').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] truncate">
                        {user.username ? `@${user.username}` : user.name}
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#415572] dark:text-[#B4C8E6] truncate">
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
                      className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border border-white/60 dark:border-[#82BFFF]/25 ${
                        user.role === 'admin'
                          ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                          : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]'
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
                      className="w-9 h-9 rounded-full hyper-capsule-glass text-[#415572] dark:text-[#B4C8E6] hover:text-[#BA1A1A] dark:hover:text-[#FFB4AB] flex items-center justify-center cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Balanced 4x2 Soft Glass Capsule Quick Actions Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  {
                    id: 'creator',
                    label: 'Program Kur',
                    icon: Rocket,
                    featured: true,
                    tint: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                    onClick: () => navigateToTab('creator'),
                  },
                  {
                    id: 'robi',
                    label: 'Robi AI',
                    icon: Bot,
                    tint: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
                    onClick: () => navigateToTab('robi'),
                  },
                  {
                    id: 'robiFiles',
                    label: 'Robi Files',
                    icon: FolderOpen,
                    tint: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
                    onClick: () => navigateToTab('robiFiles'),
                  },
                  {
                    id: 'avatar',
                    label: 'Robi Avatar',
                    icon: Palette,
                    tint: 'bg-[#E5DEFF] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#E5DEFF]',
                    onClick: () => {
                      setMobileSheetOpen(false);
                      setIsAvatarStudioOpen(true);
                    },
                  },
                  {
                    id: 'mistakes',
                    label: 'Hata Kutusu',
                    icon: AlertCircle,
                    tint: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA]',
                    badge: mistakeSummary.totalDue,
                    badgeColor: 'bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]',
                    onClick: () => navigateToTab('mistakes'),
                  },
                  {
                    id: 'optical',
                    label: 'Optik AI',
                    icon: ScanLine,
                    tint: 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD]',
                    onClick: () => navigateToTab('optical'),
                  },
                  {
                    id: 'leaderboard',
                    label: 'Ligler',
                    icon: Trophy,
                    tint: 'bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA]',
                    onClick: () => navigateToTab('leaderboard'),
                  },
                  {
                    id: 'teacher',
                    label: 'Öğretmen',
                    icon: GraduationCap,
                    tint: 'bg-[#D8E2FF] dark:bg-[#2B4678] text-[#001A41] dark:text-[#D8E2FF]',
                    onClick: () => navigateToTab('teacher'),
                  },
                ].map((action) => {
                  const ActionIcon = action.icon;
                  const isCurrent = !action.featured && action.id === activeTab;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={action.onClick}
                      className={`relative rounded-full p-2.5 pr-3.5 flex items-center gap-2.5 text-left cursor-pointer group transition-colors ${
                        action.featured || isCurrent
                          ? 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A] border border-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
                          : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-white/60 dark:border-[#82BFFF]/25 ${
                          action.featured || isCurrent
                            ? 'bg-white/20 dark:bg-[#06285A]/15 text-white dark:text-[#06285A]'
                            : action.tint
                        }`}
                      >
                        <ActionIcon className="w-4 h-4" />
                      </span>
                      <span className="text-[11.5px] font-extrabold leading-tight min-w-0 break-words">
                        {action.label}
                      </span>
                      {action.badge && action.badge > 0 ? (
                        <span
                          className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full ${action.badgeColor} text-[9px] font-extrabold flex items-center justify-center border-2 border-white dark:border-[#0B1C3A] tabular-nums`}
                        >
                          {action.badge > 99 ? '99+' : action.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Soft & Capsule Glass Settings Strip: Frosted Grade Switcher + Theme + Yılbaşı Modu */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                {user && (
                  <div className="sm:col-span-12 rounded-[26px] soft-glass-card border p-3 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 px-1 text-[11px] font-extrabold text-[#415572] dark:text-[#B4C8E6]">
                      <GraduationCap className="w-3.5 h-3.5 text-[#0B69E3] dark:text-[#82BFFF]" />
                      <span>Sınıf Seçimi</span>
                    </div>
                    <div className="hyper-capsule-track !rounded-[24px] sm:!rounded-full grid grid-cols-2 sm:grid-cols-4 gap-1 w-full">
                      {(['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'] as MaarifGradeKey[]).map((gr) => {
                        const active = user.grade === gr;
                        return (
                          <button
                            key={gr}
                            type="button"
                            disabled={changingGrade}
                            data-active={active ? 'true' : 'false'}
                            onClick={() => handleChangeGrade(gr)}
                            className={`hyper-capsule-btn h-9 px-2.5 text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                                : 'bg-transparent text-[#0F1E36] dark:text-[#EAF2FF] hover:bg-white/55 dark:hover:bg-white/10'
                            }`}
                          >
                            <span>{gr.replace(' (LGS)', '')}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsDarkMode((prev) => !prev)}
                  className="sm:col-span-6 rounded-full hyper-capsule-glass p-2.5 px-3.5 flex items-center justify-between gap-2.5 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF] border border-white/70 dark:border-[#82BFFF]/25 flex items-center justify-center shrink-0">
                      {isDarkMode ? (
                        <Sun className="w-4 h-4" />
                      ) : (
                        <Moon className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight">
                        Görünüm
                      </div>
                      <div className="text-[11px] font-semibold text-[#0B69E3] dark:text-[#82BFFF]">
                        {isDarkMode ? 'Koyu Mod' : 'Açık Mod'}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full soft-glass-sub border text-[10.5px] font-extrabold text-[#041E49] dark:text-[#D3E3FD] shrink-0 whitespace-nowrap">
                    Değiştir
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleNewYearMode}
                  className={`sm:col-span-6 rounded-full border p-2.5 px-3.5 flex items-center justify-between gap-2.5 text-left cursor-pointer group ${
                    isNewYearMode
                      ? 'bg-[#FFDAD6] dark:bg-[#5C1418] border-[#B3261E]/30 dark:border-[#FFB4AB]/30 text-[#410002] dark:text-[#FFDAD6]'
                      : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-white/60 dark:border-[#82BFFF]/25 ${
                        isNewYearMode
                          ? 'bg-[#B3261E] dark:bg-[#FFB4AB] text-white dark:text-[#690005]'
                          : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B69E3] dark:text-[#82BFFF]'
                      }`}
                    >
                      <Snowflake className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-extrabold leading-tight">
                        Yılbaşı Modu
                      </div>
                      <div className="text-[11px] font-semibold opacity-90">
                        {isNewYearMode ? 'Açık (2027)' : 'Kapalı'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 whitespace-nowrap ${
                      isNewYearMode
                        ? 'bg-[#146C2E] text-white dark:bg-[#88D99B] dark:text-[#003917]'
                        : 'soft-glass-sub border text-[#041E49] dark:text-[#D3E3FD]'
                    }`}
                  >
                    {isNewYearMode ? 'Açık' : 'Aç'}
                  </span>
                </button>
              </div>

              {/* Clean Categorized Soft Glass Directory */}
              <div className="space-y-3">
                {NAV_CATEGORIES.map((cat) => {
                  const CatIcon = cat.icon;
                  return (
                    <section
                      key={cat.id}
                      className="rounded-[26px] soft-glass-card border p-3.5 sm:p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2.5 px-0.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-full ${cat.accentGradient} text-white border border-white/50 flex items-center justify-center shrink-0`}
                          >
                            <CatIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-[13px] font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight">
                              {cat.title}
                            </h3>
                            <p className="text-[10.5px] font-medium text-[#415572] dark:text-[#B4C8E6] leading-snug">
                              {cat.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-[10px] font-extrabold shrink-0 tabular-nums">
                          {cat.items.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cat.items.map((item) => {
                          const ItemIcon = item.icon;
                          const isCurrent = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => navigateToTab(item.id)}
                              className={`w-full min-h-[54px] p-2.5 pr-3.5 rounded-full text-left flex items-center gap-3 cursor-pointer group transition-colors ${
                                isCurrent
                                  ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] border border-white/45'
                                  : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                              }`}
                            >
                              <span
                                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border border-white/55 dark:border-[#82BFFF]/25 ${
                                  isCurrent
                                    ? 'bg-white/20 dark:bg-[#06285A]/15 text-white dark:text-[#06285A]'
                                    : item.iconTint
                                }`}
                              >
                                <ItemIcon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-xs font-extrabold leading-tight ${
                                    isCurrent ? 'text-white dark:text-[#06285A]' : 'text-[#0F1E36] dark:text-[#EAF2FF]'
                                  }`}
                                >
                                  {item.label}
                                </div>
                                <div
                                  className={`text-[10.5px] font-medium leading-snug line-clamp-1 ${
                                    isCurrent ? 'text-white/85 dark:text-[#06285A]/80' : 'text-[#415572] dark:text-[#B4C8E6]'
                                  }`}
                                >
                                  {item.description}
                                </div>
                              </div>
                              <ChevronRight
                                className={`w-4 h-4 shrink-0 ${
                                  isCurrent ? 'text-white dark:text-[#06285A]' : 'text-[#415572] dark:text-[#B4C8E6]'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Soft Glass Capsule Speed-Dial Menu (lg+) */}
      {!showIntro && !mobileSheetOpen && (
        <div
          ref={fabMenuRef}
          className="hidden lg:flex fixed bottom-6 right-6 z-40 print:hidden flex-col items-end gap-2.5"
        >
          {fabMenuOpen && (
            <div
              className="flex flex-col items-end gap-2"
              role="menu"
              aria-label="Hızlı İşlemler Menüsü"
            >
              {[
                {
                  id: 'creator' as const,
                  label: 'Program Kur',
                  icon: Plus,
                  cls: 'bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD]',
                },
                {
                  id: 'robi' as const,
                  label: "Robi AI'ya Sor",
                  icon: Sparkles,
                  cls: 'bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF]',
                },
                {
                  id: 'solver' as const,
                  label: 'Fotoğraflı Soru Çöz',
                  icon: Camera,
                  cls: 'bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#2B4678] dark:hover:bg-[#385791] text-[#001A41] dark:text-[#D8E2FF]',
                },
                {
                  id: 'pomodoro' as const,
                  label: 'Odak Pomodoro',
                  icon: Clock,
                  cls: 'bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA]',
                },
              ].map((action) => {
                const ActionIcon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setFabMenuOpen(false);
                      navigateToTab(action.id);
                    }}
                    className={`rounded-full h-11 px-4 flex items-center gap-2.5 text-xs font-extrabold cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_8px_20px_-6px_rgba(11,105,227,0.22)] border border-white/70 dark:border-[#82BFFF]/25 ${action.cls}`}
                  >
                    <ActionIcon className="w-4 h-4 shrink-0" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setFabMenuOpen((prev) => !prev)}
            aria-expanded={fabMenuOpen}
            aria-haspopup="menu"
            aria-label={fabMenuOpen ? 'Hızlı işlemler menüsünü kapat' : 'Hızlı işlemler menüsünü aç'}
            title="Hızlı İşlemler"
            className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer border border-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.58),0_10px_24px_-6px_rgba(11,105,227,0.34)] transition-all duration-200 ${
              fabMenuOpen
                ? 'bg-[#435E91] hover:bg-[#354C78] dark:bg-[#ADC6FF] dark:hover:bg-[#C4D6FF] text-white dark:text-[#112F60]'
                : 'bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A]'
            }`}
          >
            {fabMenuOpen ? (
              <X className="w-6 h-6 stroke-[2.5]" />
            ) : (
              <Plus className="w-6 h-6 stroke-[2.5]" />
            )}
          </button>
        </div>
      )}

      {/* Floating Robi AI Assistant (only mounted when opened) */}
      {!showIntro && activeTab !== 'robi' && isRobiChatOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {/* Startup Intro Overlay (only mounted when opened) */}
      {showIntro && (
        <Suspense fallback={null}>
          <IntroModal
            isOpen={showIntro}
            onClose={() => setShowIntro(false)}
          />
        </Suspense>
      )}
        </div>
      )}

      {/* Lazy-mounted Modals (Shared across pre-login gate and authenticated session) */}
      <Suspense fallback={null}>
        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onLoginSuccess={handleLoginSuccess}
            initialRegisterRole={authInitialRole}
            initialMode={authInitialMode}
          />
        )}

        {user && isSubscriptionModalOpen && (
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

        {isUltraModalOpen && (
          <UltraModal
            isOpen={isUltraModalOpen}
            onClose={() => setIsUltraModalOpen(false)}
            user={user}
            onAuthUpdated={handleLoginSuccess}
            onGoToUltraPanel={() => navigateToTab('admin')}
            isDarkMode={isDarkMode}
            onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
          />
        )}

        {user && accountSecurityTab !== null && (
          <AccountSecurityModal
            isOpen={accountSecurityTab !== null}
            initialTab={accountSecurityTab || 'password'}
            onClose={() => setAccountSecurityTab(null)}
            user={user}
            onUserUpdated={handleUserUpdated}
          />
        )}

        {user && isAvatarStudioOpen && (
          <RobiAvatarStudioModal
            isOpen={isAvatarStudioOpen}
            onClose={() => setIsAvatarStudioOpen(false)}
            user={user}
            onUserUpdated={handleUserUpdated}
          />
        )}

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
      </Suspense>

      {/* okulGO Streak Celebration & Share Modal */}
      <OkulGoStreakShareModal user={user} streakRefreshTick={streakRefreshTick} />

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </>
  );
}
