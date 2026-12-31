import React, { useState, useRef } from 'react';
import {
  FlaskConical,
  KeyRound,
  Bug,
  Mail,
  Copy,
  Check,
  Lock,
  Unlock,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { User } from '../types';
import { BetaBanners, BetaBannerTarget } from './BetaBanners';
import { Beta3DGamesHub } from './Beta3DGamesHub';
import { maskEmail } from '../utils/maskSensitive';

const BETA_ACCESS_CODE = 'betaGO';
const BETA_STORAGE_KEY = 'okulgo_beta_tester_unlocked_v1';
const BETA_REPORTS_KEY = 'okulgo_beta_bug_reports_v1';
const BETA_PREFS_KEY = 'okulgo_beta_feature_prefs_v1';
const DEVELOPER_EMAIL = 'cnarniz@gmail.com';

interface BetaBugReport {
  id: string;
  category: string;
  severity: 'Düşük' | 'Orta' | 'Kritik';
  title: string;
  description: string;
  createdAt: string;
}

interface BetaTesterPanelProps {
  user: User | null;
}

const BETA_FEATURES = [
  {
    id: 'fast_plan',
    title: 'Hızlı Akıllı Program Motoru (Beta)',
    desc: 'Ders programı oluştururken daha hızlı haftalık dağılım önizlemesini etkinleştir.',
  },
  {
    id: 'focus_chime',
    title: 'Odak Bildirim Sesleri (Beta)',
    desc: 'Pomodoro ve çalışma bloklarında yumuşak geçiş bildirimlerini test et.',
  },
  {
    id: 'glass_motion',
    title: 'Akıcı Kart Geçişleri (Beta)',
    desc: 'Kartlar ve sekmeler arası yumuşak ve net geçiş animasyonlarını dene.',
  },
];

export const BetaTesterPanel: React.FC<BetaTesterPanelProps> = ({ user }) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BETA_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedReportId, setCopiedReportId] = useState<string | null>(null);

  const [category, setCategory] = useState('Tasarım & Arayüz');
  const [severity, setSeverity] = useState<'Düşük' | 'Orta' | 'Kritik'>('Orta');
  const [reportTitle, setReportTitle] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportFeedback, setReportFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [reports, setReports] = useState<BetaBugReport[]>(() => {
    try {
      const raw = localStorage.getItem(BETA_REPORTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [enabledFeatures, setEnabledFeatures] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(BETA_PREFS_KEY);
      return raw ? JSON.parse(raw) : { fast_plan: true, focus_chime: false, glass_motion: true };
    } catch {
      return { fast_plan: true, focus_chime: false, glass_motion: true };
    }
  });

  const gamesSectionRef = useRef<HTMLDivElement>(null);
  const codeSectionRef = useRef<HTMLDivElement>(null);
  const reportSectionRef = useRef<HTMLDivElement>(null);
  const featuresSectionRef = useRef<HTMLDivElement>(null);

  const handleJumpToSection = (target: BetaBannerTarget) => {
    const map: Record<BetaBannerTarget, React.RefObject<HTMLDivElement | null>> = {
      games3d: gamesSectionRef,
      code: codeSectionRef,
      report: reportSectionRef,
      features: featuresSectionRef,
    };
    map[target].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeInput.trim() === BETA_ACCESS_CODE) {
      setIsUnlocked(true);
      try {
        localStorage.setItem(BETA_STORAGE_KEY, 'true');
      } catch {
        // ignore storage failure
      }
      setCodeInput('');
      setCodeFeedback({
        type: 'success',
        text: 'Beta kodu doğrulandı! Beta Tester paneli ve hata bildirim araçları açıldı.',
      });
    } else {
      setCodeFeedback({
        type: 'error',
        text: 'Geçersiz beta kodu. Lütfen doğru beta kodunu kontrol edip tekrar deneyin.',
      });
    }
  };

  const handleLockBeta = () => {
    setIsUnlocked(false);
    try {
      localStorage.removeItem(BETA_STORAGE_KEY);
    } catch {
      // ignore storage failure
    }
    setCodeFeedback(null);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleFeature = (id: string) => {
    setEnabledFeatures((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(BETA_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const buildMailtoUrl = (item: {
    category: string;
    severity: string;
    title: string;
    description: string;
  }) => {
    const subject = `[okulGO Beta Hata Bildirimi - ${item.severity}] ${item.title || item.category}`;
    const bodyLines = [
      `Merhaba,`,
      ``,
      `okulGO Beta Tester Hata Bildirimi:`,
      `- Kategori: ${item.category}`,
      `- Önem Derecesi: ${item.severity}`,
      `- Kullanıcı: ${user ? `${user.name} (${maskEmail(user.email)})` : 'Misafir / Giriş Yapılmadı'}`,
      `- Başlık: ${item.title}`,
      ``,
      `Açıklama:`,
      `${item.description}`,
      ``,
      `Tarih: ${new Date().toLocaleString('tr-TR')}`,
    ];
    return `mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      bodyLines.join('\n')
    )}`;
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUnlocked) {
      setReportFeedback({
        type: 'error',
        text: 'Hata bildirimi göndermeden önce lütfen sol taraftan beta kodunu doğrulayın.',
      });
      codeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!reportTitle.trim() || !reportDescription.trim()) {
      setReportFeedback({
        type: 'error',
        text: 'Lütfen hata başlığı ve kısa bir açıklama yazın.',
      });
      return;
    }

    const newReport: BetaBugReport = {
      id: `${Date.now()}`,
      category,
      severity,
      title: reportTitle.trim(),
      description: reportDescription.trim(),
      createdAt: new Date().toLocaleString('tr-TR'),
    };

    const updated = [newReport, ...reports].slice(0, 15);
    setReports(updated);
    try {
      localStorage.setItem(BETA_REPORTS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage failure
    }

    setReportFeedback({
      type: 'success',
      text: `Hata bildiriminiz hazırlandı! Aşağıdaki "${maskEmail(DEVELOPER_EMAIL)} ile Gönder" bağlantısından doğrudan e-posta gönderebilirsiniz.`,
    });

    setReportTitle('');
    setReportDescription('');
  };

  const handleCopyReportText = async (rep: BetaBugReport) => {
    const text = `[okulGO Beta Hata Bildirimi]\nAlıcı: ${maskEmail(DEVELOPER_EMAIL)}\nKategori: ${rep.category}\nÖnem: ${rep.severity}\nBaşlık: ${rep.title}\nAçıklama: ${rep.description}\nTarih: ${rep.createdAt}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReportId(rep.id);
      setTimeout(() => setCopiedReportId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDeleteReport = (id: string) => {
    const updated = reports.filter((r) => r.id !== id);
    setReports(updated);
    try {
      localStorage.setItem(BETA_REPORTS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const liveMailtoHref = buildMailtoUrl({
    category,
    severity,
    title: reportTitle.trim() || 'Genel Hata Bildirimi',
    description: reportDescription.trim() || 'Karşılaştığım hatayı burada paylaşıyorum:',
  });

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7 text-[#0D1B2A] dark:text-[#E2EBFA]">
      {/* Beta Showcase Banners */}
      <BetaBanners
        isUnlocked={isUnlocked}
        reportCount={reports.length}
        onJumpToSection={handleJumpToSection}
      />

      {/* Interactive 3D Curriculum Games Hub (Open to all users in Beta) */}
      <div ref={gamesSectionRef} className="scroll-mt-24">
        <Beta3DGamesHub user={user} />
      </div>

      {/* Top Header Card */}
      <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <div className="w-10 h-10 rounded-2xl bg-[#0B57D0] text-white flex items-center justify-center shrink-0 shadow-sm">
              <FlaskConical className="w-5 h-5" />
            </div>
            <span className="px-3.5 py-1 rounded-full bg-violet-100 dark:bg-[#231B3E] border border-violet-200 dark:border-violet-700 text-violet-700 dark:text-violet-300">
              Beta Tester Merkezi
            </span>
            <span
              className={`px-3.5 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                isUnlocked
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-orange-100 dark:bg-[#2E1E12] border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-300'
              }`}
            >
              {isUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{isUnlocked ? 'Beta Erişimi Açık' : 'Beta Kodu Gerekli'}</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0D1B2A] dark:text-white">
            Beta Tester &amp; Hata Bildir
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-2xl">
            {isUnlocked ? (
              <>
                Beta erişimin açık! Erken erişim araçlarını kullanabilir, karşılaştığın hataları doğrudan{' '}
                <span className="font-bold text-[#0D84FF] dark:text-sky-400">{maskEmail(DEVELOPER_EMAIL)}</span>{' '}
                adresine bildirebilirsin.
              </>
            ) : (
              'Beta şifresini girerek erken erişim özelliklerini ve geliştirici hata bildirim iletişimini açabilirsin.'
            )}
          </p>
        </div>

        {isUnlocked ? (
          <a
            href={`mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent('okulGO Beta Hata Bildirimi')}`}
            className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            <span>Hata Bildir · {maskEmail(DEVELOPER_EMAIL)}</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => handleJumpToSection('code')}
            className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-4 h-4" />
            <span>Beta Şifresi Gir</span>
          </button>
        )}
      </div>

      {/* Main 2-Column Grid: Beta Code Gate + Hata Bildir */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Beta Code Card */}
        <div
          ref={codeSectionRef}
          className="lg:col-span-5 scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0B57D0] text-white flex items-center justify-center shrink-0 shadow-sm">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0D1B2A] dark:text-white">Beta Kodu Doğrulama</h2>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Beta tester yetkisini aktif etmek için beta kodunu girin.
                </p>
              </div>
            </div>

            {codeFeedback && (
              <div
                className={`p-3.5 rounded-3xl border text-xs font-bold flex items-center gap-2.5 ${
                  codeFeedback.type === 'success'
                    ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                }`}
              >
                {codeFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{codeFeedback.text}</span>
              </div>
            )}

            {!isUnlocked ? (
              <form onSubmit={handleVerifyCode} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1.5 text-[#0D1B2A] dark:text-white">Beta Kodu</label>
                  <input
                    type="password"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Beta kodunu girin..."
                    className="w-full px-4 py-3 text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 px-5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Beta Tester&apos;ı Aç</span>
                </button>
              </form>
            ) : (
              <div className="p-4 rounded-3xl bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 space-y-3">
                <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span className="text-sm font-bold">Beta Tester Yetkisi Aktif!</span>
                </div>
                <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                  Tüm deneysel beta ayarlarına ve hata bildirimi araçlarına tam erişiminiz açık.
                </p>
                <button
                  type="button"
                  onClick={handleLockBeta}
                  className="px-4 py-1.5 rounded-full soft-glass-sub text-[11px] font-bold text-[#283B54] dark:text-[#E2EBFA] hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                >
                  Beta Oturumunu Kilitle
                </button>
              </div>
            )}
          </div>

          {/* Direct Developer E-posta Card (Strictly Hidden Until Beta Code Unlocked) */}
          <div className="rounded-3xl soft-glass-sub p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
                Hata Bildir İletişim E-postası
              </span>
              <span className="px-3 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[10px] font-bold text-[#0D84FF] dark:text-sky-300">
                {isUnlocked ? 'Geliştirici' : 'Kilitli'}
              </span>
            </div>

            {isUnlocked ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <a
                  href={`mailto:${DEVELOPER_EMAIL}`}
                  className="text-sm sm:text-base font-bold text-[#0D84FF] dark:text-sky-400 hover:underline break-all inline-flex items-center gap-1.5"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{maskEmail(DEVELOPER_EMAIL)}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="px-3.5 py-1.5 rounded-full soft-glass-sub text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                <Lock className="w-4 h-4 text-orange-500 shrink-0" />
                <span>İletişim e-postası yalnızca beta şifresini doğrulayan kullanıcılara görünür.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Hata Bildir Form */}
        <div
          ref={reportSectionRef}
          className="lg:col-span-7 scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4D1E6] dark:border-[#26354E] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Bug className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0D1B2A] dark:text-white">Hata Bildir</h2>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  {isUnlocked ? (
                    <>
                      Bildirimler doğrudan{' '}
                      <strong className="text-[#0D84FF] dark:text-sky-400">{maskEmail(DEVELOPER_EMAIL)}</strong>{' '}
                      adresine yönlendirilir.
                    </>
                  ) : (
                    'Hata bildirmek ve iletişim e-postasını görmek için önce beta şifresini girin.'
                  )}
                </p>
              </div>
            </div>

            {isUnlocked && (
              <a
                href={liveMailtoHref}
                className="px-4 py-2 rounded-full bg-orange-100 dark:bg-[#2E1E12] border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-orange-200 dark:hover:bg-[#3E2818] transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{maskEmail(DEVELOPER_EMAIL)} ile Gönder</span>
              </a>
            )}
          </div>

          {reportFeedback && (
            <div
              className={`p-3.5 rounded-3xl border text-xs font-bold flex items-center gap-2.5 ${
                reportFeedback.type === 'success'
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
              }`}
            >
              {reportFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{reportFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-[#0D1B2A] dark:text-white">Hata Alanı / Sekme</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
                >
                  <option value="Tasarım & Arayüz">Tasarım &amp; Arayüz</option>
                  <option value="Ders Programı Oluşturucu">Ders Programı Oluşturucu</option>
                  <option value="Pomodoro Sayacı">Pomodoro Sayacı</option>
                  <option value="Oyunlar & Testler">Oyunlar &amp; Testler</option>
                  <option value="Super okulGO & Dosya Paneli">Super okulGO &amp; Dosya Paneli</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5 text-[#0D1B2A] dark:text-white">Önem Derecesi</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Düşük', 'Orta', 'Kritik'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSeverity(lvl)}
                      className={`py-2.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        severity === lvl
                          ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-sm'
                          : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5 text-[#0D1B2A] dark:text-white">Hata Başlığı</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="Örn: Mobil menüde buton metni taşıyor"
                className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5 text-[#0D1B2A] dark:text-white">Detaylı Açıklama</label>
              <textarea
                rows={3}
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Hangi adımda ne oldu? Nasıl tekrar edebiliriz?"
                className="w-full px-4 py-3 text-xs sm:text-sm font-medium soft-glass-sub rounded-3xl focus:border-[#0D84FF] focus:outline-none resize-none text-[#0D1B2A] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Hata Bildirimini Kaydet</span>
              </button>

              {isUnlocked ? (
                <a
                  href={liveMailtoHref}
                  className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>E-posta ile Gönder ({maskEmail(DEVELOPER_EMAIL)})</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleJumpToSection('code')}
                  className="px-5 py-2.5 rounded-full soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors hover:border-[#0D84FF]"
                >
                  <Lock className="w-4 h-4 text-orange-500" />
                  <span>E-posta Gönderimi İçin Beta Şifresi Gir</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Early Access Beta Lab (Visible & Interactive when Unlocked with betaGO) */}
      <div
        ref={featuresSectionRef}
        className="scroll-mt-24 soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0D1B2A] dark:text-white">Beta Erken Erişim Özellikleri</h2>
              <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                {isUnlocked
                  ? 'Beta tester olarak aşağıdaki deneysel özellikleri açıp kapatabilirsiniz.'
                  : 'Bu bölüm beta kodunu girdiğinizde aktif olur.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {BETA_FEATURES.map((feat) => {
            const active = !!enabledFeatures[feat.id];
            return (
              <div
                key={feat.id}
                className="rounded-3xl soft-glass-sub p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#0D1B2A] dark:text-white">{feat.title}</div>
                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => handleToggleFeature(feat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed ${
                    active && isUnlocked
                      ? 'bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white'
                      : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA]'
                  }`}
                >
                  {!isUnlocked ? 'Beta Kodu Gerekli' : active ? 'Aktif (Test Ediliyor)' : 'Etkinleştir'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Beta Bug Reports History (Only visible when unlocked) */}
      {isUnlocked && reports.length > 0 && (
        <div className="soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0D1B2A] dark:text-white">Hazırlanan Hata Bildirimlerin ({reports.length})</h2>
            <span className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              Alıcı: <strong className="text-[#0D84FF] dark:text-sky-400">{maskEmail(DEVELOPER_EMAIL)}</strong>
            </span>
          </div>

          <div className="space-y-2.5">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-3xl soft-glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="px-3 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300">
                      {rep.category}
                    </span>
                    <span className="px-3 py-0.5 rounded-full bg-orange-100 dark:bg-[#2E1E12] border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-300">
                      {rep.severity}
                    </span>
                    <span className="text-[#5A6D88] dark:text-[#9FB0CC]">{rep.createdAt}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0D1B2A] dark:text-white truncate">{rep.title}</div>
                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] line-clamp-2">
                    {rep.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={buildMailtoUrl(rep)}
                    className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>E-posta Gönder</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyReportText(rep)}
                    className="px-3.5 py-2 rounded-full soft-glass-sub text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors hover:border-[#0D84FF]"
                  >
                    {copiedReportId === rep.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedReportId === rep.id ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReport(rep.id)}
                    aria-label="Bildirimi sil"
                    className="p-2 rounded-full soft-glass-sub text-rose-600 hover:bg-rose-100 dark:hover:bg-[#3A1624] cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
