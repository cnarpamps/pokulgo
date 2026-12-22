import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Bot,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Crown,
  Disc3,
  FileUp,
  Flame,
  FlaskConical,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Layers,
  NotebookPen,
  Palette,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AppTab } from './HomePage';
import type { RobiAvatarConfig, User } from '../types';
import { fetchLeaderboardFromFirestore } from '../services/firestoreSocial';
import { subscribeToLiveUsersUpdates } from '../utils/liveUsersSync';
import { TOTAL_MAARIF_GAMES_COUNT } from '../data/maarifGamesRegistry';
import { RobiUserAvatar } from './RobiMascotIcon';
import {
  canViewUncensoredLeagueNames,
  maskPersonName,
  maskUsername,
} from '../utils/maskSensitive';

type FeatureCategory = 'study' | 'exams' | 'maarif' | 'community';

export interface ActiveRecapFeature {
  id: string;
  number: string;
  title: string;
  summary: string;
  category: FeatureCategory;
  categoryLabel: string;
  targetTab?: AppTab;
  actionType: 'tab' | 'robi' | 'duel' | 'subscription' | 'auth';
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

export const ACTIVE_RECAP_FEATURES: ActiveRecapFeature[] = [
  {
    id: 'feat-creator',
    number: '01',
    title: 'AI Çalışma Programı Oluşturucu & Şablonlar',
    summary: '5–8. sınıf Türkiye Yüzyılı Maarif Modeli konularına göre kişisel haftalık çalışma planı ve hazır şablonlar.',
    category: 'study',
    categoryLabel: 'Plan & Çalışma',
    targetTab: 'creator',
    actionType: 'tab',
    icon: Rocket,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-view',
    number: '02',
    title: 'Kayıtlı Programlar & PDF Çıktısı',
    summary: 'Oluşturulan tüm çalışma programlarını saklama, ders dağılımı grafiği ve yazdırılabilir PDF raporu.',
    category: 'study',
    categoryLabel: 'Plan & Çalışma',
    targetTab: 'view',
    actionType: 'tab',
    icon: Calendar,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-pomodoro',
    number: '03',
    title: 'Pomodoro Odak Sayacı & PDF Rapor',
    summary: '25+5 ve özel odak ritimleri, dairesel kadran, dijital saat görünümü ve seans sonu PDF odak özeti.',
    category: 'study',
    categoryLabel: 'Plan & Çalışma',
    targetTab: 'pomodoro',
    actionType: 'tab',
    icon: Clock,
    accentClass: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
  },
  {
    id: 'feat-shared-room',
    number: '04',
    title: 'Canlı Ortak Pomodoro Odası',
    summary: 'Arkadaşlarınla aynı oda kodu üzerinden senkronize çalışma sayacı ve canlı oda sohbeti.',
    category: 'study',
    categoryLabel: 'Plan & Çalışma',
    targetTab: 'pomodoro',
    actionType: 'tab',
    icon: Users,
    accentClass: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
  },
  {
    id: 'feat-notes',
    number: '05',
    title: 'Not Defterim & AI Konu Özeti',
    summary: 'Defter kağıdı dokusunda kişisel ders notları, yapılacak listeleri ve tek tıkla AI özetleme.',
    category: 'study',
    categoryLabel: 'Plan & Çalışma',
    targetTab: 'notes',
    actionType: 'tab',
    icon: NotebookPen,
    accentClass: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
  },
  {
    id: 'feat-trial-report',
    number: '06',
    title: 'Deneme Raporu (AI Analiz, Tavsiye & Program)',
    summary: 'Deneme sonuçlarını, sınav sırasındaki hislerini ve hedeflerini girip analiz, tavsiye raporu ve kişisel program üretme.',
    category: 'exams',
    categoryLabel: 'Sınav & AI',
    targetTab: 'trialReport',
    actionType: 'tab',
    icon: ClipboardList,
    accentClass: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
  },
  {
    id: 'feat-solver',
    number: '07',
    title: 'Fotoğraflı Soru Çözücü',
    summary: 'Sorunun fotoğrafını yükleyip sınıf seviyene (5–8. sınıf) uygun adım adım çözüm alma.',
    category: 'exams',
    categoryLabel: 'Sınav & AI',
    targetTab: 'solver',
    actionType: 'tab',
    icon: Camera,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-optical',
    number: '08',
    title: 'Optik Form Okuyucu & Kitap Cevap Anahtarı',
    summary: 'Yüklenen optik formu cevap anahtarıyla karşılaştırıp net analizi ve eksik konu PDF raporu üretme.',
    category: 'exams',
    categoryLabel: 'Sınav & AI',
    targetTab: 'optical',
    actionType: 'tab',
    icon: ScanLine,
    accentClass: 'bg-indigo-100 text-indigo-600 dark:bg-[#1E1F3A] dark:text-indigo-400',
  },
  {
    id: 'feat-tracker',
    number: '09',
    title: 'Günlük Soru Sayacı & Deneme Net Grafiği',
    summary: 'Günlük soru hedefleri, ders bazlı doğru/yanlış girişi ve grafiklerle ilerleme takibi.',
    category: 'exams',
    categoryLabel: 'Sınav & AI',
    targetTab: 'tracker',
    actionType: 'tab',
    icon: Target,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-exams',
    number: '10',
    title: 'Yazılı Haftası Modu & Geri Sayım',
    summary: 'Okul yazılı tarihlerini takip etme, geri sayım ve otomatik tekrar odak modu.',
    category: 'exams',
    categoryLabel: 'Sınav & AI',
    targetTab: 'exams',
    actionType: 'tab',
    icon: CalendarClock,
    accentClass: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
  },
  {
    id: 'feat-resource-lesson',
    number: '11',
    title: 'Kaynaktan Ders Öğren (PDF & Not Analizi)',
    summary: 'PDF, fotoğraf veya ders notu yükleyip okulGO ders arayüzü içinde etkileşimli konu anlatımına dönüştürme.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    targetTab: 'resourceLesson',
    actionType: 'tab',
    icon: FileUp,
    accentClass: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
  },
  {
    id: 'feat-curriculum',
    number: '12',
    title: 'Türkiye Yüzyılı Maarif Modeli Müfredatı',
    summary: '5, 6, 7 ve 8. sınıf tüm ders ve güncel tema listeleri ile doğrudan konu oyunlarına geçiş.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    targetTab: 'curriculum',
    actionType: 'tab',
    icon: BookOpen,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-games',
    number: '14',
    title: `Maarif Konu Oyunları (${TOTAL_MAARIF_GAMES_COUNT} Oyun) & Testler`,
    summary: 'Her Maarif kazanımına özel interaktif mini oyunlar, konu testleri ve yanlışlardan öğrenen Hata Kutusu.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    targetTab: 'games',
    actionType: 'tab',
    icon: Gamepad2,
    accentClass: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
  },
  {
    id: 'feat-mascot-sports',
    number: '15',
    title: 'Robi Gol / Penaltı & Voleybol Mini Oyunları',
    summary: 'Soru çözerek gol ve sayı atılan Robi maskotlu mini spor oyunları.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    targetTab: 'games',
    actionType: 'tab',
    icon: Trophy,
    accentClass: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
  },
  {
    id: 'feat-duel',
    number: '16',
    title: 'Arkadaşla Canlı Bilgi Düellosu',
    summary: '5–10 soruluk gerçek zamanlı WebSocket sınıf düellosu, puanlama ve düello sonu raporu.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    actionType: 'duel',
    icon: Swords,
    accentClass: 'bg-indigo-100 text-indigo-600 dark:bg-[#1E1F3A] dark:text-indigo-400',
  },
  {
    id: 'feat-flashcards',
    number: '17',
    title: 'Çevirmeli Bilgi Kartları (Flashcard)',
    summary: 'İngilizce, Fen Bilimleri ve İnkılap Tarihi için Biliyorum / Tekrar Et akıllı kart desteleri.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    targetTab: 'flashcards',
    actionType: 'tab',
    icon: Layers,
    accentClass: 'bg-violet-100 text-violet-600 dark:bg-[#231B3E] dark:text-violet-400',
  },
  {
    id: 'feat-robi-chat',
    number: '18',
    title: 'Robi AI Sohbet Asistanı',
    summary: 'Her ekranda ulaşılabilen ders, sınav ve program rehberliği sunan akıllı maskot asistan.',
    category: 'maarif',
    categoryLabel: 'Maarif & Oyun',
    actionType: 'robi',
    icon: Bot,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-leagues',
    number: '19',
    title: 'Ligler Sistemi (Bronz → Obsidyen)',
    summary: 'Bronz, Gümüş, Altın, Elmas ve Obsidyen lig sıralaması ile haftalık birinciye Pro ödülü.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'leaderboard',
    actionType: 'tab',
    icon: Award,
    accentClass: 'bg-amber-100 text-amber-600 dark:bg-[#2B2010] dark:text-amber-400',
  },
  {
    id: 'feat-streak',
    number: '20',
    title: 'Günlük Seri (Streak) & Buz Hakkı',
    summary: 'Her gün çalışma serisini koruma ve kaçırılan günlerde otomatik koruma sağlayan Buz Hakkı.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'home',
    actionType: 'tab',
    icon: Flame,
    accentClass: 'bg-orange-100 text-orange-600 dark:bg-[#2E1E12] dark:text-orange-400',
  },
  {
    id: 'feat-teacher',
    number: '21',
    title: 'Öğretmen Merkezi (Ödev, Not & Dosya)',
    summary: 'Öğretmenlerin ödev, föy ve ders notu paylaşabildiği, öğrencilerin tamamlandı olarak işaretlediği merkez.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'teacher',
    actionType: 'tab',
    icon: BookOpenCheck,
    accentClass: 'bg-emerald-100 text-emerald-600 dark:bg-[#133227] dark:text-emerald-400',
  },
  {
    id: 'feat-admin',
    number: '22',
    title: 'Dosyalar & Super okulGO Yönetimi',
    summary: 'Ortak PDF kaynak arşivi, kayıtlı üye tablosu, online oturum takibi ve yetki yönetimi.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'admin',
    actionType: 'tab',
    icon: FolderOpen,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-plans',
    number: '23',
    title: 'Plus / Pro Üyelik & Ücretsiz Kazanma Yolları',
    summary: 'Oyun, YouTube aboneliği ve Lig sıralamasıyla ücretsiz kazanılabilen Plus ve Pro paketleri.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'plans',
    actionType: 'tab',
    icon: Crown,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-glass-themes',
    number: '24',
    title: 'HyperOS 4 Soft Glass & Koyu/Açık Mod',
    summary: 'Varsayılan olarak ferah HyperOS 4 Soft Glass Açık Mod ile açılan, tek tıkla Koyu Moda geçebilen cam arayüz.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'home',
    actionType: 'tab',
    icon: Palette,
    accentClass: 'bg-violet-100 text-violet-600 dark:bg-[#231B3E] dark:text-violet-400',
  },
  {
    id: 'feat-google-pwa',
    number: '25',
    title: 'Google Tek Tık Giriş, Sınıf/Şube Seçici & PWA',
    summary: 'Firebase Google ile anında giriş, hızlı sınıf/şube değiştirme ve mobil cihaza PWA uygulama olarak kurulum.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'home',
    actionType: 'auth',
    icon: ShieldCheck,
    accentClass: 'bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400',
  },
  {
    id: 'feat-beta-faq',
    number: '26',
    title: 'Beta Tester Erken Erişim, SSS & Hakkımızda',
    summary: 'Beta kodu girişi, hata bildirimi, kapsamlı SSS ve okulGO kurucu hikayesi.',
    category: 'community',
    categoryLabel: 'Topluluk & Tasarım',
    targetTab: 'beta',
    actionType: 'tab',
    icon: FlaskConical,
    accentClass: 'bg-violet-100 text-violet-600 dark:bg-[#231B3E] dark:text-violet-400',
  },
];

interface RecapMemberSummary {
  id: string;
  displayName: string;
  username?: string;
  avatarConfig?: RobiAvatarConfig;
  role: 'admin' | 'teacher' | 'student';
  grade: string;
  tier: 'free' | 'plus' | 'pro';
  authProvider: 'google' | 'password';
  joinedAt: string;
  isOnline: boolean;
  isNewLast7Days: boolean;
  isFounderSeed: boolean;
}

interface Recap2026Response {
  year: number;
  generatedAt: string;
  members: {
    totalMembers: number;
    newMembers2026: number;
    newJoinedNonSeed: number;
    newLast24Hours: number;
    newLast7Days: number;
    newLast30Days: number;
    onlineNow: number;
    byRole: { student: number; teacher: number; admin: number };
    byTier: { free: number; plus: number; pro: number };
    byGrade: Array<{ grade: string; count: number }>;
    monthlyJoins2026: Array<{ month: string; count: number }>;
    recentMembers: RecapMemberSummary[];
  };
  platformActivity: {
    schedulesCount: number;
    trialReportsCount: number;
    adminFilesCount: number;
    teacherResourcesCount: number;
    answerKeysCount: number;
    totalQuestionsLogged: number;
    totalExamsTracked: number;
    totalGamesPlayed: number;
    totalTestsCompleted: number;
    totalPomodoroCompleted: number;
    totalOpticalReports: number;
    maxStreakDays: number;
  };
  personalStats: {
    displayName: string;
    username?: string;
    avatarConfig?: RobiAvatarConfig;
    grade: string;
    joinedAt: string;
    currentStreak: number;
    longestStreak: number;
    gamesPlayedCount: number;
    testsCompletedCount: number;
    pomodoroCount: number;
    opticalReportsCount: number;
    schedulesCount: number;
    trialReportsCount: number;
    questionsLogged: number;
  } | null;
}

interface Recap2026PanelProps {
  user: User | null;
  onNavigate: (tab: AppTab) => void;
  onOpenRobiChat?: () => void;
  onOpenDuel?: () => void;
  onOpenAuth?: () => void;
}

const ROLE_LABELS: Record<'student' | 'teacher' | 'admin', string> = {
  student: 'Öğrenci',
  teacher: 'Öğretmen',
  admin: 'Kurucu / Yönetici',
};

const TIER_LABELS: Record<'free' | 'plus' | 'pro', string> = {
  free: 'Ücretsiz',
  plus: 'Plus',
  pro: 'Pro',
};

interface StorySlideMeta {
  id: string;
  shortTitle: string;
  chapter: string;
  gradient: string;
  badgeColor: string;
}

const STORY_SLIDES: StorySlideMeta[] = [
  {
    id: 'intro',
    shortTitle: 'Açılış',
    chapter: '01 · 2026 Wrapped',
    gradient: 'from-[#0D84FF] via-[#4F46E5] to-[#10B981]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'community',
    shortTitle: 'Yeni Üyeler',
    chapter: '02 · Topluluk Dalgası',
    gradient: 'from-[#6D28D9] via-[#7C3AED] to-[#0D84FF]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'persona',
    shortTitle: 'Senin Ritmin',
    chapter: '03 · Çalışma Karakterin',
    gradient: 'from-[#EC4899] via-[#F43F5E] to-[#F59E0B]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'wave',
    shortTitle: 'Aylık Büyüme',
    chapter: '04 · 2026 Yükselişi',
    gradient: 'from-[#0891B2] via-[#0D84FF] to-[#059669]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'effort',
    shortTitle: 'Büyük Efor',
    chapter: '05 · Platform Rekorları',
    gradient: 'from-[#059669] via-[#0284C7] to-[#4338CA]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'features',
    shortTitle: '26 Özellik',
    chapter: '06 · Süper Güçlerin',
    gradient: 'from-[#2563EB] via-[#7C3AED] to-[#DB2777]',
    badgeColor: 'bg-white/20 text-white border-white/30',
  },
  {
    id: 'poster',
    shortTitle: 'Özet Kartın',
    chapter: '07 · 2026 Özet Posterin',
    gradient: 'from-[#0F172A] via-[#1E1B4B] to-[#065F46]',
    badgeColor: 'bg-emerald-400/20 text-emerald-200 border-emerald-300/30',
  },
];

const STORY_DURATION_MS = 6500;

function formatJoinDate(iso?: string): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function deriveStudyPersona(stats: NonNullable<Recap2026Response['personalStats']>): {
  title: string;
  subtitle: string;
} {
  if (stats.longestStreak >= 7 || stats.currentStreak >= 5) {
    return {
      title: 'Seri Muhafızı',
      subtitle: `${Math.max(stats.longestStreak, stats.currentStreak)} günlük kesintisiz disiplininle yılı domine ettin.`,
    };
  }
  if (stats.pomodoroCount >= 4) {
    return {
      title: 'Derin Odak Ustası',
      subtitle: `${stats.pomodoroCount} Pomodoro seansı ile dikkat dağıtan her şeyi susturdun.`,
    };
  }
  if (stats.questionsLogged >= 40 || stats.testsCompletedCount >= 3) {
    return {
      title: 'Soru & Net Avcısı',
      subtitle: `${stats.questionsLogged} soru ve ${stats.testsCompletedCount} test ile sınav temposunu belirledin.`,
    };
  }
  if (stats.gamesPlayedCount >= 3) {
    return {
      title: 'Maarif Oyun Şampiyonu',
      subtitle: `${stats.gamesPlayedCount} konu oyunuyla eğlenerek öğrenme modunu açtın.`,
    };
  }
  return {
    title: '2026 Yükselen Kaşifi',
    subtitle: 'okulGO araçlarını keşfetmeye başladın; sırada seri ve rekorlar var!',
  };
}

export const Recap2026Panel: React.FC<Recap2026PanelProps> = ({
  user,
  onNavigate,
  onOpenRobiChat,
  onOpenDuel,
  onOpenAuth,
}) => {
  const [recap, setRecap] = useState<Recap2026Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | FeatureCategory>('all');
  const [featureQuery, setFeatureQuery] = useState('');

  // Spotify Wrapped sequential story state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progress, setProgress] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const catalogRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const fetchRecap = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setError(null);
    try {
      const membersList = await fetchLeaderboardFromFirestore().catch(() => []);
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const byRole = { student: 0, teacher: 0, admin: 0 };
      const byTier = { free: 0, plus: 0, pro: 0 };
      const gradeMap = new Map<string, number>();
      const monthNames = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
      const monthCounts = Array(12).fill(0);

      let newLast24Hours = 0;
      let newLast7Days = 0;
      let newLast30Days = 0;
      let onlineNow = 0;
      let totalGamesPlayed = 0;
      let totalTestsCompleted = 0;
      let totalPomodoroCompleted = 0;
      let maxStreakDays = user?.longestStreak || user?.currentStreak || 0;

      const canSeeRealNames = canViewUncensoredLeagueNames(user);
      const recentMembers: RecapMemberSummary[] = membersList.slice(0, 12).map((m) => {
        const isMe = Boolean(user && m.id === user.id);
        const canReveal = canSeeRealNames || isMe;
        const joinedAt = new Date().toISOString();
        const role: 'admin' | 'teacher' | 'student' =
          m.role === 'admin' || m.role === 'teacher' ? m.role : 'student';
        const tier: 'free' | 'plus' | 'pro' =
          m.subscriptionTier === 'pro' || m.subscriptionTier === 'plus' ? m.subscriptionTier : 'free';
        byRole[role] += 1;
        byTier[tier] += 1;
        gradeMap.set(m.grade, (gradeMap.get(m.grade) || 0) + 1);
        monthCounts[new Date().getMonth()] += 1;
        totalGamesPlayed += m.gamesPlayedCount || 0;
        totalTestsCompleted += m.testsCompletedCount || 0;
        totalPomodoroCompleted += m.pomodoroCount || 0;
        const diff = now - new Date(joinedAt).getTime();
        if (diff <= dayMs) newLast24Hours += 1;
        if (diff <= 7 * dayMs) newLast7Days += 1;
        if (diff <= 30 * dayMs) newLast30Days += 1;
        return {
          id: m.id,
          displayName: canReveal ? m.name : maskPersonName(m.name),
          username: m.username
            ? canReveal
              ? m.username
              : maskUsername(m.username).replace(/^@/, '')
            : undefined,
          avatarConfig: m.avatarConfig,
          role,
          grade: m.grade,
          tier,
          authProvider: 'google',
          joinedAt,
          isOnline: false,
          isNewLast7Days: true,
          isFounderSeed: false,
        };
      });

      const localQuestions = (() => {
        try {
          const raw = localStorage.getItem(`okulgo_question_logs_v1_${user?.id || 'guest'}`);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.reduce((s: number, x: any) => s + (Number(x?.solvedCount) || 0), 0) : 0;
        } catch {
          return 0;
        }
      })();
      const localSchedules = (() => {
        try {
          const raw = localStorage.getItem(`okulgo_schedules_${user?.id || 'guest'}`);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.length : 0;
        } catch {
          return 0;
        }
      })();
      const localTrials = (() => {
        try {
          const raw = localStorage.getItem(`okulgo_trial_reports_v1_${user?.id || 'guest'}`);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.length : 0;
        } catch {
          return 0;
        }
      })();
      const localExams = (() => {
        try {
          const raw = localStorage.getItem(`okulgo_exams_v1_${user?.id || 'guest'}`);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.length : 0;
        } catch {
          return 0;
        }
      })();

      const data: Recap2026Response = {
        year: 2026,
        generatedAt: new Date().toISOString(),
        members: {
          totalMembers: membersList.length,
          newMembers2026: membersList.length,
          newJoinedNonSeed: membersList.length,
          newLast24Hours,
          newLast7Days,
          newLast30Days,
          onlineNow: Math.max(onlineNow, user ? 1 : 0),
          byRole,
          byTier,
          byGrade: Array.from(gradeMap.entries()).map(([grade, count]) => ({ grade, count })),
          monthlyJoins2026: monthNames.map((month, idx) => ({ month, count: monthCounts[idx] })),
          recentMembers,
        },
        platformActivity: {
          schedulesCount: localSchedules,
          trialReportsCount: localTrials,
          adminFilesCount: 0,
          teacherResourcesCount: 0,
          answerKeysCount: 0,
          totalQuestionsLogged: localQuestions,
          totalExamsTracked: localExams,
          totalGamesPlayed,
          totalTestsCompleted,
          totalPomodoroCompleted,
          totalOpticalReports: user?.opticalReportsCount || 0,
          maxStreakDays,
        },
        personalStats: user
          ? {
              displayName: user.name,
              username: user.username,
              avatarConfig: user.avatarConfig,
              grade: user.grade,
              joinedAt: user.createdAt || new Date().toISOString(),
              currentStreak: user.currentStreak || 0,
              longestStreak: user.longestStreak || 0,
              gamesPlayedCount: user.gamesPlayedCount || 0,
              testsCompletedCount: user.testsCompletedCount || 0,
              pomodoroCount: user.pomodoroCount || 0,
              opticalReportsCount: user.opticalReportsCount || 0,
              schedulesCount: localSchedules,
              trialReportsCount: localTrials,
              questionsLogged: localQuestions,
            }
          : null,
      };
      setRecap(data);
    } catch (err: any) {
      setError(err?.message || '2026 Recap verileri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchRecap(false);
    const unsub = subscribeToLiveUsersUpdates(() => {
      fetchRecap(false);
    });
    return unsub;
  }, [fetchRecap, user?.id]);

  // Sequential card auto-advance ticker
  useEffect(() => {
    if (!autoPlay) return;
    setProgress(0);
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= STORY_DURATION_MS) {
        setCurrentSlide((prev) => (prev + 1 < STORY_SLIDES.length ? prev + 1 : 0));
      }
    }, 80);
    return () => window.clearInterval(interval);
  }, [currentSlide, autoPlay]);

  const goToSlide = useCallback((index: number) => {
    const bounded = Math.max(0, Math.min(STORY_SLIDES.length - 1, index));
    setCurrentSlide(bounded);
    setProgress(0);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % STORY_SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + STORY_SLIDES.length) % STORY_SLIDES.length);
    setProgress(0);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextSlide, prevSlide]);

  const categoryCounts = useMemo(() => {
    return {
      all: ACTIVE_RECAP_FEATURES.length,
      study: ACTIVE_RECAP_FEATURES.filter((f) => f.category === 'study').length,
      exams: ACTIVE_RECAP_FEATURES.filter((f) => f.category === 'exams').length,
      maarif: ACTIVE_RECAP_FEATURES.filter((f) => f.category === 'maarif').length,
      community: ACTIVE_RECAP_FEATURES.filter((f) => f.category === 'community').length,
    };
  }, []);

  const filteredFeatures = useMemo(() => {
    const q = featureQuery.trim().toLocaleLowerCase('tr-TR');
    return ACTIVE_RECAP_FEATURES.filter((feat) => {
      if (categoryFilter !== 'all' && feat.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        feat.title.toLocaleLowerCase('tr-TR').includes(q) ||
        feat.summary.toLocaleLowerCase('tr-TR').includes(q) ||
        feat.categoryLabel.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [categoryFilter, featureQuery]);

  const maxMonthlyJoin = useMemo(() => {
    if (!recap?.members.monthlyJoins2026) return 1;
    return Math.max(1, ...recap.members.monthlyJoins2026.map((m) => m.count));
  }, [recap]);

  const peakMonth = useMemo(() => {
    const list = recap?.members.monthlyJoins2026 || [];
    if (list.length === 0) return { month: '—', count: 0 };
    return list.reduce((best, item) => (item.count > best.count ? item : best), list[0]);
  }, [recap]);

  const persona = useMemo(() => {
    if (!recap?.personalStats) return null;
    return deriveStudyPersona(recap.personalStats);
  }, [recap?.personalStats]);

  const handleOpenFeature = (feat: ActiveRecapFeature) => {
    if (feat.actionType === 'robi' && onOpenRobiChat) {
      onOpenRobiChat();
      return;
    }
    if (feat.actionType === 'duel' && onOpenDuel) {
      onOpenDuel();
      return;
    }
    if (feat.actionType === 'auth' && !user && onOpenAuth) {
      onOpenAuth();
      return;
    }
    if (feat.targetTab) {
      onNavigate(feat.targetTab);
    }
  };

  const handleCopySummary = async () => {
    const totalMembers = recap?.members.totalMembers ?? 0;
    const newMembers = recap?.members.newJoinedNonSeed ?? 0;
    const personalLine = recap?.personalStats
      ? `Karakterim: ${persona?.title || 'Kaşif'} · Seri: ${recap.personalStats.currentStreak} gün · Çözülen Soru: ${recap.personalStats.questionsLogged}`
      : `Toplam Üye: ${totalMembers} · Yeni Üye: ${newMembers}`;
    const shareText = `okulGO 2026 Wrapped\n${personalLine}\n${ACTIVE_RECAP_FEATURES.length} aktif özellik · ${TOTAL_MAARIF_GAMES_COUNT} Maarif oyunu!`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // ignore clipboard denial
    }
  };

  const activeMeta = STORY_SLIDES[currentSlide];

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Top Toolbar Above Story Deck */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1DB954] via-[#0D84FF] to-[#6366F1] text-white flex items-center justify-center shrink-0 shadow-md">
            <Disc3 className={`w-5 h-5 ${autoPlay ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              okulGO 2026 Wrapped
            </h1>
            <p className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              Kartlar sırayla akar · Tıkla, kaydır veya oklara bas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className="px-3.5 py-2 rounded-full soft-glass-sub border text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5 text-[#0D84FF]" /> : <Play className="w-3.5 h-3.5 text-[#1DB954]" />}
            <span>{autoPlay ? 'Akışı Duraklat' : 'Otomatik Oynat'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchRecap(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Yenileniyor...' : 'Canlı Sayım'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-800 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Spotify Wrapped Sequential Story Stage */}
      <section
        aria-label="okulGO 2026 Wrapped Kartları"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const delta = endX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(delta) > 45) {
            if (delta < 0) nextSlide();
            else prevSlide();
          }
        }}
        className={`relative overflow-hidden rounded-[34px] hyper-vivid-glass bg-gradient-to-br ${activeMeta.gradient} border border-white/30 text-white shadow-2xl transition-colors duration-500`}
      >
        {/* Kinetic Wrapped Background Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-white/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-black/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full border border-white/10"
        />

        {/* Story Progress Segments Bar (Spotify Wrapped / Stories Style) */}
        <div className="relative z-20 px-4 sm:px-7 pt-4 sm:pt-5 space-y-3">
          <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Wrapped kart sırası">
            {STORY_SLIDES.map((slide, idx) => {
              const fillPct = idx < currentSlide ? 100 : idx === currentSlide ? (autoPlay ? progress : 100) : 0;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentSlide}
                  aria-label={`${idx + 1}. Kart: ${slide.shortTitle}`}
                  onClick={() => goToSlide(idx)}
                  className="py-1.5 cursor-pointer group focus:outline-none"
                >
                  <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white origin-left transition-transform duration-100"
                      style={{ transform: `scaleX(${fillPct / 100})` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full backdrop-blur-md border ${activeMeta.badgeColor}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{activeMeta.chapter}</span>
            </span>

            <span className="px-3 py-1 rounded-full bg-black/20 backdrop-blur-md border border-white/20 tabular-nums">
              {currentSlide + 1} / {STORY_SLIDES.length}
            </span>
          </div>
        </div>

        {/* Dynamic Story Slide Body */}
        <div
          key={activeMeta.id}
          className="relative z-20 px-5 sm:px-10 py-6 sm:py-8 min-h-[430px] sm:min-h-[460px] flex flex-col justify-between gap-6 wrapped-card-enter"
        >
          {/* SLIDE 1: INTRO */}
          {activeMeta.id === 'intro' && (
            <div className="my-auto space-y-6">
              <div className="space-y-3 max-w-3xl">
                <p className="text-xs sm:text-sm font-bold text-white/85 uppercase tracking-widest">
                  okulGO · 2026 Yıl Sonu Hikayesi
                </p>
                <h2 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold leading-[1.06] tracking-tight text-balance">
                  2026&apos;da okulGO ile durmadan büyüdük!
                </h2>
                <p className="text-sm sm:text-base font-medium text-white/90 max-w-2xl leading-relaxed">
                  Ders programlarından AI soru çözümüne, canlı düellolardan Maarif oyunlarına kadar
                  bütün yılın canlı rakamları ve kişisel performansın kart kart karşında.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 wrapped-stat-pop">
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4 sm:p-5">
                  <div className="text-[11px] font-bold text-white/80">Yayındaki Özellik</div>
                  <div className="hyper-num text-3xl sm:text-4xl mt-1 tabular-nums">
                    {ACTIVE_RECAP_FEATURES.length}
                  </div>
                </div>
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4 sm:p-5">
                  <div className="text-[11px] font-bold text-white/80">Toplam Üye</div>
                  <div className="hyper-num text-3xl sm:text-4xl mt-1 tabular-nums">
                    {loading ? '…' : recap?.members.totalMembers ?? 0}
                  </div>
                </div>
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4 sm:p-5">
                  <div className="text-[11px] font-bold text-white/80">Maarif Oyunu</div>
                  <div className="hyper-num text-3xl sm:text-4xl mt-1 tabular-nums">
                    {TOTAL_MAARIF_GAMES_COUNT}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={nextSlide}
                  className="px-6 py-3 rounded-full bg-white text-slate-900 hover:bg-white/90 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <span>Sonraki Karta Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!user && onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-5 py-3 rounded-full bg-white/18 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Giriş Yap &amp; Kişisel Kartını Aç</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SLIDE 2: COMMUNITY & NEW MEMBERS */}
          {activeMeta.id === 'community' && (
            <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-3">
                <p className="text-xs font-bold uppercase tracking-widest text-white/80">
                  Canlı Üye Sayacı
                </p>
                <div className="hyper-num text-6xl sm:text-7xl lg:text-8xl leading-none tracking-tight tabular-nums wrapped-stat-pop">
                  +{loading ? '…' : recap?.members.newJoinedNonSeed ?? 0}
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  Yeni öğrenci ve öğretmen 2026&apos;da ailemize katıldı.
                </h2>
                <p className="text-xs sm:text-sm font-medium text-white/85 leading-relaxed">
                  Google veya e-posta ile kayıt olan tüm üyeler sunucuyla anlık eşitlenir.
                </p>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 gap-3 wrapped-stat-pop">
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4">
                  <div className="text-[11px] font-bold text-white/80">Son 7 Gün Yeni</div>
                  <div className="hyper-num text-3xl mt-1 tabular-nums">
                    {recap?.members.newLast7Days ?? 0}
                  </div>
                </div>
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4">
                  <div className="text-[11px] font-bold text-white/80">Son 24 Saat</div>
                  <div className="hyper-num text-3xl mt-1 tabular-nums">
                    {recap?.members.newLast24Hours ?? 0}
                  </div>
                </div>
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4">
                  <div className="text-[11px] font-bold text-white/80">Şu An Çevrimiçi</div>
                  <div className="hyper-num text-3xl mt-1 tabular-nums">
                    {recap?.members.onlineNow ?? 0}
                  </div>
                </div>
                <div className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4">
                  <div className="text-[11px] font-bold text-white/80">Öğrenci / Öğretmen</div>
                  <div className="hyper-num text-2xl sm:text-3xl mt-1 tabular-nums">
                    {recap?.members.byRole.student ?? 0} / {recap?.members.byRole.teacher ?? 0}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 3: PERSONAL STUDY PERSONA */}
          {activeMeta.id === 'persona' && (
            <div className="my-auto space-y-5">
              {recap?.personalStats && persona ? (
                <>
                  <div className="flex items-start sm:items-center gap-4 max-w-3xl">
                    <RobiUserAvatar
                      avatarConfig={recap.personalStats.avatarConfig || user?.avatarConfig}
                      sizeClass="w-16 h-16 shrink-0"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                        {recap.personalStats.displayName}
                        {recap.personalStats.username || user?.username
                          ? ` (@${recap.personalStats.username || user?.username})`
                          : ''}
                        {' '}· {recap.personalStats.grade}
                      </p>
                      <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight wrapped-stat-pop">
                        2026 Karakterin: {persona.title}
                      </h2>
                      <p className="text-sm sm:text-base font-medium text-white/90">
                        {persona.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 wrapped-stat-pop">
                    {[
                      { label: 'Aktif Seri', value: `${recap.personalStats.currentStreak} gün` },
                      { label: 'En Uzun Seri', value: `${recap.personalStats.longestStreak} gün` },
                      { label: 'Çözülen Soru', value: recap.personalStats.questionsLogged },
                      { label: 'Oynanan Oyun', value: recap.personalStats.gamesPlayedCount },
                      { label: 'Tamamlanan Test', value: recap.personalStats.testsCompletedCount },
                      { label: 'Pomodoro', value: recap.personalStats.pomodoroCount },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-3.5"
                      >
                        <div className="text-[11px] font-bold text-white/80">{item.label}</div>
                        <div className="hyper-num text-2xl mt-1 tabular-nums">{item.value}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="max-w-2xl space-y-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                    Kişisel 2026 Wrapped Kartın
                  </p>
                  <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight">
                    Çalışma karakterini ve rekorlarını görmek için giriş yap!
                  </h2>
                  <p className="text-sm sm:text-base font-medium text-white/90">
                    Günlük serin, çözdüğün sorular, Pomodoro oturumların ve Maarif oyun skorların bu kartta canlanır.
                  </p>
                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="px-6 py-3 rounded-full bg-white text-slate-900 hover:bg-white/90 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Hemen Giriş Yap</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SLIDE 4: 2026 MONTHLY WAVE */}
          {activeMeta.id === 'wave' && (
            <div className="my-auto space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                    2026 Aylık Üye Dalgası
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                    Zirve Ayı: {peakMonth.month} ({peakMonth.count} yeni üye)
                  </h2>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-bold tabular-nums">
                  2026 Katılım: {recap?.members.newMembers2026 ?? 0} üye
                </span>
              </div>

              <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-40 rounded-3xl bg-white/15 backdrop-blur-xl border border-white/25 p-4 wrapped-stat-pop">
                {(recap?.members.monthlyJoins2026 || []).map((m) => {
                  const pct = m.count > 0 ? Math.max(18, Math.round((m.count / maxMonthlyJoin) * 100)) : 8;
                  const isPeak = m.month === peakMonth.month && m.count > 0;
                  return (
                    <div key={m.month} className="flex flex-col items-center justify-end h-full gap-1">
                      <span className="text-[10px] font-bold text-white/90 tabular-nums">
                        {m.count > 0 ? m.count : ''}
                      </span>
                      <div
                        className={`w-full rounded-t-xl transition-all ${
                          isPeak
                            ? 'bg-amber-300 shadow-[0_0_20px_rgba(252,211,77,0.6)]'
                            : m.count > 0
                            ? 'bg-white'
                            : 'bg-white/20'
                        }`}
                        style={{ height: `${pct}%` }}
                        title={`${m.month} 2026: ${m.count} üye`}
                      />
                      <span className="text-[10px] font-bold text-white/85">{m.month}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(recap?.members.byGrade || []).map((g) => (
                  <div key={g.grade} className="rounded-2xl bg-white/16 backdrop-blur-md border border-white/25 px-3 py-2.5">
                    <div className="text-[11px] font-bold text-white/80 truncate">
                      {g.grade.replace(' (LGS)', '')}
                    </div>
                    <div className="hyper-num text-xl mt-0.5 tabular-nums">{g.count}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 5: PLATFORM ACTIVITY TOTALS */}
          {activeMeta.id === 'effort' && (
            <div className="my-auto space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                  Sunucudaki Gerçek Çalışma Eforu
                </p>
                <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  Tüm yıl boyunca üretilen toplam çalışma
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 wrapped-stat-pop">
                {[
                  { label: 'Kaydedilen Soru', value: recap?.platformActivity.totalQuestionsLogged ?? 0 },
                  { label: 'Oynanan Oyun', value: recap?.platformActivity.totalGamesPlayed ?? 0 },
                  { label: 'Çözülen Test', value: recap?.platformActivity.totalTestsCompleted ?? 0 },
                  { label: 'Tamamlanan Pomodoro', value: recap?.platformActivity.totalPomodoroCompleted ?? 0 },
                  { label: 'Ders Programı', value: recap?.platformActivity.schedulesCount ?? 0 },
                  { label: 'Deneme Raporu', value: recap?.platformActivity.trialReportsCount ?? 0 },
                  {
                    label: 'Kaynak & Föy',
                    value:
                      (recap?.platformActivity.adminFilesCount ?? 0) +
                      (recap?.platformActivity.teacherResourcesCount ?? 0),
                  },
                  { label: 'Rekor Seri (Gün)', value: recap?.platformActivity.maxStreakDays ?? 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-3xl bg-white/18 backdrop-blur-xl border border-white/30 p-4"
                  >
                    <div className="text-[11px] font-bold text-white/80 truncate">{stat.label}</div>
                    <div className="hyper-num text-2xl sm:text-3xl mt-1 tabular-nums">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 6: 26 ACTIVE FEATURES SPOTLIGHT */}
          {activeMeta.id === 'features' && (
            <div className="my-auto space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                    Hepsi Aktif, Hepsi Tek Çatıda
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                    2026&apos;da Yayında Kalan {ACTIVE_RECAP_FEATURES.length} Özellik
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-4 py-2 rounded-full bg-white text-slate-900 hover:bg-white/90 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <span>Tam Listeye İn</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 wrapped-stat-pop">
                {[
                  {
                    id: 'study' as const,
                    title: 'Plan & Çalışma',
                    count: categoryCounts.study,
                    desc: 'Program Kur, Pomodoro, Ortak Oda & Not Defterim',
                    icon: Rocket,
                  },
                  {
                    id: 'exams' as const,
                    title: 'Sınav & AI',
                    count: categoryCounts.exams,
                    desc: 'Deneme Raporu, Soru Çözücü, Optik AI & Yazılı',
                    icon: ScanLine,
                  },
                  {
                    id: 'maarif' as const,
                    title: 'Maarif & Oyun',
                    count: categoryCounts.maarif,
                    desc: `${TOTAL_MAARIF_GAMES_COUNT} Oyun, Kaynaktan Ders, Düello & Robi`,
                    icon: Gamepad2,
                  },
                  {
                    id: 'community' as const,
                    title: 'Topluluk & Tasarım',
                    count: categoryCounts.community,
                    desc: 'Ligler, Seri, Öğretmen Merkezi & Soft Glass',
                    icon: Crown,
                  },
                ].map((cluster) => {
                  const Icon = cluster.icon;
                  return (
                    <button
                      key={cluster.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cluster.id);
                        catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="rounded-3xl bg-white/18 hover:bg-white/25 backdrop-blur-xl border border-white/30 p-4 text-left space-y-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-5 h-5 text-white" />
                        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-white/20 tabular-nums">
                          {cluster.count} özellik
                        </span>
                      </div>
                      <div className="text-sm font-extrabold">{cluster.title}</div>
                      <p className="text-[11px] font-medium text-white/85 leading-relaxed">
                        {cluster.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SLIDE 7: SHAREABLE WRAPPED POSTER */}
          {activeMeta.id === 'poster' && (
            <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-extrabold">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>okulGO 2026 Wrapped Özet Posterin</span>
                </span>
                <div className="flex items-center gap-3">
                  {recap?.personalStats && (
                    <RobiUserAvatar
                      avatarConfig={recap.personalStats.avatarConfig || user?.avatarConfig}
                      sizeClass="w-14 h-14 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
                      {recap?.personalStats && persona
                        ? `${recap.personalStats.displayName}: ${persona.title}`
                        : 'okulGO 2026: Hep Birlikte Daha Güçlü'}
                    </h2>
                    {(recap?.personalStats?.username || user?.username) && (
                      <span className="text-xs font-bold text-emerald-200 block mt-0.5">
                        @{recap?.personalStats?.username || user?.username}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-medium text-white/85 max-w-xl leading-relaxed">
                  {ACTIVE_RECAP_FEATURES.length} aktif modül, {recap?.members.totalMembers ?? 0} kayıtlı üye ve {TOTAL_MAARIF_GAMES_COUNT} Maarif oyunuyla dolu bir yılı tamamladık.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="px-5 py-2.5 rounded-full bg-white text-slate-900 hover:bg-white/90 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    {copiedSummary ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedSummary ? 'Özeti Kopyalandı!' : 'Özetimi Kopyala'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(0)}
                    className="px-4 py-2.5 rounded-full bg-white/18 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Başa Sar</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-3xl bg-white/14 backdrop-blur-xl border border-white/25 p-5 space-y-3 wrapped-stat-pop">
                <div className="flex items-center justify-between text-xs font-bold text-white/80">
                  <span>2026 Zirve Özeti</span>
                  <span>Maarif 2026</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/15 p-3">
                    <div className="text-[10.5px] font-bold text-white/75">Yeni Üye</div>
                    <div className="hyper-num text-2xl tabular-nums">+{recap?.members.newJoinedNonSeed ?? 0}</div>
                  </div>
                  <div className="rounded-2xl bg-white/15 p-3">
                    <div className="text-[10.5px] font-bold text-white/75">Çözülen Soru</div>
                    <div className="hyper-num text-2xl tabular-nums">{recap?.platformActivity.totalQuestionsLogged ?? 0}</div>
                  </div>
                  <div className="rounded-2xl bg-white/15 p-3">
                    <div className="text-[10.5px] font-bold text-white/75">Oynanan Oyun</div>
                    <div className="hyper-num text-2xl tabular-nums">{recap?.platformActivity.totalGamesPlayed ?? 0}</div>
                  </div>
                  <div className="rounded-2xl bg-white/15 p-3">
                    <div className="text-[10.5px] font-bold text-white/75">Özellik Sayısı</div>
                    <div className="hyper-num text-2xl tabular-nums">{ACTIVE_RECAP_FEATURES.length}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Story Stage Footer Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/20">
            <div className="flex flex-wrap items-center gap-1.5">
              {STORY_SLIDES.map((slide, idx) => {
                const active = idx === currentSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                    }`}
                  >
                    {idx + 1}. {slide.shortTitle}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Önceki kart"
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Sonraki kart"
                className="px-4 h-9 rounded-full bg-white text-slate-900 hover:bg-white/90 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span>İleri</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Members Counter & Recent Members Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 soft-glass-card rounded-[28px] border p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Üye &amp; Sınıf Dağılımı
              </h2>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Anlık sunucu verisi · {recap?.members.onlineNow ?? 0} kişi çevrimiçi
              </p>
            </div>
            <GraduationCap className="w-5 h-5 text-[#0D84FF] shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl soft-glass-sub border p-3">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Öğrenci</div>
              <div className="hyper-num text-2xl text-slate-900 dark:text-white tabular-nums">
                {recap?.members.byRole.student ?? 0}
              </div>
            </div>
            <div className="rounded-2xl soft-glass-sub border p-3">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Öğretmen</div>
              <div className="hyper-num text-2xl text-emerald-600 dark:text-emerald-400 tabular-nums">
                {recap?.members.byRole.teacher ?? 0}
              </div>
            </div>
            <div className="rounded-2xl soft-glass-sub border p-3">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Pro / Plus</div>
              <div className="hyper-num text-2xl text-[#0D84FF] dark:text-sky-300 tabular-nums">
                {(recap?.members.byTier.pro ?? 0) + (recap?.members.byTier.plus ?? 0)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(recap?.members.byGrade || []).map((g) => (
              <div key={g.grade} className="rounded-2xl soft-glass-sub border px-3 py-2">
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">
                  {g.grade.replace(' (LGS)', '')}
                </div>
                <div className="hyper-num text-lg text-slate-900 dark:text-white tabular-nums">
                  {g.count}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 soft-glass-card rounded-[28px] border p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Son Katılan Üyeler
                </h2>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Gizlilik için soyadlar kısaltılarak listelenir.
                </p>
              </div>
              <span className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-300 tabular-nums">
                {recap?.members.totalMembers ?? 0} kayıt
              </span>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {(recap?.members.recentMembers || []).map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-2xl soft-glass-sub border px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <RobiUserAvatar avatarConfig={m.avatarConfig} sizeClass="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        <span className="text-slate-400 text-[11px] tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="truncate">{m.displayName}</span>
                        {m.username && (
                          <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 shrink-0">
                            @{m.username}
                          </span>
                        )}
                        {m.isNewLast7Days && (
                          <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            Yeni
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                        {ROLE_LABELS[m.role]} · {m.grade} · {TIER_LABELS[m.tier]}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatJoinDate(m.joinedAt)}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {m.isOnline ? 'Çevrimiçi' : m.authProvider === 'google' ? 'Google' : 'Kayıt'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {(recap?.members.newJoinedNonSeed ?? 0) === 0 && (
            <div className="rounded-2xl bg-sky-50 dark:bg-[#172B47] border px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Yeni öğrenciler veya öğretmenler kayıt oldukça bu sayaç ve liste anlık olarak güncellenir.
            </div>
          )}
        </div>
      </section>

      {/* Full Catalog of All 26 Active Features */}
      <section ref={catalogRef} className="rounded-[32px] soft-glass-card border p-5 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Sitede Aktif Kalan Tüm Özellikler ({ACTIVE_RECAP_FEATURES.length} Özellik)
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              İstediğin modüle tıklayıp doğrudan açabilirsin.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={featureQuery}
              onChange={(e) => setFeatureQuery(e.target.value)}
              placeholder="Özellik ara..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-full text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 border"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all' as const, label: `Tümü (${categoryCounts.all})` },
            { id: 'study' as const, label: `Plan & Çalışma (${categoryCounts.study})` },
            { id: 'exams' as const, label: `Sınav & AI (${categoryCounts.exams})` },
            { id: 'maarif' as const, label: `Maarif & Oyun (${categoryCounts.maarif})` },
            { id: 'community' as const, label: `Topluluk & Tasarım (${categoryCounts.community})` },
          ].map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Feature Cards Grid */}
        {filteredFeatures.length === 0 ? (
          <div className="rounded-3xl soft-glass-sub border p-8 text-center text-sm font-bold text-slate-600 dark:text-slate-300">
            Aramana uygun özellik bulunamadı.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.id}
                  className="rounded-3xl soft-glass-sub border p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${feat.accentClass}`}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {feat.number} · {feat.categoryLabel}
                          </div>
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                            {feat.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                      {feat.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#26354E]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Yayında</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleOpenFeature(feat)}
                      className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>Aç</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
