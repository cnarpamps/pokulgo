import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
  Lightbulb,
  AlertTriangle,
  Loader2,
  Trash2,
  BookOpen,
  History,
  Eye,
  EyeOff,
  Bot,
  GraduationCap,
  ImagePlus,
  RotateCcw,
} from 'lucide-react';
import { User } from '../types';
import { solveQuestionWithGemini } from '../services/geminiClient';

interface PhotoSolverPanelProps {
  user: User | null;
  onStreakTouch?: () => void;
  onOpenRobiChat?: () => void;
}

type SolverGrade = '5. Sınıf' | '6. Sınıf' | '7. Sınıf' | '8. Sınıf (LGS)';

interface SolveStep {
  stepNumber: number;
  title: string;
  explanation: string;
  mathOrKeyExpression?: string;
}

interface SolvedQuestionResult {
  id: string;
  createdAt: string;
  grade: SolverGrade;
  detectedSubject: string;
  detectedTopic: string;
  gradeFitNote: string;
  extractedQuestion: string;
  hintBeforeSolution: string;
  steps: SolveStep[];
  finalAnswer: string;
  commonMistakeWarning: string;
}

const SOLVER_GRADES: Array<{
  grade: SolverGrade;
  shortLabel: string;
  pedagogyNote: string;
}> = [
  {
    grade: '5. Sınıf',
    shortLabel: '5. Sınıf',
    pedagogyNote: 'Harfli denklem veya üst sınıf formülü olmadan, kesir/şema ve somut adımlarla anlatır.',
  },
  {
    grade: '6. Sınıf',
    shortLabel: '6. Sınıf',
    pedagogyNote: 'Tam sayılar, oran ve temel cebirsel ifadelerle 6. sınıf seviyesinde adım adım çözer.',
  },
  {
    grade: '7. Sınıf',
    shortLabel: '7. Sınıf',
    pedagogyNote: 'Rasyonel sayılar, doğru-ters orantı, 1. derece denklem ve 7. sınıf Maarif tekniklerini kullanır.',
  },
  {
    grade: '8. Sınıf (LGS)',
    shortLabel: '8. Sınıf LGS',
    pedagogyNote: 'EBOB-EKOK, üslü-köklü ifadeler, özdeşlikler ve LGS yeni nesil kısa yollarıyla çözer.',
  },
];

const SOLVER_SUBJECTS = [
  'Otomatik Algıla',
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
];

function normalizeSolverGrade(raw?: string): SolverGrade {
  if (raw === '5. Sınıf' || raw === '6. Sınıf' || raw === '7. Sınıf' || raw === '8. Sınıf (LGS)') {
    return raw;
  }
  if (raw && raw.includes('5')) return '5. Sınıf';
  if (raw && raw.includes('6')) return '6. Sınıf';
  if (raw && raw.includes('8')) return '8. Sınıf (LGS)';
  return '7. Sınıf';
}

async function optimizeQuestionImage(
  file: File
): Promise<{ base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Görsel dosyası tarayıcıda okunamadı.'));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      el.src = dataUrl;
    });

    const maxDim = 1600;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const jpegUrl = canvas.toDataURL('image/jpeg', 0.86);
      const comma = jpegUrl.indexOf(',');
      return {
        base64: comma >= 0 ? jpegUrl.slice(comma + 1) : '',
        mimeType: 'image/jpeg',
        previewUrl: jpegUrl,
      };
    }
  } catch {
    // Fallback below if canvas conversion fails
  }

  const rawComma = dataUrl.indexOf(',');
  const rawBase64 = rawComma >= 0 ? dataUrl.slice(rawComma + 1) : dataUrl;
  const normalizedMime =
    file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg';

  return {
    base64: rawBase64,
    mimeType: normalizedMime,
    previewUrl: dataUrl,
  };
}

