import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trash2,
  Gamepad2,
  ClipboardCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Check,
  FileText,
  Camera,
  Upload,
  Loader2,
  Lightbulb,
  AlertTriangle,
  BookOpen,
  Eye,
  EyeOff,
  Maximize2,
  X,
  RefreshCw,
  CalendarClock,
  Cloud,
  BellRing,
} from 'lucide-react';
import {
  MistakeEntry,
  PhotoMistakeItem,
  PHOTO_MISTAKES_UPDATED_EVENT,
  MISTAKES_UPDATED_EVENT,
  addOrUpdateMistake,
  loadMistakes,
  loadPhotoMistakes,
  saveMistakes,
  savePhotoMistakes,
  compressMistakePhoto,
  loadWeeklyReviewIntervalDays,
  saveWeeklyReviewIntervalDays,
  computeNextReviewIso,
  isItemDueForReview,
  getDaysUntilReview,
  syncPhotoMistakesWithCloud,
  upsertPhotoMistakeToCloud,
  deletePhotoMistakeFromCloud,
  syncGameMistakesWithCloud,
  upsertGameMistakeToCloud,
  deleteGameMistakeFromCloud,
} from '../utils/mistakeBox';
import { auth } from '../firebase';
import { MaarifSubjectName, GRADE7_SUBJECT_STYLES } from '../data/grade7GamesData';
import { MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { User } from '../types';
import { playGameSound } from '../utils/gameAudio';
import { VisualLabStage } from './GamePlayArena';
import { exportMistakeBoxReportToPDF } from '../utils/pdfExport';
import { RobiMascotIcon } from './RobiMascotIcon';
import { analyzeMistakePhotoWithGemini } from '../services/geminiClient';

interface MistakeBoxPanelProps {
  userId?: string | null;
  gradeLabel: MaarifGradeKey;
  studentName?: string;
  mistakes: MistakeEntry[];
  onResolveMistake: (mistakeId: string) => void;
  onRepeatWrongMistake: (mistake: MistakeEntry) => void;
  onClearAll: () => void;
  onGoToGames: () => void;
  onGoToTests: () => void;
  onStreakTouch?: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

const SUBJECT_CHOICES = [
  'Otomatik Algıla',
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
];

export const MistakeBoxPanel: React.FC<MistakeBoxPanelProps> = ({
  userId,
  gradeLabel,
  studentName,
  mistakes,
  onResolveMistake,
  onRepeatWrongMistake,
  onClearAll,
  onGoToGames,
  onGoToTests,
  onStreakTouch,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'Tümü' | MaarifSubjectName>('Tümü');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'game' | 'test'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Interactive Replay Drill state
  const [drillQueue, setDrillQueue] = useState<MistakeEntry[] | null>(null);
  const [drillIndex, setDrillIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [resolvedInSession, setResolvedInSession] = useState(0);
  const [stillWrongInSession, setStillWrongInSession] = useState(0);
  const [drillDone, setDrillDone] = useState(false);

  // Photo Mistake Capture + Robi Analizi state
  const [photoMistakes, setPhotoMistakes] = useState<PhotoMistakeItem[]>(() =>
    loadPhotoMistakes(userId, gradeLabel)
  );
  const [photoFilter, setPhotoFilter] = useState<'all' | 'unsolved' | 'due' | 'solved'>('all');
  const [reviewIntervalDays, setReviewIntervalDays] = useState<number>(() =>
    loadWeeklyReviewIntervalDays(userId)
  );
  const [cloudSynced, setCloudSynced] = useState<boolean>(() => Boolean(auth.currentUser));
  const [draftImageDataUrl, setDraftImageDataUrl] = useState<string | null>(null);
  const [draftBase64, setDraftBase64] = useState<string | null>(null);
  const [draftMimeType, setDraftMimeType] = useState<string>('image/jpeg');
  const [draftSubject, setDraftSubject] = useState<string>('Otomatik Algıla');
  const [draftNote, setDraftNote] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [analyzingIds, setAnalyzingIds] = useState<Record<string, boolean>>({});
  const [revealedAnswerIds, setRevealedAnswerIds] = useState<Record<string, boolean>>({});
  const [zoomedPhoto, setZoomedPhoto] = useState<PhotoMistakeItem | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setPhotoMistakes(loadPhotoMistakes(userId, gradeLabel));
    setReviewIntervalDays(loadWeeklyReviewIntervalDays(userId));

    syncPhotoMistakesWithCloud(userId, gradeLabel).then((res) => {
      if (!active) return;
      setPhotoMistakes(res.items);
      setCloudSynced(res.synced || Boolean(auth.currentUser));
    });

    const handleSync = () => {
      setPhotoMistakes(loadPhotoMistakes(userId, gradeLabel));
      setReviewIntervalDays(loadWeeklyReviewIntervalDays(userId));
    };
    window.addEventListener(PHOTO_MISTAKES_UPDATED_EVENT, handleSync);
    return () => {
      active = false;
      window.removeEventListener(PHOTO_MISTAKES_UPDATED_EVENT, handleSync);
    };
  }, [userId, gradeLabel]);

  const handleChangeReviewInterval = (days: number) => {
    setReviewIntervalDays(days);
    saveWeeklyReviewIntervalDays(userId, days);
  };

  const persistPhotoList = (nextList: PhotoMistakeItem[]) => {
    setPhotoMistakes(nextList);
    const saved = savePhotoMistakes(userId, gradeLabel, nextList);
    if (!saved) {
      setStorageWarning(
        'Tarayıcı depolama alanı dolmak üzere. Eski veya çözdüğün birkaç soruyu silerek yer açabilirsin.'
      );
    } else {
      setStorageWarning(null);
    }
  };

  const runRobiAnalysisForItem = async (
    itemId: string,
    imageBase64: string,
    imageMimeType: string,
    subject: string,
    studentNote?: string
  ) => {
    setAnalyzingIds((prev) => ({ ...prev, [itemId]: true }));
    try {
      const analysis = await analyzeMistakePhotoWithGemini({
        grade: gradeLabel,
        subject,
        studentNote,
        imageBase64,
        imageMimeType,
      });

      const current = loadPhotoMistakes(userId, gradeLabel);
      let updatedEntry: PhotoMistakeItem | null = null;
      const updated = current.map((entry) => {
        if (entry.id === itemId) {
          updatedEntry = {
            ...entry,
            subject:
              entry.subject === 'Otomatik Algıla' || !entry.subject
                ? analysis.detectedSubject
                : entry.subject,
            analysis,
            analysisError: undefined,
          };
          return updatedEntry;
        }
        return entry;
      });
      persistPhotoList(updated);
      if (updatedEntry) {
        void upsertPhotoMistakeToCloud(updatedEntry);
      }
      onStreakTouch?.();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Robi şu anda analiz yaparken bir sorunla karşılaştı. Tekrar deneyebilirsin.';
      const current = loadPhotoMistakes(userId, gradeLabel);
      let updatedEntry: PhotoMistakeItem | null = null;
      const updated = current.map((entry) => {
        if (entry.id === itemId) {
          updatedEntry = {
            ...entry,
            analysisError: message,
          };
          return updatedEntry;
        }
        return entry;
      });
      persistPhotoList(updated);
      if (updatedEntry) {
        void upsertPhotoMistakeToCloud(updatedEntry);
      }
    } finally {
      setAnalyzingIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    }
  };

  const handleSelectPhotoFile = async (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressMistakePhoto(file);
      setDraftImageDataUrl(compressed.dataUrl);
      setDraftBase64(compressed.base64);
      setDraftMimeType(compressed.mimeType);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Fotoğraf yüklenirken bir sorun oluştu.'
      );
    }
  };

  const handleAddPhotoToBox = async () => {
    if (!draftImageDataUrl || !draftBase64) {
      setUploadError('Önce çözemediğin sorunun fotoğrafını çek veya yükle.');
      return;
    }

    const nowIso = new Date().toISOString();
    const newId = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newItem: PhotoMistakeItem = {
      id: newId,
      userId: userId || 'guest',
      grade: gradeLabel,
      subject: draftSubject,
      studentNote: draftNote.trim() || undefined,
      imageDataUrl: draftImageDataUrl,
      createdAt: nowIso,
      nextReviewAt: computeNextReviewIso(nowIso, reviewIntervalDays),
      reviewCount: 0,
      solved: false,
    };

    const current = loadPhotoMistakes(userId, gradeLabel);
    const nextList = [newItem, ...current];
    persistPhotoList(nextList);
    void upsertPhotoMistakeToCloud(newItem);

    const base64Copy = draftBase64;
    const mimeCopy = draftMimeType;
    const subjectCopy = draftSubject;
    const noteCopy = draftNote.trim() || undefined;

    // Clear composer right away so student sees card appear with Robi analyzing below photo
    setDraftImageDataUrl(null);
    setDraftBase64(null);
    setDraftNote('');
    setDraftSubject('Otomatik Algıla');
    setUploadError(null);

    await runRobiAnalysisForItem(newId, base64Copy, mimeCopy, subjectCopy, noteCopy);
  };

  const handleRetryAnalysis = async (item: PhotoMistakeItem) => {
    const parts = item.imageDataUrl.split(',');
    const base64 = parts[1] || '';
    const mimeMatch = parts[0]?.match(/data:([^;]+);/);
    const mimeType = mimeMatch?.[1] || 'image/jpeg';
    if (!base64) return;
    await runRobiAnalysisForItem(item.id, base64, mimeType, item.subject, item.studentNote);
  };

  const handleTogglePhotoSolved = (itemId: string) => {
    let updatedItem: PhotoMistakeItem | null = null;
    const next = photoMistakes.map((item) => {
      if (item.id === itemId) {
        const nextSolved = !item.solved;
        updatedItem = {
          ...item,
          solved: nextSolved,
          lastReviewedAt: new Date().toISOString(),
          nextReviewAt: nextSolved
            ? item.nextReviewAt
            : computeNextReviewIso(new Date(), reviewIntervalDays),
        };
        return updatedItem;
      }
      return item;
    });
    persistPhotoList(next);
    if (updatedItem) {
      void upsertPhotoMistakeToCloud(updatedItem);
    }
  };

  const handleMarkPhotoReviewed = (itemId: string) => {
    const now = new Date().toISOString();
    let updatedItem: PhotoMistakeItem | null = null;
    const next = photoMistakes.map((item) => {
      if (item.id === itemId) {
        updatedItem = {
          ...item,
          lastReviewedAt: now,
          nextReviewAt: computeNextReviewIso(now, reviewIntervalDays),
          reviewCount: (item.reviewCount || 0) + 1,
        };
        return updatedItem;
      }
      return item;
    });
    persistPhotoList(next);
    if (updatedItem) {
      void upsertPhotoMistakeToCloud(updatedItem);
    }
    onStreakTouch?.();
    playGameSound('click', false);
  };

  const handleDeletePhotoMistake = (itemId: string) => {
    const next = photoMistakes.filter((item) => item.id !== itemId);
    persistPhotoList(next);
    void deletePhotoMistakeFromCloud(itemId);
    if (zoomedPhoto?.id === itemId) setZoomedPhoto(null);
  };

  const duePhotosCount = useMemo(
    () =>
      photoMistakes.filter((p) => isItemDueForReview(p, reviewIntervalDays)).length,
    [photoMistakes, reviewIntervalDays]
  );

  const dueGameMistakes = useMemo(
    () => mistakes.filter((m) => isItemDueForReview(m, reviewIntervalDays)),
    [mistakes, reviewIntervalDays]
  );

  const totalDueCount = duePhotosCount + dueGameMistakes.length;

  const filteredPhotoMistakes = useMemo(() => {
    return photoMistakes.filter((item) => {
      if (photoFilter === 'unsolved') return !item.solved;
      if (photoFilter === 'due') return isItemDueForReview(item, reviewIntervalDays);
      if (photoFilter === 'solved') return item.solved;
      return true;
    });
  }, [photoMistakes, photoFilter, reviewIntervalDays]);

  const unsolvedPhotoCount = photoMistakes.filter((p) => !p.solved).length;

  const distinctSubjects = useMemo(() => {
    const set: MaarifSubjectName[] = [];
    mistakes.forEach((m) => {
      if (!set.includes(m.subject)) set.push(m.subject);
    });
    return set;
  }, [mistakes]);

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (subjectFilter !== 'Tümü' && m.subject !== subjectFilter) return false;
      if (sourceFilter !== 'all' && m.sourceType !== sourceFilter) return false;
      return true;
    });
  }, [mistakes, subjectFilter, sourceFilter]);

  const gameMistakesCount = mistakes.filter((m) => m.sourceType === 'game').length;
  const testMistakesCount = mistakes.filter((m) => m.sourceType === 'test').length;

  const startDrill = (items: MistakeEntry[]) => {
    if (items.length === 0) return;
    setDrillQueue([...items]);
    setDrillIndex(0);
    setPickedOption(null);
    setResolvedInSession(0);
    setStillWrongInSession(0);
    setDrillDone(false);
    playGameSound('click', false);
  };

  const exitDrill = () => {
    setDrillQueue(null);
    setDrillIndex(0);
    setPickedOption(null);
    setDrillDone(false);
  };

  // --- REPLAY DRILL MODE ---
  if (drillQueue) {
    const activeEntry = drillQueue[drillIndex];

    if (drillDone || !activeEntry) {
      return (
        <div className="soft-glass-card rounded-[30px] p-7 sm:p-9 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <RobiMascotIcon useUserAvatar={false} className="w-16 h-18 robi-float" />
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hata Tekrarı Tamamlandı</span>
            </span>
            <h2 className="hyper-title text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {resolvedInSession > 0
                ? `${resolvedInSession} Hatayı Başarıyla Temizledin!`
                : 'Tekrar Oturumu Tamamlandı'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md font-medium">
              Doğru yanıtladığın sorular Hata Kutusundan otomatik kaldırıldı. Yanlış yaptıkların ise tekrar edebilmen için kutuda kaldı.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
            <div className="rounded-3xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 p-4">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase block">
                Öğrenilen (Silinen)
              </span>
              <span className="hyper-num text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {resolvedInSession}
              </span>
            </div>
            <div className="rounded-3xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 p-4">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-300 uppercase block">
                Kutuda Kalan
              </span>
              <span className="hyper-num text-2xl font-bold text-rose-600 dark:text-rose-300 tabular-nums">
                {stillWrongInSession}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={async () => {
                setExportingPdf(true);
                try {
                  await exportMistakeBoxReportToPDF({
                    studentName,
                    grade: gradeLabel,
                    mistakes,
                  });
                } finally {
                  setExportingPdf(false);
                }
              }}
              className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-sm transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>{exportingPdf ? 'Hazırlanıyor...' : 'Hata Kutusu Raporu (PDF)'}</span>
            </button>
            {mistakes.length > 0 && (
              <button
                type="button"
                onClick={() => startDrill(mistakes)}
                className="px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Kalan Hataları Tekrar Et ({mistakes.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={exitDrill}
              className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md transition-colors"
            >
              Hata Kutusuna Dön
            </button>
          </div>
        </div>
      );
    }

    const handlePickDrill = (idx: number) => {
      if (pickedOption !== null) return;
      setPickedOption(idx);

      if (idx === activeEntry.correctIndex) {
        playGameSound('correct', false);
        setResolvedInSession((r) => r + 1);
        onResolveMistake(activeEntry.id);
      } else {
        playGameSound('wrong', false);
        setStillWrongInSession((w) => w + 1);
        onRepeatWrongMistake(activeEntry);
      }
    };

    const handleNextDrill = () => {
      if (drillIndex + 1 >= drillQueue.length) {
        setDrillDone(true);
        playGameSound('win', false);
        return;
      }
      setDrillIndex((i) => i + 1);
      setPickedOption(null);
    };

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between soft-glass-card rounded-[26px] px-4 py-3">
          <button
            type="button"
            onClick={exitDrill}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-[#0D84FF] dark:hover:text-sky-400 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Hata Kutusuna Dön</span>
          </button>
          <span className="text-xs font-bold px-3.5 py-1 rounded-full bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-rose-600 dark:text-rose-300 tabular-nums">
            Tekrar {drillIndex + 1} / {drillQueue.length}
          </span>
        </div>

        <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`px-3.5 py-1 rounded-full font-bold border ${
                  GRADE7_SUBJECT_STYLES[activeEntry.subject].bgLight
                } ${GRADE7_SUBJECT_STYLES[activeEntry.subject].textAccent} ${
                  GRADE7_SUBJECT_STYLES[activeEntry.subject].borderAccent
                }`}
              >
                {activeEntry.subject}
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-bold">
                {activeEntry.topicName}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full soft-glass-sub text-slate-600 dark:text-slate-300 text-[11px] font-bold">
              {activeEntry.sourceType === 'game' ? (
                <Gamepad2 className="w-3.5 h-3.5 text-[#0D84FF]" />
              ) : (
                <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              )}
              <span>{activeEntry.sourceTitle}</span>
            </span>
          </div>

          {activeEntry.visualChallenge && (
            <VisualLabStage challenge={activeEntry.visualChallenge} />
          )}

          <div className="rounded-3xl soft-glass-sub p-5 space-y-2">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              {activeEntry.prompt}
            </h3>
            <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
              Önceki yanlış seçimin: &quot;{activeEntry.userWrongAnswer}&quot;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeEntry.options.map((opt, idx) => {
              const isPicked = pickedOption === idx;
              const isCorrect = idx === activeEntry.correctIndex;
              const answered = pickedOption !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handlePickDrill(idx)}
                  className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold flex items-start gap-3 transition-colors cursor-pointer ${
                    answered
                      ? isCorrect
                        ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : isPicked
                        ? 'bg-rose-50 dark:bg-[#3A1624] border-rose-500 text-rose-600 dark:text-rose-300'
                        : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                      : 'soft-glass-sub text-slate-800 dark:text-slate-100 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-[#2E1E12]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${
                      answered
                        ? isCorrect
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isPicked
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-slate-200 dark:bg-[#26354E] border-slate-300 dark:border-[#2D4060] text-slate-500 dark:text-slate-400'
                        : 'bg-orange-50 dark:bg-[#2E1E12] border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-300'
                    }`}
                  >
                    {OPTION_LETTERS[idx] || idx + 1}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div
              className={`rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                pickedOption === activeEntry.correctIndex
                  ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-[#3A1624] border-rose-200 dark:border-rose-700 text-rose-800 dark:text-rose-300'
              }`}
            >
              <div className="space-y-1 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  {pickedOption === activeEntry.correctIndex ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span className="font-bold">
                    {pickedOption === activeEntry.correctIndex
                      ? 'Süper! Bu hatayı düzelttin ve Hata Kutusundan kaldırıldı.'
                      : 'Henüz oturmamış, bu soru kutuda kalacak. Açıklamayı incele:'}
                  </span>
                </div>
                <p className="pl-7 font-medium">{activeEntry.explanation}</p>
              </div>

              <button
                type="button"
                onClick={handleNextDrill}
                className={`px-5 py-2.5 rounded-full text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-end sm:self-center shadow-sm transition-colors ${
                  pickedOption === activeEntry.correctIndex
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <span>{drillIndex + 1 >= drillQueue.length ? 'Sonucu Gör' : 'DEVAM ET'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. PHOTO CAPTURE HERO COMPOSER (Always Accessible) */}
      <div className="rounded-[30px] soft-glass-card border border-sky-200/80 dark:border-sky-500/25 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <RobiMascotIcon useUserAvatar={false} className="w-12 h-14 shrink-0 robi-float" />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-100 dark:bg-[#2E1E12] text-orange-700 dark:text-orange-300 text-[11px] font-bold">
                <Camera className="w-3.5 h-3.5" />
                <span>{gradeLabel} Fotoğraflı Hata Kutusu</span>
              </div>
              <h2 className="hyper-title text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Çözemediğin Soruyu Çek, Hata Kutusuna Ekle
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                Takıldığın sorunun fotoğrafını ekle; çektiğin soru burada saklansın ve altında{' '}
                <strong className="text-[#0D84FF] dark:text-sky-400">Robi Analizi</strong> ile sana özel çözüm önerileri çıksın.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            <span
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border ${
                cloudSynced || auth.currentUser
                  ? 'bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                  : 'soft-glass-sub text-slate-600 dark:text-slate-300'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{cloudSynced || auth.currentUser ? 'Bulut Senkronize' : 'Yerel Kayıt'}</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
              {photoMistakes.length} Fotoğraflı Soru
            </span>
          </div>
        </div>

        {/* Weekly Automatic Review Reminder Strip */}
        <div
          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
            totalDueCount > 0
              ? 'bg-amber-50/90 dark:bg-[#2B2010]/85 border-amber-300 dark:border-amber-700/70'
              : 'soft-glass-sub'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                totalDueCount > 0
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300'
              }`}
            >
              {totalDueCount > 0 ? (
                <BellRing className="w-5 h-5" />
              ) : (
                <CalendarClock className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>Haftalık Otomatik Tekrar Hatırlatıcı</span>
                {totalDueCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-extrabold tabular-nums">
                    {totalDueCount} Soru Tekrar Bekliyor
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-300">
                {totalDueCount > 0
                  ? `Belirlediğin ${reviewIntervalDays} günlük tekrar süresi dolan ${duePhotosCount} fotoğraflı, ${dueGameMistakes.length} oyun/test sorusu seni bekliyor.`
                  : `Eklenen sorular her ${reviewIntervalDays} günde bir otomatik olarak tekrar hatırlatılır.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/80 dark:bg-[#101929] border border-slate-200 dark:border-[#26354E]">
              {[
                { days: 3, label: '3 Gün' },
                { days: 7, label: 'Haftalık (7g)' },
                { days: 14, label: '14 Gün' },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => handleChangeReviewInterval(opt.days)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                    reviewIntervalDays === opt.days
                      ? 'bg-[#0D84FF] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1D2A42]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dueGameMistakes.length > 0 ? (
              <button
                type="button"
                onClick={() => startDrill(dueGameMistakes)}
                className="px-4 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Haftalık Tekrarı Başlat ({dueGameMistakes.length})</span>
              </button>
            ) : duePhotosCount > 0 ? (
              <button
                type="button"
                onClick={() => setPhotoFilter('due')}
                className="px-4 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Tekrar Zamanı Gelenler ({duePhotosCount})</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Hidden Inputs for Camera and Gallery */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleSelectPhotoFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handleSelectPhotoFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!draftImageDataUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleSelectPhotoFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-[24px] border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDragging
                ? 'border-[#0D84FF] bg-sky-50/80 dark:bg-sky-900/25'
                : 'border-slate-300 dark:border-[#2D4060] bg-white/55 dark:bg-[#101929]/55'
            }`}
          >
            <div className="max-w-lg mx-auto space-y-4">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="px-5 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Fotoğraf Çek (Kamera)</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="px-5 py-3 rounded-full soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white border text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#0D84FF]" />
                  <span>Galeriden / Dosyadan Seç</span>
                </button>
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                Kitap, yaprak test veya deneme sorusunun fotoğrafını net şekilde çekebilir ya da sürükleyip bırakabilirsin.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] soft-glass-sub border border-sky-200 dark:border-sky-500/30 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#26354E] bg-slate-900/5 dark:bg-black/30">
                <img
                  src={draftImageDataUrl}
                  alt="Seçilen soru fotoğrafı"
                  className="w-full max-h-64 object-contain mx-auto"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDraftImageDataUrl(null);
                    setDraftBase64(null);
                  }}
                  title="Fotoğrafı değiştir"
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="md:col-span-7 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Ders Seçimi
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBJECT_CHOICES.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setDraftSubject(subj)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                          draftSubject === subj
                            ? 'bg-[#0D84FF] text-white shadow-xs'
                            : 'bg-white/80 dark:bg-[#172338] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#26354E]'
                        }`}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Nerede Takıldın? (İsteğe bağlı)
                  </label>
                  <textarea
                    rows={2}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="Örn: İşlemin 2. adımında kaldım, hangi formülü kullanacağım?"
                    className="w-full rounded-2xl border border-slate-200 dark:border-[#26354E] bg-white/90 dark:bg-[#101929] px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D84FF]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleAddPhotoToBox()}
                    className="px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Hata Kutusuna Ekle &amp; Robi Analiz Etsin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Yeniden Çek
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {storageWarning && (
          <div className="rounded-2xl bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}
      </div>

      {/* 2. CAPTURED PHOTO QUESTIONS + ROBI ANALIZI CARDS */}
      {photoMistakes.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Çektiğim Çözemediğim Sorular</span>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-[#2E1E12] text-orange-700 dark:text-orange-300 text-xs font-bold tabular-nums">
                  {unsolvedPhotoCount} bekliyor
                </span>
              </h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Her soru fotoğrafının altında Robi&apos;nin sana özel önerileri ve çözüm ipuçları yer alır.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Tümü (${photoMistakes.length})` },
                  { id: 'unsolved', label: `Çözülmedi (${unsolvedPhotoCount})` },
                  { id: 'due', label: `Tekrar Zamanı (${duePhotosCount})` },
                  {
                    id: 'solved',
                    label: `Çözüldü (${photoMistakes.length - unsolvedPhotoCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPhotoFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    photoFilter === tab.id
                      ? tab.id === 'due'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-[#0D84FF] text-white shadow-xs'
                      : 'soft-glass-sub text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredPhotoMistakes.map((item) => {
              const isAnalyzing = Boolean(analyzingIds[item.id]);
              const isAnswerShown = Boolean(revealedAnswerIds[item.id]);
              const isDue = isItemDueForReview(item, reviewIntervalDays);
              const daysUntilReview = getDaysUntilReview(item, reviewIntervalDays);
              const createdLabel = new Date(item.createdAt).toLocaleDateString('tr-TR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={item.id}
                  className={`soft-glass-card rounded-[28px] p-4 sm:p-5 flex flex-col gap-4 border ${
                    item.solved
                      ? 'border-emerald-300/80 dark:border-emerald-700/60'
                      : isDue
                      ? 'border-amber-400/90 dark:border-amber-500/70'
                      : 'border-slate-200/80 dark:border-[#26354E]'
                  }`}
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 font-bold">
                        {item.analysis?.detectedSubject || item.subject}
                      </span>
                      {item.analysis?.detectedTopic && (
                        <span className="px-3 py-1 rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 font-bold">
                          {item.analysis.detectedTopic}
                        </span>
                      )}
                      {!item.solved && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                            isDue
                              ? 'bg-amber-100 dark:bg-[#2B2010] text-amber-800 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-[#172338] text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <CalendarClock className="w-3 h-3" />
                          <span>
                            {isDue
                              ? 'Tekrar Zamanı!'
                              : `${daysUntilReview} gün sonra hatırlat`}
                          </span>
                        </span>
                      )}
                      <span className="text-slate-400 dark:text-slate-500 font-semibold px-1">
                        {createdLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!item.solved && (
                        <button
                          type="button"
                          onClick={() => handleMarkPhotoReviewed(item.id)}
                          title="Tekrar edildi olarak işaretle ve sonraki haftaya ertele"
                          className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-[#2B2010] text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Tekrar Ettim (+{reviewIntervalDays}g)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTogglePhotoSolved(item.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          item.solved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>{item.solved ? 'Çözüldü' : 'Çözdüm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePhotoMistake(item.id)}
                        title="Hata Kutusundan Kaldır"
                        className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Captured Question Photo */}
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#26354E] bg-slate-100/70 dark:bg-[#0E1626]">
                    <button
                      type="button"
                      onClick={() => setZoomedPhoto(item)}
                      className="w-full block text-left group cursor-zoom-in"
                      title="Soru fotoğrafını büyüt"
                    >
                      <img
                        src={item.imageDataUrl}
                        alt="Çözülemeyen soru fotoğrafı"
                        className="w-full max-h-72 object-contain mx-auto"
                      />
                      <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[10px] font-bold inline-flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-3 h-3" />
                        <span>Büyüt</span>
                      </span>
                    </button>
                  </div>

                  {item.studentNote && (
                    <div className="rounded-2xl bg-amber-50/80 dark:bg-[#2B2010]/70 border border-amber-200/80 dark:border-amber-700/50 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200">
                      <span className="font-bold">Senin Notun: </span>
                      <span>{item.studentNote}</span>
                    </div>
                  )}

                  {/* ROBI ANALIZI SECTION DIRECTLY UNDER THE PHOTO */}
                  <div className="rounded-[24px] bg-sky-50/85 dark:bg-[#132138]/90 border border-sky-200/90 dark:border-sky-500/30 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-200/70 dark:border-sky-500/20">
                      <div className="flex items-center gap-2.5">
                        <RobiMascotIcon useUserAvatar={false} className="w-8 h-9 shrink-0" />
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>Robi Analizi</span>
                            <Sparkles className="w-3.5 h-3.5 text-[#0D84FF]" />
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {item.grade} seviyesine özel öneriler &amp; ipuçları
                          </div>
                        </div>
                      </div>

                      {!isAnalyzing && (
                        <button
                          type="button"
                          onClick={() => void handleRetryAnalysis(item)}
                          title="Robi ile yeniden analiz et"
                          className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#1B2C47] hover:bg-white text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Yenile</span>
                        </button>
                      )}
                    </div>

                    {isAnalyzing ? (
                      <div className="py-5 flex flex-col items-center justify-center gap-2 text-center">
                        <Loader2 className="w-6 h-6 text-[#0D84FF] animate-spin" />
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Robi soruyu inceliyor ve sana özel öneriler hazırlıyor...
                        </p>
                      </div>
                    ) : item.analysisError ? (
                      <div className="space-y-2.5 py-1">
                        <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                          {item.analysisError}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleRetryAnalysis(item)}
                          className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Robi Tekrar Analiz Etsin</span>
                        </button>
                      </div>
                    ) : item.analysis ? (
                      <div className="space-y-3 text-xs">
                        {/* Summary + Encouragement */}
                        <div className="rounded-2xl bg-white/85 dark:bg-[#0E182A] p-3 space-y-1.5 border border-sky-100 dark:border-[#243756]">
                          <p className="font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                            {item.analysis.questionSummary}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                            {item.analysis.robiAdvice}
                          </p>
                        </div>

                        {/* Robi'nin Önerileri */}
                        {item.analysis.recommendations.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 font-extrabold text-[#0D84FF] dark:text-sky-300">
                              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                              <span>Robi&apos;nin Önerileri</span>
                            </div>
                            <ul className="space-y-1.5 pl-1">
                              {item.analysis.recommendations.map((rec, rIdx) => (
                                <li
                                  key={rIdx}
                                  className="flex items-start gap-2 text-slate-700 dark:text-slate-200 font-medium leading-snug"
                                >
                                  <span className="w-4 h-4 rounded-full bg-[#0D84FF]/15 text-[#0D84FF] dark:text-sky-300 text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                    {rIdx + 1}
                                  </span>
                                  <span>{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Adım Adım İpuçları */}
                        {item.analysis.hintSteps.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 font-extrabold text-indigo-600 dark:text-indigo-300">
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>Çözüm İpuçları</span>
                            </div>
                            <div className="space-y-1.5">
                              {item.analysis.hintSteps.map((step, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="rounded-xl bg-white/70 dark:bg-[#0E182A]/80 px-3 py-2 text-slate-700 dark:text-slate-200 font-medium leading-snug border border-slate-200/60 dark:border-[#243756]"
                                >
                                  <span className="font-bold text-indigo-600 dark:text-indigo-300 mr-1.5">
                                    Adım {sIdx + 1}:
                                  </span>
                                  {step}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Common Trap + Study Tip */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="rounded-2xl bg-orange-50/90 dark:bg-[#2E1E12]/70 border border-orange-200/80 dark:border-orange-700/50 p-2.5 text-[11px] text-orange-900 dark:text-orange-200">
                            <span className="font-extrabold flex items-center gap-1 mb-0.5">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Dikkat Tuzağı</span>
                            </span>
                            <span className="font-medium leading-snug block">
                              {item.analysis.commonTrap}
                            </span>
                          </div>
                          <div className="rounded-2xl bg-emerald-50/90 dark:bg-[#133227]/70 border border-emerald-200/80 dark:border-emerald-700/50 p-2.5 text-[11px] text-emerald-900 dark:text-emerald-200">
                            <span className="font-extrabold flex items-center gap-1 mb-0.5">
                              <Sparkles className="w-3 h-3 shrink-0" />
                              <span>Çalışma Tavsiyesi</span>
                            </span>
                            <span className="font-medium leading-snug block">
                              {item.analysis.studyTip}
                            </span>
                          </div>
                        </div>

                        {/* Optional Answer Check Reveal */}
                        {item.analysis.quickAnswerCheck && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedAnswerIds((prev) => ({
                                  ...prev,
                                  [item.id]: !prev[item.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 hover:underline cursor-pointer"
                            >
                              {isAnswerShown ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Cevap Kontrolünü Gizle</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Kendi Çözümünü Denedikten Sonra Cevabı Gör</span>
                                </>
                              )}
                            </button>
                            {isAnswerShown && (
                              <div className="mt-2 rounded-xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                                Beklenen Sonuç / Doğru Cevap: {item.analysis.quickAnswerCheck}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                          Bu soru için henüz Robi Analizi oluşturulmadı.
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRetryAnalysis(item)}
                          className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] text-white text-xs font-bold cursor-pointer"
                        >
                          Analiz Et
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. AUTOMATIC GAME & TEST MISTAKES SECTION */}
      {mistakes.length === 0 ? (
        <div className="soft-glass-card rounded-[30px] p-6 sm:p-8 text-center space-y-4">
          <div className="space-y-1.5 max-w-lg mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Oyun &amp; Test Hataların Tertemiz</span>
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Oyun ve Testlerden Otomatik Kayıtlı Hata Yok
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
              Yukarıdan kitap/test sorularının fotoğrafını eklemenin yanı sıra, Konu Oyunlarında veya Testlerde yanlış yaptığın her soru otomatik olarak buraya düşer.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToGames}
              className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Oyunlara Git</span>
            </button>
            <button
              type="button"
              onClick={onGoToTests}
              className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Testlere Git</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary & Primary Replay CTA */}
          <div className="rounded-[30px] bg-orange-600 border border-orange-500 shadow-lg text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-100">
                <AlertCircle className="w-4 h-4" />
                <span>{gradeLabel} Oyun &amp; Test Hataları</span>
              </div>
              <h2 className="hyper-title text-2xl sm:text-3xl font-bold text-white">
                Tekrar Edilmeyi Bekleyen {mistakes.length} Hata Var
              </h2>
              <p className="text-xs sm:text-sm text-orange-50 font-medium">
                Oyunlardan <strong>{gameMistakesCount}</strong>, testlerden{' '}
                <strong>{testMistakesCount}</strong> soru kaydedildi. Doğru çözdüğün her soru kutudan silinir!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={exportingPdf || filteredMistakes.length === 0}
                onClick={async () => {
                  setExportingPdf(true);
                  try {
                    await exportMistakeBoxReportToPDF({
                      studentName,
                      grade: gradeLabel,
                      mistakes: filteredMistakes,
                    });
                  } finally {
                    setExportingPdf(false);
                  }
                }}
                className="px-4 py-2.5 rounded-full bg-white text-indigo-700 hover:bg-indigo-50 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 shadow-sm transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>{exportingPdf ? 'Hazırlanıyor...' : 'Hata Kutusu Raporu (PDF)'}</span>
              </button>
              <button
                type="button"
                disabled={filteredMistakes.length === 0}
                onClick={() => startDrill(filteredMistakes)}
                className="px-5 py-2.5 rounded-full bg-white text-orange-600 hover:bg-orange-50 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 shadow-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {filteredMistakes.length === mistakes.length
                    ? `Hepsini Tekrar Çöz (${mistakes.length})`
                    : `Filtrelenenleri Çöz (${filteredMistakes.length})`}
                </span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="px-4 py-2.5 rounded-full bg-orange-700 hover:bg-orange-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Kutuyu Boşalt</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-orange-800 rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Evet, Sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
                  >
                    Vazgeç
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              <button
                type="button"
                onClick={() => setSubjectFilter('Tümü')}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subjectFilter === 'Tümü'
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'soft-glass-sub text-slate-600 dark:text-slate-300'
                }`}
              >
                Tüm Dersler ({mistakes.length})
              </button>
              {distinctSubjects.map((subj) => {
                const count = mistakes.filter((m) => m.subject === subj).length;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubjectFilter(subj)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      subjectFilter === subj
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'soft-glass-sub text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {subj} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'game', label: `Oyunlar (${gameMistakesCount})` },
                  { id: 'test', label: `Testler (${testMistakesCount})` },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSourceFilter(src.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    sourceFilter === src.id
                      ? 'bg-[#0D84FF] text-white shadow-sm'
                      : 'soft-glass-sub text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mistake Cards Grid */}
          {filteredMistakes.length === 0 ? (
            <div className="rounded-[28px] soft-glass-card p-8 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
              Seçili filtreye uygun hata bulunamadı.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMistakes.map((entry) => {
                const style = GRADE7_SUBJECT_STYLES[entry.subject];
                const correctAnswerText = entry.options[entry.correctIndex] || '';
                return (
                  <div
                    key={entry.id}
                    className="soft-glass-card rounded-[28px] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-3 py-0.5 rounded-full font-bold border ${style.bgLight} ${style.textAccent} ${style.borderAccent}`}
                          >
                            {entry.subject}
                          </span>
                          <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full soft-glass-sub font-bold text-slate-600 dark:text-slate-300">
                            {entry.sourceType === 'game' ? (
                              <Gamepad2 className="w-3 h-3 text-[#0D84FF]" />
                            ) : (
                              <ClipboardCheck className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                            )}
                            <span>{entry.sourceType === 'game' ? 'Oyun' : 'Test'}</span>
                          </span>
                        </div>

                        <span className="px-3 py-0.5 rounded-full bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-rose-600 dark:text-rose-300 font-bold tabular-nums">
                          {entry.wrongCount} kez yanlış
                        </span>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          {entry.sourceTitle} · {entry.topicName}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {entry.prompt}
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 px-3 py-2 text-rose-700 dark:text-rose-300">
                          <span className="text-[10px] font-bold uppercase tracking-wide block">
                            Senin Yanıtın
                          </span>
                          <span className="line-through font-medium">{entry.userWrongAnswer}</span>
                        </div>
                        <div className="rounded-2xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 px-3 py-2 text-emerald-700 dark:text-emerald-300">
                          <span className="text-[10px] font-bold uppercase tracking-wide block">
                            Doğru Yanıt
                          </span>
                          <span className="font-bold">{correctAnswerText}</span>
                        </div>
                      </div>

                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300 soft-glass-sub rounded-2xl p-3 leading-relaxed">
                        {entry.explanation}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-[#26354E] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveMistake(entry.id)}
                        className="px-3.5 py-2 rounded-full text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-[#133227] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Öğrendim</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startDrill([entry])}
                        className="px-4 py-2 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Tekrar Çöz</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Lightbox Modal for Photo Zoom */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-white dark:bg-[#101929] rounded-3xl p-3 sm:p-4 shadow-2xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {zoomedPhoto.analysis?.detectedSubject || zoomedPhoto.subject}
                {zoomedPhoto.analysis?.detectedTopic ? ` · ${zoomedPhoto.analysis.detectedTopic}` : ''}
              </div>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                className="p-2 rounded-full bg-slate-100 dark:bg-[#1D2A42] text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto rounded-2xl bg-slate-50 dark:bg-[#0A111D] flex items-center justify-center">
              <img
                src={zoomedPhoto.imageDataUrl}
                alt="Büyütülmüş soru fotoğrafı"
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface StandaloneMistakeBoxPageProps {
  user: User | null;
  onGoToGames: () => void;
  onGoToTests: () => void;
  onBackHome: () => void;
  onStreakTouch?: () => void;
}

export const StandaloneMistakeBoxPage: React.FC<StandaloneMistakeBoxPageProps> = ({
  user,
  onGoToGames,
  onGoToTests,
  onBackHome,
  onStreakTouch,
}) => {
  const gradeLabel: MaarifGradeKey = user ? normalizeGradeKey(user.grade) : '7. Sınıf';
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() =>
    loadMistakes(user?.id, gradeLabel)
  );

  useEffect(() => {
    let active = true;
    setMistakes(loadMistakes(user?.id, gradeLabel));

    if (user?.id) {
      syncGameMistakesWithCloud(user.id, gradeLabel).then((items) => {
        if (active) setMistakes(items);
      });
    }

    const handleSync = () => {
      setMistakes(loadMistakes(user?.id, gradeLabel));
    };
    window.addEventListener(MISTAKES_UPDATED_EVENT, handleSync);
    return () => {
      active = false;
      window.removeEventListener(MISTAKES_UPDATED_EVENT, handleSync);
    };
  }, [user?.id, gradeLabel]);

  const handleResolveMistake = (mistakeId: string) => {
    if (!user) return;
    setMistakes((prev) => {
      const next = prev.filter((m) => m.id !== mistakeId);
      saveMistakes(user.id, gradeLabel, next);
      return next;
    });
    void deleteGameMistakeFromCloud(mistakeId);
  };

  const handleRepeatWrongMistake = (entry: MistakeEntry) => {
    if (!user) return;
    setMistakes((prev) => {
      const next = addOrUpdateMistake(prev, {
        itemKey: entry.itemKey,
        grade: entry.grade,
        subject: entry.subject,
        topicName: entry.topicName,
        sourceType: entry.sourceType,
        sourceTitle: entry.sourceTitle,
        prompt: entry.prompt,
        options: entry.options,
        correctIndex: entry.correctIndex,
        userWrongAnswer: entry.userWrongAnswer,
        explanation: entry.explanation,
        visualChallenge: entry.visualChallenge,
      });
      saveMistakes(user.id, gradeLabel, next);
      if (next[0]) void upsertGameMistakeToCloud(next[0]);
      return next;
    });
  };

  const handleClearAll = () => {
    if (!user) return;
    const toDelete = mistakes;
    setMistakes([]);
    saveMistakes(user.id, gradeLabel, []);
    toDelete.forEach((m) => {
      void deleteGameMistakeFromCloud(m.id);
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="px-4 py-2 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#0D84FF] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Ana Sayfaya Dön</span>
        </button>

        <span className="px-3.5 py-1.5 rounded-full bg-orange-100 dark:bg-[#2E1E12] text-orange-700 dark:text-orange-300 text-xs font-bold">
          {gradeLabel} · Hata Kutusu
        </span>
      </div>

      <MistakeBoxPanel
        userId={user?.id}
        gradeLabel={gradeLabel}
        studentName={user?.name}
        mistakes={mistakes}
        onResolveMistake={handleResolveMistake}
        onRepeatWrongMistake={handleRepeatWrongMistake}
        onClearAll={handleClearAll}
        onGoToGames={onGoToGames}
        onGoToTests={onGoToTests}
        onStreakTouch={onStreakTouch}
      />
    </div>
  );
};
