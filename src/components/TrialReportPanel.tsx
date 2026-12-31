import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Sparkles,
  HeartHandshake,
  Target,
  Calendar,
  FileDown,
  History,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Clock,
  Lightbulb,
  Compass,
  Award,
  ArrowRight,
  BookmarkCheck,
  RotateCcw,
} from 'lucide-react';
import {
  SavedScheduleItem,
  TrialReportItem,
  TrialSubjectResult,
  User,
} from '../types';
import { exportTrialReportToPDF } from '../utils/pdfExport';
import { generateTrialReportWithGemini } from '../services/geminiClient';
import { upsertLocalSchedule } from '../utils/localSchedules';
import { HyperIconTile } from './HyperWidgets';
import type { AppTab } from './HomePage';

interface TrialReportPanelProps {
  user: User | null;
  onNavigate: (tab: AppTab) => void;
  onScheduleSaved?: (schedule: SavedScheduleItem) => void;
  onStreakTouch?: () => void;
}

const GRADE_OPTIONS = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];

interface DefaultSubjectPreset {
  subject: string;
  questionCount: number;
}

const DEFAULT_SUBJECTS_BY_GRADE: Record<string, DefaultSubjectPreset[]> = {
  '5. Sınıf': [
    { subject: 'Türkçe', questionCount: 15 },
    { subject: 'Matematik', questionCount: 15 },
    { subject: 'Fen Bilimleri', questionCount: 15 },
    { subject: 'Sosyal Bilgiler', questionCount: 10 },
    { subject: 'İngilizce', questionCount: 10 },
    { subject: 'Din Kültürü ve A.B.', questionCount: 10 },
  ],
  '6. Sınıf': [
    { subject: 'Türkçe', questionCount: 15 },
    { subject: 'Matematik', questionCount: 15 },
    { subject: 'Fen Bilimleri', questionCount: 15 },
    { subject: 'Sosyal Bilgiler', questionCount: 10 },
    { subject: 'İngilizce', questionCount: 10 },
    { subject: 'Din Kültürü ve A.B.', questionCount: 10 },
  ],
  '7. Sınıf': [
    { subject: 'Türkçe', questionCount: 20 },
    { subject: 'Matematik', questionCount: 20 },
    { subject: 'Fen Bilimleri', questionCount: 20 },
    { subject: 'Sosyal Bilgiler', questionCount: 10 },
    { subject: 'İngilizce', questionCount: 10 },
    { subject: 'Din Kültürü ve A.B.', questionCount: 10 },
  ],
  '8. Sınıf (LGS)': [
    { subject: 'Türkçe', questionCount: 20 },
    { subject: 'T.C. İnkılap Tarihi', questionCount: 10 },
    { subject: 'Din Kültürü ve A.B.', questionCount: 10 },
    { subject: 'İngilizce', questionCount: 10 },
    { subject: 'Matematik', questionCount: 20 },
    { subject: 'Fen Bilimleri', questionCount: 20 },
  ],
};

const MOOD_CHIPS = [
  'Motivasyonum Yüksek',
  'Heyecanlı / Stresli',
  'Süre Yetmedi',
  'Dikkat Hatası Yaptım',
  'Yorgun Hissettim',
  'Matematikte Zorlandım',
  'Türkçe Paragraflar Uzun Geldi',
  'Beklediğimden İyi',
  'Kararsız Kaldığım Şıklar Oldu',
];

const WISH_CHIPS = [
  'Yanlış yaptığım konuları öne al',
  'Hafta içi akşamları 2 saatlik program yap',
  'Sınav stresi ve kaygı azaltma taktiği ver',
  'Süre yönetimi ve turlama tekniği ekle',
  'Yeni nesil soru çözüm pratiği koy',
  'Hafta sonu deneme ve tekrar günü ayarla',
];