export const PhotoSolverPanel: React.FC<PhotoSolverPanelProps> = ({
  user,
  onStreakTouch,
  onOpenRobiChat,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<SolverGrade>(() =>
    normalizeSolverGrade(user?.grade)
  );
  const [selectedSubject, setSelectedSubject] = useState<string>('Otomatik Algıla');
  const [studentNote, setStudentNote] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMimeType, setImageMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SolvedQuestionResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const historyStorageKey = `okulgo_photo_solver_history_${user?.id || 'guest'}`;
  const [history, setHistory] = useState<SolvedQuestionResult[]>(() => {
    try {
      const raw = localStorage.getItem(`okulgo_photo_solver_history_${user?.id || 'guest'}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user?.grade && user.grade !== 'Tüm Sınıflar') {
      setSelectedGrade(normalizeSolverGrade(user.grade));
    }
  }, [user?.grade]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(historyStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setHistory(Array.isArray(parsed) ? parsed : []);
    } catch {
      setHistory([]);
    }
  }, [historyStorageKey]);

  const handleImageFile = useCallback(async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Lütfen JPG, PNG veya WebP formatında bir soru fotoğrafı yükle.');
      return;
    }
    try {
      const optimized = await optimizeQuestionImage(file);
      if (!optimized.base64) {
        setErrorMsg('Fotoğraf verisi hazırlanamadı. Lütfen tekrar dene.');
        return;
      }
      setImageBase64(optimized.base64);
      setImageMimeType(optimized.mimeType);
      setPreviewUrl(optimized.previewUrl);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Görsel işlenirken hata oluştu.');
    }
  }, []);

  // Support Ctrl+V / Cmd+V screenshot paste directly into solver
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            handleImageFile(pastedFile);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImageFile]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageFile(file);
    }
    e.target.value = '';
  };

  const handleClearImage = () => {
    setImageBase64('');
    setPreviewUrl('');
    setErrorMsg(null);
  };

  const handleSolveQuestion = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!imageBase64 && studentNote.trim().length < 8) {
      setErrorMsg('Lütfen çözmek istediğin sorunun fotoğrafını çek/yükle ya da soruyu yaz.');
      return;
    }

    setIsSolving(true);
    setShowHint(false);

    try {
      const data = await solveQuestionWithGemini({
        grade: selectedGrade,
        subject: selectedSubject,
        studentNote: studentNote.trim(),
        imageBase64,
        imageMimeType,
      });

      const solvedItem: SolvedQuestionResult = {
        id: `sol_${Date.now()}`,
        createdAt: new Date().toISOString(),
        grade: normalizeSolverGrade(data.grade || selectedGrade),
        detectedSubject: data.detectedSubject || 'Genel',
        detectedTopic: data.detectedTopic || 'Konu Analizi',
        gradeFitNote: data.gradeFitNote || `${selectedGrade} seviyesine uygun yöntemle çözüldü.`,
        extractedQuestion: data.extractedQuestion || '',
        hintBeforeSolution: data.hintBeforeSolution || '',
        steps: Array.isArray(data.steps) ? data.steps : [],
        finalAnswer: data.finalAnswer || '',
        commonMistakeWarning: data.commonMistakeWarning || '',
      };

      setResult(solvedItem);
      onStreakTouch?.();

      setHistory((prev) => {
        const next = [solvedItem, ...prev.filter((item) => item.id !== solvedItem.id)].slice(0, 8);
        try {
          localStorage.setItem(historyStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
        return next;
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Soru çözülemedi. Lütfen tekrar dene.');
    } finally {
      setIsSolving(false);
    }
  };

  const activeGradeMeta =
    SOLVER_GRADES.find((g) => g.grade === selectedGrade) || SOLVER_GRADES[2];

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Header Banner */}
      <section className="rounded-[28px] soft-glass-card p-4 sm:p-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-none">
              <Camera className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[11px] font-bold">
                  Sınıf Seviyesine Uyarlı AI
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" />
                  {selectedGrade}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white tracking-tight">
                Fotoğraflı Soru Çözücü
              </h1>
              <p className="text-xs sm:text-[13px] font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                Sorunun fotoğrafını çek veya yükle; okulGO yalnızca seçtiğin sınıf düzeyine uygun Maarif yöntemleriyle adım adım anlatsın.
              </p>
            </div>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="self-start sm:self-center px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <History className="w-4 h-4 text-[#0D84FF]" />
              <span>Son Çözümler ({history.length})</span>
            </button>
          )}
        </div>
      </section>

      {/* Collapsible Recent History Drawer */}
      {showHistory && history.length > 0 && (
        <section className="rounded-[26px] soft-glass-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
              Son Çözdüğün Sorular
            </h2>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                try {
                  localStorage.removeItem(historyStorageKey);
                } catch {
                  // ignore
                }
                setShowHistory(false);
              }}
              className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Geçmişi Temizle
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setResult(item);
                  setShowHistory(false);
                  setShowHint(false);
                }}
                className="p-3 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-left transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                  <span className="text-[#0D84FF] dark:text-sky-400 truncate">
                    {item.grade} · {item.detectedSubject}
                  </span>
                  <span className="text-slate-400 shrink-0">
                    {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#0D1B2A] dark:text-white truncate">
                  {item.detectedTopic}
                </div>
                <div className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6] line-clamp-1">
                  Cevap: {item.finalAnswer}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Input Form */}
      <form onSubmit={handleSolveQuestion} className="rounded-[28px] soft-glass-card p-4 sm:p-6 space-y-5">
        {/* Step 1: Grade Level Selector */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
              1. Hangi Sınıf Seviyesine Göre Çözülsün?
            </label>
            <span className="text-[11px] font-semibold text-[#0D84FF] dark:text-sky-400">
              Üst sınıf formülü kullanılmaz
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SOLVER_GRADES.map((g) => {
              const active = selectedGrade === g.grade;
              return (
                <button
                  key={g.grade}
                  type="button"
                  onClick={() => setSelectedGrade(g.grade)}
                  className={`min-h-[44px] px-3 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-[#0D84FF] text-white shadow-none'
                      : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>{g.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="px-3.5 py-2.5 rounded-2xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[11.5px] font-medium text-[#283B54] dark:text-[#E2EBFA] flex items-start gap-2">
            <BookOpen className="w-4 h-4 text-[#0D84FF] dark:text-sky-400 shrink-0 mt-0.5" />
            <span>
              <strong className="font-bold text-[#0D84FF] dark:text-sky-300">{activeGradeMeta.grade}:</strong>{' '}
              {activeGradeMeta.pedagogyNote}
            </span>
          </div>
        </div>

        {/* Step 2: Question Photo Capture / Upload */}
        <div className="space-y-2.5">
          <label className="text-xs font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block">
            2. Soru Fotoğrafı Yükle veya Kamerayla Çek
          </label>

          {/* Hidden File Inputs */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {previewUrl ? (
            <div className="relative rounded-3xl overflow-hidden border border-[#C4D1E6] dark:border-[#26354E] bg-[#E8F0FE] dark:bg-[#111827] p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Fotoğraf Analize Hazır
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-3 py-1.5 min-h-[38px] rounded-full soft-glass-sub text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#0D84FF]" />
                    <span>Yeniden Çek</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="px-3 py-1.5 min-h-[38px] rounded-full bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Kaldır</span>
                  </button>
                </div>
              </div>
              <div className="max-h-[320px] flex items-center justify-center overflow-hidden rounded-2xl bg-white dark:bg-[#151F32]">
                <img
                  src={previewUrl}
                  alt="Yüklenen soru fotoğrafı"
                  className="max-h-[310px] w-auto object-contain rounded-xl"
                />
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageFile(file);
              }}
              className={`rounded-3xl border-2 border-dashed p-5 sm:p-7 text-center transition-colors space-y-4 ${
                isDragging
                  ? 'border-[#0D84FF] bg-sky-50 dark:bg-[#173054]'
                  : 'border-[#A8BBD6] dark:border-[#2D4060] bg-[#EFF4FF] dark:bg-[#111827]'
              }`}
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 flex items-center justify-center">
                <ImagePlus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                  Test kitabı, defter veya ekran görüntüsü ekle
                </p>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Telefondan doğrudan kamera açabilir, galeriden seçebilir veya bilgisayardan Ctrl+V ile yapıştırabilirsin.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-none"
                >
                  <Camera className="w-4 h-4" />
                  <span>Kamerayla Fotoğraf Çek</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[44px] px-5 py-2.5 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#0D84FF]" />
                  <span>Galeriden / Dosyadan Seç</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Step 3: Optional Subject & Student Note */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block">
              3. Ders (İsteğe Bağlı)
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {SOLVER_SUBJECTS.map((subj) => {
                const active = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-[#0D84FF] text-white shadow-xs'
                      : 'soft-glass-sub text-[#283B54] dark:text-[#B4C8E6] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="solver-student-note"
            className="text-xs font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block"
          >
            Takıldığın Yer veya Ek Not (İsteğe Bağlı)
          </label>
          <textarea
            id="solver-student-note"
            rows={2}
            value={studentNote}
            onChange={(e) => setStudentNote(e.target.value)}
            maxLength={600}
            placeholder="Örn: C şıkkını nasıl bulduğumuzu anlamadım veya bu soruyu yazılıya göre anlat..."
            className="w-full px-4 py-3 rounded-2xl soft-glass-sub text-xs sm:text-[13px] font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D84FF] resize-none"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        <button
          type="submit"
          disabled={isSolving || (!imageBase64 && studentNote.trim().length < 8)}
          className="min-h-[48px] px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-none"
        >
          {isSolving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{selectedGrade} Seviyesinde Çözülüyor...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{selectedGrade} Seviyesine Göre Çöz</span>
            </>
          )}
        </button>

        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setStudentNote('');
              handleClearImage();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Yeni Soru Sor</span>
          </button>
        )}
      </div>
    </form>

    {/* Solution Output */}
    {result && (
      <section
        aria-label="Soru Çözüm Adımları"
        className="rounded-[30px] soft-glass-card p-4 sm:p-6 space-y-5 border border-[#0D84FF]"
      >
        {/* Meta Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C4D1E6] dark:border-[#26354E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0D84FF] text-white text-xs font-bold">
              {result.grade}
            </span>
            <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-[#231C3A] text-indigo-700 dark:text-indigo-300 text-xs font-bold">
              {result.detectedSubject}
            </span>
            <span className="px-3 py-1 rounded-full soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] text-xs font-bold">
              {result.detectedTopic}
            </span>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            {result.gradeFitNote}
          </span>
        </div>

        {/* Extracted Question */}
        {result.extractedQuestion && (
          <div className="rounded-2xl soft-glass-sub p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
              Sorunun Özeti
            </div>
            <p className="text-xs sm:text-[13px] font-medium text-[#16263D] dark:text-[#E2EBFA] leading-relaxed">
              {result.extractedQuestion}
            </p>
          </div>
        )}

        {/* Collapsible Hint Before Answer */}
        {result.hintBeforeSolution && (
          <div className="rounded-2xl bg-amber-50 dark:bg-[#2B2010] border border-amber-300 dark:border-amber-700 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>Önce Kendin Denemek İster misin?</span>
              </div>
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="px-3 py-1 rounded-full bg-amber-200 dark:bg-[#3F2F14] hover:bg-amber-300 dark:hover:bg-[#4F3B1A] text-amber-900 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {showHint ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Gizle</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>İpucunu Göster</span>
                  </>
                )}
              </button>
            </div>
            {showHint && (
              <p className="text-xs font-medium text-[#16263D] dark:text-[#E2EBFA] leading-relaxed">
                {result.hintBeforeSolution}
              </p>
            )}
          </div>
        )}

        {/* Step-by-Step Solution Cards */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
            Adım Adım Çözüm ({result.steps.length} Adım)
          </h2>
          <div className="space-y-2.5">
            {result.steps.map((step, idx) => (
              <div
                key={`${step.stepNumber}-${idx}`}
                className="rounded-2xl soft-glass-sub p-3.5 sm:p-4 flex items-start gap-3"
              >
                <div className="w-7 h-7 rounded-full bg-[#0D84FF] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {step.stepNumber || idx + 1}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-xs sm:text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                    {step.title}
                  </div>
                  <p className="text-xs sm:text-[13px] font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed whitespace-pre-line">
                    {step.explanation}
                  </p>
                  {step.mathOrKeyExpression && (
                    <div className="inline-block px-3 py-1.5 rounded-xl bg-white dark:bg-[#111827] border border-[#0D84FF] font-mono text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                      {step.mathOrKeyExpression}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Final Answer Highlight */}
        <div className="rounded-3xl bg-emerald-50 dark:bg-[#102E23] border border-emerald-400 dark:border-emerald-700 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Doğru Sonuç
              </div>
              <div className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                {result.finalAnswer}
              </div>
            </div>
          </div>

          {onOpenRobiChat && (
            <button
              type="button"
              onClick={onOpenRobiChat}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
            >
              <Bot className="w-4 h-4" />
              <span>Robi&apos;ye Ek Soru Sor</span>
            </button>
          )}
        </div>

        {/* Common Mistake & Exam Tip */}
        {result.commonMistakeWarning && (
          <div className="rounded-2xl bg-violet-50 dark:bg-[#231C3A] border border-violet-300 dark:border-violet-700 p-3.5 flex items-start gap-2.5 text-xs font-medium text-[#283B54] dark:text-[#E2EBFA]">
            <Sparkles className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-violet-700 dark:text-violet-300">
                Dikkat &amp; Sınav Püf Noktası:{' '}
              </strong>
              {result.commonMistakeWarning}
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
};
