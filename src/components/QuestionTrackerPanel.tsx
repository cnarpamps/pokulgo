import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Target,
  Plus,
  Trash2,
  ScanLine,
  TrendingUp,
  CheckCircle2,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import {
  DailyQuestionLogItem,
  MEB_GRADES_DATA,
  OpticalAnalysisReport,
  User,
} from '../types';
import { refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';
import { getLocalDateKey } from '../utils/streakStorage';

interface QuestionTrackerPanelProps {
  user: User | null;
  isDarkMode?: boolean;
  onUserUpdated?: (user: User) => void;
  onStreakTouch?: () => void;
  onOpenOptical?: () => void;
}

export const QuestionTrackerPanel: React.FC<QuestionTrackerPanelProps> = ({
  user,
  isDarkMode = false,
  onUserUpdated,
  onStreakTouch,
  onOpenOptical,
}) => {
  const activeGrade = user?.grade || '7. Sınıf';
  const gradeSubjects = useMemo(
    () => (MEB_GRADES_DATA[activeGrade] || MEB_GRADES_DATA['7. Sınıf']).subjects.map((s) => s.name),
    [activeGrade]
  );

  const storageKey = `okulgo_question_logs_v1_${user?.id || 'guest'}`;
  const targetStorageKey = `okulgo_question_target_v1_${user?.id || 'guest'}`;

  const [logs, setLogs] = useState<DailyQuestionLogItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [dailyTarget, setDailyTarget] = useState<number>(() => {
    if (user?.dailyQuestionTarget) return user.dailyQuestionTarget;
    try {
      const saved = Number(localStorage.getItem(targetStorageKey));
      return saved >= 10 ? saved : 60;
    } catch {
      return 60;
    }
  });
  const [opticalReports, setOpticalReports] = useState<OpticalAnalysisReport[]>([]);

  // Form states
  const [entryMode, setEntryMode] = useState<'manual' | 'deneme'>('manual');
  const [subject, setSubject] = useState<string>(gradeSubjects[0] || 'Matematik');
  const [dateKey, setDateKey] = useState<string>(getLocalDateKey());
  const [solvedCount, setSolvedCount] = useState<number>(20);
  const [correctCount, setCorrectCount] = useState<number>(17);
  const [wrongCount, setWrongCount] = useState<number>(3);
  const [denemeLabel, setDenemeLabel] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!gradeSubjects.includes(subject)) {
      setSubject(gradeSubjects[0] || 'Matematik');
    }
  }, [gradeSubjects, subject]);

  // Load local optical reports & server logs
  useEffect(() => {
    try {
      const optRaw = localStorage.getItem(`okulgo_optical_reports_${user?.id || 'guest'}`);
      setOpticalReports(optRaw ? JSON.parse(optRaw) : []);
    } catch {
      setOpticalReports([]);
    }

    try {
      const raw = localStorage.getItem(storageKey);
      setLogs(raw ? JSON.parse(raw) : []);
    } catch {
      setLogs([]);
    }
    if (user?.dailyQuestionTarget) {
      setDailyTarget(user.dailyQuestionTarget);
    } else {
      try {
        const saved = Number(localStorage.getItem(targetStorageKey));
        if (saved >= 10) setDailyTarget(saved);
      } catch {
        // ignore
      }
    }
  }, [user, storageKey, targetStorageKey]);

  // Merge manual/deneme logs + Optik AI reports into unified timeline
  const mergedLogs = useMemo<DailyQuestionLogItem[]>(() => {
    const opticalConverted: DailyQuestionLogItem[] = opticalReports.map((rep) => ({
      id: `opt_${rep.reportId}`,
      dateKey: (rep.analyzedAt || new Date().toISOString()).slice(0, 10),
      subject: rep.subject || 'Karma Deneme',
      solvedCount: rep.totalQuestions || 0,
      correctCount: rep.correctCount || 0,
      wrongCount: rep.wrongCount || 0,
      blankCount: rep.blankCount || 0,
      netScore: Number(rep.netScore) || 0,
      source: 'optik',
      label: rep.testSummaryLabel || rep.bookTitle || 'Optik AI Analizi',
      createdAt: rep.analyzedAt || new Date().toISOString(),
    }));
    return [...logs, ...opticalConverted].sort((a, b) =>
      b.dateKey === a.dateKey
        ? b.createdAt.localeCompare(a.createdAt)
        : b.dateKey.localeCompare(a.dateKey)
    );
  }, [logs, opticalReports]);

  const todayKey = getLocalDateKey();
  const todaySolved = useMemo(
    () =>
      mergedLogs
        .filter((l) => l.dateKey === todayKey)
        .reduce((acc, l) => acc + l.solvedCount, 0),
    [mergedLogs, todayKey]
  );

  const totalSolvedAll = useMemo(
    () => mergedLogs.reduce((acc, l) => acc + l.solvedCount, 0),
    [mergedLogs]
  );

  const trialAndOpticalEntries = useMemo(
    () =>
      mergedLogs
        .filter((l) => l.source === 'deneme' || l.source === 'optik')
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.createdAt.localeCompare(b.createdAt)),
    [mergedLogs]
  );

  const netTrendData = useMemo(() => {
    const sourceList =
      trialAndOpticalEntries.length > 0
        ? trialAndOpticalEntries
        : [...mergedLogs].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    return sourceList.slice(-12).map((item, idx) => ({
      name: item.label ? item.label.slice(0, 14) : `${item.dateKey.slice(5)} #${idx + 1}`,
      net: Number(item.netScore.toFixed(2)),
      dogru: item.correctCount,
      yanlis: item.wrongCount,
      sourceLabel:
        item.source === 'optik' ? 'Optik AI' : item.source === 'deneme' ? 'Deneme' : 'Günlük Test',
    }));
  }, [trialAndOpticalEntries, mergedLogs]);

  const subjectChartData = useMemo(() => {
    const map = new Map<string, { solved: number; netSum: number; count: number }>();
    mergedLogs.forEach((l) => {
      const prev = map.get(l.subject) || { solved: 0, netSum: 0, count: 0 };
      map.set(l.subject, {
        solved: prev.solved + l.solvedCount,
        netSum: prev.netSum + l.netScore,
        count: prev.count + 1,
      });
    });
    return Array.from(map.entries()).map(([subj, info]) => ({
      subject: subj.replace('T.C. İnkılap Tarihi', 'İnkılap').replace('Din Kültürü ve A.B.', 'Din K.'),
      soru: info.solved,
      ortalamaNet: Number((info.netSum / Math.max(1, info.count)).toFixed(1)),
    }));
  }, [mergedLogs]);

  const previewBlank = Math.max(0, solvedCount - correctCount - wrongCount);
  const previewNet = Number((correctCount - wrongCount / 3).toFixed(2));
  const dailyProgressPct = Math.min(100, Math.round((todaySolved / Math.max(1, dailyTarget)) * 100));

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || solvedCount <= 0) return;
    setSaving(true);
    setFeedback(null);

    const safeCorrect = Math.max(0, Math.min(solvedCount, correctCount));
    const safeWrong = Math.max(0, Math.min(solvedCount - safeCorrect, wrongCount));
    const safeBlank = Math.max(0, solvedCount - safeCorrect - safeWrong);
    const computedNet = Number((safeCorrect - safeWrong / 3).toFixed(2));
    const subjName = entryMode === 'deneme' && !denemeLabel.trim() ? 'Karma Deneme' : subject;

    try {
      const localItem: DailyQuestionLogItem = {
        id: 'qlog_' + Date.now(),
        dateKey,
        subject: subjName,
        solvedCount,
        correctCount: safeCorrect,
        wrongCount: safeWrong,
        blankCount: safeBlank,
        netScore: computedNet,
        source: entryMode,
        label: denemeLabel.trim() || (entryMode === 'deneme' ? `${subjName} Denemesi` : undefined),
        createdAt: new Date().toISOString(),
      };
      const updated = [localItem, ...logs].slice(0, 300);
      setLogs(updated);
      localStorage.setItem(storageKey, JSON.stringify(updated));

      onStreakTouch?.();
      setDenemeLabel('');
      setFeedback(`Kaydedildi! ${solvedCount} soru · ${computedNet} Net`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    if (id.startsWith('opt_')) return; // Optik entries live in optical archive
    const updated = logs.filter((l) => l.id !== id);
    setLogs(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
  };

  const handleUpdateTarget = async (newTarget: number) => {
    const safe = Math.max(10, Math.min(400, newTarget));
    setDailyTarget(safe);
    localStorage.setItem(targetStorageKey, String(safe));
    if (user) {
      const updatedUser: User = { ...user, dailyQuestionTarget: safe };
      refreshStoredAuth(undefined, updatedUser);
      onUserUpdated?.(updatedUser);
      void syncUserProfileToFirestore(updatedUser);
    }
  };

  const gridStroke = isDarkMode ? '#1E293B' : '#E2E8F0';
  const axisTick = isDarkMode ? '#94A3B8' : '#64748B';

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7">
      {/* Header Banner */}
      <div className="rounded-[30px] soft-glass-card p-4 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0D84FF] dark:text-sky-400">
            <Target className="w-4 h-4" />
            <span>{activeGrade} · Günlük Soru Sayacı &amp; Deneme Net Grafiği</span>
          </div>
          <h1 className="hyper-title text-2xl sm:text-4xl font-bold text-[#0D1B2A] dark:text-white">
            Günlük Soru &amp; Net Takibi
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
            Her gün ders ders çözdüğün soru ve doğru/yanlış sayılarını gir. Optik AI analiz sonuçların da bu grafiğe otomatik eklenir!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenOptical && (
            <button
              type="button"
              onClick={onOpenOptical}
              className="px-5 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold uppercase tracking-wide inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <ScanLine className="w-4 h-4" />
              <span>Optik AI Analiz Ekle</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="rounded-[26px] soft-glass-card p-3.5 sm:p-5 space-y-2">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
            <span>Bugün Çözülen</span>
            <span className="font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">Hedef: {dailyTarget}</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
            {todaySolved} Soru
          </div>
          <div className="h-2.5 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D84FF] transition-all"
              style={{ width: `${dailyProgressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
            <span>Tamamlanma: %{dailyProgressPct}</span>
            <select
              aria-label="Günlük Soru Hedefi"
              value={dailyTarget}
              onChange={(e) => handleUpdateTarget(Number(e.target.value))}
              className="bg-transparent font-bold text-[#0D84FF] dark:text-sky-400 cursor-pointer focus:outline-none"
            >
              {[30, 50, 60, 80, 100, 120, 150, 200].map((v) => (
                <option key={v} value={v} className="bg-white dark:bg-[#111A2C]">
                  Hedef: {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-[26px] soft-glass-card p-3.5 sm:p-5 space-y-1.5">
          <span className="text-[11px] sm:text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] block">Toplam Çözülen</span>
          <div className="text-xl sm:text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
            {totalSolvedAll} Soru
          </div>
          <span className="text-[11px] text-[#0D84FF] dark:text-sky-400 font-bold block">
            {mergedLogs.length} kayıt birleştirildi
          </span>
        </div>

        <div className="rounded-[26px] soft-glass-card p-3.5 sm:p-5 space-y-1.5">
          <span className="text-[11px] sm:text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] block">Optik AI</span>
          <div className="text-xl sm:text-2xl font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
            {opticalReports.length} Analiz
          </div>
          <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block">
            Otomatik senkronize
          </span>
        </div>

        <div className="rounded-[26px] soft-glass-card p-3.5 sm:p-5 space-y-1.5">
          <span className="text-[11px] sm:text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] block">Son Deneme Neti</span>
          <div className="text-xl sm:text-2xl font-bold text-orange-500 dark:text-orange-400 tabular-nums">
            {mergedLogs[0] ? `${mergedLogs[0].netScore} Net` : '—'}
          </div>
          <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] truncate block">
            {mergedLogs[0] ? `${mergedLogs[0].subject} · ${mergedLogs[0].dateKey}` : 'İlk kaydını ekle'}
          </span>
        </div>
      </div>

      {/* Add Question / Deneme Form + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleAddEntry}
          className="lg:col-span-5 rounded-[30px] soft-glass-card p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#0D84FF]" />
              <span>Yeni Soru / Deneme Ekle</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full soft-glass-sub">
            <button
              type="button"
              onClick={() => setEntryMode('manual')}
              className={`py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                entryMode === 'manual'
                  ? 'bg-[#0D84FF] text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6]'
              }`}
            >
              Günlük Ders Sorusu
            </button>
            <button
              type="button"
              onClick={() => setEntryMode('deneme')}
              className={`py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                entryMode === 'deneme'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6]'
              }`}
            >
              Deneme Sınavı Neti
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                Ders Seçimi
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              >
                {gradeSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="Karma Deneme">Karma Deneme</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                Tarih
              </label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
          </div>

          {entryMode === 'deneme' && (
            <div>
              <label className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                Deneme Adı (ör. Türkiye Geneli LGS 2)
              </label>
              <input
                type="text"
                value={denemeLabel}
                onChange={(e) => setDenemeLabel(e.target.value)}
                placeholder="Ör. Okul Denemesi #3"
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                Toplam Soru
              </label>
              <input
                type="number"
                min={1}
                max={300}
                value={solvedCount}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setSolvedCount(val);
                  if (correctCount > val) setCorrectCount(val);
                }}
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-sm font-bold tabular-nums text-[#0D1B2A] dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                Doğru
              </label>
              <input
                type="number"
                min={0}
                max={solvedCount}
                value={correctCount}
                onChange={(e) => setCorrectCount(Math.max(0, Math.min(solvedCount, Number(e.target.value) || 0)))}
                className="w-full rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 px-4 py-2.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-rose-600 dark:text-rose-400 block mb-1">
                Yanlış
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(0, solvedCount - correctCount)}
                value={wrongCount}
                onChange={(e) =>
                  setWrongCount(Math.max(0, Math.min(solvedCount - correctCount, Number(e.target.value) || 0)))
                }
                className="w-full rounded-full bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 px-4 py-2.5 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-300"
              />
            </div>
          </div>

          <div className="rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-[#0D84FF] dark:text-sky-400 font-bold">
              Boş: {previewBlank} soru · 3 Yanlış 1 Doğruyu Götürür
            </span>
            <span className="text-sm font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
              {previewNet} Net
            </span>
          </div>

          {feedback && (
            <div className="rounded-3xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-sm font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{saving ? 'Kaydediliyor...' : 'Günlük Kayda Ekle'}</span>
          </button>
        </form>

        {/* Charts Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Deneme & Optik AI Net Progression Chart */}
          <div className="rounded-[30px] soft-glass-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#0D84FF]" />
                  <span>Deneme &amp; Optik AI Net Gelişim Grafiği</span>
                </h3>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Optik AI okumaların ve deneme kayıtların tek grafikte birleşir.
                </p>
              </div>
            </div>

            {netTrendData.length > 0 ? (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={netTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisTick }} />
                    <YAxis tick={{ fontSize: 11, fill: axisTick }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '18px',
                        border: `1px solid ${gridStroke}`,
                        backgroundColor: isDarkMode ? '#151F32' : '#FFFFFF',
                        color: isDarkMode ? '#FFFFFF' : '#0F172A',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="net"
                      name="Net"
                      stroke="#0D84FF"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#0D84FF' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="dogru"
                      name="Doğru"
                      stroke="#10B981"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#10B981' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 rounded-3xl soft-glass-sub flex flex-col items-center justify-center text-center p-4 text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                <TrendingUp className="w-7 h-7 text-[#0D84FF] mb-2" />
                <span>Soldan ilk soru/deneme kaydını eklediğinde veya Optik AI analizi yaptığında net grafiğin burada canlı çizilecek.</span>
              </div>
            )}
          </div>

          {/* Subject Breakdown Bar Chart */}
          <div className="rounded-[30px] soft-glass-card p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Ders Bazlı Soru Dağılımı</span>
            </h3>
            {subjectChartData.length > 0 ? (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="subject" tick={{ fontSize: 11, fill: axisTick }} />
                    <YAxis tick={{ fontSize: 11, fill: axisTick }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '18px',
                        border: `1px solid ${gridStroke}`,
                        backgroundColor: isDarkMode ? '#151F32' : '#FFFFFF',
                        color: isDarkMode ? '#FFFFFF' : '#0F172A',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="soru" name="Çözülen Soru" fill="#0D84FF" radius={[12, 12, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-36 rounded-3xl soft-glass-sub flex items-center justify-center text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                Henüz ders bazlı soru kaydı yok.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Unified Logs Table */}
      <div className="rounded-[30px] soft-glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
            Son Soru &amp; Optik Kayıtları
          </h3>
          <span className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
            {mergedLogs.length} Kayıt
          </span>
        </div>

        {mergedLogs.length === 0 ? (
          <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] py-4 text-center">
            Henüz soru kaydı eklenmemiş.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-[#26354E]">
            {mergedLogs.slice(0, 15).map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`px-3 py-1 rounded-full font-bold shrink-0 border ${
                      item.source === 'optik'
                        ? 'bg-sky-100 dark:bg-[#1D2A42] border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400'
                        : item.source === 'deneme'
                        ? 'bg-orange-50 dark:bg-[#2E1E12] border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-300'
                        : 'bg-indigo-50 dark:bg-[#1E1F3A] border-indigo-200 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300'
                    }`}
                  >
                    {item.source === 'optik' ? 'Optik AI' : item.source === 'deneme' ? 'Deneme' : 'Günlük'}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-[#0D1B2A] dark:text-white truncate block">
                      {item.subject} {item.label ? `· ${item.label}` : ''}
                    </span>
                    <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                      {item.dateKey} · {item.solvedCount} Soru ({item.correctCount}D / {item.wrongCount}Y / {item.blankCount}B)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  <span className="font-bold text-sm text-[#0D84FF] dark:text-sky-400 tabular-nums">
                    {item.netScore} Net
                  </span>
                  {item.source !== 'optik' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(item.id)}
                      aria-label="Kaydı sil"
                      className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
