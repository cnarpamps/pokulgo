import React, { useState, useEffect } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  FlaskConical,
  Languages,
  Map as MapIcon,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  GRADE7_DIN_MODULES,
  GRADE7_ENGLISH_MODULES,
  GRADE7_FEN_MODULES,
  GRADE7_MATH_MODULES,
  GRADE7_SOSYAL_MODULES,
  GRADE7_TURKCE_MODULES,
  Grade7StudioSubject,
  ScienceExperimentModule,
  SocialThemeModule,
} from '../data/grade7MaarifCurriculum';

interface Grade7InteractiveStudioProps {
  activeSubject?: Grade7StudioSubject;
  onSubjectChange?: (subject: Grade7StudioSubject) => void;
}

const STUDIO_SUBJECTS: Array<{
  key: Grade7StudioSubject;
  label: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'Türkçe', label: 'Türkçe', badge: 'Ekler & Yazım', icon: BookOpen },
  { key: 'Matematik', label: 'Matematik', badge: '3 Adımlı Akış', icon: Calculator },
  { key: 'Fen Bilimleri', label: 'Fen Bilimleri', badge: 'Deney Simülasyonu', icon: Atom },
  { key: 'Sosyal Bilgiler', label: 'Sosyal Bilgiler', badge: 'Empati & Harita', icon: Compass },
  { key: 'İngilizce', label: 'İngilizce (A2.3)', badge: 'Diyalog & Okuma', icon: Languages },
  { key: 'Din Kültürü ve A.B.', label: 'Din Kültürü', badge: 'Kavram Haritası', icon: Sparkles },
];

