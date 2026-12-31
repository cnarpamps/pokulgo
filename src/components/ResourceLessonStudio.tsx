import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  FileUp,
  FileText,
  ImagePlus,
  Camera,
  Sparkles,
  Play,
  Square,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ListChecks,
  Layers,
  HelpCircle,
  MessageSquarePlus,
  Trash2,
  BookOpen,
  Lightbulb,
  RotateCcw,
  Download,
  FolderOpen,
  Upload,
  Loader2,
  Bot,
  Eye,
  EyeOff,
  Award,
  PlusCircle,
  X,
} from 'lucide-react';
import {
  AdminFileItem,
  ResourceLessonPackage,
  TeacherResourceItem,
  User,
} from '../types';
import { MaarifGradeKey } from '../data/maarifGamesRegistry';
import { safeJsonFetch } from '../utils/safeFetch';
import { getAuthToken } from '../utils/authStorage';
import { exportRobiStlTopicPDF, exportRobiStlStudyPDF } from '../utils/pdfExport';
import { analyzeResourceLessonWithGemini } from '../services/geminiClient';
import { createRobiSpeechUtterance, loadSavedRobiVoiceConfig } from '../utils/robiVoice';
import type { AppTab } from './HomePage';

interface ResourceLessonStudioProps {
  user: User | null;
  onStreakTouch?: () => void;
  onOpenRobiChat?: () => void;
  onNavigate?: (tab: AppTab) => void;
}

interface LessonChapterNote {
  id: string;
  lessonId: string;
  chapterIndex: number;
  chapterTimeLabel: string;
  chapterTitle: string;
  text: string;
  author: string;
  createdAt: string;
}

type IntakeSourceTab = 'file' | 'text' | 'platform';
type LessonStageMode = 'teach' | 'flashcards' | 'quiz';

const GRADE_TABS: Array<{ key: MaarifGradeKey; label: string; subtitle: string }> = [
  { key: '5. Sınıf', label: '5. Sınıf', subtitle: 'Temel Maarif Dili' },
  { key: '6. Sınıf', label: '6. Sınıf', subtitle: 'Ortaokul Seviyesi' },
  { key: '7. Sınıf', label: '7. Sınıf', subtitle: 'Orta-İleri Seviye' },
  { key: '8. Sınıf (LGS)', label: '8. Sınıf', subtitle: 'LGS Yeni Nesil' },
];

const SUBJECT_HINTS = [
  'Otomatik Algıla',
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
];

