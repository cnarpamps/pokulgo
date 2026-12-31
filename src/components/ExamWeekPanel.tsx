import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Sparkles,
  FileCheck2,
  ArrowRight,
  RotateCcw,
  XCircle,
  BookOpen,
  GraduationCap,
  Award,
  Pencil,
  X,
  TrendingUp,
} from 'lucide-react';
import {
  ExamCountdownItem,
  ExamGradeRecord,
  ExamGradeType,
  ExamReviewTask,
  ExamTerm,
  MEB_GRADES_DATA,
  User,
} from '../types';
import { getQuestionsPoolForGrade, MaarifTestQuestion } from '../data/maarifTestsRegistry';
import { MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { getLocalDateKey, shiftLocalDateKey } from '../utils/streakStorage';
import { M3WavyLinearProgress } from './M3Expressive';
import {
  EXAM_GRADE_TYPES,
  EXAM_TERMS,
  createExamGradeInCloud,
  deleteExamGradeInCloud,
  fetchExamGradesFromCloud,
  getScoreTone,
  isFirebaseReadyForGrades,
  readLocalExamGrades,
  sanitizeExamGradeRecord,
  updateExamGradeInCloud,
  writeLocalExamGrades,
} from '../utils/examGradesStorage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';

interface ExamWeekPanelProps {
  user: User | null;
  onStreakTouch?: () => void;
}

type PanelViewMode = 'grades' | 'calendar';

function daysBetween(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

function formatAvgTr(val: number): string {
  return val.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function buildAutoReviewPlan(subject: string, topics: string[], daysLeft: number): ExamReviewTask[] {
  const topicA = topics[0] || `${subject} Temel Kavramlar`;
  const topicB = topics[1] || `${subject} Kazanım Soruları`;
  if (daysLeft <= 2) {
    return [
      { id: 't1', dayLabel: 'Bugün · Akşam', task: `${topicA} özet notlarını ve formüllerini 20 dk tekrar et.`, completed: false },
      { id: 't2', dayLabel: 'Sınav Gecesi', task: `Hata Kutusundaki ${subject} sorularını ve Yazılı Provasını çöz.`, completed: false },
      { id: 't3', dayLabel: 'Sınav Sabahı', task: `${topicB} kısa kavram kartlarını gözden geçir (10 dk).`, completed: false },
    ];
  }
  return [
    { id: 't1', dayLabel: '1. Gün · Konu Özeti', task: `${topicA} konusunu Maarif özetinden okuyup 15 soru çöz.`, completed: false },
    { id: 't2', dayLabel: '2. Gün · Pekiştirme', task: `${topicB} için Konu Oyunu oyna ve 20 kazanım sorusu çöz.`, completed: false },
    { id: 't3', dayLabel: '3. Gün · Hata Temizliği', task: `Hata Kutusundaki ${subject} yanlışlarını tekrar ederek sıfırla.`, completed: false },
    { id: 't4', dayLabel: 'Sınav Öncesi Gün', task: `okulGO Yazılı Provası mini sınavını süre tutarak tamamla.`, completed: false },
  ];
}

export const ExamWeekPanel: React.FC<ExamWeekPanelProps> = ({ user, onStreakTouch }) => {
  const activeGrade: MaarifGradeKey = normalizeGradeKey(user?.grade || '7. Sınıf');
  const gradeData = MEB_GRADES_DATA[activeGrade] || MEB_GRADES_DATA['7. Sınıf'];
  const subjectsList = gradeData.subjects.map((s) => s.name);

  const [viewMode, setViewMode] = useState<PanelViewMode>('grades');

  // --- EXAM CALENDAR STATE ---
  const storageKey = `okulgo_exams_v1_${user?.id || 'guest'}`;
  const [exams, setExams] = useState<ExamCountdownItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [subject, setSubject] = useState<string>(subjectsList[0] || 'Matematik');
  const [title, setTitle] = useState<string>('');
  const [examDate, setExamDate] = useState<string>(() => shiftLocalDateKey(getLocalDateKey(), 5));
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // --- STUDENT EXAM GRADES STATE ---
  const [grades, setGrades] = useState<ExamGradeRecord[]>(() =>
    readLocalExamGrades(user?.id)
  );
  const [firebaseUid, setFirebaseUid] = useState<string | null>(
    () => auth.currentUser?.uid || null
  );
  const [gradesLoading, setGradesLoading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeFeedback, setGradeFeedback] = useState<string | null>(null);
  const [savingGrade, setSavingGrade] = useState(false);

  // Grade form state
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [gradeSubject, setGradeSubject] = useState<string>(subjectsList[0] || 'Matematik');
  const [gradeTerm, setGradeTerm] = useState<ExamTerm>('1. Dönem');
  const [gradeExamType, setGradeExamType] = useState<ExamGradeType>('1. Yazılı');
  const [gradeScoreInput, setGradeScoreInput] = useState<string>('85');
  const [gradeDate, setGradeDate] = useState<string>(() => getLocalDateKey());
  const [gradeNote, setGradeNote] = useState<string>('');
  const [linkedExamId, setLinkedExamId] = useState<string | undefined>(undefined);

  // Filters
  const [filterTerm, setFilterTerm] = useState<'all' | ExamTerm>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');

  // Interactive Yazılı Provası State
  const [activeProvaExam, setActiveProvaExam] = useState<ExamCountdownItem | null>(null);
  const [provaQuestions, setProvaQuestions] = useState<MaarifTestQuestion[]>([]);
  const [provaIdx, setProvaIdx] = useState(0);
  const [provaAnswers, setProvaAnswers] = useState<Record<number, number>>({});
  const [provaFinished, setProvaFinished] = useState(false);

  const todayKey = getLocalDateKey();

  const availableTopics = useMemo(() => {
    const found = gradeData.subjects.find((s) => s.name === subject);
    return found?.keyTopics || [];
  }, [gradeData, subject]);

  useEffect(() => {
    setSelectedTopics(availableTopics.slice(0, 2));
  }, [availableTopics]);

  useEffect(() => {
    if (!subjectsList.includes(gradeSubject) && subjectsList.length > 0) {
      setGradeSubject(subjectsList[0]);
    }
    if (!subjectsList.includes(subject) && subjectsList.length > 0) {
      setSubject(subjectsList[0]);
    }
  }, [subjectsList, gradeSubject, subject]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setExams(raw ? JSON.parse(raw) : []);
    } catch {
      setExams([]);
    }
  }, [storageKey]);

  // Listen for Firebase auth readiness for cloud exam grades
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUid(fbUser?.uid || null);
    });
    return unsub;
  }, []);

  // Load exam grades from localStorage immediately, then sync from Firestore if signed in
  useEffect(() => {
    const cached = readLocalExamGrades(user?.id);
    setGrades(cached);

    if (!firebaseUid) return;

    let cancelled = false;
    setGradesLoading(true);
    setGradeError(null);
    fetchExamGradesFromCloud(firebaseUid)
      .then((cloudRecords) => {
        if (cancelled) return;
        setGrades(cloudRecords);
        writeLocalExamGrades(user?.id, cloudRecords);
      })
      .catch(() => {
        if (cancelled) return;
        // Keep local cache visible without crashing UI
        setGradeError('Bulut notları şu an yüklenemedi; cihazdaki kayıtların gösteriliyor.');
      })
      .finally(() => {
        if (!cancelled) setGradesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, firebaseUid]);

  // Auto-dismiss success feedback
  useEffect(() => {
    if (!gradeFeedback) return;
    const t = window.setTimeout(() => setGradeFeedback(null), 2800);
    return () => window.clearTimeout(t);
  }, [gradeFeedback]);

  const sortedExams = useMemo(
    () => [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate)),
    [exams]
  );

  const sortedGrades = useMemo(
    () => [...grades].sort((a, b) => b.examDate.localeCompare(a.examDate) || b.updatedAt.localeCompare(a.updatedAt)),
    [grades]
  );

  const filteredGrades = useMemo(() => {
    return sortedGrades.filter((g) => {
      if (filterTerm !== 'all' && g.term !== filterTerm) return false;
      if (filterSubject !== 'all' && g.subject !== filterSubject) return false;
      return true;
    });
  }, [sortedGrades, filterTerm, filterSubject]);

  const gradeStats = useMemo(() => {
    const activeSet = filterTerm === 'all' ? grades : grades.filter((g) => g.term === filterTerm);
    const totalCount = activeSet.length;
    const avg =
      totalCount > 0 ? activeSet.reduce((sum, g) => sum + g.score, 0) / totalCount : 0;
    const highest =
      totalCount > 0 ? Math.max(...activeSet.map((g) => g.score)) : 0;
    const term1 = grades.filter((g) => g.term === '1. Dönem');
    const term2 = grades.filter((g) => g.term === '2. Dönem');
    const avg1 = term1.length ? term1.reduce((s, g) => s + g.score, 0) / term1.length : null;
    const avg2 = term2.length ? term2.reduce((s, g) => s + g.score, 0) / term2.length : null;

    const bySubjectMap = new Map<string, { sum: number; count: number; latest: number }>();
    for (const rec of activeSet) {
      const prev = bySubjectMap.get(rec.subject) || { sum: 0, count: 0, latest: rec.score };
      bySubjectMap.set(rec.subject, {
        sum: prev.sum + rec.score,
        count: prev.count + 1,
        latest: prev.latest,
      });
    }
    const bySubject = Array.from(bySubjectMap.entries())
      .map(([name, info]) => ({
        subject: name,
        avg: info.sum / info.count,
        count: info.count,
      }))
      .sort((a, b) => b.avg - a.avg);

    return { totalCount, avg, highest, avg1, avg2, bySubject };
  }, [grades, filterTerm]);

  const resetGradeForm = () => {
    setEditingGradeId(null);
    setGradeScoreInput('85');
    setGradeNote('');
    setGradeDate(getLocalDateKey());
    setLinkedExamId(undefined);
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingGrade) return;
    setGradeError(null);

    const parsedScore = Number(gradeScoreInput.replace(',', '.'));
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      setGradeError('Lütfen 0 ile 100 arasında geçerli bir sınav notu gir.');
      return;
    }

    setSavingGrade(true);
    const ownerUid = firebaseUid || user?.id || 'guest';
    const existing = editingGradeId ? grades.find((g) => g.id === editingGradeId) : undefined;
    const nowIso = new Date().toISOString();

    const candidate = sanitizeExamGradeRecord(
      {
        id: existing?.id,
        userId: ownerUid,
        subject: gradeSubject,
        term: gradeTerm,
        examType: gradeExamType,
        score: parsedScore,
        examDate: gradeDate,
        grade: activeGrade,
        note: gradeNote,
        linkedExamId: linkedExamId ?? existing?.linkedExamId,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      },
      ownerUid
    );

    try {
      let savedRecord = candidate;
      if (isFirebaseReadyForGrades()) {
        savedRecord = existing
          ? await updateExamGradeInCloud(candidate)
          : await createExamGradeInCloud(candidate);
      }

      const nextList = existing
        ? grades.map((g) => (g.id === existing.id ? savedRecord : g))
        : [savedRecord, ...grades];
      setGrades(nextList);
      writeLocalExamGrades(user?.id, nextList);
      setGradeFeedback(existing ? 'Sınav notun güncellendi.' : 'Sınav notun kaydedildi!');
      resetGradeForm();
      onStreakTouch?.();
    } catch {
      // Fallback: save locally so student never loses their entered grade
      const nextList = existing
        ? grades.map((g) => (g.id === existing.id ? candidate : g))
        : [candidate, ...grades];
      setGrades(nextList);
      writeLocalExamGrades(user?.id, nextList);
      setGradeError('Buluta kaydedilemedi, notun güvenli olarak bu cihaza kaydedildi.');
      resetGradeForm();
    } finally {
      setSavingGrade(false);
    }
  };

  const handleEditGrade = (record: ExamGradeRecord) => {
    setEditingGradeId(record.id);
    setGradeSubject(record.subject);
    setGradeTerm(record.term);
    setGradeExamType(record.examType);
    setGradeScoreInput(String(record.score));
    setGradeDate(record.examDate);
    setGradeNote(record.note || '');
    setLinkedExamId(record.linkedExamId);
    setGradeError(null);
    setViewMode('grades');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteGrade = async (gradeId: string) => {
    const nextList = grades.filter((g) => g.id !== gradeId);
    setGrades(nextList);
    writeLocalExamGrades(user?.id, nextList);
    if (editingGradeId === gradeId) resetGradeForm();

    if (isFirebaseReadyForGrades()) {
      try {
        await deleteExamGradeInCloud(gradeId);
      } catch {
        setGradeError('Not bu cihazdan silindi ancak bulut silme işlemi tamamlanamadı.');
      }
    }
  };

  const handleQuickEnterGradeForExam = (exam: ExamCountdownItem) => {
    const linked = grades.find((g) => g.linkedExamId === exam.id);
    if (linked) {
      handleEditGrade(linked);
      return;
    }
    setEditingGradeId(null);
    setGradeSubject(exam.subject);
    setGradeTerm(exam.title.includes('2. Dönem') ? '2. Dönem' : '1. Dönem');
    setGradeExamType(exam.title.includes('2. Yazılı') || exam.title.includes('2. Sınav') ? '2. Yazılı' : '1. Yazılı');
    setGradeScoreInput('85');
    setGradeDate(exam.examDate);
    setGradeNote(exam.title);
    setLinkedExamId(exam.id);
    setGradeError(null);
    setViewMode('grades');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTopic = (t: string) => {
    setSelectedTopics((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    const examTitle = title.trim() || `${subject} Yazılı Sınavı`;
    const daysLeft = Math.max(0, daysBetween(todayKey, examDate));
    const topicsToSave = selectedTopics.length > 0 ? selectedTopics : availableTopics.slice(0, 2);
    const reviewPlan = buildAutoReviewPlan(subject, topicsToSave, daysLeft);

    try {
      const localExam: ExamCountdownItem = {
        id: 'exam_' + Date.now(),
        subject,
        title: examTitle,
        grade: activeGrade,
        examDate,
        topics: topicsToSave,
        reviewPlan,
        createdAt: new Date().toISOString(),
      };
      const next = [localExam, ...exams];
      setExams(next);
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTitle('');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleTask = async (examId: string, taskId: string) => {
    const target = exams.find((e) => e.id === examId);
    if (!target) return;
    const nextPlan = target.reviewPlan.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    const updatedExams = exams.map((e) => (e.id === examId ? { ...e, reviewPlan: nextPlan } : e));
    setExams(updatedExams);
    localStorage.setItem(storageKey, JSON.stringify(updatedExams));
    onStreakTouch?.();
  };

  const handleDeleteExam = async (examId: string) => {
    const next = exams.filter((e) => e.id !== examId);
    setExams(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const startYaziliProva = (exam: ExamCountdownItem) => {
    let pool = getQuestionsPoolForGrade(activeGrade, exam.subject as any);
    if (pool.length < 4) {
      pool = getQuestionsPoolForGrade(activeGrade);
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(8, pool.length));
    setActiveProvaExam(exam);
    setProvaQuestions(shuffled);
    setProvaIdx(0);
    setProvaAnswers({});
    setProvaFinished(false);
  };

  // --- YAZILI PROVASI QUIZ VIEW ---
  if (activeProvaExam) {
    const currentQ = provaQuestions[provaIdx];
    const picked = provaAnswers[provaIdx];
    const scoreCorrect = provaQuestions.reduce(
      (sum, q, i) => sum + (provaAnswers[i] === q.correctIndex ? 1 : 0),
      0
    );

    if (provaFinished || !currentQ) {
      const pct = provaQuestions.length > 0 ? Math.round((scoreCorrect / provaQuestions.length) * 100) : 0;
      return (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <div className="rounded-[30px] soft-glass-card p-6 sm:p-7 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span>Yazılı Provası Tamamlandı!</span>
            </span>
            <h2 className="hyper-title text-2xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white leading-tight">
              {activeProvaExam.title} · %{pct} Hazırsın
            </h2>
            <p className="text-sm font-medium text-[#445369] dark:text-[#B4C8E6] tabular-nums">
              {provaQuestions.length} sorudan <strong className="text-[#0D1B2A] dark:text-white font-bold">{scoreCorrect}</strong> tanesini doğru yanıtladın.
            </p>

            <div className="text-left space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {provaQuestions.map((q, idx) => {
                const ok = provaAnswers[idx] === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`rounded-3xl p-4 border text-xs ${
                      ok
                        ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700'
                        : 'bg-rose-50 dark:bg-[#3A1624] border-rose-200 dark:border-rose-700'
                    }`}
                  >
                    <div className="font-bold text-[#0D1B2A] dark:text-white mb-1">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-300 font-bold">
                      Doğru Yanıt: {q.options[q.correctIndex]}
                    </div>
                    <p className="text-[#445369] dark:text-[#B4C8E6] font-medium mt-1">{q.explanation}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startYaziliProva(activeProvaExam)}
                className="px-5 py-3 rounded-full bg-orange-500 hover:bg-orange-600 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Yeni Prova Oluştur</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveProvaExam(null)}
                className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                Yazılı Takvimine Dön
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 soft-glass-card rounded-[26px] px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveProvaExam(null)}
            className="text-xs font-bold text-[#445369] dark:text-[#B4C8E6] hover:text-[#0D84FF] cursor-pointer transition-colors"
          >
            ← Yazılı Haftasına Dön
          </button>
          <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
            Yazılı Provası · Soru {provaIdx + 1}/{provaQuestions.length}
          </span>
        </div>

        <div className="rounded-[30px] soft-glass-card p-6 space-y-5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400">
            {currentQ.subject} · {currentQ.topicName}
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white leading-relaxed">
            {currentQ.prompt}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt, idx) => {
              const isPicked = picked === idx;
              const isCorrect = idx === currentQ.correctIndex;
              const answered = picked !== undefined;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => {
                    setProvaAnswers((prev) => ({ ...prev, [provaIdx]: idx }));
                    onStreakTouch?.();
                  }}
                  className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    answered
                      ? isCorrect
                        ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : isPicked
                        ? 'bg-rose-50 dark:bg-[#3A1624] border-rose-500 text-rose-600 dark:text-rose-300'
                        : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                      : 'soft-glass-sub hover:border-[#0D84FF] hover:bg-sky-50 dark:hover:bg-[#1D2A42] text-[#0D1B2A] dark:text-white'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked !== undefined && (
            <div className="rounded-3xl soft-glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs font-medium text-[#16263D] dark:text-[#E2EBFA]">
                {picked === currentQ.correctIndex ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
                <span>{currentQ.explanation}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (provaIdx + 1 >= provaQuestions.length) {
                    setProvaFinished(true);
                  } else {
                    setProvaIdx((i) => i + 1);
                  }
                }}
                className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <span>{provaIdx + 1 >= provaQuestions.length ? 'Sonucu Gör' : 'Sonraki Soru'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const parsedSliderScore = Number(gradeScoreInput.replace(',', '.'));
  const sliderVal = Number.isFinite(parsedSliderScore)
    ? Math.max(0, Math.min(100, Math.round(parsedSliderScore)))
    : 0;
  const activeScoreTone = getScoreTone(sliderVal);

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="rounded-[30px] soft-glass-card p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl min-w-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#D3E3FD] dark:bg-[#0842A0] text-xs font-bold text-[#041E49] dark:text-[#D3E3FD]">
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>{activeGrade} · Sınav Notları &amp; Yazılı Haftası</span>
          </div>
          <h1 className="hyper-title text-2xl sm:text-3xl font-extrabold text-[#191C22] dark:text-[#E1E2EA] leading-tight">
            {viewMode === 'grades'
              ? 'Sınav Notlarım & Dönem Ortalamam'
              : 'Yazılı Takvimi, Kısa Tekrar Planı & Prova'}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#44474F] dark:text-[#C4C6D0] leading-relaxed">
            {viewMode === 'grades'
              ? 'Yazılı, performans, proje ve deneme notlarını ekle; ders bazlı ve genel ortalamanı anında takip et.'
              : 'Okul yazılı tarihlerini ekle; her sınav için kalan güne özel kısa tekrar planı ve tek tıkla Yazılı Provası otomatik hazırlansın.'}
          </p>
        </div>

        <div className="rounded-[24px] bg-[#D3E3FD] dark:bg-[#0842A0] px-5 py-3.5 text-center shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0842A0] dark:text-[#A8C7FA] block">
            {viewMode === 'grades' ? 'Genel Ortalama' : 'Yaklaşan Sınav'}
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-[#041E49] dark:text-white tabular-nums">
            {viewMode === 'grades'
              ? gradeStats.totalCount > 0
                ? formatAvgTr(gradeStats.avg)
                : '—'
              : `${sortedExams.length} Yazılı`}
          </span>
        </div>
      </div>

      {/* Soft Glass Frosted Mode Switcher */}
      <div className="hyper-capsule-track grid grid-cols-2 w-full sm:w-auto sm:inline-grid sm:min-w-[380px]">
        <button
          type="button"
          data-active={viewMode === 'grades' ? 'true' : 'false'}
          onClick={() => setViewMode('grades')}
          className={`hyper-capsule-btn h-10 px-4 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer ${
            viewMode === 'grades'
              ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
              : 'bg-transparent text-[#0F1E36] dark:text-[#EAF2FF] hover:bg-white/55 dark:hover:bg-white/10'
          }`}
        >
          <Award className="w-4 h-4 shrink-0" />
          <span className="leading-tight">Sınav Notlarım ({grades.length})</span>
        </button>

        <button
          type="button"
          data-active={viewMode === 'calendar' ? 'true' : 'false'}
          onClick={() => setViewMode('calendar')}
          className={`hyper-capsule-btn h-10 px-4 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer ${
            viewMode === 'calendar'
              ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
              : 'bg-transparent text-[#0F1E36] dark:text-[#EAF2FF] hover:bg-white/55 dark:hover:bg-white/10'
          }`}
        >
          <CalendarClock className="w-4 h-4 shrink-0" />
          <span className="leading-tight">Yazılı Takvimi ({sortedExams.length})</span>
        </button>
      </div>

      {viewMode === 'grades' ? (
        <div className="space-y-5">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            <div className="rounded-[24px] bg-[#D3E3FD] dark:bg-[#0842A0] border border-white/70 dark:border-sky-300/20 p-4 space-y-1 min-w-0">
              <span className="text-[11px] font-bold text-[#0842A0] dark:text-[#A8C7FA] block leading-tight">
                Ortalama Not
              </span>
              <span className="hyper-num text-2xl sm:text-3xl font-extrabold text-[#041E49] dark:text-white tabular-nums block">
                {gradeStats.totalCount > 0 ? formatAvgTr(gradeStats.avg) : '—'}
              </span>
              <span className="text-[10.5px] font-semibold text-[#0842A0] dark:text-[#D3E3FD] block leading-snug">
                {filterTerm === 'all' ? 'Tüm dönemler' : filterTerm}
              </span>
            </div>

            <div className="rounded-[24px] bg-[#C4EED0] dark:bg-[#0F5223] border border-white/70 dark:border-emerald-300/20 p-4 space-y-1 min-w-0">
              <span className="text-[11px] font-bold text-[#072711] dark:text-[#C4EED0] block leading-tight">
                En Yüksek Not
              </span>
              <span className="hyper-num text-2xl sm:text-3xl font-extrabold text-[#072711] dark:text-white tabular-nums block">
                {gradeStats.totalCount > 0 ? gradeStats.highest : '—'}
              </span>
              <span className="text-[10.5px] font-semibold text-[#0F5223] dark:text-[#C4EED0] block leading-snug">
                {gradeStats.totalCount > 0 ? getScoreTone(gradeStats.highest).label : 'Henüz not yok'}
              </span>
            </div>

            <div className="rounded-[24px] bg-[#FFDEAA] dark:bg-[#5E4200] border border-white/70 dark:border-amber-300/20 p-4 space-y-1 min-w-0">
              <span className="text-[11px] font-bold text-[#6B4A00] dark:text-[#FFDEAA] block leading-tight">
                1. Dönem Ort.
              </span>
              <span className="hyper-num text-2xl sm:text-3xl font-extrabold text-[#281800] dark:text-white tabular-nums block">
                {gradeStats.avg1 !== null ? formatAvgTr(gradeStats.avg1) : '—'}
              </span>
              <span className="text-[10.5px] font-semibold text-[#6B4A00] dark:text-[#FFDEAA] block leading-snug">
                {grades.filter((g) => g.term === '1. Dönem').length} not girildi
              </span>
            </div>

            <div className="rounded-[24px] bg-[#D8E4F8] dark:bg-[#463E7F] border border-white/70 dark:border-indigo-300/20 p-4 space-y-1 min-w-0">
              <span className="text-[11px] font-bold text-[#463E7F] dark:text-[#D8E4F8] block leading-tight">
                2. Dönem Ort.
              </span>
              <span className="hyper-num text-2xl sm:text-3xl font-extrabold text-[#1A124F] dark:text-white tabular-nums block">
                {gradeStats.avg2 !== null ? formatAvgTr(gradeStats.avg2) : '—'}
              </span>
              <span className="text-[10.5px] font-semibold text-[#463E7F] dark:text-[#D8E4F8] block leading-snug">
                {grades.filter((g) => g.term === '2. Dönem').length} not girildi
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Add / Edit Grade Form */}
            <form
              onSubmit={handleSaveGrade}
              className="lg:col-span-5 rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#191C22] dark:text-[#E1E2EA] flex items-center gap-2 min-w-0">
                  {editingGradeId ? (
                    <Pencil className="w-5 h-5 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
                  ) : (
                    <Plus className="w-5 h-5 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
                  )}
                  <span className="leading-tight">
                    {editingGradeId ? 'Sınav Notunu Düzenle' : 'Sınav Notu Ekle'}
                  </span>
                </h2>
                {editingGradeId && (
                  <button
                    type="button"
                    onClick={resetGradeForm}
                    className="px-2.5 py-1 rounded-full hyper-capsule-glass text-xs font-bold text-[#415572] dark:text-[#B4C8E6] inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Vazgeç</span>
                  </button>
                )}
              </div>

              {gradeFeedback && (
                <div className="rounded-2xl bg-[#C4EED0] dark:bg-[#0F5223] text-[#072711] dark:text-[#C4EED0] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{gradeFeedback}</span>
                </div>
              )}

              {gradeError && (
                <div className="rounded-2xl bg-[#FFDAD6] dark:bg-[#93000A] text-[#410002] dark:text-[#FFDAD6] px-3.5 py-2.5 text-xs font-bold">
                  {gradeError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0] block mb-1">
                    Ders
                  </label>
                  <select
                    value={gradeSubject}
                    onChange={(e) => setGradeSubject(e.target.value)}
                    className="w-full rounded-2xl soft-glass-sub px-3.5 py-2.5 text-xs font-bold text-[#191C22] dark:text-[#E1E2EA] focus:border-[#0B57D0] focus:outline-none"
                  >
                    {subjectsList.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0] block mb-1">
                    Sınav Tarihi
                  </label>
                  <input
                    type="date"
                    value={gradeDate}
                    onChange={(e) => setGradeDate(e.target.value)}
                    className="w-full rounded-2xl soft-glass-sub px-3.5 py-2.5 text-xs font-bold text-[#191C22] dark:text-[#E1E2EA] focus:border-[#0B57D0] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0] block">
                  Dönem
                </span>
                <div className="hyper-capsule-track grid grid-cols-2 w-full">
                  {EXAM_TERMS.map((t) => {
                    const active = gradeTerm === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        data-active={active ? 'true' : 'false'}
                        onClick={() => setGradeTerm(t)}
                        className={`hyper-capsule-btn h-8 px-3 text-xs font-extrabold cursor-pointer ${
                          active
                            ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                            : 'bg-transparent text-[#0F1E36] dark:text-[#EAF2FF] hover:bg-white/55 dark:hover:bg-white/10'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0] block">
                  Sınav Türü
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {EXAM_GRADE_TYPES.map((type) => {
                    const active = gradeExamType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setGradeExamType(type)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer border transition-colors ${
                          active
                            ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] border-transparent'
                            : 'soft-glass-sub text-[#191C22] dark:text-[#E1E2EA]'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Score Input + Slider */}
              <div className="rounded-[22px] soft-glass-sub p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="exam-score-input"
                    className="text-[11px] font-extrabold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0]"
                  >
                    Aldığın Not (0–100)
                  </label>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-extrabold ${activeScoreTone.badgeClass}`}
                  >
                    {activeScoreTone.label}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    id="exam-score-input"
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    required
                    value={gradeScoreInput}
                    onChange={(e) => setGradeScoreInput(e.target.value)}
                    className="w-24 rounded-2xl bg-[#FFFFFF] dark:bg-[#1C2028] border border-[#C4C6D0] dark:border-[#44474F] px-3 py-2 text-xl font-extrabold text-center text-[#191C22] dark:text-[#E1E2EA] tabular-nums focus:border-[#0B57D0] focus:outline-none shrink-0"
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    aria-label="Sınav notu kaydırıcısı"
                    value={sliderVal}
                    onChange={(e) => setGradeScoreInput(e.target.value)}
                    className="flex-1 accent-[#0B57D0] cursor-pointer min-w-0"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#44474F] dark:text-[#C4C6D0] block mb-1">
                  Kısa Not (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={gradeNote}
                  onChange={(e) => setGradeNote(e.target.value)}
                  placeholder="Örn. 3. soruda işlem hatası yaptım"
                  className="w-full rounded-2xl soft-glass-sub px-3.5 py-2.5 text-xs font-medium text-[#191C22] dark:text-[#E1E2EA] focus:border-[#0B57D0] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingGrade}
                className="w-full py-3.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>
                  {savingGrade
                    ? 'Kaydediliyor...'
                    : editingGradeId
                    ? 'Notu Güncelle'
                    : 'Sınav Notunu Kaydet'}
                </span>
              </button>

              {!firebaseUid && (
                <p className="text-[11px] font-medium text-[#44474F] dark:text-[#C4C6D0] text-center leading-snug">
                  Notların şu an bu cihazda saklanıyor. Giriş yaptığında tüm cihazlarınla otomatik eşitlenir.
                </p>
              )}
            </form>

            {/* Right Column: Subject Averages + Grade List */}
            <div className="lg:col-span-7 space-y-4">
              {/* Subject Breakdown */}
              {gradeStats.bySubject.length > 0 && (
                <div className="rounded-[30px] soft-glass-card p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-extrabold text-[#191C22] dark:text-[#E1E2EA] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#0B57D0] dark:text-[#A8C7FA] shrink-0" />
                      <span>Ders Bazlı Not Ortalamaları</span>
                    </h3>
                    <span className="text-[11px] font-bold text-[#44474F] dark:text-[#C4C6D0] tabular-nums">
                      {gradeStats.bySubject.length} Ders
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {gradeStats.bySubject.map((item) => {
                      const tone = getScoreTone(item.avg);
                      return (
                        <div
                          key={item.subject}
                          className="rounded-2xl soft-glass-sub p-3 space-y-1.5 min-w-0"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#191C22] dark:text-[#E1E2EA] leading-tight min-w-0">
                              {item.subject}
                            </span>
                            <span className="text-xs font-extrabold text-[#0B57D0] dark:text-[#A8C7FA] tabular-nums shrink-0">
                              {formatAvgTr(item.avg)} ({item.count})
                            </span>
                          </div>
                          <M3WavyLinearProgress
                            percent={item.avg}
                            activeColor={tone.barColor}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', ...EXAM_TERMS] as const).map((t) => {
                    const active = filterTerm === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setFilterTerm(t)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A]'
                            : 'hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF]'
                        }`}
                      >
                        {t === 'all' ? 'Tüm Dönemler' : t}
                      </button>
                    );
                  })}
                </div>

                <select
                  aria-label="Derse göre filtrele"
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
                  className="rounded-full hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF] px-3.5 py-1.5 text-[11px] font-bold focus:outline-none cursor-pointer"
                >
                  <option value="all">Tüm Dersler</option>
                  {subjectsList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Grades List */}
              {gradesLoading && grades.length === 0 ? (
                <div className="rounded-[30px] soft-glass-card p-8 text-center text-xs font-bold text-[#44474F] dark:text-[#C4C6D0]">
                  Sınav notların yükleniyor...
                </div>
              ) : filteredGrades.length === 0 ? (
                <div className="rounded-[30px] soft-glass-card p-8 sm:p-10 text-center space-y-3">
                  <GraduationCap className="w-10 h-10 text-[#0B57D0] dark:text-[#A8C7FA] mx-auto" />
                  <h3 className="text-base sm:text-lg font-extrabold text-[#191C22] dark:text-[#E1E2EA]">
                    {grades.length === 0
                      ? 'Henüz Sınav Notu Eklenmedi'
                      : 'Bu Filtreye Uygun Not Yok'}
                  </h3>
                  <p className="text-xs font-medium text-[#44474F] dark:text-[#C4C6D0] max-w-md mx-auto leading-relaxed">
                    {grades.length === 0
                      ? 'Soldaki formdan yazılı, performans, proje veya deneme notlarını ekleyerek ortalamanı takip etmeye başla.'
                      : 'Farklı bir dönem veya ders seçerek diğer kayıtlı notlarını görüntüleyebilirsin.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredGrades.map((rec) => {
                    const tone = getScoreTone(rec.score);
                    return (
                      <div
                        key={rec.id}
                        className="rounded-[26px] soft-glass-card p-4 sm:p-5 flex items-start sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          <div
                            className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center shrink-0 ${tone.badgeClass}`}
                          >
                            <span className="text-lg font-extrabold tabular-nums leading-none">
                              {rec.score}
                            </span>
                            <span className="text-[9px] font-bold uppercase tracking-tight mt-0.5">
                              {tone.label}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <h4 className="text-sm sm:text-base font-extrabold text-[#0F1E36] dark:text-[#EAF2FF] leading-tight">
                                {rec.subject}
                              </h4>
                              <span className="px-2.5 py-0.5 rounded-full hyper-capsule-glass text-[#0F1E36] dark:text-[#EAF2FF] text-[10px] font-bold">
                                {rec.examType}
                              </span>
                              <span className="text-[10.5px] font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
                                {rec.term}
                              </span>
                            </div>
                            <div className="text-[11px] font-semibold text-[#44474F] dark:text-[#C4C6D0] tabular-nums">
                              Tarih: {rec.examDate} · {rec.grade}
                            </div>
                            {rec.note && (
                              <p className="text-xs font-medium text-[#191C22] dark:text-[#E1E2EA] opacity-85 leading-snug pt-0.5">
                                {rec.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditGrade(rec)}
                            aria-label="Notu düzenle"
                            title="Düzenle"
                            className="p-2 rounded-full text-[#44474F] dark:text-[#C4C6D0] hover:text-[#0B57D0] dark:hover:text-[#A8C7FA] hover:bg-[#D3E3FD] dark:hover:bg-[#0842A0] cursor-pointer transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGrade(rec.id)}
                            aria-label="Notu sil"
                            title="Sil"
                            className="p-2 rounded-full text-[#44474F] dark:text-[#C4C6D0] hover:text-[#B3261E] dark:hover:text-[#FFB4AB] hover:bg-[#FFDAD6] dark:hover:bg-[#93000A] cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Exam Form */}
          <form
            onSubmit={handleAddExam}
            className="lg:col-span-5 rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#0D84FF]" />
              <span>Yeni Yazılı Tarihi Ekle</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                  Ders
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                >
                  {subjectsList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                  Yazılı Tarihi
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block mb-1">
                Sınav Başlığı (ör. 1. Dönem 2. Matematik Yazılısı)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`${subject} 1. Yazılı Sınavı`}
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-medium text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block">
                Sınav Konularını Seç ({activeGrade})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {availableTopics.map((topic) => {
                  const picked = selectedTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer border transition-colors ${
                        picked
                          ? 'bg-sky-50 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border-[#0D84FF]'
                          : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6]'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:bg-slate-400 dark:disabled:bg-slate-700"
            >
              <Sparkles className="w-4 h-4" />
              <span>{creating ? 'Hazırlanıyor...' : 'Geri Sayım & Kısa Tekrar Planı Kur'}</span>
            </button>
          </form>

          {/* Exam Countdown Cards List */}
          <div className="lg:col-span-7 space-y-4">
            {sortedExams.length === 0 ? (
              <div className="rounded-[30px] soft-glass-card p-10 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-[#0D84FF] mx-auto" />
                <h3 className="text-lg font-bold text-[#0D1B2A] dark:text-white">
                  Henüz Yazılı Tarihi Eklenmedi
                </h3>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] max-w-md mx-auto">
                  Soldaki formdan yaklaşan okul yazılılarını ekle; gün sayacı, otomatik çalışma adımları ve tek tıkla Yazılı Provası hemen açılsın.
                </p>
              </div>
            ) : (
              sortedExams.map((exam) => {
                const daysLeft = daysBetween(todayKey, exam.examDate);
                const doneTasks = exam.reviewPlan.filter((t) => t.completed).length;
                const linkedGrade = grades.find((g) => g.linkedExamId === exam.id);
                const countdownLabel =
                  daysLeft < 0
                    ? 'Sınav Geçti'
                    : daysLeft === 0
                    ? 'BUGÜN!'
                    : `${daysLeft} Gün Kaldı`;
                const countdownColor =
                  daysLeft <= 2 && daysLeft >= 0
                    ? 'bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-700'
                    : 'bg-sky-50 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border-sky-200 dark:border-[#2D4060]';

                return (
                  <div
                    key={exam.id}
                    className="rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-[#0D84FF] dark:text-sky-400">
                            {exam.subject}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5A6D88] dark:text-[#9FB0CC] font-bold tabular-nums">
                            Tarih: {exam.examDate}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-[#0D1B2A] dark:text-white leading-snug">
                          {exam.title}
                        </h3>
                        {exam.topics.length > 0 && (
                          <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                            Konular: {exam.topics.join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-3.5 py-1.5 rounded-full border text-xs font-bold tabular-nums whitespace-nowrap ${countdownColor}`}
                        >
                          {countdownLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(exam.id)}
                          aria-label="Sınavı sil"
                          className="p-2 rounded-full border border-transparent text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Auto Short Review Plan Tasks */}
                    <div className="rounded-3xl soft-glass-sub p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0D1B2A] dark:text-white">
                        <span>Otomatik Kısa Tekrar Planı</span>
                        <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {doneTasks}/{exam.reviewPlan.length} Tamamlandı
                        </span>
                      </div>

                      <div className="space-y-2">
                        {exam.reviewPlan.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => handleToggleTask(exam.id, task.id)}
                            className="w-full text-left flex items-start gap-2.5 text-xs cursor-pointer group"
                          >
                            {task.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 group-hover:text-[#0D84FF] shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`font-medium ${
                                task.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-[#283B54] dark:text-[#E2EBFA]'
                              }`}
                            >
                              <strong className="text-[#0D84FF] dark:text-sky-400 font-bold mr-1">
                                {task.dayLabel}:
                              </strong>
                              {task.task}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickEnterGradeForExam(exam)}
                        className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                          linkedGrade
                            ? getScoreTone(linkedGrade.score).badgeClass
                            : 'hyper-capsule-glass hover:border-[#0B69E3]/45 text-[#0F1E36] dark:text-[#EAF2FF]'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {linkedGrade ? `Not: ${linkedGrade.score} · Düzenle` : 'Sınav Notunu Gir'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startYaziliProva(exam)}
                        className="px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] shadow-none text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        <span>Yazılı Provasını Başlat</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