export const Grade7InteractiveStudio: React.FC<Grade7InteractiveStudioProps> = ({
  activeSubject,
  onSubjectChange,
}) => {
  const [internalSubject, setInternalSubject] = useState<Grade7StudioSubject>(
    activeSubject || 'Fen Bilimleri'
  );

  useEffect(() => {
    if (activeSubject) {
      setInternalSubject(activeSubject);
    }
  }, [activeSubject]);

  const currentSubject = activeSubject || internalSubject;
  const handleSelectSubject = (subj: Grade7StudioSubject) => {
    setInternalSubject(subj);
    onSubjectChange?.(subj);
  };

  // Module indices per subject
  const [turIdx, setTurIdx] = useState(0);
  const [matIdx, setMatIdx] = useState(0);
  const [matStep, setMatStep] = useState<1 | 2 | 3>(1);
  const [matRevealStepCount, setMatRevealStepCount] = useState(0);

  const [fenIdx, setFenIdx] = useState(0);
  const [sosIdx, setSosIdx] = useState(0);
  const [engIdx, setEngIdx] = useState(0);
  const [dinIdx, setDinIdx] = useState(0);

  // Interactive Science Simulation States
  const [simSpaceMode, setSimSpaceMode] = useState<'city' | 'mountain' | 'orbit'>('orbit');
  const [simEnergyHeight, setSimEnergyHeight] = useState<number>(7);
  const [simEnergySurface, setSimEnergySurface] = useState<'cam' | 'ahsap' | 'kum'>('cam');
  const [simDivisionMode, setSimDivisionMode] = useState<'mitoz' | 'mayoz'>('mitoz');
  const [simLensMode, setSimLensMode] = useState<'ince' | 'kalin'>('ince');
  const [simMatterMethod, setSimMatterMethod] = useState<'miknatis' | 'huni' | 'damitma' | 'buhar'>('huni');
  const [simElectricRod, setSimElectricRod] = useState<'cam' | 'ebonit' | 'notr'>('ebonit');
  const [simRecycleRate, setSimRecycleRate] = useState<number>(75);

  // Quiz answer states keyed by question identifier
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const pickAnswer = (key: string, idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [key]: idx }));
  };

  const resetAnswer = (key: string) => {
    setSelectedAnswers((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const speakEnglish = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      utterance.pitch = 0.88;
      const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      const maleVoice = voices.find((v) =>
        /david|daniel|alex|mark|guy|arthur|thomas|oliver|male|wavenet-b|wavenet-d|neural2-d|iom|tpd/i.test(
          `${v.name} ${v.voiceURI}`
        )
      );
      if (maleVoice) utterance.voice = maleVoice;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore if browser blocks synthesis
    }
  };

  const renderQuizBlock = (
    quizKey: string,
    prompt: string,
    options: string[],
    correctIndex: number,
    explanation: string,
    badgeLabel?: string
  ) => {
    const picked = selectedAnswers[quizKey];
    const answered = typeof picked === 'number';
    const isCorrect = answered && picked === correctIndex;

    return (
      <div className="soft-glass-sub rounded-2xl p-4 space-y-3 border border-sky-200 dark:border-[#2D4060]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400">
            {badgeLabel || 'Etkileşimli Kontrol Sorusu'}
          </span>
          {answered && (
            <button
              type="button"
              onClick={() => resetAnswer(quizKey)}
              className="text-[11px] font-semibold text-slate-500 hover:text-[#0D84FF] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Tekrar Çöz</span>
            </button>
          )}
        </div>
        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
          {prompt}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {options.map((opt, idx) => {
            const isPicked = picked === idx;
            const showRight = answered && idx === correctIndex;
            const showWrong = answered && isPicked && idx !== correctIndex;

            let btnStyle =
              'bg-white dark:bg-[#1D2A42] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-[#2D4060] hover:border-[#0D84FF]';
            if (showRight) {
              btnStyle =
                'bg-emerald-100 dark:bg-[#133227] text-emerald-800 dark:text-emerald-200 border-emerald-500 ring-1 ring-emerald-500';
            } else if (showWrong) {
              btnStyle =
                'bg-rose-100 dark:bg-[#3A1624] text-rose-800 dark:text-rose-200 border-rose-500 ring-1 ring-rose-500';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => pickAnswer(quizKey, idx)}
                className={`text-left text-xs font-semibold px-3.5 py-2.5 rounded-xl border transition-all flex items-start gap-2 cursor-pointer ${btnStyle}`}
              >
                <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-[#26354E] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1 leading-snug">{opt}</span>
                {showRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                {showWrong && <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
        {answered && (
          <div
            className={`text-xs font-medium px-3.5 py-2.5 rounded-xl border ${
              isCorrect
                ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-[#2B2010] border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
            }`}
          >
            <strong className="font-bold">{isCorrect ? 'Harika! ' : 'İpucu & Açıklama: '}</strong>
            {explanation}
          </div>
        )}
      </div>
    );
  };

  const renderScienceSim = (mod: ScienceExperimentModule) => {
    if (mod.simType === 'space') {
      const clarity = simSpaceMode === 'orbit' ? 98 : simSpaceMode === 'mountain' ? 78 : 34;
      const starGold = simSpaceMode === 'orbit' ? '#FDE047' : simSpaceMode === 'mountain' ? '#CA8A04' : '#713F12';
      const starBlue = simSpaceMode === 'orbit' ? '#38BDF8' : simSpaceMode === 'mountain' ? '#0284C7' : '#1E3A5F';
      const starPurple = simSpaceMode === 'orbit' ? '#C084FC' : simSpaceMode === 'mountain' ? '#9333EA' : '#3B0764';
      const starWhite = simSpaceMode === 'orbit' ? '#F8FAFC' : simSpaceMode === 'mountain' ? '#94A3B8' : '#334155';
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-3 border border-emerald-200 dark:border-emerald-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" />
              Deney Simülasyonu: Teleskop Konumu & Görüntü Netliği
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'city' as const, label: 'Şehir İçi Yer Teleskobu' },
                { id: 'mountain' as const, label: 'Yüksek Dağ Gözlemevi' },
                { id: 'orbit' as const, label: 'Uzay Teleskobu (Yörünge)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSimSpaceMode(opt.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                    simSpaceMode === opt.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <svg viewBox="0 0 280 110" className="w-full h-28 rounded-xl bg-slate-950 border border-slate-800">
              {simSpaceMode !== 'orbit' && (
                <rect
                  x="0"
                  y="45"
                  width="280"
                  height="65"
                  fill={simSpaceMode === 'city' ? '#451A03' : '#082F49'}
                />
              )}
              <circle cx="48" cy="30" r={simSpaceMode === 'orbit' ? 3.5 : 2} fill={starGold} />
              <circle cx="110" cy="24" r="2.2" fill={starBlue} />
              <circle cx="170" cy="40" r="4" fill={starPurple} />
              <circle cx="220" cy="26" r="2.5" fill={starWhite} />
              <text x="14" y="94" fill="#e2e8f0" fontSize="11" fontWeight="700">
                {simSpaceMode === 'orbit'
                  ? 'Atmosfer Dışı · Netlik %98'
                  : simSpaceMode === 'mountain'
                  ? 'Az Işık Kirliliği · Netlik %78'
                  : 'Yoğun Işık Kirliliği · Netlik %34'}
              </text>
            </svg>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between font-bold text-slate-800 dark:text-slate-100">
                <span>Derin Uzay Netliği</span>
                <span>%{clarity}</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${clarity}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Atmosfer dışına çıkıldıkça ışık kırılması ve şehir ışığı bozulması ortadan kalkar.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (mod.simType === 'energy') {
      const frictionLoss = simEnergySurface === 'cam' ? 10 : simEnergySurface === 'ahsap' ? 32 : 65;
      const totalPE = simEnergyHeight * 10;
      const kineticBottom = Math.max(0, Math.round(totalPE * (1 - frictionLoss / 100)));
      const heatEnergy = totalPE - kineticBottom;
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-3 border border-emerald-200 dark:border-emerald-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" />
              Deney Simülasyonu: Yükseklik, Sürtünme ve Enerji Dönüşümü
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Bırakılma Yüksekliği (Bağımsız Değişken): {simEnergyHeight} m
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={simEnergyHeight}
                  onChange={(e) => setSimEnergyHeight(Number(e.target.value))}
                  className="w-full accent-emerald-600 mt-1 cursor-pointer"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(['cam', 'ahsap', 'kum'] as const).map((surf) => (
                  <button
                    key={surf}
                    type="button"
                    onClick={() => setSimEnergySurface(surf)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      simEnergySurface === surf
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {surf === 'cam' ? 'Cam Zemin (Az Sürtünme)' : surf === 'ahsap' ? 'Ahşap Zemin' : 'Kum Zemin (Çok Sürtünme)'}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between font-semibold">
                <span>Başlangıç Potansiyel Enerji:</span>
                <span>{totalPE} J</span>
              </div>
              <div className="flex justify-between font-semibold text-emerald-700 dark:text-emerald-300">
                <span>Tabandaki Kinetik Enerji (Bağımlı):</span>
                <span>{kineticBottom} J</span>
              </div>
              <div className="flex justify-between font-semibold text-amber-700 dark:text-amber-300">
                <span>Sürtünmeyle Isıya Dönüşen:</span>
                <span>{heatEnergy} J</span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex">
                <div className="bg-emerald-500 h-full transition-all" style={{ width: `${(kineticBottom / 100) * 100}%` }} />
                <div className="bg-amber-500 h-full transition-all" style={{ width: `${(heatEnergy / 100) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (mod.simType === 'division') {
      const isMitoz = simDivisionMode === 'mitoz';
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-3 border border-emerald-200 dark:border-emerald-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" />
              Deney Simülasyonu: Mitoz vs Mayoz Hücre Bölünmesi
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSimDivisionMode('mitoz')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  isMitoz ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                Mitoz (2n → 2n)
              </button>
              <button
                type="button"
                onClick={() => setSimDivisionMode('mayoz')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  !isMitoz ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                Mayoz (2n → n)
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D2A42]">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Oluşan Hücre</span>
              <strong className="text-slate-900 dark:text-white">{isMitoz ? '2 Özdeş Vücut Hücresi' : '4 Farklı Üreme Hücresi'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D2A42]">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Kromozom (2n=46)</span>
              <strong className="text-slate-900 dark:text-white">{isMitoz ? 'Sabit kalır (2n = 46)' : 'Yarıya iner (n = 23)'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#1D2A42]">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Parça Değişimi</span>
              <strong className="text-slate-900 dark:text-white">{isMitoz ? 'Yok · Çeşitlilik sağlamaz' : 'Var (Mayoz-1) · Çeşitlilik sağlar'}</strong>
            </div>
          </div>
        </div>
      );
    }

    if (mod.simType === 'lens') {
      const isInce = simLensMode === 'ince';
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-3 border border-emerald-200 dark:border-emerald-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" />
              Deney Simülasyonu: Merceklerde Işığın Kırılması
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSimLensMode('ince')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  isInce ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                İnce Kenarlı (Yakınsak)
              </button>
              <button
                type="button"
                onClick={() => setSimLensMode('kalin')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  !isInce ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                Kalın Kenarlı (Iraksak)
              </button>
            </div>
          </div>
          <svg viewBox="0 0 320 110" className="w-full h-28 rounded-xl bg-slate-950 border border-slate-800">
            <line x1="15" y1="55" x2="305" y2="55" stroke="#475569" strokeDasharray="4 4" strokeWidth="1.5" />
            {isInce ? (
              <ellipse cx="155" cy="55" rx="10" ry="38" fill="#0369A1" stroke="#38bdf8" strokeWidth="2" />
            ) : (
              <path d="M143,17 Q155,55 143,93 L167,93 Q155,55 167,17 Z" fill="#0369A1" stroke="#38bdf8" strokeWidth="2" />
            )}
            <line x1="25" y1="30" x2="155" y2="30" stroke="#facc15" strokeWidth="2.5" />
            <line x1="25" y1="80" x2="155" y2="80" stroke="#facc15" strokeWidth="2.5" />
            {isInce ? (
              <>
                <line x1="155" y1="30" x2="245" y2="55" stroke="#facc15" strokeWidth="2.5" />
                <line x1="155" y1="80" x2="245" y2="55" stroke="#facc15" strokeWidth="2.5" />
                <circle cx="245" cy="55" r="4.5" fill="#ef4444" />
                <text x="238" y="45" fill="#fca5a5" fontSize="11" fontWeight="700">Odak (F)</text>
              </>
            ) : (
              <>
                <line x1="155" y1="30" x2="280" y2="12" stroke="#facc15" strokeWidth="2.5" />
                <line x1="155" y1="80" x2="280" y2="98" stroke="#facc15" strokeWidth="2.5" />
                <text x="195" y="48" fill="#bae6fd" fontSize="10" fontWeight="700">Işınları Dağıtarak Kırar</text>
              </>
            )}
          </svg>
        </div>
      );
    }

    if (mod.simType === 'matter') {
      const infoMap = {
        miknatis: 'Demir Tozu + Kum → Mıknatıslanma özelliği farkıyla ayrılır.',
        huni: 'Zeytinyağı + Su → Yoğunluk farkı ile Ayırma Hunisi kullanılarak ayrılır.',
        damitma: 'Alkol + Su → Kaynama noktası farkı ile Ayrımsal Damıtma düzeneğinde ayrılır.',
        buhar: 'Tuz + Su (Çözelti) → Buharlaştırma yöntemiyle katı tuz elde edilir.',
      };
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-2.5 border border-emerald-200 dark:border-emerald-700">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4" />
            Deney Simülasyonu: Karışım Ayırma Düzeneği Seç
          </span>
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'huni', label: 'Ayırma Hunisi' },
              { id: 'miknatis', label: 'Mıknatıs' },
              { id: 'damitma', label: 'Ayrımsal Damıtma' },
              { id: 'buhar', label: 'Buharlaştırma' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSimMatterMethod(m.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  simMatterMethod === m.id ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#1D2A42] p-3 rounded-xl">
            {infoMap[simMatterMethod]}
          </p>
        </div>
      );
    }

    if (mod.simType === 'electric') {
      const openAngle = simElectricRod === 'notr' ? 8 : 34;
      const chargeSign = simElectricRod === 'cam' ? '+' : simElectricRod === 'ebonit' ? '−' : '0';
      return (
        <div className="soft-glass-sub rounded-2xl p-4 space-y-2.5 border border-emerald-200 dark:border-emerald-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" />
              Deney Simülasyonu: Elektroskop & Yük Etkileşimi
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'cam' as const, label: 'Cam Çubuk + İpek (+)' },
                { id: 'ebonit' as const, label: 'Ebonit + Yün (−)' },
                { id: 'notr' as const, label: 'Topraklanmış Nötr' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSimElectricRod(b.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    simElectricRod === b.id ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 bg-white dark:bg-[#1D2A42] p-3 rounded-xl text-xs">
            <svg viewBox="0 0 110 85" className="w-24 h-20 shrink-0 rounded-lg bg-slate-900">
              <circle cx="55" cy="18" r="10" fill="#fbbf24" />
              <text x="51" y="22" fill="#0f172a" fontSize="11" fontWeight="800">{chargeSign}</text>
              <line x1="55" y1="28" x2="55" y2="48" stroke="#94a3b8" strokeWidth="3" />
              <line x1="55" y1="48" x2={55 - openAngle} y2="75" stroke="#fde047" strokeWidth="3" />
              <line x1="55" y1="48" x2={55 + openAngle} y2="75" stroke="#fde047" strokeWidth="3" />
            </svg>
            <p className="font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
              {simElectricRod === 'cam' &&
                'Cam çubuk ipek kumaşa elektron verdiği için (+) yüklenir; nötr elektroskobun yaprakları (+) yükle dolarak açılır.'}
              {simElectricRod === 'ebonit' &&
                'Ebonit çubuk yün kumaştan elektron aldığı için (−) yüklenir; elektroskobun yaprakları aynı cins yüklerin itmesiyle açılır.'}
              {simElectricRod === 'notr' &&
                'Topraklama sağlandığında fazla elektrik yükü toprağa akar ve elektroskobun yaprakları tamamen kapanır.'}
            </p>
          </div>
        </div>
      );
    }

    // recycle
    const savedTrees = Math.round((simRecycleRate / 100) * 34);
    const savedKwh = Math.round((simRecycleRate / 100) * 1200);
    return (
      <div className="soft-glass-sub rounded-2xl p-4 space-y-2.5 border border-emerald-200 dark:border-emerald-700">
        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
          <FlaskConical className="w-4 h-4" />
          Deney Simülasyonu: Geri Dönüşüm Oranı & Enerji Tasarrufu
        </span>
        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
          Okul Evsel Atık Ayrıştırma Oranı (Bağımsız Değişken): %{simRecycleRate}
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={simRecycleRate}
            onChange={(e) => setSimRecycleRate(Number(e.target.value))}
            className="w-full accent-emerald-600 mt-1 cursor-pointer"
          />
        </label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-white dark:bg-[#1D2A42] p-2.5 rounded-xl font-bold text-emerald-700 dark:text-emerald-300">
            Korunan Ağaç: {savedTrees} ağaç / yıl
          </div>
          <div className="bg-white dark:bg-[#1D2A42] p-2.5 rounded-xl font-bold text-sky-700 dark:text-sky-300">
            Enerji Tasarrufu: {savedKwh} kWh
          </div>
        </div>
      </div>
    );
  };

  const renderSocialSvg = (mapKind: SocialThemeModule['mapLiteracy']['mapKind']) => {
    if (mapKind === 'migration') {
      return (
        <svg viewBox="0 0 320 110" className="w-full h-28 rounded-xl bg-amber-950 border border-amber-700">
          <rect x="20" y="20" width="90" height="70" rx="10" fill="#78350F" stroke="#fbbf24" />
          <text x="32" y="42" fill="#fef3c7" fontSize="10" fontWeight="700">Doğu / Kırsal</text>
          <text x="32" y="58" fill="#fde68a" fontSize="9">Seyrek Nüfus</text>
          <path d="M115,55 L195,55" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 3" />
          <polygon points="195,50 205,55 195,60" fill="#38bdf8" />
          <text x="128" y="45" fill="#bae6fd" fontSize="9" fontWeight="700">İç Göç Yönü</text>
          <rect x="210" y="20" width="95" height="70" rx="10" fill="#064E3B" stroke="#34d399" />
          <text x="220" y="42" fill="#d1fae5" fontSize="10" fontWeight="700">Marmara / Kıyı</text>
          <text x="220" y="58" fill="#a7f3d0" fontSize="9">Sanayi & Yoğun</text>
        </svg>
      );
    }
    if (mapKind === 'ottoman') {
      return (
        <svg viewBox="0 0 320 100" className="w-full h-24 rounded-xl bg-slate-900 border border-amber-600">
          {['Söğüt', 'Bursa', 'Edirne', 'İstanbul', 'Rumeli'].map((city, i) => (
            <g key={city}>
              <circle cx={38 + i * 62} cy={50} r="10" fill="#f59e0b" />
              <text x={22 + i * 62} y={76} fill="#fef3c7" fontSize="10" fontWeight="700">{city}</text>
              {i < 4 && <line x1={48 + i * 62} y1={50} x2={90 + i * 62} y2={50} stroke="#fbbf24" strokeWidth="2.5" />}
            </g>
          ))}
        </svg>
      );
    }
    if (mapKind === 'population') {
      return (
        <svg viewBox="0 0 320 100" className="w-full h-24 rounded-xl bg-slate-900 border border-sky-700">
          {[
            { yr: '1920', lbl: 'TBMM' },
            { yr: '1923', lbl: 'Cumhuriyet' },
            { yr: '1934', lbl: 'Kadın Oyu' },
            { yr: 'Bugün', lbl: 'Aktif Yurttaş' },
          ].map((item, i) => (
            <g key={item.yr}>
              <rect x={16 + i * 74} y="24" width="64" height="52" rx="8" fill="#1E3A5F" stroke="#38bdf8" />
              <text x={26 + i * 74} y="44" fill="#e0f2fe" fontSize="10" fontWeight="800">{item.yr}</text>
              <text x={22 + i * 74} y="61" fill="#bae6fd" fontSize="9" fontWeight="600">{item.lbl}</text>
            </g>
          ))}
        </svg>
      );
    }
    return null;
  };

  const turMod = GRADE7_TURKCE_MODULES[turIdx];
  const matMod = GRADE7_MATH_MODULES[matIdx];
  const fenMod = GRADE7_FEN_MODULES[fenIdx];
  const sosMod = GRADE7_SOSYAL_MODULES[sosIdx];
  const engMod = GRADE7_ENGLISH_MODULES[engIdx];
  const dinMod = GRADE7_DIN_MODULES[dinIdx];

  return (
    <section
      id="grade7-interactive-studio"
      className="soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-5 border border-sky-200 dark:border-[#26354E]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#26354E] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full soft-glass-sub text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>7. Sınıf Etkileşimli Öğrenme Stüdyosu</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Derslere Özel Pedagojik Atölyeler (6 Ders · Yeni Nesil)
          </h2>
        </div>
      </div>

      {/* Subject Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {STUDIO_SUBJECTS.map((subj) => {
          const Icon = subj.icon;
          const active = currentSubject === subj.key;
          return (
            <button
              key={subj.key}
              type="button"
              onClick={() => handleSelectSubject(subj.key)}
              className={`p-3 rounded-2xl text-left transition-all cursor-pointer border ${
                active
                  ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-md'
                  : 'soft-glass-sub text-slate-800 dark:text-slate-200 border-transparent hover:border-sky-300 dark:hover:border-sky-600'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-xs font-extrabold truncate">{subj.label}</span>
              </div>
              <span
                className={`text-[10px] font-semibold block truncate ${
                  active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subj.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* 1. TÜRKÇE */}
      {currentSubject === 'Türkçe' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_TURKCE_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTurIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  turIdx === idx
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="soft-glass-sub rounded-2xl p-4 space-y-3">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{turMod.title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">{turMod.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {turMod.rules.map((r) => (
                <div key={r.label} className="bg-white dark:bg-[#1D2A42] rounded-xl p-3.5 space-y-1.5">
                  <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300">{r.label}</div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{r.detail}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.examples.map((ex, eIdx) => (
                      <span
                        key={eIdx}
                        className="text-[11px] font-semibold bg-amber-100 dark:bg-[#2B2010] text-amber-900 dark:text-amber-200 px-2.5 py-1 rounded-lg"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {renderQuizBlock(
            turMod.id,
            turMod.challenge.prompt,
            turMod.challenge.options,
            turMod.challenge.correctIndex,
            turMod.challenge.explanation,
            'Türkçe Uygulama Sorusu'
          )}
        </div>
      )}

      {/* 2. MATEMATİK */}
      {currentSubject === 'Matematik' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_MATH_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMatIdx(idx);
                  setMatStep(1);
                  setMatRevealStepCount(0);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  matIdx === idx
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="soft-glass-sub rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{matMod.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{matMod.subtopics}</p>
              </div>
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300">
                {matMod.nextGenScenario}
              </span>
            </div>

            {/* 3-Step Flow Selector */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { step: 1 as const, label: '1. Kavram Keşfi' },
                { step: 2 as const, label: '2. Günlük Hayat Modellemesi' },
                { step: 3 as const, label: '3. Çok Adımlı Problem' },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setMatStep(s.step)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    matStep === s.step
                      ? 'bg-[#0D84FF] text-white shadow-sm'
                      : 'bg-white dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {matStep === 1 && (
              <div className="bg-white dark:bg-[#1D2A42] rounded-xl p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-400">
                  {matMod.step1Discovery.title}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {matMod.step1Discovery.body}
                </p>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white bg-sky-100 dark:bg-[#26354E] px-3 py-2 rounded-lg">
                  {matMod.step1Discovery.keyFormula}
                </div>
              </div>
            )}

            {matStep === 2 && (
              <div className="bg-white dark:bg-[#1D2A42] rounded-xl p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-400">
                  {matMod.step2Modeling.title}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {matMod.step2Modeling.scenario}
                </p>
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-[#133227] px-3 py-2 rounded-lg">
                  Model: {matMod.step2Modeling.visualSummary}
                </div>
              </div>
            )}

            {matStep === 3 && (
              <div className="space-y-3">
                <div className="bg-white dark:bg-[#1D2A42] rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                      Adım Adım Çözüm Rehberi
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMatRevealStepCount((c) =>
                          c < matMod.step3Problem.steps.length ? c + 1 : 0
                        )
                      }
                      className="text-xs font-bold px-3 py-1 rounded-full bg-sky-100 dark:bg-[#26354E] text-[#0D84FF] dark:text-sky-300 cursor-pointer"
                    >
                      {matRevealStepCount < matMod.step3Problem.steps.length
                        ? `Sonraki Adımı Göster (${matRevealStepCount}/${matMod.step3Problem.steps.length})`
                        : 'Adımları Gizle'}
                    </button>
                  </div>
                  {matRevealStepCount > 0 && (
                    <ul className="space-y-1.5">
                      {matMod.step3Problem.steps.slice(0, matRevealStepCount).map((st, idx) => (
                        <li key={idx} className="text-xs font-medium text-slate-700 dark:text-slate-200">
                          • {st}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {renderQuizBlock(
                  matMod.id,
                  matMod.step3Problem.question,
                  matMod.step3Problem.options,
                  matMod.step3Problem.correctIndex,
                  matMod.step3Problem.explanation,
                  'Yeni Nesil Çok Adımlı Problem'
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. FEN BİLİMLERİ */}
      {currentSubject === 'Fen Bilimleri' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_FEN_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFenIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  fenIdx === idx
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="bg-emerald-50 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 rounded-2xl p-3.5 space-y-1">
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
              {fenMod.title} · {fenMod.subtopics}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
              {fenMod.hypothesis}
            </p>
          </div>

          {renderScienceSim(fenMod)}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="soft-glass-sub rounded-xl p-3">
              <span className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400 block">
                Bağımsız Değişken (Değiştirilen)
              </span>
              <p className="font-semibold text-slate-800 dark:text-slate-100 mt-1">{fenMod.variables.independent}</p>
            </div>
            <div className="soft-glass-sub rounded-xl p-3">
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">
                Bağımlı Değişken (Ölçülen)
              </span>
              <p className="font-semibold text-slate-800 dark:text-slate-100 mt-1">{fenMod.variables.dependent}</p>
            </div>
            <div className="soft-glass-sub rounded-xl p-3">
              <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 block">
                Kontrol Edilen (Sabit Tutulan)
              </span>
              <p className="font-semibold text-slate-800 dark:text-slate-100 mt-1">{fenMod.variables.controlled}</p>
            </div>
          </div>

          {renderQuizBlock(
            fenMod.id,
            fenMod.question.prompt,
            fenMod.question.options,
            fenMod.question.correctIndex,
            fenMod.question.explanation,
            'Deney Düzeneği & Çıkarım Sorusu'
          )}
        </div>
      )}

      {/* 4. SOSYAL BİLGİLER */}
      {currentSubject === 'Sosyal Bilgiler' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_SOSYAL_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSosIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  sosIdx === idx
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="soft-glass-sub rounded-2xl p-4 space-y-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Tarihsel Empati · {sosMod.empathy.eraOrRole}
              </span>
              <blockquote className="text-xs sm:text-sm font-semibold italic text-slate-800 dark:text-slate-100 bg-white dark:bg-[#1D2A42] p-3 rounded-xl border-l-4 border-rose-500">
                {sosMod.empathy.primaryText}
              </blockquote>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                Düşün: {sosMod.empathy.reflectionPrompt}
              </p>
            </div>

            <div className="soft-glass-sub rounded-2xl p-4 space-y-2.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 inline-flex items-center gap-1.5">
                <MapIcon className="w-3.5 h-3.5" />
                Harita & Veri Okuryazarlığı: {sosMod.mapLiteracy.mapTitle}
              </span>
              {renderSocialSvg(sosMod.mapLiteracy.mapKind)}
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200 font-medium">
                {sosMod.mapLiteracy.highlights.map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            </div>
          </div>

          {renderQuizBlock(
            sosMod.id,
            `${sosMod.caseAnalysis.caseTitle}: ${sosMod.caseAnalysis.caseText} — ${sosMod.caseAnalysis.question}`,
            sosMod.caseAnalysis.options,
            sosMod.caseAnalysis.correctIndex,
            sosMod.caseAnalysis.explanation,
            'Vaka Analizi & Kaynak Yorumlama'
          )}
        </div>
      )}

      {/* 5. İNGİLİZCE (A2.3) */}
      {currentSubject === 'İngilizce' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_ENGLISH_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setEngIdx(idx)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-all ${
                  engIdx === idx
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.theme}
              </button>
            ))}
          </div>

          <div className="soft-glass-sub rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  {engMod.theme}
                </h3>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  Language Focus: {engMod.grammarFocus}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakEnglish(
                    engMod.dialogue.lines.map((l) => `${l.speaker} says: ${l.text}`).join(' ')
                  )
                }
                className="px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Diyaloğu Dinle (A2.3)</span>
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 italic">{engMod.dialogue.situation}</p>
            <div className="space-y-2">
              {engMod.dialogue.lines.map((line, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-[#1D2A42] rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-start gap-2"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-bold">{line.speaker}:</strong> {line.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {renderQuizBlock(
              `${engMod.id}-dlg`,
              `Complete ${engMod.dialogue.blankLineSpeaker}’s reply:`,
              engMod.dialogue.options,
              engMod.dialogue.correctIndex,
              engMod.dialogue.explanation,
              'Durum Bazlı Diyalog Tamamlama'
            )}
            {renderQuizBlock(
              `${engMod.id}-read`,
              `${engMod.readingTask.title}: "${engMod.readingTask.brochureText}" — ${engMod.readingTask.notCorrectQuestion}`,
              engMod.readingTask.options,
              engMod.readingTask.correctIndex,
              engMod.readingTask.explanation,
              'Broşür / Grafik Okuma & Çıkarım'
            )}
          </div>
        </div>
      )}

      {/* 6. DİN KÜLTÜRÜ VE A.B. */}
      {currentSubject === 'Din Kültürü ve A.B.' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {GRADE7_DIN_MODULES.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDinIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  dinIdx === idx
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'soft-glass-sub text-slate-700 dark:text-slate-200'
                }`}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="soft-glass-sub rounded-2xl p-4 space-y-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              Kavram Haritası · {dinMod.title}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {dinMod.conceptMap.map((node) => (
                <div
                  key={node.node}
                  className="bg-white dark:bg-[#1D2A42] rounded-xl p-3 border border-teal-200 dark:border-teal-700 space-y-1"
                >
                  <div className="text-xs font-extrabold text-teal-700 dark:text-teal-300">{node.node}</div>
                  <p className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 leading-snug">
                    {node.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {renderQuizBlock(
              `${dinMod.id}-verse`,
              `${dinMod.verseMatch.quote} (${dinMod.verseMatch.source}) — Bu ayetten çıkarılabilecek temel ilke nedir?`,
              dinMod.verseMatch.options,
              dinMod.verseMatch.correctIndex,
              dinMod.verseMatch.explanation,
              'Ayet / Hadis İlkesi Eşleştirme'
            )}
            {renderQuizBlock(
              `${dinMod.id}-case`,
              `${dinMod.dailyLifeCase.scenario} — ${dinMod.dailyLifeCase.question}`,
              dinMod.dailyLifeCase.options,
              dinMod.dailyLifeCase.correctIndex,
              dinMod.dailyLifeCase.explanation,
              'Günlük Hayat Değer Analizi'
            )}
          </div>
        </div>
      )}
    </section>
  );
};