function createDefaultRows(grade: string): TrialSubjectResult[] {
  const presets = DEFAULT_SUBJECTS_BY_GRADE[grade] || DEFAULT_SUBJECTS_BY_GRADE['8. Sınıf (LGS)'];
  return presets.map((p) => ({
    subject: p.subject,
    questionCount: p.questionCount,
    correct: 0,
    wrong: 0,
    blank: p.questionCount,
    net: 0,
    topicNotes: '',
  }));
}

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const TrialReportPanel: React.FC<TrialReportPanelProps> = ({
  user,
  onNavigate,
  onScheduleSaved,
  onStreakTouch,
}) => {
  const initialGrade = GRADE_OPTIONS.includes(user?.grade || '')
    ? (user!.grade as string)
    : '8. Sınıf (LGS)';

  const [viewMode, setViewMode] = useState<'create' | 'history' | 'result'>('create');
  const [resultTab, setResultTab] = useState<'report' | 'advice' | 'schedule'>('report');

  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(getTodayIso());
  const [grade, setGrade] = useState(initialGrade);
  const [targetScoreOrGoal, setTargetScoreOrGoal] = useState('');
  const [rows, setRows] = useState<TrialSubjectResult[]>(() => createDefaultRows(initialGrade));
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [feelingsText, setFeelingsText] = useState('');
  const [wishesText, setWishesText] = useState('');
  const [autoSaveSchedule, setAutoSaveSchedule] = useState(true);

  const [savedReports, setSavedReports] = useState<TrialReportItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [savingScheduleId, setSavingScheduleId] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<TrialReportItem | null>(null);

  const reportsStorageKey = `okulgo_trial_reports_v1_${user?.id || 'guest'}`;

  useEffect(() => {
    setLoadingHistory(true);
    try {
      const raw = localStorage.getItem(reportsStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setSavedReports(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedReports([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [reportsStorageKey]);

  const persistReports = (list: TrialReportItem[]) => {
    try {
      localStorage.setItem(reportsStorageKey, JSON.stringify(list.slice(0, 40)));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleGradeChange = (nextGrade: string) => {
    setGrade(nextGrade);
    const allZero = rows.every((r) => r.correct === 0 && r.wrong === 0);
    if (allZero) {
      setRows(createDefaultRows(nextGrade));
    }
  };

  const updateRowField = (
    idx: number,
    field: 'subject' | 'questionCount' | 'correct' | 'wrong' | 'blank' | 'topicNotes',
    value: string | number
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'subject' || field === 'topicNotes') {
          return { ...row, [field]: String(value) };
        }
        const num = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
        const next = { ...row, [field]: num };
        if (field === 'correct' || field === 'wrong') {
          const totalUsed = next.correct + next.wrong;
          if (totalUsed > next.questionCount) {
            next.questionCount = totalUsed;
          }
          next.blank = Math.max(0, next.questionCount - totalUsed);
        } else if (field === 'questionCount') {
          const totalUsed = next.correct + next.wrong;
          if (next.questionCount < totalUsed) {
            next.questionCount = totalUsed;
          }
          next.blank = Math.max(0, next.questionCount - totalUsed);
        }
        next.net = Math.round((next.correct - next.wrong / 3) * 100) / 100;
        return next;
      })
    );
  };

  const handleAddSubjectRow = () => {
    setRows((prev) => [
      ...prev,
      {
        subject: 'Ek Ders / Bölüm',
        questionCount: 10,
        correct: 0,
        wrong: 0,
        blank: 10,
        net: 0,
        topicNotes: '',
      },
    ]);
  };

  const handleRemoveSubjectRow = (idx: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleMoodChip = (chip: string) => {
    setSelectedMoods((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]
    );
  };

  const appendWishChip = (chip: string) => {
    setWishesText((prev) => {
      const trimmed = prev.trim();
      if (trimmed.toLocaleLowerCase('tr-TR').includes(chip.toLocaleLowerCase('tr-TR'))) {
        return prev;
      }
      return trimmed ? `${trimmed}\n- ${chip}` : `- ${chip}`;
    });
  };

  const liveTotals = useMemo(() => {
    const totalQuestions = rows.reduce((s, r) => s + Math.max(r.questionCount, r.correct + r.wrong + r.blank), 0);
    const totalCorrect = rows.reduce((s, r) => s + r.correct, 0);
    const totalWrong = rows.reduce((s, r) => s + r.wrong, 0);
    const totalBlank = rows.reduce((s, r) => s + r.blank, 0);
    const totalNet = Math.round((totalCorrect - totalWrong / 3) * 100) / 100;
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    return { totalQuestions, totalCorrect, totalWrong, totalBlank, totalNet, accuracy };
  }, [rows]);

  const submitAnalysis = async () => {
    if (generating) return;

    setError(null);
    setNotice(null);

    if (liveTotals.totalCorrect + liveTotals.totalWrong === 0) {
      setError('Lütfen en az bir ders için doğru veya yanlış soru sayısı giriniz.');
      return;
    }

    if (selectedMoods.length === 0 && !feelingsText.trim() && !wishesText.trim()) {
      setError('Yapay zekânın sana özel tavsiye raporu ve çalışma programı hazırlayabilmesi için hissettiklerinden veya isteklerinden en az birini paylaşmalısın.');
      return;
    }

    setGenerating(true);
    try {
      const data = await generateTrialReportWithGemini({
        userId: user?.id || 'guest',
        studentName: user?.name,
        examTitle: examTitle.trim() || `${grade} Deneme Sınavı`,
        examDate,
        grade,
        targetScoreOrGoal: targetScoreOrGoal.trim(),
        subjectResults: rows,
        moodTags: selectedMoods,
        feelingsText: feelingsText.trim(),
        wishesText: wishesText.trim(),
      });

      if (autoSaveSchedule && data.savedSchedule) {
        upsertLocalSchedule(user?.id, data.savedSchedule);
      }

      setActiveReport(data.report);
      setSavedReports((prev) => {
        const next = [data.report, ...prev.filter((item) => item.id !== data.report.id)];
        persistReports(next);
        return next;
      });
      setViewMode('result');
      setResultTab('report');
      if (autoSaveSchedule && data.savedSchedule && onScheduleSaved) {
        onScheduleSaved(data.savedSchedule);
      }
      if (onStreakTouch) {
        onStreakTouch();
      }
      setNotice(
        data.savedSchedule
          ? 'Deneme raporun, tavsiye raporun ve çalışma programın hazırlandı ve Çalışma Programım listene kaydedildi.'
          : 'Deneme raporun, tavsiye raporun ve kişisel çalışma programın hazır!'
      );
    } catch (err: any) {
      setError(err?.message || 'Rapor oluşturulurken bir bağlantı hatası yaşandı.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitAnalysis();
  };

  const handleSaveScheduleToAccount = async (report: TrialReportItem) => {
    if (savingScheduleId) return;
    setSavingScheduleId(report.id);
    setError(null);
    try {
      if (!report.studySchedule) {
        throw new Error('Bu raporda kaydedilecek çalışma programı bulunamadı.');
      }
      const savedSchedule: SavedScheduleItem = {
        id: report.savedScheduleId || `sch_trial_${report.id}`,
        userId: user?.id || report.userId || 'guest',
        title: `${report.examTitle} Planı`,
        createdAt: new Date().toISOString(),
        grade: report.grade,
        timetableData: {
          studyMode: report.studySchedule.studyMode,
          lgsTarget: report.targetScoreOrGoal,
        },
        aiSchedule: report.studySchedule,
      };
      upsertLocalSchedule(user?.id, savedSchedule);

      const updated: TrialReportItem = {
        ...report,
        savedScheduleId: savedSchedule.id,
      };
      setActiveReport(updated);
      setSavedReports((prev) => {
        const next = prev.map((r) => (r.id === updated.id ? updated : r));
        persistReports(next);
        return next;
      });
      if (onScheduleSaved) {
        onScheduleSaved(savedSchedule);
      }
      setNotice(
        report.savedScheduleId
          ? 'Bu çalışma programı zaten Çalışma Programım listende kayıtlı.'
          : 'Program Çalışma Programım listene kaydedildi!'
      );
    } catch (err: any) {
      setError(err?.message || 'Program kaydedilirken bir hata oluştu.');
    } finally {
      setSavingScheduleId(null);
    }
  };

  const handleDeleteReport = async (id: string) => {
    setSavedReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      persistReports(next);
      return next;
    });
    if (activeReport?.id === id) {
      setActiveReport(null);
      setViewMode('create');
    }
  };

  const handleExportPdf = async (report: TrialReportItem) => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportTrialReportToPDF(report, user?.name);
    } catch (err: any) {
      setError(err?.message || 'PDF raporu oluşturulurken bir hata oluştu.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <HyperIconTile
              shape="squircle"
              bgClass="bg-[#0D84FF] text-white"
              sizeClass="w-13 h-13 sm:w-14 sm:h-14"
            >
              <ClipboardList className="w-7 h-7" />
            </HyperIconTile>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Deneme Koçu · Rapor, Tavsiye &amp; Kişisel Program</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white tracking-tight">
                Deneme Raporu
              </h1>
              <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-2xl">
                Deneme sonuçlarını, sınav sırasındaki hissettiklerini ve hedeflerini yaz; yapay zekâ senin için analiz raporu, psikolojik/akademik tavsiye raporu ve haftalık çalışma programı hazırlasın.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setViewMode('create');
                setError(null);
              }}
              className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                viewMode === 'create'
                  ? 'bg-[#0D84FF] text-white'
                  : 'bg-[#E8F0FE] dark:bg-[#1D2A42] text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#243452]'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Deneme Analizi</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('history')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                viewMode === 'history'
                  ? 'bg-[#0D84FF] text-white'
                  : 'bg-[#E8F0FE] dark:bg-[#1D2A42] text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#243452]'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Geçmiş Raporlar ({savedReports.length})</span>
            </button>

            {activeReport && (
              <button
                type="button"
                onClick={() => setViewMode('result')}
                className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  viewMode === 'result'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Son Raporu Gör</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
            <span>{error}</span>
          </div>
          {viewMode === 'create' && !generating && (
            <button
              type="button"
              onClick={() => void submitAnalysis()}
              className="min-h-[44px] px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tekrar Dene</span>
            </button>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-200 flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* CREATE VIEW */}
      {viewMode === 'create' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Exam Meta & Subject Results */}
          <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 flex items-center justify-center font-extrabold text-sm">
                  1
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                    Deneme Bilgileri ve Ders Sonuçları
                  </h2>
                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    3 yanlış 1 doğruyu götürecek şekilde netlerin otomatik hesaplanır.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRows(createDefaultRows(grade))}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#E8F0FE] dark:bg-[#1D2A42] hover:bg-[#D0DFF7] dark:hover:bg-[#243452] text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Dersleri Sıfırla</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                  Deneme Adı
                </label>
                <input
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Örn: 3. LGS Kurumsal Deneme"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                  Deneme Tarihi
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                  Sınıf Düzeyi
                </label>
                <select
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g} className="bg-white dark:bg-[#151F32]">
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5">
                  Hedef Net / Puan (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={targetScoreOrGoal}
                  onChange={(e) => setTargetScoreOrGoal(e.target.value)}
                  placeholder="Örn: 78 Net / 465 Puan"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Subject Inputs Grid */}
            <div className="space-y-2.5">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                >
                  <div className="lg:col-span-3">
                    <label className="block text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
                      Ders
                    </label>
                    <input
                      type="text"
                      value={row.subject}
                      onChange={(e) => updateRowField(idx, 'subject', e.target.value)}
                      className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-bold text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2 lg:col-span-5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
                        Soru
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={row.questionCount}
                        onChange={(e) => updateRowField(idx, 'questionCount', e.target.value)}
                        className="w-full px-2.5 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-bold text-center text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                        Doğru
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.correct}
                        onChange={(e) => updateRowField(idx, 'correct', e.target.value)}
                        className="w-full px-2.5 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-emerald-300 dark:border-emerald-800 text-sm font-extrabold text-center text-emerald-700 dark:text-emerald-300 focus:border-[#0D84FF] focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-rose-600 dark:text-rose-400 mb-1">
                        Yanlış
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.wrong}
                        onChange={(e) => updateRowField(idx, 'wrong', e.target.value)}
                        className="w-full px-2.5 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-rose-300 dark:border-rose-800 text-sm font-extrabold text-center text-rose-700 dark:text-rose-300 focus:border-[#0D84FF] focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
                        Boş
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.blank}
                        onChange={(e) => updateRowField(idx, 'blank', e.target.value)}
                        className="w-full px-2.5 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-bold text-center text-[#283B54] dark:text-[#B4C8E6] focus:border-[#0D84FF] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
                        Hatalı / Eksik Konu Notu (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={row.topicNotes || ''}
                        onChange={(e) => updateRowField(idx, 'topicNotes', e.target.value)}
                        placeholder="Örn: Üslü sayılar, paragraf..."
                        className="w-full px-3 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                      />
                    </div>

                    <div className="px-3 py-2 min-h-[44px] rounded-xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-center min-w-[74px] flex flex-col justify-center shrink-0">
                      <span className="text-[10px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] leading-none">
                        Net
                      </span>
                      <span className="text-sm font-extrabold text-[#0D84FF] dark:text-sky-300 tabular-nums mt-0.5">
                        {row.net.toFixed(2)}
                      </span>
                    </div>

                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSubjectRow(idx)}
                        aria-label={`${row.subject} satırını kaldır`}
                        className="p-2.5 min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#151F32] hover:bg-rose-100 dark:hover:bg-[#3A1624] border border-[#C4D1E6] dark:border-[#26354E] text-[#5A6D88] hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleAddSubjectRow}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#E8F0FE] dark:bg-[#1D2A42] hover:bg-[#D0DFF7] dark:hover:bg-[#243452] text-xs font-bold text-[#16263D] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#0D84FF]" />
                <span>Ders Satırı Ekle</span>
              </button>

              {/* Live Totals Summary Bar */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-4 py-2.5 rounded-2xl bg-[#E8F0FE] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-bold tabular-nums">
                <span className="text-[#445369] dark:text-[#B4C8E6]">
                  Toplam: <strong className="text-[#0D1B2A] dark:text-white">{liveTotals.totalQuestions} Soru</strong>
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {liveTotals.totalCorrect} D
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  {liveTotals.totalWrong} Y
                </span>
                <span className="text-[#5A6D88] dark:text-[#9FB0CC]">
                  {liveTotals.totalBlank} B
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#0D84FF] text-white">
                  {liveTotals.totalNet.toFixed(2)} Net (%{liveTotals.accuracy})
                </span>
              </div>
            </div>
          </div>

          {/* Feelings & Wishes Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Feelings */}
            <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                    2. Sınavda &amp; Sonrasında Neler Hissettin?
                  </h2>
                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    Stres, süre darlığı, dikkat dağınıklığı ya da sevincini seçip yazabilirsin.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {MOOD_CHIPS.map((chip) => {
                  const active = selectedMoods.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleMoodChip(chip)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#0D84FF] border-[#0D84FF] text-white'
                          : 'bg-[#E8F0FE] dark:bg-[#1D2A42] border-[#C4D1E6] dark:border-[#26354E] text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF]'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="trial-feelings-text"
                  className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5"
                >
                  Hissettiklerini Kendi Cümlelerinle Yaz
                </label>
                <textarea
                  id="trial-feelings-text"
                  rows={4}
                  value={feelingsText}
                  onChange={(e) => setFeelingsText(e.target.value)}
                  placeholder="Örn: Matematik bölümüne geçince biraz heyecanlandım, son 5 soruya vaktim yetmedi. Fen sorularında ise iki şık arasında kaldım..."
                  className="w-full p-3.5 rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none resize-y"
                />
              </div>
            </div>

            {/* Wishes & AI Instructions */}
            <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-[#2B2010] text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                    3. İsteklerin &amp; AI&apos;dan Beklentilerin
                  </h2>
                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    Nasıl bir çalışma programı ve tavsiye istediğini belirt.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {WISH_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => appendWishChip(chip)}
                    className="min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF] cursor-pointer transition-colors"
                  >
                    + {chip}
                  </button>
                ))}
              </div>

              <div>
                <label
                  htmlFor="trial-wishes-text"
                  className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] mb-1.5"
                >
                  İsteklerini ve Özel Koşullarını Yaz
                </label>
                <textarea
                  id="trial-wishes-text"
                  rows={4}
                  value={wishesText}
                  onChange={(e) => setWishesText(e.target.value)}
                  placeholder="Örn: Hafta içi okuldan 16.00'da geliyorum, akşam 17.30–20.00 arası çalışabilirim. Matematik yeni nesil sorulara ağırlık veren ve sınav stresimi azaltan bir program istiyorum..."
                  className="w-full p-3.5 rounded-2xl bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-sm font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none resize-y"
                />
              </div>
            </div>
          </div>

          {/* Submit Bar */}
          <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSaveSchedule}
                onChange={(e) => setAutoSaveSchedule(e.target.checked)}
                className="mt-1 w-4 h-4 rounded accent-[#0D84FF] cursor-pointer"
              />
              <div>
                <span className="text-xs sm:text-sm font-bold text-[#0D1B2A] dark:text-white block">
                  Oluşturulan haftalık programı &quot;Çalışma Programım&quot; listeme otomatik kaydet
                </span>
                <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Böylece haftalık programına doğrudan Çalışma Programım sekmesinden de ulaşabilirsin.
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={generating}
              className="min-h-[48px] px-7 py-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-none shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {generating
                  ? 'AI Rapor, Tavsiye & Program Hazırlanıyor...'
                  : 'AI Rapor, Tavsiye & Program Oluştur'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* RESULT VIEW */}
      {viewMode === 'result' && activeReport && (
        <div className="space-y-5">
          {/* Top Metrics & Actions */}
          <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                  <span>{activeReport.grade}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeReport.examDate}</span>
                  {activeReport.targetScoreOrGoal && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Hedef: {activeReport.targetScoreOrGoal}</span>
                    </>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white">
                  {activeReport.examTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleExportPdf(activeReport)}
                  disabled={exportingPdf}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#E8F0FE] dark:bg-[#1D2A42] hover:bg-[#D0DFF7] dark:hover:bg-[#243452] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-[#0D84FF]" />
                  <span>{exportingPdf ? 'PDF Hazırlanıyor...' : 'Tam Raporu PDF İndir'}</span>
                </button>

                {activeReport.savedScheduleId ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('view')}
                    className="min-h-[44px] px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <BookmarkCheck className="w-4 h-4" />
                    <span>Çalışma Programım&apos;da Aç</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSaveScheduleToAccount(activeReport)}
                    disabled={savingScheduleId === activeReport.id}
                    className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>
                      {savingScheduleId === activeReport.id
                        ? 'Kaydediliyor...'
                        : 'Programı Hesabıma Kaydet'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E]">
                <div className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">Toplam Net</div>
                <div className="text-xl font-extrabold text-[#0D84FF] dark:text-sky-400 tabular-nums mt-0.5">
                  {activeReport.totalNet.toFixed(2)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E]">
                <div className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">İsabet Oranı</div>
                <div className="text-xl font-extrabold text-[#0D1B2A] dark:text-white tabular-nums mt-0.5">
                  %{activeReport.overallAccuracyPercent}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-800">
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Doğru</div>
                <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  {activeReport.totalCorrect}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-800">
                <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Yanlış</div>
                <div className="text-xl font-extrabold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                  {activeReport.totalWrong}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E]">
                <div className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">Boş</div>
                <div className="text-xl font-extrabold text-[#283B54] dark:text-[#E2EBFA] tabular-nums mt-0.5">
                  {activeReport.totalBlank}
                </div>
              </div>
            </div>

            {/* 3-Tab Switcher: Rapor | Tavsiye Raporu | Çalışma Programı */}
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { id: 'report' as const, label: '1. Deneme Analiz Raporu', icon: BookOpen },
                { id: 'advice' as const, label: '2. Tavsiye Raporu (Duygu & İstek)', icon: HeartHandshake },
                { id: 'schedule' as const, label: '3. Haftalık Çalışma Programı', icon: Calendar },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = resultTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setResultTab(tab.id)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'bg-[#E8F0FE] dark:bg-[#1D2A42] text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#243452]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RESULT TAB 1: ANALIZ RAPORU */}
          {resultTab === 'report' && (
            <div className="space-y-5">
              <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
                <h3 className="text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                  Genel Değerlendirme Özeti
                </h3>
                <p className="text-sm font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
                  {activeReport.reportSummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Güçlü Yönlerin</span>
                    </div>
                    <ul className="space-y-1.5 text-xs font-medium text-[#16263D] dark:text-[#E2EBFA]">
                      {activeReport.strengths.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-800 space-y-2">
                    <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                      <Target className="w-4 h-4" />
                      <span>Öncelikli Gelişim Alanların</span>
                    </div>
                    <ul className="space-y-1.5 text-xs font-medium text-[#16263D] dark:text-[#E2EBFA]">
                      {activeReport.priorityAreas.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-bold text-amber-600 dark:text-amber-400">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Subject-by-subject diagnosis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeReport.subjectAnalyses.map((item, idx) => {
                  const statusBadge =
                    item.status === 'Çok İyi'
                      ? 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                      : item.status === 'Gelişime Açık'
                      ? 'bg-amber-100 dark:bg-[#2B2010] text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-rose-100 dark:bg-[#3A1624] text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700';
                  return (
                    <div
                      key={idx}
                      className="rounded-[24px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                          {item.subject}
                        </h4>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusBadge}`}>
                          {item.status} · {item.net.toFixed(2)} Net (%{item.accuracyPercent})
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
                        {item.diagnosis}
                      </p>
                      <div className="p-3 rounded-xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-semibold text-[#0D84FF] dark:text-sky-300 flex items-start gap-2">
                        <ArrowRight className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{item.recommendedAction}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* RESULT TAB 2: TAVSIYE RAPORU */}
          {resultTab === 'advice' && (
            <div className="space-y-5">
              {/* Empathy & Student Echo */}
              <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                      Koçundan Sana Özel Tavsiye Raporu
                    </h3>
                    <p className="text-sm font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
                      {activeReport.adviceReport.empathyMessage}
                    </p>
                  </div>
                </div>

                {activeReport.moodTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeReport.moodTags.map((m) => (
                      <span
                        key={m}
                        className="px-3 py-1 rounded-full bg-[#E8F0FE] dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#26354E] text-[11px] font-bold text-[#283B54] dark:text-[#E2EBFA]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                  <div className="p-4 rounded-2xl bg-rose-50 dark:bg-[#2B1520] border border-rose-200 dark:border-rose-900 space-y-2">
                    <div className="text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                      <HeartHandshake className="w-4 h-4" />
                      <span>Hissettiklerine Özel Rehberlik</span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#16263D] dark:text-[#E2EBFA] leading-relaxed">
                      {activeReport.adviceReport.responseToFeelings}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-50 dark:bg-[#14233C] border border-sky-200 dark:border-[#263F66] space-y-2">
                    <div className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-300 flex items-center gap-1.5">
                      <Compass className="w-4 h-4" />
                      <span>İsteklerine &amp; Hedeflerine Özel Yol Haritası</span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#16263D] dark:text-[#E2EBFA] leading-relaxed">
                      {activeReport.adviceReport.responseToWishes}
                    </p>
                  </div>
                </div>
              </div>

              {/* Categorized Advice Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeReport.adviceReport.recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="rounded-[24px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 space-y-2.5"
                  >
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-100 dark:bg-[#2B2010] text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                      {rec.category}
                    </span>
                    <h4 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                      {rec.title}
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
                      {rec.guidance}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-[24px] bg-[#0B2D6B] text-white p-5 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-sm font-bold leading-relaxed">
                  {activeReport.adviceReport.motivationalClosing}
                </p>
              </div>
            </div>
          )}

          {/* RESULT TAB 3: CALISMA PROGRAMI */}
          {resultTab === 'schedule' && (
            <div className="space-y-5">
              <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#0D1B2A] dark:text-white">
                      {activeReport.studySchedule.programTitle}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] mt-1">
                      {activeReport.studySchedule.summaryAdvice}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="px-3 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{activeReport.studySchedule.totalWeeklyHours} Saat / Hafta</span>
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-[#E8F0FE] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] text-[#283B54] dark:text-[#E2EBFA] text-xs font-bold">
                      {activeReport.studySchedule.pomodoroPattern}
                    </span>
                  </div>
                </div>

                {/* Subject Breakdown Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                  {activeReport.studySchedule.subjectBreakdown.map((sb, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#0D1B2A] dark:text-white">
                          {sb.subjectName}
                        </span>
                        <span className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                          {sb.weeklyHours} saat
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6]">
                        {sb.focusedMebTopics.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7-Day Weekly Plan Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeReport.studySchedule.weeklyDays.map((day, dIdx) => (
                  <div
                    key={dIdx}
                    className="rounded-[24px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#C4D1E6] dark:border-[#26354E]">
                      <h4 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                        {day.dayName}
                      </h4>
                      <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                        {day.timeSlots.length} Çalışma Bloğu
                      </span>
                    </div>

                    <div className="space-y-2">
                      {day.timeSlots.map((slot, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-3 rounded-xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                              {slot.timeRange}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] text-[10px] font-bold text-[#283B54] dark:text-[#E2EBFA]">
                              {slot.activityType} · {slot.durationMinutes} dk
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                            {slot.subject}
                          </div>
                          <div className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6]">
                            {slot.mebTopic}
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 pt-1">
                      {day.dailyMotivation}
                    </p>
                  </div>
                ))}
              </div>

              {activeReport.studySchedule.lgsOrStudyTips.length > 0 && (
                <div className="rounded-[24px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 space-y-2.5">
                  <div className="text-sm font-extrabold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    <span>Program Uygulama İpuçları</span>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm font-medium text-[#283B54] dark:text-[#E2EBFA]">
                    {activeReport.studySchedule.lgsOrStudyTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-[#0D84FF]">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* HISTORY VIEW */}
      {viewMode === 'history' && (
        <div className="rounded-[28px] bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0D1B2A] dark:text-white">
            Kayıtlı Deneme Raporların
          </h2>

          {loadingHistory ? (
            <p className="text-sm font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              Raporların yükleniyor...
            </p>
          ) : savedReports.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] text-center space-y-3">
              <p className="text-sm font-bold text-[#283B54] dark:text-[#E2EBFA]">
                Henüz kayıtlı deneme raporun bulunmuyor.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('create')}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>İlk Deneme Raporunu Oluştur</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedReports.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#EFF4FF] dark:bg-[#111827] border border-[#C4D1E6] dark:border-[#26354E] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400">
                        {item.grade} · {item.examDate}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-xs font-extrabold tabular-nums">
                        {item.totalNet.toFixed(2)} Net
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                      {item.examTitle}
                    </h3>
                    <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] line-clamp-2">
                      {item.reportSummary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReport(item);
                        setViewMode('result');
                        setResultTab('report');
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Raporu Aç</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteReport(item.id)}
                      aria-label="Raporu sil"
                      className="min-h-[40px] min-w-[40px] p-2 rounded-full bg-white dark:bg-[#151F32] hover:bg-rose-100 dark:hover:bg-[#3A1624] border border-[#C4D1E6] dark:border-[#26354E] text-[#5A6D88] hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
