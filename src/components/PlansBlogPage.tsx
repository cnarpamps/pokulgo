import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Crown,
  FileText,
  Gamepad2,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { User } from '../types';
import { AppTab } from './HomePage';

interface PlansBlogPageProps {
  user: User | null;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onOpenSubscription: () => void;
}

interface FaqItem {
  question: string;
  answer: string;
}

const PLAN_FAQS: FaqItem[] = [
  {
    question: 'okulGO Plus gerçekten ücretsiz ve sonsuz mu?',
    answer:
      'Evet. okulGO Plus için herhangi bir ücret veya kart bilgisi gerekmez. Hesap oluşturup okulGO YouTube kanalına abone olduktan ve doğrulama yaptıktan sonra hesabınız kalıcı olarak okulGO Plus statüsüne geçer.',
  },
  {
    question: 'YouTube aboneliğimi ve yorumumu nasıl doğrularım?',
    answer:
      'Sağ üstteki profil menüsünden veya bu sayfadaki "Üyelik Durumunu Aç" butonundan Plus & Pro penceresini açın. Önce "Abone Ol" ile kanala gidip abone olun ve videolara yorum bırakın, ardından "Abone Oldum Doğrula" butonuna tıklayın. okulGO Plus üyeliğiniz anında aktif olur.',
  },
  {
    question: 'Ligler sıralaması ile 1 aylık okulGO Pro nasıl kazanılır?',
    answer:
      'Tamamladığınız her Pomodoro (+30 puan), çözdüğünüz her konu testi (+25 puan) ve oynadığınız her Maarif oyunu (+20 puan) Ligler puanınıza işlenir. Bronzdan Obsidyen Ligi’ne yükselir, genel sıralamada 1. olduğunuzda 1 Aylık okulGO Pro ödülünün sahibi olursunuz.',
  },
  {
    question: 'okulGO Pro ile gelen Dosya Yükleme özelliği ne işe yarar?',
    answer:
      'okulGO Pro kullanıcıları Dosyalar bölümünden PDF çalışma föyleri, deneme sınavları, MEB müfredat notları ve haftalık okul ders programlarını platforma yükleyebilir; ayrıca bu dosyaları tek tıkla Çalışma Programı Oluşturucu içine aktarabilir.',
  },
  {
    question: 'Super okulGO ile Pro erişimi nasıl açılır?',
    answer:
      'Sağ üstteki Super okulGO butonundan veya Dosyalar sayfasından Super okulGO kodunu doğrulayan hesaplar doğrudan kalıcı okulGO Pro ve Super okulGO yönetim yetkisine sahip olur.',
  },
];

const COMPARISON_ROWS: Array<{
  feature: string;
  standard: string;
  plus: string;
  pro: string;
}> = [
  {
    feature: 'Ücretlendirme',
    standard: 'Ücretsiz',
    plus: 'Ücretsiz (Sonsuz)',
    pro: '1. Sıra Ödülü (1 Ay) / Super okulGO',
  },
  {
    feature: 'Haftalık Maarif Programı Oluşturma',
    standard: 'Var',
    plus: 'Sınırsız',
    pro: 'Sınırsız',
  },
  {
    feature: 'Maarif Müfredat Rehberi (5–8. Sınıf)',
    standard: 'Var',
    plus: 'Var',
    pro: 'Var',
  },
  {
    feature: 'Maarif Oyunları & Konu Testleri',
    standard: 'Sınırlı Başlangıç',
    plus: 'Tüm Oyun & Testler Açık',
    pro: 'Tüm Oyun & Testler Açık',
  },
  {
    feature: 'Hata Kutusu & Kişisel Not Defteri',
    standard: 'Temel Erişim',
    plus: 'Tam Erişim',
    pro: 'Tam Erişim',
  },
  {
    feature: 'Robi Yapay Zekâ Çalışma Desteği',
    standard: 'Temel',
    plus: 'Öncelikli Tam Destek',
    pro: 'Öncelikli Tam Destek',
  },
  {
    feature: 'Ligler Puanı Toplama (Bronz → Obsidyen)',
    standard: 'Var',
    plus: 'Var',
    pro: 'Var + Şampiyon Rozeti',
  },
  {
    feature: 'PDF & Çalışma Föyü İndirme',
    standard: 'Var',
    plus: 'Var',
    pro: 'Var',
  },
  {
    feature: 'Pro Dosya Yükleme (PDF, Föy, Deneme)',
    standard: 'Kapalı',
    plus: 'Kapalı',
    pro: 'Açık (Tam Yetki)',
  },
];