function normalizeStudioGrade(raw?: string): MaarifGradeKey {
  if (raw === '5. Sınıf' || raw === '6. Sınıf' || raw === '7. Sınıf' || raw === '8. Sınıf (LGS)') {
    return raw;
  }
  if (raw && raw.includes('5')) return '5. Sınıf';
  if (raw && raw.includes('6')) return '6. Sınıf';
  if (raw && raw.includes('8')) return '8. Sınıf (LGS)';
  return '7. Sınıf';
}

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const ResourceLessonStudio: React.FC<ResourceLessonStudioProps> = ({
  user,
  onStreakTouch,
  onOpenRobiChat,
  onNavigate,
}) => {
  const userKey = user?.id || 'guest';
  const lessonsStorageKey = `okulgo_resource_lessons_v1_${userKey}`;
  const notesStorageKey = `okulgo_resource_lesson_notes_v1_${userKey}`;
  const completedStorageKey = `okulgo_resource_lesson_done_v1_${userKey}`;

  const [selectedGrade, setSelectedGrade] = useState<MaarifGradeKey>(() =>
    normalizeStudioGrade(user?.grade)
  );
  const [subjectHint, setSubjectHint] = useState<string>('Otomatik Algıla');
  const [focusNote, setFocusNote] = useState<string>('');

  // Library of analyzed lessons
  const [savedLessons, setSavedLessons] = useState<ResourceLessonPackage[]>(() =>
    readStoredJson(lessonsStorageKey, [])
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const list = readStoredJson<ResourceLessonPackage[]>(lessonsStorageKey, []);
    return list[0]?.id || '';
  });
  const [showIntakePanel, setShowIntakePanel] = useState<boolean>(() => {
    const list = readStoredJson<ResourceLessonPackage[]>(lessonsStorageKey, []);
    return list.length === 0;
  });

  // Intake controls
  const [intakeTab, setIntakeTab] = useState<IntakeSourceTab>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [rawText, setRawText] = useState('');
  const [selectedPlatformFileId, setSelectedPlatformFileId] = useState('');
  const [selectedTeacherResourceId, setSelectedTeacherResourceId] = useState('');

  // Platform library options
  const [platformFiles, setPlatformFiles] = useState<AdminFileItem[]>([]);
  const [teacherResources, setTeacherResources] = useState<TeacherResourceItem[]>([]);
  const [loadingPlatform, setLoadingPlatform] = useState(false);

  // Generation state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStageLabel, setAnalyzeStageLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active lesson workspace state
  const [stageMode, setStageMode] = useState<LessonStageMode>('teach');
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [showWorkedSolution, setShowWorkedSolution] = useState<boolean>(false);
  const [tipsExpanded, setTipsExpanded] = useState<boolean>(true);
  const [exportingTopicPdf, setExportingTopicPdf] = useState<boolean>(false);
  const [exportingStudyPdf, setExportingStudyPdf] = useState<boolean>(false);

  // Completed chapters map: { [lessonId]: number[] }
  const [completedChaptersMap, setCompletedChaptersMap] = useState<Record<string, number[]>>(() =>
    readStoredJson(completedStorageKey, {})
  );

  // Notes per lesson chapter
  const [notes, setNotes] = useState<LessonChapterNote[]>(() =>
    readStoredJson(notesStorageKey, [])
  );
  const [noteInput, setNoteInput] = useState('');

  // Flashcards deck state
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [showCardHint, setShowCardHint] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Web Speech TTS state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(1);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user?.grade && user.grade !== 'Tüm Sınıflar') {
      setSelectedGrade(normalizeStudioGrade(user.grade));
    }
  }, [user?.grade]);

  useEffect(() => {
    const list = readStoredJson<ResourceLessonPackage[]>(lessonsStorageKey, []);
    setSavedLessons(list);
    setActiveLessonId(list[0]?.id || '');
    setShowIntakePanel(list.length === 0);
    setNotes(readStoredJson(notesStorageKey, []));
    setCompletedChaptersMap(readStoredJson(completedStorageKey, {}));
  }, [lessonsStorageKey, notesStorageKey, completedStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(lessonsStorageKey, JSON.stringify(savedLessons.slice(0, 12)));
    } catch {
      // ignore storage quota errors
    }
  }, [savedLessons, lessonsStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(notesStorageKey, JSON.stringify(notes));
    } catch {
      // ignore storage quota errors
    }
  }, [notes, notesStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(completedStorageKey, JSON.stringify(completedChaptersMap));
    } catch {
      // ignore storage quota errors
    }
  }, [completedChaptersMap, completedStorageKey]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!filePreviewUrl) return;
    return () => {
      URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  // Load platform files & teacher resources when opening platform intake tab
  useEffect(() => {
    if (intakeTab !== 'platform') return;
    setLoadingPlatform(true);
    try {
      setPlatformFiles([]);
      const raw = localStorage.getItem('okulgo_teacher_resources_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      setTeacherResources(Array.isArray(parsed) ? parsed : []);
    } catch {
      setTeacherResources([]);
    } finally {
      setLoadingPlatform(false);
    }
  }, [intakeTab]);

  const activeLesson: ResourceLessonPackage | null = useMemo(() => {
    if (savedLessons.length === 0) return null;
    return savedLessons.find((l) => l.id === activeLessonId) || savedLessons[0];
  }, [savedLessons, activeLessonId]);

  const activeChapter = useMemo(() => {
    if (!activeLesson || activeLesson.chapters.length === 0) return null;
    const safeIdx = Math.min(Math.max(0, activeChapterIdx), activeLesson.chapters.length - 1);
    return activeLesson.chapters[safeIdx];
  }, [activeLesson, activeChapterIdx]);

  const completedSet = useMemo(() => {
    if (!activeLesson) return new Set<number>();
    return new Set<number>(completedChaptersMap[activeLesson.id] || []);
  }, [activeLesson, completedChaptersMap]);

  const completionPercent = useMemo(() => {
    if (!activeLesson || activeLesson.chapters.length === 0) return 0;
    return Math.round((completedSet.size / activeLesson.chapters.length) * 100);
  }, [activeLesson, completedSet]);

  const activeLessonNotes = useMemo(() => {
    if (!activeLesson) return [];
    return notes.filter((n) => n.lessonId === activeLesson.id);
  }, [notes, activeLesson]);

  const handleSelectLesson = (lessonId: string) => {
    stopSpeech();
    setActiveLessonId(lessonId);
    setActiveChapterIdx(0);
    setStageMode('teach');
    setShowWorkedSolution(false);
    setCardIdx(0);
    setCardFlipped(false);
    setShowCardHint(false);
    setQuizIdx(0);
    setQuizAnswers({});
    setShowIntakePanel(false);
  };

  const handleAcceptDeviceFile = useCallback((file: File) => {
    setErrorMsg(null);
    const allowedExt = /\.(pdf|jpg|jpeg|png|webp|txt|md|csv)$/i;
    const isImageOrPdfOrText =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      file.type.startsWith('text/') ||
      allowedExt.test(file.name);

    if (!isImageOrPdfOrText) {
      setErrorMsg('Lütfen PDF, fotoğraf (JPG/PNG/WebP) veya metin (.txt/.md/.csv) dosyası seç.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('Dosya boyutu en fazla 12 MB olabilir.');
      return;
    }

    setSelectedFile(file);
    setSelectedPlatformFileId('');
    setSelectedTeacherResourceId('');
    if (file.type.startsWith('image/')) {
      setFilePreviewUrl(URL.createObjectURL(file));
    } else {
      setFilePreviewUrl('');
    }
  }, []);

  // Support Ctrl+V image paste inside intake panel
  useEffect(() => {
    if (!showIntakePanel) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            setIntakeTab('file');
            handleAcceptDeviceFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [showIntakePanel, handleAcceptDeviceFile]);

  const handleAnalyzeResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (intakeTab === 'file' && !selectedFile) {
      setErrorMsg('Lütfen analiz etmem için bir PDF, ders fotoğrafı veya metin dosyası yükle.');
      return;
    }
    if (intakeTab === 'text' && rawText.trim().length < 25) {
      setErrorMsg('Lütfen ders oluşturabilmem için en az birkaç cümlelik ders notu yapıştır.');
      return;
    }
    if (intakeTab === 'platform' && !selectedPlatformFileId && !selectedTeacherResourceId) {
      setErrorMsg('Lütfen aşağıdan bir platform dosyası veya öğretmen kaynağı seç.');
      return;
    }

    stopSpeech();
    setIsAnalyzing(true);
    setAnalyzeStageLabel('Kaynak okunuyor ve sınıf seviyene uygun bölümler hazırlanıyor...');

    try {
      const sourceLabel =
        intakeTab === 'file' && selectedFile
          ? selectedFile.name
          : intakeTab === 'platform' && selectedPlatformFileId
          ? platformFiles.find((f) => f.id === selectedPlatformFileId)?.originalName || 'Platform Kaynağı'
          : intakeTab === 'platform' && selectedTeacherResourceId
          ? teacherResources.find((r) => r.id === selectedTeacherResourceId)?.title || 'Öğretmen Kaynağı'
          : 'Yapıştırılan Ders Notu';

      const selectedTeacherResource =
        intakeTab === 'platform' && selectedTeacherResourceId
          ? teacherResources.find((r) => r.id === selectedTeacherResourceId)
          : null;

      const effectiveText =
        intakeTab === 'text'
          ? rawText.trim()
          : selectedTeacherResource
          ? [selectedTeacherResource.title, selectedTeacherResource.subject, selectedTeacherResource.description, selectedTeacherResource.content]
              .filter(Boolean)
              .join('\n')
          : '';

      const stageTimer = window.setTimeout(() => {
        setAnalyzeStageLabel('Bilgi kartları, örnek çözümler ve kontrol testi oluşturuluyor...');
      }, 4500);

      const createdLesson = await analyzeResourceLessonWithGemini({
        grade: selectedGrade,
        subjectHint,
        sourceLabel,
        focusNote: focusNote.trim() || undefined,
        rawText: effectiveText,
        file: intakeTab === 'file' ? selectedFile : null,
      });

      window.clearTimeout(stageTimer);

      setSavedLessons((prev) => [createdLesson, ...prev.filter((x) => x.id !== createdLesson.id)]);
      setActiveLessonId(createdLesson.id);
      setActiveChapterIdx(0);
      setStageMode('teach');
      setShowWorkedSolution(false);
      setCardIdx(0);
      setCardFlipped(false);
      setShowCardHint(false);
      setQuizIdx(0);
      setQuizAnswers({});
      setShowIntakePanel(false);
      onStreakTouch?.();
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Kaynak analiz edilirken bir hata oluştu. Lütfen tekrar dene.'
      );
    } finally {
      setIsAnalyzing(false);
      setAnalyzeStageLabel('');
    }
  };

  const handleToggleChapterDone = (idx: number) => {
    if (!activeLesson) return;
    setCompletedChaptersMap((prev) => {
      const existing = Array.isArray(prev[activeLesson.id]) ? prev[activeLesson.id] : [];
      const next = existing.includes(idx)
        ? existing.filter((x) => x !== idx)
        : [...existing, idx].sort((a, b) => a - b);
      return {
        ...prev,
        [activeLesson.id]: next,
      };
    });
  };

  const handleJumpChapter = (idx: number) => {
    if (!activeLesson) return;
    stopSpeech();
    const bounded = Math.min(Math.max(0, idx), activeLesson.chapters.length - 1);
    setActiveChapterIdx(bounded);
    setStageMode('teach');
    setShowWorkedSolution(false);
  };

  const handleToggleSpeech = () => {
    if (!activeChapter) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Tarayıcın sesli anlatım özelliğini desteklemiyor.');
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      return;
    }

    window.speechSynthesis.cancel();
    const textToRead = [
      `${activeChapter.chapterNumber}. Bölüm: ${activeChapter.title}.`,
      activeChapter.teachingContent,
      activeChapter.keyRuleOrFormula ? `Altın kural: ${activeChapter.keyRuleOrFormula}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const utterance = createRobiSpeechUtterance(
      textToRead,
      loadSavedRobiVoiceConfig(),
      speechRate
    );
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !activeChapter) return;
    const trimmed = noteInput.trim();
    if (!trimmed) return;

    const newNote: LessonChapterNote = {
      id: `rlnote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lessonId: activeLesson.id,
      chapterIndex: activeChapterIdx,
      chapterTimeLabel: activeChapter.timeLabel,
      chapterTitle: activeChapter.title,
      text: trimmed,
      author: user?.name || 'Öğrenci',
      createdAt: new Date().toLocaleDateString('tr-TR'),
    };
    setNotes((prev) => [newNote, ...prev]);
    setNoteInput('');
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleDeleteSavedLesson = (id: string) => {
    stopSpeech();
    setSavedLessons((prev) => {
      const remaining = prev.filter((l) => l.id !== id);
      if (activeLessonId === id) {
        setActiveLessonId(remaining[0]?.id || '');
        if (remaining.length === 0) setShowIntakePanel(true);
      }
      return remaining;
    });
  };

  const handleExportTopicPdf = async () => {
    if (!activeLesson || exportingTopicPdf) return;
    setExportingTopicPdf(true);
    try {
      await exportRobiStlTopicPDF(activeLesson, user?.name);
    } finally {
      setExportingTopicPdf(false);
    }
  };

  const handleExportStudyPdf = async () => {
    if (!activeLesson || exportingStudyPdf) return;
    setExportingStudyPdf(true);
    try {
      await exportRobiStlStudyPDF(activeLesson, user?.name);
    } finally {
      setExportingStudyPdf(false);
    }
  };

  const quizScoreCount = useMemo(() => {
    if (!activeLesson) return 0;
    return activeLesson.quizQuestions.reduce((acc, q) => {
      return quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [activeLesson, quizAnswers]);

  const answeredQuizCount = useMemo(() => {
    if (!activeLesson) return 0;
    return activeLesson.quizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;
  }, [activeLesson, quizAnswers]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Top Studio Header */}
      <div className="relative overflow-hidden rounded-[30px] soft-glass-card p-4 sm:p-5 space-y-4">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0D84FF] shadow-none text-white flex items-center justify-center shrink-0">
              <FileUp className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="hyper-title text-xl sm:text-2xl font-black text-[#0D1B2A] dark:text-white tracking-tight">
                  Robi STL
                </h1>
                <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-extrabold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Source to Lesson</span>
                </span>
              </div>
              <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] mt-0.5">
                PDF föyü, fotoğraf veya not yükle — Robi STL derse çevirip 2 ayrı PDF (Konu PDF ve Çalışma PDF) oluştursun.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setShowIntakePanel((prev) => !prev)}
              className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-none ${
                showIntakePanel
                  ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
                  : 'bg-[#0D84FF] hover:bg-[#006EE6] text-white'
              }`}
            >
              {showIntakePanel && activeLesson ? (
                <>
                  <X className="w-4 h-4" />
                  <span>Derse Dön</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  <span>Yeni Kaynak Yükle</span>
                </>
              )}
            </button>

            {onOpenRobiChat && (
              <button
                type="button"
                onClick={onOpenRobiChat}
                className="min-h-[42px] px-4 py-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Bot className="w-4 h-4 text-[#0D84FF] dark:text-sky-400" />
                <span>Robi&apos;ye Sor</span>
              </button>
            )}
          </div>
        </div>

        {/* Top Prominent Grade Bar (matching VideoLessonsPanel) */}
        <div
          role="tablist"
          aria-label="Sınıf Düzeyi Seçimi"
          className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]"
        >
          {GRADE_TABS.map((tab) => {
            const isSelected = selectedGrade === tab.key;
            const gradeCount = savedLessons.filter((l) => l.grade === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedGrade(tab.key)}
                className={`px-4 py-2.5 rounded-2xl text-left flex items-center justify-between gap-2 transition-all cursor-pointer border whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#0D84FF] hover:bg-[#006EE6] text-white border-[#0D84FF] shadow-none'
                    : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-[#E2EBFA]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-tight">{tab.label}</div>
                  <div
                    className={`text-[10.5px] font-medium truncate ${
                      isSelected ? 'text-sky-100' : 'text-[#445369] dark:text-[#9FB0CC]'
                    }`}
                  >
                    {gradeCount > 0 ? `${gradeCount} Analizli Ders` : tab.subtitle}
                  </div>
                </div>
                {gradeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 tabular-nums ${
                      isSelected
                        ? 'bg-[#005ECA] text-white'
                        : 'bg-sky-100 text-[#0D84FF] dark:bg-[#151F32] dark:text-sky-300'
                    }`}
                  >
                    {gradeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Resource Upload & AI Analysis Panel */}
      {showIntakePanel && (
        <form
          onSubmit={handleAnalyzeResource}
          className="rounded-[30px] soft-glass-card p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#0D84FF]" />
                <span>Kaynak Yükle &amp; Ders Arayüzüne Çevir ({selectedGrade})</span>
              </h2>
              <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] mt-0.5">
                PDF föyü, defter/kitap sayfası fotoğrafı, metin dosyası veya platformdaki kaynaklardan birini seç.
              </p>
            </div>

            {/* Source Type Tabs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'file' as IntakeSourceTab, label: 'Dosya / Fotoğraf', icon: FileUp },
                { id: 'text' as IntakeSourceTab, label: 'Not Yapıştır', icon: FileText },
                { id: 'platform' as IntakeSourceTab, label: 'Platform Kaynakları', icon: FolderOpen },
              ].map((t) => {
                const Icon = t.icon;
                const active = intakeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setIntakeTab(t.id);
                      setErrorMsg(null);
                    }}
                    className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-sm'
                        : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab 1: Device File Upload (PDF / Photo / Text) */}
          {intakeTab === 'file' && (
            <div className="space-y-3">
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
                  if (file) handleAcceptDeviceFile(file);
                }}
                className={`rounded-3xl border-2 border-dashed p-5 sm:p-7 text-center transition-colors ${
                  isDragging
                    ? 'border-[#0D84FF] bg-sky-50 dark:bg-[#1D2A42]'
                    : 'border-[#A8BBD6] dark:border-[#2D4060] bg-[#EFF4FF] dark:bg-[#0F172A]'
                }`}
              >
                {selectedFile ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {filePreviewUrl ? (
                        <img
                          src={filePreviewUrl}
                          alt="Yüklenen kaynak önizlemesi"
                          className="w-16 h-16 rounded-2xl object-cover border border-[#A8BBD6] dark:border-[#2D4060] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                          <FileText className="w-7 h-7" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#0D1B2A] dark:text-white truncate">
                          {selectedFile.name}
                        </div>
                        <div className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                          {(selectedFile.size / 1024 / 1024 >= 0.1
                            ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                            : `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`)}{' '}
                          · Analize Hazır
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setFilePreviewUrl('');
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-rose-100 dark:bg-[#3A1624] text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Dosyayı Kaldır</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 mx-auto flex items-center justify-center">
                      <FileUp className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                        PDF Föyü, Ders Kitabı Fotoğrafı veya Not Dosyası Bırak
                      </p>
                      <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                        PDF, JPG, PNG, WebP, TXT, MD (En fazla 12 MB) · Ekran görüntüsünü Ctrl+V ile de yapıştırabilirsin
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
                      >
                        <ImagePlus className="w-4 h-4" />
                        <span>Dosya Seç (PDF / Görsel / Not)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[44px] px-5 py-2.5 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-[#0D84FF]" />
                        <span>Kamera ile Çek</span>
                      </button>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.md,.csv,application/pdf,image/jpeg,image/png,image/webp,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAcceptDeviceFile(f);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAcceptDeviceFile(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          )}

          {/* Tab 2: Raw Text / Notes Paste */}
          {intakeTab === 'text' && (
            <div className="space-y-2">
              <label
                htmlFor="resource-lesson-raw-text"
                className="block text-xs font-bold text-[#283B54] dark:text-[#E2EBFA]"
              >
                Ders Notunu veya Konu Metnini Yapıştır
              </label>
              <textarea
                id="resource-lesson-raw-text"
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Örneğin: Defterindeki notları, kitap özetini veya çalışmak istediğin konunun metnini buraya yapıştır..."
                className="w-full p-4 rounded-3xl soft-glass-sub text-xs sm:text-sm font-medium text-[#0D1B2A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0D84FF]"
              />
              <div className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                {rawText.trim().length} / 24000 karakter
              </div>
            </div>
          )}

          {/* Tab 3: Existing Platform Files & Teacher Resources */}
          {intakeTab === 'platform' && (
            <div className="space-y-3">
              {loadingPlatform ? (
                <div className="p-6 rounded-3xl soft-glass-sub flex items-center justify-center gap-2 text-xs font-bold text-[#445369] dark:text-[#B4C8E6]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0D84FF]" />
                  <span>okulGO kaynakları yükleniyor...</span>
                </div>
              ) : platformFiles.length === 0 && teacherResources.length === 0 ? (
                <div className="p-6 rounded-3xl soft-glass-sub text-center space-y-2">
                  <p className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA]">
                    Platform kütüphanesinde henüz seçilebilir dosya bulunamadı.
                  </p>
                  <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    Kendi cihazından PDF/fotoğraf yükleyebilir veya Öğretmen Merkezi / Dosyalar bölümünü kontrol edebilirsin.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                  {platformFiles.map((f) => {
                    const active = selectedPlatformFileId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlatformFileId(f.id);
                          setSelectedTeacherResourceId('');
                        }}
                        className={`p-3.5 rounded-2xl text-left border flex items-start gap-3 cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                            : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-[#0D1B2A] dark:text-white truncate">
                            {f.title}
                          </div>
                          <div className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] truncate">
                            {f.grade} · {f.category} · {f.originalName}
                          </div>
                        </div>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#0D84FF] shrink-0" />}
                      </button>
                    );
                  })}

                  {teacherResources.map((tr) => {
                    const active = selectedTeacherResourceId === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeacherResourceId(tr.id);
                          setSelectedPlatformFileId('');
                        }}
                        className={`p-3.5 rounded-2xl text-left border flex items-start gap-3 cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-500'
                            : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-[#0D1B2A] dark:text-white truncate">
                            {tr.title}
                          </div>
                          <div className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] truncate">
                            Öğretmen: {tr.authorName} · {tr.subject} · {tr.grade}
                          </div>
                        </div>
                        {active && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Subject Hint & Optional Focus Note */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="resource-subject-hint"
                className="block text-[11px] font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC]"
              >
                Ders Seçimi (İsteğe Bağlı)
              </label>
              <select
                id="resource-subject-hint"
                value={subjectHint}
                onChange={(e) => setSubjectHint(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-2xl soft-glass-sub text-xs sm:text-sm font-semibold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              >
                {SUBJECT_HINTS.map((s) => (
                  <option key={s} value={s} className="bg-white dark:bg-[#151F32]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-8 space-y-1.5">
              <label
                htmlFor="resource-focus-note"
                className="block text-[11px] font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC]"
              >
                Özellikle Ne Anlatsın? (İsteğe Bağlı)
              </label>
              <input
                id="resource-focus-note"
                type="text"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="Örn: Formülleri örneklerle sade anlat, yazılıda çıkabilecek sorulardan quiz yap"
                className="w-full min-h-[44px] px-4 rounded-2xl soft-glass-sub text-xs sm:text-sm font-medium text-[#0D1B2A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-700 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]">
            <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              AI yanıtı <strong>{selectedGrade}</strong> düzeyine göre hazırlanır; dersle birlikte <strong>Konu PDF</strong> ve <strong>Çalışma PDF</strong> indirmeye hazır olur.
            </p>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-600 disabled:text-slate-300 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-none whitespace-nowrap transition-colors"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{analyzeStageLabel || 'Analiz Ediliyor...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analiz Et &amp; Robi STL Başlat</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Main Normal Lesson Interface (mirrors VideoLessonsPanel 12-col split) */}
      {activeLesson && activeChapter ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Dark Cinema Interactive Stage + Lesson Metadata & Tips + Notes */}
          <div className="xl:col-span-8 space-y-4">
            {/* Dark Cinema Lesson Stage Frame */}
            <div className="rounded-[30px] overflow-hidden bg-[#0F172A] border border-slate-700 shadow-none">
              <div className="p-5 sm:p-7 min-h-[360px] flex flex-col justify-between space-y-5">
                {/* Stage Top Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-[#0D84FF] text-white text-[11px] font-extrabold tabular-nums">
                      Bölüm {String(activeChapter.chapterNumber).padStart(2, '0')} /{' '}
                      {String(activeLesson.chapters.length).padStart(2, '0')}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#1D2A42] border border-[#2D4060] text-sky-300 text-[11px] font-bold">
                      {activeLesson.detectedSubject} · {activeLesson.grade}
                    </span>
                  </div>

                  {/* Stage View Mode Switcher */}
                  <div className="flex items-center gap-1 bg-[#111827] border border-slate-700 rounded-full p-1">
                    {[
                      { id: 'teach' as LessonStageMode, label: 'Konu Anlatımı', icon: BookOpen },
                      {
                        id: 'flashcards' as LessonStageMode,
                        label: `Kartlar (${activeLesson.flashcards.length})`,
                        icon: Layers,
                      },
                      {
                        id: 'quiz' as LessonStageMode,
                        label: `Test (${activeLesson.quizQuestions.length})`,
                        icon: HelpCircle,
                      },
                    ].map((m) => {
                      const MIcon = m.icon;
                      const isActive = stageMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setStageMode(m.id)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#0D84FF] text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <MIcon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stage Body by Mode */}
                {stageMode === 'teach' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-lg sm:text-2xl font-extrabold text-white leading-snug">
                        {activeChapter.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-sky-300 font-semibold">
                        {activeChapter.summary}
                      </p>
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-[#151F32] border border-[#26354E] space-y-2.5">
                      {activeChapter.teachingContent
                        .split(/\n+/)
                        .filter((p) => p.trim().length > 0)
                        .map((para, pIdx) => (
                          <p
                            key={pIdx}
                            className="text-xs sm:text-[14.5px] text-slate-100 leading-relaxed font-normal"
                          >
                            {para}
                          </p>
                        ))}
                    </div>

                    {/* Key Rule or Formula Box */}
                    {activeChapter.keyRuleOrFormula && (
                      <div className="p-4 rounded-2xl bg-[#1D2A42] border border-[#0D84FF] flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0">
                          <Lightbulb className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 block">
                            Altın Kural / Önemli Formül
                          </span>
                          <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                            {activeChapter.keyRuleOrFormula}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Interactive Worked Example */}
                    {activeChapter.workedExample?.problem && (
                      <div className="p-4 rounded-2xl bg-[#133227] border border-emerald-700 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-emerald-300 uppercase tracking-wide flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4" />
                            <span>{activeChapter.workedExample.title || 'Örnek Uygulama'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowWorkedSolution((prev) => !prev)}
                            className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            {showWorkedSolution ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Çözümü Gizle</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Çözümü Göster</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="text-xs sm:text-sm font-semibold text-white leading-relaxed">
                          {activeChapter.workedExample.problem}
                        </p>

                        {showWorkedSolution && activeChapter.workedExample.solution && (
                          <div className="p-3.5 rounded-xl bg-[#0B221A] border border-emerald-800 text-xs sm:text-[13px] text-emerald-100 leading-relaxed">
                            <strong className="text-emerald-300 block mb-1">Adım Adım Çözüm:</strong>
                            {activeChapter.workedExample.solution}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {stageMode === 'flashcards' && (
                  <div className="space-y-4">
                    {activeLesson.flashcards.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
                          <span>Bilgi Kartı ile Aktif Tekrar</span>
                          <span className="tabular-nums">
                            Kart {cardIdx + 1} / {activeLesson.flashcards.length}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setCardFlipped((prev) => !prev)}
                          className={`w-full min-h-[210px] p-6 rounded-3xl border text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors ${
                            cardFlipped
                              ? 'bg-[#133227] border-emerald-500'
                              : 'bg-[#151F32] border-[#2D4060] hover:border-[#0D84FF]'
                          }`}
                        >
                          <span
                            className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider ${
                              cardFlipped
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#0D84FF] text-white'
                            }`}
                          >
                            {cardFlipped ? 'Cevap / Açıklama' : 'Kavram / Soru (Çevirmek için tıkla)'}
                          </span>
                          <p className="text-base sm:text-xl font-extrabold text-white leading-snug max-w-2xl">
                            {cardFlipped
                              ? activeLesson.flashcards[cardIdx]?.back
                              : activeLesson.flashcards[cardIdx]?.front}
                          </p>
                        </button>

                        {activeLesson.flashcards[cardIdx]?.hint && (
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setShowCardHint((prev) => !prev)}
                              className="px-3.5 py-1.5 rounded-full bg-[#2B2010] border border-amber-700 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Lightbulb className="w-3.5 h-3.5" />
                              <span>{showCardHint ? 'İpucunu Gizle' : 'İpucu Gör'}</span>
                            </button>
                            {showCardHint && (
                              <span className="text-xs text-amber-200 font-medium">
                                {activeLesson.flashcards[cardIdx].hint}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <button
                            type="button"
                            disabled={cardIdx === 0}
                            onClick={() => {
                              setCardIdx((p) => Math.max(0, p - 1));
                              setCardFlipped(false);
                              setShowCardHint(false);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 disabled:text-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Önceki Kart</span>
                          </button>
                          <button
                            type="button"
                            disabled={cardIdx >= activeLesson.flashcards.length - 1}
                            onClick={() => {
                              setCardIdx((p) => Math.min(activeLesson.flashcards.length - 1, p + 1));
                              setCardFlipped(false);
                              setShowCardHint(false);
                            }}
                            className="min-h-[42px] px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-900 disabled:text-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Sonraki Kart</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-slate-300 py-8 text-center">
                        Bu ders için bilgi kartı bulunmuyor.
                      </p>
                    )}
                  </div>
                )}

                {stageMode === 'quiz' && (
                  <div className="space-y-4">
                    {activeLesson.quizQuestions.length > 0 ? (
                      (() => {
                        const q = activeLesson.quizQuestions[quizIdx] || activeLesson.quizQuestions[0];
                        const chosen = quizAnswers[q.id];
                        const isAnswered = chosen !== undefined;
                        return (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-300">
                              <div className="flex items-center gap-2">
                                <span className="tabular-nums">
                                  Soru {quizIdx + 1} / {activeLesson.quizQuestions.length}
                                </span>
                                {q.difficultyLabel && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#231C3A] border border-violet-700 text-violet-300 text-[10.5px]">
                                    {q.difficultyLabel}
                                  </span>
                                )}
                              </div>
                              <span className="text-emerald-300 tabular-nums">
                                Doğru: {quizScoreCount} / {answeredQuizCount}
                              </span>
                            </div>

                            <div className="p-4 sm:p-5 rounded-2xl bg-[#151F32] border border-[#26354E]">
                              <p className="text-sm sm:text-base font-bold text-white leading-relaxed">
                                {q.prompt}
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {q.options.map((opt, oIdx) => {
                                const letter = ['A', 'B', 'C', 'D'][oIdx] || String(oIdx + 1);
                                const isChosen = chosen === oIdx;
                                const isCorrectOpt = oIdx === q.correctIndex;
                                let btnStyle =
                                  'bg-[#151F32] hover:bg-[#1D2A42] border-[#26354E] text-slate-100';
                                if (isAnswered) {
                                  if (isCorrectOpt) {
                                    btnStyle = 'bg-[#133227] border-emerald-500 text-emerald-100';
                                  } else if (isChosen) {
                                    btnStyle = 'bg-[#3A1624] border-rose-500 text-rose-100';
                                  }
                                }
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    disabled={isAnswered}
                                    onClick={() =>
                                      setQuizAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: oIdx,
                                      }))
                                    }
                                    className={`min-h-[48px] p-3.5 rounded-2xl border text-left text-xs sm:text-sm font-semibold flex items-start gap-2.5 cursor-pointer transition-colors ${btnStyle}`}
                                  >
                                    <span className="w-6 h-6 rounded-full bg-[#111827] border border-slate-600 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                      {letter}
                                    </span>
                                    <span className="leading-snug">{opt}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {isAnswered && (
                              <div
                                className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${
                                  chosen === q.correctIndex
                                    ? 'bg-[#133227] border-emerald-600 text-emerald-100'
                                    : 'bg-[#2B2010] border-amber-600 text-amber-100'
                                }`}
                              >
                                <strong className="block mb-0.5">
                                  {chosen === q.correctIndex
                                    ? 'Harika! Doğru Cevap.'
                                    : `Doğru Şık: ${['A', 'B', 'C', 'D'][q.correctIndex]}`}
                                </strong>
                                {q.explanation}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <button
                                type="button"
                                disabled={quizIdx === 0}
                                onClick={() => setQuizIdx((p) => Math.max(0, p - 1))}
                                className="min-h-[42px] px-4 py-2 rounded-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 disabled:text-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Önceki</span>
                              </button>

                              <div className="flex items-center gap-2">
                                {answeredQuizCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setQuizAnswers({});
                                      setQuizIdx(0);
                                    }}
                                    className="min-h-[42px] px-3.5 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Sıfırla</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={quizIdx >= activeLesson.quizQuestions.length - 1}
                                  onClick={() =>
                                    setQuizIdx((p) =>
                                      Math.min(activeLesson.quizQuestions.length - 1, p + 1)
                                    )
                                  }
                                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-900 disabled:text-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span>Sonraki Soru</span>
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </>
                        );
                      })()
                    ) : (
                      <p className="text-sm text-slate-300 py-8 text-center">
                        Bu ders için kontrol sorusu üretilmedi.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Companion Control Bar (matching VideoLessonsPanel player bar) */}
              <div className="px-4 py-2.5 bg-[#111827] text-white flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0D84FF] text-white font-bold shrink-0 tabular-nums">
                    {activeChapter.timeLabel}
                  </span>
                  <span className="truncate text-slate-200 font-medium">
                    {activeChapter.chapterNumber}. {activeChapter.title}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleSpeech}
                    className={`px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap border transition-colors ${
                      isSpeaking
                        ? 'bg-rose-600 hover:bg-rose-700 border-rose-500 text-white'
                        : 'bg-[#1D2A42] hover:bg-[#26354E] border-[#2D4060] text-sky-300'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>Sesli Anlatımı Durdur</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Sesli Dinle</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center bg-slate-900 border border-slate-700 rounded-full p-0.5">
                    {[0.9, 1, 1.2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setSpeechRate(rate)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          speechRate === rate
                            ? 'bg-[#0D84FF] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={activeChapterIdx === 0}
                    onClick={() => handleJumpChapter(activeChapterIdx - 1)}
                    className="px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 disabled:text-slate-600 border border-slate-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Önceki Bölüm</span>
                  </button>

                  <button
                    type="button"
                    disabled={activeChapterIdx >= activeLesson.chapters.length - 1}
                    onClick={() => handleJumpChapter(activeChapterIdx + 1)}
                    className="px-3 py-1 rounded-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900 disabled:text-slate-600 border border-slate-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Sonraki Bölüm</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Lesson Title, Metadata, Actions & Exam Tips Accordion */}
            <div className="rounded-[28px] soft-glass-card p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white leading-snug text-balance">
                  {activeLesson.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#445369] dark:text-[#B4C8E6] font-medium">
                  <span className="font-bold text-[#0D84FF] dark:text-sky-400">
                    {activeLesson.grade}
                  </span>
                  <span>·</span>
                  <span>{activeLesson.detectedSubject}</span>
                  <span>·</span>
                  <span>{activeLesson.detectedTopic}</span>
                  <span>·</span>
                  <span>{activeLesson.estimatedMinutes} dk çalışma</span>
                  <span>·</span>
                  <span>Kaynak: {activeLesson.sourceLabel}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-medium text-[#283B54] dark:text-sky-100">
                <strong className="text-[#0D84FF] dark:text-sky-300">Sınıf Düzeyi Uyumu: </strong>
                {activeLesson.gradeFitNote}
              </div>

              {/* Action Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#C4D1E6] dark:border-[#26354E]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleChapterDone(activeChapterIdx)}
                    className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors border whitespace-nowrap ${
                      completedSet.has(activeChapterIdx)
                        ? 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700'
                        : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-[#E2EBFA]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {completedSet.has(activeChapterIdx)
                        ? 'Bölüm Tamamlandı'
                        : 'Bu Bölümü Tamamla'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportTopicPdf}
                    disabled={exportingTopicPdf}
                    title="Tam konu anlatımı, altın kurallar ve çözümlü örnekleri içeren PDF"
                    className="min-h-[40px] px-4 py-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] disabled:opacity-60 text-[#16263D] dark:text-[#E2EBFA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-[#0B69E3] dark:text-[#82BFFF]" />
                    <span>{exportingTopicPdf ? 'Hazırlanıyor...' : 'Konu PDF İndir'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportStudyPdf}
                    disabled={exportingStudyPdf}
                    title="Kontrol listesi, boşluklu kavram kartları, alıştırma testi ve cevap anahtarı PDF"
                    className="min-h-[40px] px-4 py-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] disabled:opacity-60 text-[#16263D] dark:text-[#E2EBFA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{exportingStudyPdf ? 'Hazırlanıyor...' : 'Çalışma PDF İndir'}</span>
                  </button>
                </div>

                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('solver')}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Fotoğraflı Soru Çözücü</span>
                  </button>
                )}
              </div>

              {/* Overview & Exam Tips Accordion */}
              <div className="rounded-3xl soft-glass-sub p-4 space-y-3">
                <p className="text-xs sm:text-sm font-normal text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
                  {activeLesson.overviewSummary}
                </p>

                {/* Quick Chapter Timestamp Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {activeLesson.chapters.map((ch, idx) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleJumpChapter(idx)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap border ${
                        idx === activeChapterIdx
                          ? 'bg-[#0D84FF] text-white border-[#0D84FF]'
                          : 'bg-sky-100 dark:bg-[#1D2A42] hover:bg-sky-200 dark:hover:bg-[#26354E] border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400'
                      }`}
                    >
                      {ch.timeLabel} · {ch.title}
                    </button>
                  ))}
                </div>

                {activeLesson.examTips.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setTipsExpanded((prev) => !prev)}
                      className="text-xs font-bold text-[#16263D] dark:text-white inline-flex items-center gap-1 cursor-pointer pt-1"
                    >
                      {tipsExpanded ? (
                        <>
                          <ChevronUp className="w-4 h-4" />
                          <span>Sınavlık Kritik Bilgileri Gizle</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" />
                          <span>
                            Sınavlık Kritik Bilgileri Göster ({activeLesson.examTips.length})
                          </span>
                        </>
                      )}
                    </button>

                    {tipsExpanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]">
                        {activeLesson.examTips.map((tip, tIdx) => (
                          <div
                            key={`${tip.term}-${tIdx}`}
                            className="p-3 rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] space-y-1"
                          >
                            <div className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>{tip.term}</span>
                            </div>
                            <p className="text-[11.5px] font-normal text-[#445369] dark:text-[#B4C8E6] leading-relaxed">
                              {tip.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Chapter-Linked Student Notes (matching VideoLessonsPanel) */}
            <div className="rounded-[28px] soft-glass-card p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 text-[#0D84FF]" />
                  <span>Ders Notlarım ({activeLessonNotes.length})</span>
                </h3>
                <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Aktif bölüm ({activeChapter.timeLabel}) ile eşleşen not al, tıkla o bölüme dön
                </span>
              </div>

              <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={`${activeChapter.chapterNumber}. bölüm için kendi kısa notunu yaz...`}
                  className="flex-1 min-h-[42px] px-4 py-2 rounded-full soft-glass-sub text-xs sm:text-sm font-medium text-[#0D1B2A] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0D84FF]"
                />
                <button
                  type="submit"
                  disabled={!noteInput.trim()}
                  className="min-h-[42px] px-5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 text-white text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap transition-all"
                >
                  Not Ekle
                </button>
              </form>

              {activeLessonNotes.length === 0 ? (
                <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6] py-1">
                  Henüz bu kaynağa ait not eklemedin. Önemli gördüğün kuralları buraya kaydedebilirsin.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeLessonNotes.map((n) => (
                    <div
                      key={n.id}
                      className="p-3 rounded-2xl soft-glass-sub flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                          <span className="font-bold text-[#16263D] dark:text-white">
                            {n.author}
                          </span>
                          <span>·</span>
                          <span>{n.createdAt}</span>
                          <button
                            type="button"
                            onClick={() => handleJumpChapter(n.chapterIndex)}
                            className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 font-bold hover:bg-sky-200 dark:hover:bg-[#26354E] cursor-pointer"
                          >
                            {n.chapterTimeLabel} · {n.chapterTitle}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm font-normal text-[#16263D] dark:text-[#E2EBFA] leading-relaxed">
                          {n.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(n.id)}
                        aria-label="Notu sil"
                        className="p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Cols: Chapter Queue + Saved Resource Lessons Library */}
          <aside className="xl:col-span-4 space-y-4">
            {/* Chapters Queue */}
            <div className="rounded-[28px] soft-glass-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#0D84FF]" />
                  <span>Ders Bölümleri</span>
                </h3>
                <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                  {completedSet.size}/{activeLesson.chapters.length} · %{completionPercent}
                </span>
              </div>

              {/* Solid Progress Bar */}
              <div className="w-full h-2 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] overflow-hidden">
                <div
                  className="h-full bg-[#0D84FF] transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>

              <div className="space-y-1.5">
                {activeLesson.chapters.map((ch, idx) => {
                  const isCurrent = idx === activeChapterIdx;
                  const isDone = completedSet.has(idx);
                  return (
                    <div
                      key={ch.id}
                      className={`p-2.5 rounded-2xl flex items-start gap-2.5 transition-all border ${
                        isCurrent
                          ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                          : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpChapter(idx)}
                        className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 mt-0.5 tabular-nums ${
                            isCurrent
                              ? 'bg-[#0D84FF] text-white'
                              : 'bg-white dark:bg-[#151F32] text-[#283B54] dark:text-[#E2EBFA]'
                          }`}
                        >
                          {ch.timeLabel}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-bold leading-snug ${
                              isCurrent
                                ? 'text-[#0D84FF] dark:text-sky-400'
                                : 'text-[#16263D] dark:text-white'
                            }`}
                          >
                            {ch.chapterNumber}. {ch.title}
                          </div>
                          <div className="text-[11px] font-normal text-[#445369] dark:text-[#9FB0CC] line-clamp-2 mt-0.5">
                            {ch.summary}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleChapterDone(idx)}
                        aria-label={isDone ? 'Tamamlandı işaretini kaldır' : 'Bölümü tamamlandı işaretle'}
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#DCE7FA] dark:bg-[#151F32] text-slate-400 hover:text-emerald-500'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Saved Analyzed Resources Library */}
            <div className="rounded-[28px] soft-glass-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0D1B2A] dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Analiz Edilen Kaynaklarım</span>
                </h3>
                <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                  {savedLessons.length} Ders
                </span>
              </div>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {savedLessons.map((lesson) => {
                  const isActive = lesson.id === activeLesson.id;
                  return (
                    <div
                      key={lesson.id}
                      className={`p-2.5 rounded-2xl flex items-start justify-between gap-2 border transition-colors ${
                        isActive
                          ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                          : 'soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLesson(lesson.id)}
                        className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                      >
                        <div className="text-xs font-extrabold text-[#0D1B2A] dark:text-white line-clamp-2 leading-snug">
                          {lesson.title}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#0D84FF] dark:text-sky-400 truncate">
                          {lesson.grade} · {lesson.detectedSubject} · {lesson.chapters.length} Bölüm
                        </div>
                        <div className="text-[10px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] truncate">
                          {lesson.sourceLabel}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSavedLesson(lesson.id)}
                        aria-label="Kaydı sil"
                        className="p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
};