export const PlansBlogPage: React.FC<PlansBlogPageProps> = ({
  user,
  onNavigate,
  onOpenAuth,
  onOpenSubscription,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const firstCycleDoneRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [firstCycleCompleted, setFirstCycleCompleted] = useState(false);
  const [cycleNumber, setCycleNumber] = useState(1);
  const [soundBlockedByBrowser, setSoundBlockedByBrowser] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const isPro = user?.role === 'admin' || user?.subscriptionTier === 'pro';
  const isPlus = user?.subscriptionTier === 'plus' || isPro;
  const gamesCount = user?.gamesPlayedCount || 0;
  const testsCount = user?.testsCompletedCount || 0;
  const pomodoroCount = user?.pomodoroCount || 0;
  const ytSubbed = Boolean(user?.youtubeSubscribed);
  const leaderboardScore = pomodoroCount * 30 + testsCount * 25 + gamesCount * 20;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    firstCycleDoneRef.current = false;
    setFirstCycleCompleted(false);
    setCycleNumber(1);

    const startPlayback = async () => {
      try {
        vid.muted = false;
        setIsMuted(false);
        await vid.play();
        setIsPlaying(true);
        setSoundBlockedByBrowser(false);
      } catch {
        // Browser blocked unmuted autoplay on initial load; start muted so video still loops cleanly
        vid.muted = true;
        setIsMuted(true);
        setSoundBlockedByBrowser(true);
        try {
          await vid.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    };

    startPlayback();

    return () => {
      vid.pause();
    };
  }, []);

  const handleVideoEnded = () => {
    const vid = videoRef.current;
    if (!vid) return;

    // Only after the very first complete playthrough, mute ONLY this video element
    if (!firstCycleDoneRef.current) {
      firstCycleDoneRef.current = true;
      vid.muted = true;
      setIsMuted(true);
      setFirstCycleCompleted(true);
      setSoundBlockedByBrowser(false);
    }

    setCycleNumber((prev) => prev + 1);
    vid.currentTime = 0;
    vid.play().catch(() => {
      setIsPlaying(false);
    });
  };

  const handleTogglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      try {
        await vid.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setSoundBlockedByBrowser(false);
    }
  };

  const handleRestartWithSound = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    firstCycleDoneRef.current = false;
    setFirstCycleCompleted(false);
    setCycleNumber(1);
    vid.currentTime = 0;
    vid.muted = false;
    setIsMuted(false);
    setSoundBlockedByBrowser(false);
    try {
      await vid.play();
      setIsPlaying(true);
    } catch {
      vid.muted = true;
      setIsMuted(true);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-7 sm:space-y-10">
      {/* Editorial Blog Masthead */}
      <header className="soft-glass-card rounded-[30px] p-6 sm:p-8 space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-bold tracking-wider uppercase text-[#0D84FF] dark:text-sky-400">
          <span>okulGO Blog &amp; Rehber</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-slate-500 dark:text-slate-400">Üyelik Sistemleri</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-slate-500 dark:text-slate-400">Okuma Süresi: 3 dk</span>
        </div>

        <h1 className="hyper-title text-2xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
          Pro ve Plus Planları
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium max-w-3xl leading-relaxed">
          okulGO&apos;nun ücretsiz eğitim ekosistemi nasıl çalışır? Sonsuz{' '}
          <strong className="text-slate-900 dark:text-white">okulGO Plus</strong> erişimini dakikalar içinde açmanın adımları, Ligler şampiyonluğu ile{' '}
          <strong className="text-slate-900 dark:text-white">1 aylık okulGO Pro</strong> kazanma kuralları ve Pro dosya yükleme ayrıcalıklarının tamamı bu rehberde.
        </p>
      </header>

      {/* Exclusive Video Showcase */}
      <section aria-label="Pro ve Plus Tanıtım Videosu" className="space-y-3">
        <div className="soft-glass-card rounded-[30px] overflow-hidden">
          <div className="relative aspect-video w-full bg-slate-900 dark:bg-[#090F1C]">
            <video
              ref={videoRef}
              src="/assets/aistudio/okulgo-pro-plus-yatay-30sn_9114a6b9.mp4"
              autoPlay
              playsInline
              preload="metadata"
              onEnded={handleVideoEnded}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="w-full h-full object-cover"
            />

            {soundBlockedByBrowser && isMuted && !firstCycleCompleted && (
              <button
                type="button"
                onClick={() => {
                  const vid = videoRef.current;
                  if (vid) {
                    vid.muted = false;
                    setIsMuted(false);
                    setSoundBlockedByBrowser(false);
                    if (vid.paused) vid.play().catch(() => {});
                  }
                }}
                className="absolute top-4 right-4 px-4 py-2 rounded-full bg-white dark:bg-[#151F32] hover:bg-slate-100 dark:hover:bg-[#1D2A42] text-slate-900 dark:text-white border border-slate-200 dark:border-[#26354E] shadow-md text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Volume2 className="w-4 h-4 text-[#0D84FF]" />
                <span>Sesi Aç (1. Döngü)</span>
              </button>
            )}
          </div>

          {/* Minimal Clean Video Control Strip */}
          <div className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-[#111827] border-t border-slate-200 dark:border-[#26354E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border font-bold ${
                  isMuted
                    ? 'soft-glass-sub text-slate-600 dark:text-slate-300'
                    : 'bg-sky-100 dark:bg-[#1D2A42] border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300'
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>
                  {firstCycleCompleted
                    ? `Sürekli Döngü (${cycleNumber}. Tur) · Sessiz`
                    : isMuted
                    ? '1. Döngü · Sessiz Başlatıldı'
                    : '1. Döngü · Sesli Oynatılıyor'}
                </span>
              </span>
              <span className="hidden sm:inline text-slate-600 dark:text-slate-300 font-medium">
                İlk döngü tamamlandıktan sonra bu videonun sesi otomatik kısılır.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-3.5 py-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Duraklat' : 'Oynat'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="px-3.5 py-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {isMuted ? <Volume2 className="w-3.5 h-3.5 text-[#0D84FF]" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{isMuted ? 'Sesi Aç' : 'Sesi Kıs'}</span>
              </button>

              {firstCycleCompleted && (
                <button
                  type="button"
                  onClick={handleRestartWithSound}
                  className="px-3.5 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] hover:bg-[#0D84FF] hover:text-white border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Sesli Baştan İzle</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live Account Membership Status Strip */}
      <section aria-label="Anlık Üyelik Durumu">
        {user ? (
          <div className="soft-glass-card rounded-[28px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Aktif Hesabın:
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {user.name} ({user.grade})
                </span>
                {isPro ? (
                  <span className="px-3 py-0.5 rounded-full bg-[#0D84FF] text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    okulGO Pro
                  </span>
                ) : isPlus ? (
                  <span className="px-3 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                    okulGO Plus (Sonsuz)
                  </span>
                ) : (
                  <span className="px-3 py-0.5 rounded-full soft-glass-sub text-slate-600 dark:text-slate-300 text-xs font-bold">
                    Standart Üye
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium tabular-nums">
                YouTube Doğrulama:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {ytSubbed ? 'Tamamlandı' : 'Bekliyor'}
                </strong>
                {' · '}Lig Puanın:{' '}
                <strong className="text-[#0D84FF] dark:text-sky-400">{leaderboardScore} Puan</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenSubscription}
                className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Üyelik Durumunu Aç</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="px-4 py-2.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>Ligler</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="soft-glass-card rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 block">
                Henüz Giriş Yapmadın
              </span>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                Kayıt olup YouTube kanalımıza abone olarak sonsuz okulGO Plus&apos;ı ücretsiz aktif edebilirsin.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>okulGO Plus&apos;lı Ol!</span>
            </button>
          </div>
        )}
      </section>

      {/* Section 01: 3-Tier Plan Cards */}
      <section aria-label="Plan Seçenekleri" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400 block">
              01 / Planlara Genel Bakış
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-1">
              Hangi Plan Sana Ne Sunar?
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tüm planlar çalışma emeğiyle ücretsiz açılır
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Standart */}
          <article className="soft-glass-card rounded-[30px] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl soft-glass-sub text-slate-600 dark:text-slate-300 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Başlangıç Paketi
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Standart</h3>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  Ücretsiz
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-2 leading-relaxed">
                  Kayıt olan veya platformu keşfeden tüm ortaokul öğrencileri için temel çalışma araçları.
                </p>
              </div>

              <ul className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#26354E] text-xs font-medium text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>Haftalık Maarif ders programı oluşturucu</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>5, 6, 7 ve 8. Sınıf Maarif müfredat rehberi</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>25 dk Odak + 5 dk Mola Pomodoro sayacı</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>Örnek ders programı şablonları ve PDF çıktısı</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('creator')}
              className="w-full py-3 px-4 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-900 dark:text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Program Oluşturmaya Başla</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>

          {/* Card 2: okulGO Plus */}
          <article className="soft-glass-card rounded-[30px] border-indigo-400 dark:border-indigo-500 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-[#1E1F3A] border border-indigo-200 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold shadow-sm">
                  Sonsuz Erişim
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">okulGO Plus</h3>
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                  Ücretsiz · Kalıcı
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-2 leading-relaxed">
                  Kayıt ol ve YouTube kanalımıza abone olup yorum yap; sonsuz okulGO Plus&apos;ı hemen aç.
                </p>
              </div>

              <ul className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#26354E] text-xs font-medium text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>Standart plandaki tüm özellikler sınırsız</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>Sınıfına özel tüm Maarif oyunları &amp; konu testleri</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>Yanlışlarını tekrar etmeni sağlayan Hata Kutusu</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>Not Defteri &amp; Robi Yapay Zekâ tam desteği</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={user ? onOpenSubscription : onOpenAuth}
              className="w-full py-3 px-4 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-sm text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isPlus ? 'Plus Üyeliğin Aktif' : "okulGO Plus'lı Ol!"}</span>
            </button>
          </article>

          {/* Card 3: okulGO Pro */}
          <article className="soft-glass-card rounded-[30px] border-[#0D84FF] dark:border-sky-500 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 flex items-center justify-center">
                  <Crown className="w-5 h-5" />
                </div>
                <span className="px-3 py-1 rounded-full bg-[#0D84FF] text-white text-[11px] font-bold shadow-sm">
                  Şampiyonluk &amp; Super okulGO
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">okulGO Pro</h3>
                <div className="text-2xl font-bold text-[#0D84FF] dark:text-sky-400 mt-1">
                  Ligler 1.&apos;si (1 Ay)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-2 leading-relaxed">
                  Ligler genel sıralamasında 1. olan öğrenciye 1 ay hediye edilir; Super okulGO yetkilileri kalıcı Pro ayrıcalığına sahiptir.
                </p>
              </div>

              <ul className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#26354E] text-xs font-medium text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>okulGO Plus&apos;taki tüm ayrıcalıklar dahil</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Upload className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>
                    <strong>Dosya Yükleme:</strong> PDF, föy, deneme &amp; ders programı yükle
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>Yüklenen dosyaları tek tıkla Programa aktar</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
                  <span>Liglerde özel Pro rozeti</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="w-full py-3 px-4 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Ligler Yarışına Katıl</span>
            </button>
          </article>
        </div>
      </section>

      {/* Section 02: Editorial Blog Story - How to Get okulGO Plus */}
      <section aria-label="Adım Adım okulGO Plus Rehberi" className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 soft-glass-card rounded-[30px] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-slate-200 dark:border-[#26354E] pb-5">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              02 / Adım Adım Blog Rehberi
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              2 Adımda Sonsuz okulGO Plus Nasıl Kazanılır?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              okulGO Plus üyeliğini açmak için hiçbir ödeme veya oyun şartı yoktur. Yalnızca topluluğumuza katılman ve aboneliğini doğrulaman yeterlidir:
            </p>
          </div>

          <div className="space-y-5">
            {/* Step 1 */}
            <div className="p-5 rounded-3xl soft-glass-sub space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                    1
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    YouTube Kanalına Abone Ol &amp; Yorum Yap
                  </h3>
                </div>
                {ytSubbed && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    Doğrulandı
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                Resmî <strong className="text-slate-900 dark:text-white">okulGO YouTube</strong> kanalımıza abone ol ve güncel videolarımızdan birine görüşünü veya sınıfını belirten kısa bir yorum bırak.
              </p>
              <a
                href="https://www.youtube.com/channel/@okulgo"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Youtube className="w-3.5 h-3.5" />
                <span>okulGO YouTube Kanalını Aç</span>
              </a>
            </div>

            {/* Step 2 */}
            <div className="p-5 rounded-3xl soft-glass-sub space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                    2
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    okulGO&apos;ya Üye Ol &amp; Üyelik Durumundan Doğrula
                  </h3>
                </div>
                {user && ytSubbed && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    Tamamlandı
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                &ldquo;okulGO Plus&apos;lı Ol!&rdquo; butonundan sınıfını (5, 6, 7 veya 8. Sınıf LGS) seçerek hesabını oluştur. Ardından Üyelik Durumu penceresindeki &ldquo;Abone Oldum Doğrula&rdquo; butonuna basarak sonsuz okulGO Plus&apos;ını anında aktif et.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {!user && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Hemen Kayıt Ol</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={user ? onOpenSubscription : onOpenAuth}
                  className="px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Üyelik Penceresinden Doğrula</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Margin Editorial Sidebar */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-[84px]">
          <div className="soft-glass-card rounded-[28px] p-6 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400 block">
              Hızlı Kontrol Listesi
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Plus Kazandın mı?
            </h3>
            <ul className="space-y-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              <li className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-[#26354E]">
                <span>1. okulGO Hesabı</span>
                <span className={`font-bold ${user ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {user ? 'Tamam' : 'Bekliyor'}
                </span>
              </li>
              <li className="flex items-center justify-between py-2">
                <span>2. YouTube Aboneliği</span>
                <span className={`font-bold ${ytSubbed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {ytSubbed ? 'Tamam' : 'Bekliyor'}
                </span>
              </li>
            </ul>

            <button
              type="button"
              onClick={user ? onOpenSubscription : onOpenAuth}
              className="w-full py-2.5 px-4 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {user ? 'Durumumu Kontrol Et' : 'Hemen Başla'}
            </button>
          </div>

          <div className="soft-glass-card rounded-[28px] p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Editör İpucu</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              Pomodoro sayacı tek oturumda <strong>+30 puan</strong> kazandırır. Günde sadece 2 Pomodoro ve 1 konu testi çözerek Bronzdan Obsidyen Ligi&apos;ne hızla yükselebilirsin.
            </p>
          </div>
        </aside>
      </section>

      {/* Section 03: okulGO Pro & Ligler Champion Guide */}
      <section aria-label="okulGO Pro ve Ligler Yarışı" className="soft-glass-card rounded-[30px] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#26354E] pb-5">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400 block">
              03 / Şampiyonluk &amp; Super okulGO Ayrıcalığı
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Liglerde 1. Ol, 1 Aylık okulGO Pro Kazan!
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-500 shadow-sm text-slate-900 text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Trophy className="w-4 h-4" />
            <span>Ligleri Canlı Gör</span>
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-4xl">
          okulGO Ligler sistemi (Bronz, Altın, Elmas ve Obsidyen), düzenli çalışan öğrencileri ödüllendirmek için tasarlandı. En çok Pomodoro tamamlayan, en çok oyun oynayıp test çözen öğrenci zirveye çıkarak{' '}
          <strong className="text-slate-900 dark:text-white">1 Aylık okulGO Pro</strong> ödülünü alır. Tüm aktivitelerin puan katkısı şöyledir:
        </p>

        {/* Scoring Breakdown Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl soft-glass-sub flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Pomodoro Tamamla
                </span>
                <span className="text-sm font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                  +30 Puan
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pomodoro')}
              className="px-3.5 py-1.5 rounded-full soft-glass-sub text-xs font-bold text-[#0D84FF] dark:text-sky-400 hover:bg-[#0D84FF] hover:text-white hover:border-[#0D84FF] transition-colors cursor-pointer"
            >
              Aç
            </button>
          </div>

          <div className="p-5 rounded-3xl soft-glass-sub flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Konu Testi Çöz
                </span>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  +25 Puan
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="px-3.5 py-1.5 rounded-full soft-glass-sub text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-colors cursor-pointer"
            >
              Çöz
            </button>
          </div>

          <div className="p-5 rounded-3xl soft-glass-sub flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Maarif Oyunu Oyna
                </span>
                <span className="text-sm font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  +20 Puan
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="px-3.5 py-1.5 rounded-full soft-glass-sub text-xs font-bold text-orange-600 dark:text-orange-400 hover:bg-orange-500 hover:text-white hover:border-orange-500 transition-colors cursor-pointer"
            >
              Oyna
            </button>
          </div>
        </div>

        {/* Pro File Upload & Super okulGO Callout */}
        <div className="rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0D84FF] dark:text-sky-400">
              <FileText className="w-4 h-4" />
              <span>okulGO Pro · Dosya Yükleme &amp; Super okulGO Yetkisi</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
              okulGO Pro statüsüne sahip şampiyonlar ve sağ üstteki Super okulGO butonundan doğrulanan Super okulGO üyeleri; Dosyalar merkezinden çalışma föyleri, deneme sınavları ve PDF ders programları yükleyebilir.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Dosyalar Merkezine Git</span>
          </button>
        </div>
      </section>

      {/* Section 04: Detailed Feature Comparison Table */}
      <section aria-label="Detaylı Plan Karşılaştırma Tablosu" className="soft-glass-card rounded-[30px] p-4 sm:p-8 space-y-4 sm:space-y-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400 block">
            04 / Özellik Matrisi
          </span>
          <h2 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-1">
            Plan Karşılaştırma Tablosu
          </h2>
        </div>

        <div className="overflow-x-auto rounded-3xl soft-glass-sub">
          <table className="w-full min-w-[520px] text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#111827] border-b border-slate-200 dark:border-[#26354E]">
                <th className="py-3 px-3 sm:py-3.5 sm:px-4 font-bold text-slate-900 dark:text-white">Özellik</th>
                <th className="py-3 px-3 sm:py-3.5 sm:px-4 font-bold text-slate-500 dark:text-slate-400">Standart</th>
                <th className="py-3 px-3 sm:py-3.5 sm:px-4 font-bold text-indigo-600 dark:text-indigo-400">okulGO Plus</th>
                <th className="py-3 px-3 sm:py-3.5 sm:px-4 font-bold text-[#0D84FF] dark:text-sky-400">okulGO Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#26354E]">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="hover:bg-slate-100 dark:hover:bg-[#26354E] transition-colors"
                >
                  <td className="py-3 px-3 sm:py-3.5 sm:px-4 font-bold text-slate-900 dark:text-white">
                    {row.feature}
                  </td>
                  <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-slate-600 dark:text-slate-400 font-medium">
                    {row.standard}
                  </td>
                  <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-indigo-600 dark:text-indigo-400 font-bold">
                    {row.plus}
                  </td>
                  <td className="py-3 px-3 sm:py-3.5 sm:px-4 text-[#0D84FF] dark:text-sky-400 font-bold">
                    {row.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 05: Frequently Asked Questions */}
      <section aria-label="Sıkça Sorulan Sorular" className="soft-glass-card rounded-[30px] p-4 sm:p-8 space-y-4 sm:space-y-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#0D84FF] dark:text-sky-400 block">
            05 / Sıkça Sorulan Sorular
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-1">
            Abonelikler Hakkında Merak Edilenler
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-3xl soft-glass-sub overflow-hidden">
          {PLAN_FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-200 dark:hover:bg-[#26354E] transition-colors cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-[#0D84FF]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
