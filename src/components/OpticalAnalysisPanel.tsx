import React, { useState, useEffect, useRef } from 'react';
import {
  ScanLine,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  Download,
  CheckCircle2,
  XCircle,
  MinusCircle,
  BookOpen,
  AlertTriangle,
  FileText,
  Camera,
  Loader2,
  Check,
  Search,
  Wand2,
  ClipboardCheck,
  ArrowRight,
} from 'lucide-react';
import {
  BookAnswerKeyItem,
  BookAnswerKeyRecord,
  MissingTopicReportItem,
  OpticalAnalysisReport,
  OpticalOption,
  OpticalQuestionResult,
  StudentOpticalMark,
  User,
} from '../types';
import { extractAnswerKeyWithGemini } from '../services/geminiClient';
import { syncUserProfileToFirestore } from '../firebase';
import { refreshStoredAuth } from '../utils/authStorage';
import {
  exportOpticalAnalysisReportToPDF,
  exportOpticalFormToPDF,
  exportDenemeOpticalForm20ToPDF,
} from '../utils/pdfExport';

const ANSWER_KEYS_STORAGE_PREFIX = 'okulgo_answer_keys_v1_';

function readLocalAnswerKeys(userId?: string): BookAnswerKeyRecord[] {
  try {
    const raw = localStorage.getItem(`${ANSWER_KEYS_STORAGE_PREFIX}${userId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalAnswerKeys(userId: string | undefined, keys: BookAnswerKeyRecord[]): void {
  try {
    localStorage.setItem(`${ANSWER_KEYS_STORAGE_PREFIX}${userId || 'guest'}`, JSON.stringify(keys));
  } catch {
    // ignore storage quota errors
  }
}

function gradeTestLocally(
  testIndex: 1 | 2,
  answerKey: BookAnswerKeyRecord,
  marks: Record<number, StudentOpticalMark>,
  topicNote: string
): OpticalQuestionResult[] {
  return answerKey.items.map((item) => {
    const studentAnswer: StudentOpticalMark = marks[item.questionNumber] || 'BOS';
    const status: 'DOGRU' | 'YANLIS' | 'BOS' =
      studentAnswer === 'BOS'
        ? 'BOS'
        : studentAnswer === item.correctOption
        ? 'DOGRU'
        : 'YANLIS';
    const fallbackTopic =
      item.topic?.trim() ||
      (topicNote.trim() ? topicNote.trim() : '') ||
      answerKey.topicOverview?.trim() ||
      `${answerKey.subject} · ${answerKey.testNumber}`;
    const teachingNote =
      status === 'DOGRU'
        ? 'Doğru cevapladın, bu konudaki hakimiyetin iyi görünüyor.'
        : status === 'YANLIS'
        ? `Doğru şık ${item.correctOption} olmalıydı (sen ${studentAnswer} işaretledin). Soruyu tekrar inceleyip çözüm yöntemini not al.`
        : `Bu soru boş bırakıldı. Doğru şık ${item.correctOption}; konu tekrarından sonra tekrar çözmeyi dene.`;

    return {
      testIndex,
      testNumber: answerKey.testNumber,
      questionNumber: item.questionNumber,
      studentAnswer,
      correctAnswer: item.correctOption,
      status,
      topic: fallbackTopic,
      teachingNote,
    };
  });
}

interface OpticalAnalysisPanelProps {
  user: User | null;
  onUserUpdated?: (user: User) => void;
}

const GRADES = ['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'];
const SUBJECTS = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
];
const OPTIONS: OpticalOption[] = ['A', 'B', 'C', 'D'];

async function readFileAsOptimizedPayload(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl?: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Seçilen dosya tarayıcı tarafından açılamıyor. Lütfen JPG veya PNG seçin.'));
    reader.readAsDataURL(file);
  });

  const rawComma = dataUrl.indexOf(',');
  const rawBase64 = rawComma >= 0 ? dataUrl.slice(rawComma + 1) : dataUrl;
  const fallbackMime =
    file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');

  const isRasterImage =
    fallbackMime.startsWith('image/') && !fallbackMime.includes('svg');

  if (!isRasterImage) {
    return { base64: rawBase64, mimeType: fallbackMime };
  }

  // Downscale large camera photos cleanly to <= 1800px JPEG for fast, crisp Vision reading
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel önizleme hatası'));
      el.src = dataUrl;
    });

    const maxDim = 1800;
    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
      const jComma = jpegUrl.indexOf(',');
      return {
        base64: jComma >= 0 ? jpegUrl.slice(jComma + 1) : rawBase64,
        mimeType: 'image/jpeg',
        previewUrl: jpegUrl,
      };
    }
  } catch {
    // Fall back to original bytes if canvas decode is unsupported
  }

  return {
    base64: rawBase64,
    mimeType: fallbackMime,
    previewUrl: dataUrl,
  };
}

export const OpticalAnalysisPanel: React.FC<OpticalAnalysisPanelProps> = ({ user, onUserUpdated }) => {
  const [answerKeys, setAnswerKeys] = useState<BookAnswerKeyRecord[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGrade, setFilterGrade] = useState<string>('Tümü');

  // Create Answer Key Form State
  const [showAddKeyForm, setShowAddKeyForm] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [subject, setSubject] = useState('Matematik');
  const [grade, setGrade] = useState(user?.grade || '7. Sınıf');
  const [testNumber, setTestNumber] = useState('Test 1');
  const [topicOverview, setTopicOverview] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [quickPasteText, setQuickPasteText] = useState('');
  const [keyDraftMap, setKeyDraftMap] = useState<Record<number, OpticalOption>>(() => {
    const initial: Record<number, OpticalOption> = {};
    for (let i = 1; i <= 15; i++) initial[i] = 'A';
    return initial;
  });
  const [keyTopicDraftMap, setKeyTopicDraftMap] = useState<Record<number, string>>({});
  const [extractHint, setExtractHint] = useState('');
  const [extractingKey, setExtractingKey] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [keyMessage, setKeyMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Optical Submission State
  const [opticalFormType, setOpticalFormType] = useState<'2x15' | 'deneme20'>('2x15');
  const [selectedKey1Id, setSelectedKey1Id] = useState<string>('');
  const [selectedKey2Id, setSelectedKey2Id] = useState<string>('');
  const [opticalFile, setOpticalFile] = useState<{
    name: string;
    base64: string;
    mimeType: string;
    previewUrl?: string;
  } | null>(null);
  const [questionPagesFile, setQuestionPagesFile] = useState<{
    name: string;
    base64: string;
    mimeType: string;
  } | null>(null);
  const [questionTopicsNote, setQuestionTopicsNote] = useState('');
  const [quickOpticalPaste1, setQuickOpticalPaste1] = useState('');
  const [quickOpticalPaste2, setQuickOpticalPaste2] = useState('');
  const [manualMarks1, setManualMarks1] = useState<Record<number, StudentOpticalMark>>({});
  const [manualMarks2, setManualMarks2] = useState<Record<number, StudentOpticalMark>>({});

  // Analysis & Report State
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [currentReport, setCurrentReport] = useState<OpticalAnalysisReport | null>(null);
  const [recentReports, setRecentReports] = useState<OpticalAnalysisReport[]>(() => {
    try {
      const raw = localStorage.getItem(`okulgo_optical_reports_${user?.id || 'guest'}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [exportingBlankOptik, setExportingBlankOptik] = useState(false);
  const [exportingDeneme20Optik, setExportingDeneme20Optik] = useState(false);
  const [exportingReportPdf, setExportingReportPdf] = useState(false);

  const reportSectionRef = useRef<HTMLDivElement>(null);

  const fetchAnswerKeys = async () => {
    setLoadingKeys(true);
    try {
      const localKeys = readLocalAnswerKeys(user?.id);
      setAnswerKeys(localKeys);
      if (localKeys.length > 0 && !localKeys.some((k) => k.id === selectedKey1Id)) {
        setSelectedKey1Id(localKeys[0].id);
      } else if (localKeys.length === 0) {
        setSelectedKey1Id('');
        setSelectedKey2Id('');
      }
    } finally {
      setLoadingKeys(false);
    }
  };

  useEffect(() => {
    fetchAnswerKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (user?.grade) setGrade(user.grade);
  }, [user?.grade]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`okulgo_optical_reports_${user?.id || 'guest'}`);
      setRecentReports(raw ? JSON.parse(raw) : []);
    } catch {
      setRecentReports([]);
    }
  }, [user?.id]);

  const selectedKey1 = answerKeys.find((k) => k.id === selectedKey1Id) || null;
  const selectedKey2 = answerKeys.find((k) => k.id === selectedKey2Id) || null;

  const filteredKeys = answerKeys.filter((k) => {
    if (filterGrade !== 'Tümü' && k.grade !== filterGrade) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return (
      k.bookTitle.toLocaleLowerCase('tr-TR').includes(q) ||
      k.testNumber.toLocaleLowerCase('tr-TR').includes(q) ||
      k.subject.toLocaleLowerCase('tr-TR').includes(q) ||
      (k.topicOverview || '').toLocaleLowerCase('tr-TR').includes(q)
    );
  });

  const handleQuickPaste = (val: string) => {
    setQuickPasteText(val);
    const cleaned = val
      .toUpperCase()
      .replace(/[^ABCD]/g, '');
    if (cleaned.length > 0) {
      const nextCount = Math.min(30, Math.max(questionCount, cleaned.length >= 16 ? cleaned.length : 15));
      setQuestionCount(nextCount);
      setKeyDraftMap((prev) => {
        const updated = { ...prev };
        for (let i = 0; i < cleaned.length && i < 40; i++) {
          updated[i + 1] = cleaned[i] as OpticalOption;
        }
        return updated;
      });
    }
  };

  const parseQuickOpticalTokens = (
    val: string,
    targetItems: BookAnswerKeyItem[]
  ): Record<number, StudentOpticalMark> => {
    const tokens = val
      .toUpperCase()
      .replace(/[^ABCD\-_*X0\.\s]/g, '')
      .replace(/\s+/g, '')
      .split('');
    const updated: Record<number, StudentOpticalMark> = {};
    for (let i = 0; i < tokens.length && i < targetItems.length; i++) {
      const qNum = targetItems[i]?.questionNumber ?? i + 1;
      const ch = tokens[i];
      if (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'D') {
        updated[qNum] = ch;
      } else {
        updated[qNum] = 'BOS';
      }
    }
    return updated;
  };

  const handleQuickOpticalPaste1 = (val: string) => {
    setQuickOpticalPaste1(val);
    if (!selectedKey1) return;
    if (!val.trim()) {
      setManualMarks1({});
      return;
    }
    setManualMarks1(parseQuickOpticalTokens(val, selectedKey1.items));
    setAnalysisError(null);
  };

  const handleQuickOpticalPaste2 = (val: string) => {
    setQuickOpticalPaste2(val);
    if (!selectedKey2) return;
    if (!val.trim()) {
      setManualMarks2({});
      return;
    }
    setManualMarks2(parseQuickOpticalTokens(val, selectedKey2.items));
    setAnalysisError(null);
  };

  const handleExtractAnswerKeyImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setExtractingKey(true);
    setKeyMessage(null);
    try {
      const { base64, mimeType } = await readFileAsOptimizedPayload(file);
      const data = await extractAnswerKeyWithGemini({
        imageBase64: base64,
        imageMimeType: mimeType,
        hintText: extractHint,
      });

      if (!data?.items || data.items.length === 0) {
        setKeyMessage({
          type: 'error',
          text: 'Lütfen cevap anahtarının göründüğü daha net ve aydınlık bir fotoğraf yükleyin.',
        });
        return;
      }

      if (data.bookTitle) setBookTitle(data.bookTitle);
      if (data.subject && SUBJECTS.includes(data.subject)) setSubject(data.subject);
      if (data.testNumber) setTestNumber(data.testNumber);
      if (data.topicOverview) setTopicOverview(data.topicOverview);

      const maxQ = Math.max(15, ...data.items.map((it) => it.questionNumber));
      setQuestionCount(Math.min(40, maxQ));
      const nextDraft: Record<number, OpticalOption> = {};
      const nextTopics: Record<number, string> = {};
      data.items.forEach((it) => {
        nextDraft[it.questionNumber] = it.correctOption;
        if (it.topic) nextTopics[it.questionNumber] = it.topic;
      });
      setKeyDraftMap((prev) => ({ ...prev, ...nextDraft }));
      setKeyTopicDraftMap((prev) => ({ ...prev, ...nextTopics }));
      setKeyMessage({
        type: 'success',
        text: `AI görselden ${data.items.length} sorunun cevap anahtarını otomatik çıkardı! Kontrol edip kaydedebilirsiniz.`,
      });
    } catch (err: any) {
      setKeyMessage({
        type: 'error',
        text: err?.message || 'Lütfen net bir görsel seçip tekrar gönderin.',
      });
    } finally {
      setExtractingKey(false);
    }
  };

  const handleSaveAnswerKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyMessage(null);

    const items: BookAnswerKeyItem[] = [];
    for (let i = 1; i <= questionCount; i++) {
      items.push({
        questionNumber: i,
        correctOption: keyDraftMap[i] || 'A',
        topic: keyTopicDraftMap[i]?.trim() || undefined,
      });
    }

    setSavingKey(true);
    try {
      if (!bookTitle.trim() || !testNumber.trim()) {
        setKeyMessage({
          type: 'error',
          text: 'Lütfen kitap adı ve test numarasını doldurup tekrar kaydedin.',
        });
        return;
      }

      const saved: BookAnswerKeyRecord = {
        id: `ak_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        bookTitle: bookTitle.trim(),
        subject,
        grade,
        testNumber: testNumber.trim(),
        topicOverview: topicOverview.trim() || undefined,
        items,
        createdBy: user?.name || 'Öğrenci',
        userId: user?.id,
        createdAt: new Date().toISOString(),
      };

      const nextList = [saved, ...answerKeys];
      writeLocalAnswerKeys(user?.id, nextList);
      setAnswerKeys(nextList);
      setSelectedKey1Id(saved.id);
      if (saved.items.length === 20) {
        setOpticalFormType('deneme20');
        setSelectedKey2Id('');
      }
      setKeyMessage({
        type: 'success',
        text: 'Kitap cevap anahtarı başarıyla kaydedildi ve seçildi!',
      });
      setShowAddKeyForm(false);
      setQuickPasteText('');
    } catch (err: any) {
      setKeyMessage({
        type: 'error',
        text: err?.message || 'Kayıt tamamlanamadı; lütfen tekrar deneyin.',
      });
    } finally {
      setSavingKey(false);
    }
  };

  const handleDeleteKey = async (id: string) => {
    const nextList = answerKeys.filter((k) => k.id !== id);
    writeLocalAnswerKeys(user?.id, nextList);
    setAnswerKeys(nextList);
    if (selectedKey1Id === id) setSelectedKey1Id('');
    if (selectedKey2Id === id) setSelectedKey2Id('');
  };

  const handleOpticalUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readFileAsOptimizedPayload(file);
    setOpticalFile({
      name: file.name,
      base64: res.base64,
      mimeType: res.mimeType,
      previewUrl: res.previewUrl,
    });
    setAnalysisError(null);
  };

  const handleQuestionPagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readFileAsOptimizedPayload(file);
    setQuestionPagesFile({
      name: file.name,
      base64: res.base64,
      mimeType: res.mimeType,
    });
  };

  const handleAnalyzeOptical = async () => {
    if (!selectedKey1) {
      setAnalysisError('Lütfen analiz etmek için soldan bir kitap veya deneme cevap anahtarı seçin.');
      return;
    }

    const hasAnyGridEntry =
      Object.keys(manualMarks1).length > 0 || Object.keys(manualMarks2).length > 0;
    const hasNonBlankGridMark =
      Object.values(manualMarks1).some((v) => v && v !== 'BOS') ||
      Object.values(manualMarks2).some((v) => v && v !== 'BOS');

    if (!hasNonBlankGridMark) {
      setAnalysisError(
        'Statik hosting modunda doğru-yanlış analizi için lütfen yukarıdaki hızlı giriş kutusuna cevap harflerini yazın veya şık butonlarını işaretleyin.'
      );
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const results1 = gradeTestLocally(1, selectedKey1, manualMarks1, questionTopicsNote);
      const useSecond = opticalFormType === '2x15' && Boolean(selectedKey2);
      const results2 = useSecond && selectedKey2
        ? gradeTestLocally(2, selectedKey2, manualMarks2, questionTopicsNote)
        : [];
      const questionResults = [...results1, ...results2];
      const totalQuestions = questionResults.length;
      const correctCount = questionResults.filter((r) => r.status === 'DOGRU').length;
      const wrongCount = questionResults.filter((r) => r.status === 'YANLIS').length;
      const blankCount = questionResults.filter((r) => r.status === 'BOS').length;
      const netScore = Math.round((correctCount - wrongCount / 3) * 100) / 100;
      const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

      const byTopic = new Map<string, { wrong: number[]; blank: number[] }>();
      questionResults.forEach((r) => {
        if (r.status === 'DOGRU') return;
        const entry = byTopic.get(r.topic) || { wrong: [], blank: [] };
        if (r.status === 'YANLIS') entry.wrong.push(r.questionNumber);
        if (r.status === 'BOS') entry.blank.push(r.questionNumber);
        byTopic.set(r.topic, entry);
      });

      const missingTopics: MissingTopicReportItem[] = Array.from(byTopic.entries()).map(
        ([topicName, stats]) => {
          const missCount = stats.wrong.length + stats.blank.length;
          const severity: 'Kritik' | 'Orta' | 'Tekrar' =
            missCount >= 3 ? 'Kritik' : missCount === 2 ? 'Orta' : 'Tekrar';
          return {
            topicName,
            severity,
            wrongQuestions: stats.wrong,
            blankQuestions: stats.blank,
            explanation: `${topicName} başlığında ${stats.wrong.length} yanlış ve ${stats.blank.length} boş soru tespit edildi.`,
            studyAdvice:
              severity === 'Kritik'
                ? 'Konu özetini baştan gözden geçirip 15 dakikalık pekiştirme testi çöz.'
                : 'Hatalı soruların çözüm adımlarını defterine not alıp benzer 5 soru çöz.',
          };
        }
      );

      const overallSummary =
        accuracyPercent >= 85
          ? `Harika performans! %${accuracyPercent} isabet ve ${netScore} net ile konuları büyük ölçüde kavramışsın.`
          : accuracyPercent >= 60
          ? `İyi gidiyorsun! %${accuracyPercent} başarı ve ${netScore} net elde ettin. Hatalı sorulara odaklanarak hızla yükselebilirsin.`
          : `Bu testte %${accuracyPercent} isabet ve ${netScore} net çıktı. Eksik konu listesini sırayla tekrar ederek netlerini artırabilirsin.`;

      const actionPlan = [
        wrongCount > 0
          ? `Yanlış yaptığın ${wrongCount} soruyu çözümüne bakmadan önce tekrar dene.`
          : 'Tüm işaretlediğin sorular doğru! Bir üst zorlukta test çözebilirsin.',
        blankCount > 0
          ? `Boş bıraktığın ${blankCount} soru için ilgili konu özetine 10 dakika ayır.`
          : 'Boş soru bırakmamışsın, zaman yönetimin dengeli.',
        'Bir sonraki testte aynı konulardan en az 1 pekiştirme seti planla.',
      ];

      const report: OpticalAnalysisReport = {
        reportId: `opt_${Date.now()}`,
        analyzedAt: new Date().toISOString(),
        studentName: user?.name || 'Öğrenci',
        grade: selectedKey1.grade || user?.grade || grade,
        bookTitle: useSecond && selectedKey2 ? `${selectedKey1.bookTitle} & ${selectedKey2.bookTitle}` : selectedKey1.bookTitle,
        subject: useSecond && selectedKey2 && selectedKey2.subject !== selectedKey1.subject
          ? `${selectedKey1.subject} / ${selectedKey2.subject}`
          : selectedKey1.subject,
        testSummaryLabel: useSecond && selectedKey2
          ? `${selectedKey1.testNumber} + ${selectedKey2.testNumber}`
          : selectedKey1.testNumber,
        totalQuestions,
        correctCount,
        wrongCount,
        blankCount,
        netScore,
        accuracyPercent,
        overallSummary,
        missingTopics,
        questionResults,
        actionPlan,
      };

      setCurrentReport(report);
      const updatedHistory = [report, ...recentReports].slice(0, 6);
      setRecentReports(updatedHistory);
      try {
        localStorage.setItem(
          `okulgo_optical_reports_${user?.id || 'guest'}`,
          JSON.stringify(updatedHistory)
        );
      } catch {
        // ignore storage errors
      }
      if (user) {
        const updatedUser: User = {
          ...user,
          opticalReportsCount: (user.opticalReportsCount || 0) + 1,
        };
        refreshStoredAuth(undefined, updatedUser);
        if (onUserUpdated) onUserUpdated(updatedUser);
        void syncUserProfileToFirestore(updatedUser);
      }

      setTimeout(() => {
        reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err: any) {
      setAnalysisError(err?.message || 'Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadBlankOptical = async () => {
    if (exportingBlankOptik) return;
    setExportingBlankOptik(true);
    try {
      await exportOpticalFormToPDF({
        studentName: user?.name,
        grade: user?.grade || grade,
      });
    } finally {
      setExportingBlankOptik(false);
    }
  };

  const handleDownloadDeneme20Optical = async () => {
    if (exportingDeneme20Optik) return;
    setExportingDeneme20Optik(true);
    try {
      await exportDenemeOpticalForm20ToPDF({
        studentName: user?.name,
        grade: user?.grade || grade,
      });
    } finally {
      setExportingDeneme20Optik(false);
    }
  };

  const handleDownloadReportPdf = async (reportToExport: OpticalAnalysisReport) => {
    if (exportingReportPdf) return;
    setExportingReportPdf(true);
    try {
      await exportOpticalAnalysisReportToPDF(reportToExport);
    } finally {
      setExportingReportPdf(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7">
      {/* Hero Banner */}
      <div className="rounded-[30px] soft-glass-card p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[11px] sm:text-xs font-bold text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060]">
            <ScanLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Yapay Zekâ Destekli Optik Okuyucu &amp; Konu Analizi</span>
          </div>
          <h1 className="hyper-title text-xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white">
            Kitap Cevap Anahtarı &amp; AI Optik Rapor Merkezi
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed">
            Çözdüğün test kitabının cevap anahtarını ekle, doldurduğun optik formu gönder; yapay zekâ tüm soruları kontrol edip{' '}
            <strong className="text-[#0D1B2A] dark:text-white font-bold">doğru-yanlışlarını ve eksik olduğun konuları</strong> öğreten PDF raporunu hemen hazırlasın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadBlankOptical}
            disabled={exportingBlankOptik}
            className="px-4 py-2.5 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-[#1D2A42] dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-[#1A2438] dark:disabled:text-slate-500 transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{exportingBlankOptik ? 'Hazırlanıyor...' : 'Boş 2×15 Optik İndir'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadDeneme20Optical}
            disabled={exportingDeneme20Optik}
            className="px-4 py-2.5 rounded-full bg-violet-100 hover:bg-violet-200 dark:bg-[#231B3E] dark:hover:bg-[#2E2450] text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-700 text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-[#1A2438] dark:disabled:text-slate-500 transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{exportingDeneme20Optik ? 'Hazırlanıyor...' : '20 Soruluk Deneme Optiği İndir'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddKeyForm((prev) => !prev)}
            className="px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-none transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddKeyForm ? 'Formu Kapat' : 'Kitap Cevap Anahtarı Ekle'}</span>
          </button>
        </div>
      </div>

      {/* Add Book Answer Key Panel */}
      {showAddKeyForm && (
        <form
          onSubmit={handleSaveAnswerKey}
          className="rounded-[30px] soft-glass-card border-[#0D84FF] p-6 sm:p-7 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C4D1E6] dark:border-[#26354E] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-300 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0D1B2A] dark:text-white">
                  Yeni Kitap Cevap Anahtarı Ekle
                </h2>
                <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  İster kitabın arka sayfasının fotoğrafını yükleyip AI ile çıkar, ister harfleri hızlıca yapıştır veya işaretle.
                </p>
              </div>
            </div>
          </div>

          {/* AI Photo Extract Banner */}
          <div className="rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5">
                <Wand2 className="w-4 h-4" />
                Fotoğraftan Yapay Zekâ ile Otomatik Çıkar (Opsiyonel)
              </span>
              <input
                type="text"
                value={extractHint}
                onChange={(e) => setExtractHint(e.target.value)}
                placeholder="Fotoğrafta birden fazla test varsa belirtin (örn: Matematik Test 4)"
                className="w-full px-4 py-2 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0D84FF]"
              />
            </div>

            <label className="px-4 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-none transition-colors">
              {extractingKey ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI Okuyor...</span>
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  <span>Cevap Anahtarı Fotoğrafı Yükle</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleExtractAnswerKeyImage}
                disabled={extractingKey}
                className="hidden"
              />
            </label>
          </div>

          {keyMessage && (
            <div
              className={`p-3.5 rounded-3xl text-xs font-bold flex items-center gap-2 border ${
                keyMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                  : 'bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-700'
              }`}
            >
              {keyMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{keyMessage.text}</span>
            </div>
          )}

          {/* Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Kitap Adı *
              </label>
              <input
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Örn: Hız Yayınları Matematik"
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Sınıf
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Ders *
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Test Numarası / Adı *
              </label>
              <input
                type="text"
                required
                value={testNumber}
                onChange={(e) => setTestNumber(e.target.value)}
                placeholder="Örn: Test 4"
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Test Konu Başlıkları (AI eksik konu tespiti için çok faydalıdır)
              </label>
              <input
                type="text"
                value={topicOverview}
                onChange={(e) => setTopicOverview(e.target.value)}
                placeholder="Örn: Rasyonel Sayılarla İşlemler, Oran ve Orantı"
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Soru Sayısı
              </label>
              <div className="flex items-center gap-1.5">
                {[10, 15, 20, 30].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`flex-1 py-2.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      questionCount === cnt
                        ? 'bg-[#0D84FF] text-white shadow-none'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6]'
                    }`}
                  >
                    {cnt === 20 ? '20 (Deneme)' : cnt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Paste + Clickable Grid */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA]">
                Doğru Cevaplar (Hızlı harf yapıştır veya tek tek tıkla)
              </label>
              <input
                type="text"
                value={quickPasteText}
                onChange={(e) => handleQuickPaste(e.target.value)}
                placeholder="Hızlı giriş: Örn. ABCDA BCDAB CABCD"
                className="sm:w-72 px-4 py-2 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {Array.from({ length: questionCount }, (_, idx) => {
                const qNum = idx + 1;
                const chosen = keyDraftMap[qNum] || 'A';
                return (
                  <div
                    key={qNum}
                    className="p-2.5 rounded-2xl soft-glass-sub flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums w-7">
                      {String(qNum).padStart(2, '0')}.
                    </span>
                    <div className="flex items-center gap-1">
                      {OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setKeyDraftMap((prev) => ({ ...prev, [qNum]: opt }))
                          }
                          className={`w-7 h-7 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                            chosen === opt
                              ? 'bg-[#0D84FF] text-white shadow-sm'
                              : 'bg-white dark:bg-[#151F32] text-[#445369] dark:text-[#B4C8E6] border border-[#C4D1E6] dark:border-[#26354E] hover:border-[#0D84FF]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={keyTopicDraftMap[qNum] || ''}
                      onChange={(e) =>
                        setKeyTopicDraftMap((prev) => ({ ...prev, [qNum]: e.target.value }))
                      }
                      placeholder="Konu (ops.)"
                      className="w-24 px-2.5 py-1 rounded-full bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-[10px] font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddKeyForm(false)}
              className="px-5 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-[#445369] dark:text-[#B4C8E6] cursor-pointer hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={savingKey}
              className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-none transition-colors"
            >
              {savingKey ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{savingKey ? 'Kaydediliyor...' : 'Cevap Anahtarını Kaydet'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Main 2-Column Workspace: Left = Book Answer Key Library | Right = Optical Submission & AI Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Saved Book Answer Keys (5 cols) */}
        <section className="lg:col-span-5 rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
                1. Kitap Cevap Anahtarı Seç
              </h2>
              <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                Tek test veya 2×15 optik form için iki ayrı test seçebilirsin.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 tabular-nums">
              {answerKeys.length} Kayıt
            </span>
          </div>

          {/* Search & Grade Filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-full soft-glass-sub focus-within:border-[#0D84FF]">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kitap, test no veya konu ara..."
                className="w-full bg-transparent text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none"
              />
            </div>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="px-3.5 py-2 rounded-full soft-glass-sub text-xs font-bold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
            >
              <option value="Tümü">Tüm Sınıflar</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {loadingKeys ? (
            <div className="py-10 text-center text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#0D84FF]" />
              <span>Cevap anahtarları yükleniyor...</span>
            </div>
          ) : filteredKeys.length === 0 ? (
            <div className="py-8 px-4 rounded-3xl soft-glass-sub border-dashed text-center space-y-3">
              <BookOpen className="w-8 h-8 text-[#0D84FF] mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0D1B2A] dark:text-white">
                  Henüz kayıtlı kitap cevap anahtarı yok
                </p>
                <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                  Çözdüğün kitabın cevap anahtarını ekleyerek AI optik okuma başlatabilirsin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddKeyForm(true)}
                className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-none transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>İlk Cevap Anahtarını Ekle</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredKeys.map((k) => {
                const isTest1 = selectedKey1Id === k.id;
                const isTest2 = selectedKey2Id === k.id;
                const canDelete = !k.userId || (user && (k.userId === user.id || user.role === 'admin'));

                return (
                  <div
                    key={k.id}
                    className={`p-3.5 rounded-3xl border transition-colors space-y-2.5 ${
                      isTest1 || isTest2
                        ? 'bg-sky-50 dark:bg-[#1D2A42] border-[#0D84FF]'
                        : 'soft-glass-sub'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                          <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#151F32] text-[#0D84FF] dark:text-sky-300 border border-[#C4D1E6] dark:border-[#26354E]">
                            {k.grade}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-[#1E1F3A] text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
                            {k.subject}
                          </span>
                          <span className="text-[#5A6D88] dark:text-[#9FB0CC]">
                            {k.items.length} Soru
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-[#0D1B2A] dark:text-white mt-1 truncate">
                          {k.bookTitle} · {k.testNumber}
                        </h3>
                        {k.topicOverview && (
                          <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] line-clamp-1">
                            Konu: {k.topicOverview}
                          </p>
                        )}
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteKey(k.id)}
                          title="Cevap Anahtarını Sil"
                          className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (isTest1) {
                            setSelectedKey1Id('');
                            setManualMarks1({});
                            setQuickOpticalPaste1('');
                          } else {
                            setSelectedKey1Id(k.id);
                            setManualMarks1({});
                            setQuickOpticalPaste1('');
                            if (k.items.length === 20) {
                              setOpticalFormType('deneme20');
                              setSelectedKey2Id('');
                              setManualMarks2({});
                              setQuickOpticalPaste2('');
                            }
                          }
                        }}
                        className={`flex-1 py-1.5 px-3 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                          isTest1
                            ? 'bg-[#0D84FF] text-white shadow-sm'
                            : 'bg-white dark:bg-[#151F32] text-[#16263D] dark:text-[#E2EBFA] border border-[#C4D1E6] dark:border-[#26354E] hover:border-[#0D84FF]'
                        }`}
                      >
                        {isTest1
                          ? k.items.length === 20
                            ? '✓ Deneme Seçili'
                            : '✓ 1. Test Seçili'
                          : k.items.length === 20
                          ? 'Deneme İçin Seç'
                          : '1. Test İçin Seç'}
                      </button>

                      {k.items.length !== 20 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isTest2) {
                              setSelectedKey2Id('');
                              setManualMarks2({});
                              setQuickOpticalPaste2('');
                            } else {
                              setSelectedKey2Id(k.id);
                              setManualMarks2({});
                              setQuickOpticalPaste2('');
                              setOpticalFormType('2x15');
                            }
                          }}
                          className={`flex-1 py-1.5 px-3 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                            isTest2
                              ? 'bg-[#0B57D0] text-white shadow-sm'
                              : 'bg-white dark:bg-[#151F32] text-[#445369] dark:text-[#B4C8E6] border border-[#C4D1E6] dark:border-[#26354E] hover:border-violet-500'
                          }`}
                        >
                          {isTest2 ? '✓ 2. Test Seçili' : '+ 2. Test (Ops.)'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Optical Answer Entry & AI Analyze (7 cols) */}
        <section className="lg:col-span-7 rounded-[30px] soft-glass-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
                2. Optik Cevaplarını Gir & AI ile Analiz Et
              </h2>
              <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                {opticalFormType === 'deneme20'
                  ? 'Cevap anahtarı eklerkenki gibi 20 soruluk deneme cevaplarını harflerle yapıştır veya şıklara tıkla.'
                  : 'Cevap anahtarı eklerkenki gibi test cevaplarını harflerle yapıştır veya şıklara tıkla.'}
              </p>
            </div>

            {/* Optical Form Format Toggle */}
            <div className="inline-flex p-1 rounded-full soft-glass-sub shrink-0">
              <button
                type="button"
                onClick={() => setOpticalFormType('2x15')}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                  opticalFormType === '2x15'
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-[#445369] dark:text-[#B4C8E6]'
                }`}
              >
                2×15 Test Optiği
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpticalFormType('deneme20');
                  setSelectedKey2Id('');
                  setManualMarks2({});
                  setQuickOpticalPaste2('');
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                  opticalFormType === 'deneme20'
                    ? 'bg-[#0B57D0] text-white shadow-sm'
                    : 'text-[#445369] dark:text-[#B4C8E6]'
                }`}
              >
                20 Soruluk Deneme
              </button>
            </div>
          </div>

          {/* Selected Keys Pill Strip */}
          <div className={`grid grid-cols-1 ${opticalFormType === '2x15' ? 'sm:grid-cols-2' : ''} gap-3`}>
            <div className="p-3.5 rounded-3xl soft-glass-sub">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 block">
                {opticalFormType === 'deneme20'
                  ? '20 SORULUK DENEME CEVAP ANAHTARI'
                  : '1. SÜTUN (1. TEST) CEVAP ANAHTARI'}
              </span>
              <span className="text-xs font-bold text-[#0D1B2A] dark:text-white mt-0.5 block truncate">
                {selectedKey1
                  ? `${selectedKey1.bookTitle} · ${selectedKey1.testNumber} (${selectedKey1.items.length} soru)`
                  : 'Soldan bir kitap veya deneme cevap anahtarı seçin'}
              </span>
            </div>

            {opticalFormType === '2x15' && (
              <div className="p-3.5 rounded-3xl soft-glass-sub">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B57D0] dark:text-[#A8C7FA] block">
                  2. SÜTUN (2. TEST · OPSİYONEL)
                </span>
                <span className="text-xs font-bold text-[#0D1B2A] dark:text-white mt-0.5 block truncate">
                  {selectedKey2
                    ? `${selectedKey2.bookTitle} · ${selectedKey2.testNumber} (${selectedKey2.items.length} soru)`
                    : 'İkinci testi de aynı anda analiz etmek için seçilebilir'}
                </span>
              </div>
            )}
          </div>

          {/* Primary Always-Open Answer Entry Grid */}
          {selectedKey1 ? (
            <div className="space-y-5">
              {/* Test 1 / Deneme 20 Answer Grid */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#0D1B2A] dark:text-white">
                      {opticalFormType === 'deneme20'
                        ? `Deneme Cevapların (${selectedKey1.testNumber})`
                        : `1. Test (${selectedKey1.testNumber}) Cevapların`}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[10px] font-bold text-[#0D84FF] dark:text-sky-300 tabular-nums">
                      {selectedKey1.items.filter((it) => {
                        const v = manualMarks1[it.questionNumber];
                        return v && v !== 'BOS';
                      }).length}{' '}
                      / {selectedKey1.items.length} İşaretli
                    </span>
                    {Object.keys(manualMarks1).length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualMarks1({});
                          setQuickOpticalPaste1('');
                        }}
                        className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={quickOpticalPaste1}
                    onChange={(e) => handleQuickOpticalPaste1(e.target.value)}
                    placeholder="Hızlı giriş: Örn. ABCDA BCDAB (- = Boş)"
                    className="sm:w-72 px-4 py-2 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {selectedKey1.items.map((item) => {
                    const val = manualMarks1[item.questionNumber] || 'BOS';
                    return (
                      <div
                        key={`opt1-${item.questionNumber}`}
                        className="p-2.5 rounded-2xl soft-glass-sub flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums w-7">
                          {String(item.questionNumber).padStart(2, '0')}.
                        </span>
                        <div className="flex items-center gap-1">
                          {OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setManualMarks1((prev) => ({
                                  ...prev,
                                  [item.questionNumber]: prev[item.questionNumber] === opt ? 'BOS' : opt,
                                }));
                                setAnalysisError(null);
                              }}
                              className={`w-7 h-7 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                                val === opt
                                  ? 'bg-[#0D84FF] text-white shadow-sm'
                                  : 'bg-white dark:bg-[#151F32] text-[#445369] dark:text-[#B4C8E6] border border-[#C4D1E6] dark:border-[#26354E] hover:border-[#0D84FF]'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setManualMarks1((prev) => ({
                              ...prev,
                              [item.questionNumber]: 'BOS',
                            }));
                            setAnalysisError(null);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            val === 'BOS'
                              ? 'bg-slate-600 text-white'
                              : 'bg-white dark:bg-[#151F32] text-[#5A6D88] dark:text-[#9FB0CC] border border-[#C4D1E6] dark:border-[#26354E]'
                          }`}
                        >
                          Boş
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Test 2 Answer Grid (when 2nd test is selected in 2x15 mode) */}
              {opticalFormType === '2x15' && selectedKey2 && (
                <div className="space-y-3 pt-4 border-t border-[#C4D1E6] dark:border-[#26354E]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
                        2. Test ({selectedKey2.testNumber}) Cevapların
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-[#231B3E] text-[10px] font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                        {selectedKey2.items.filter((it) => {
                          const v = manualMarks2[it.questionNumber];
                          return v && v !== 'BOS';
                        }).length}{' '}
                        / {selectedKey2.items.length} İşaretli
                      </span>
                      {Object.keys(manualMarks2).length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setManualMarks2({});
                            setQuickOpticalPaste2('');
                          }}
                          className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={quickOpticalPaste2}
                      onChange={(e) => handleQuickOpticalPaste2(e.target.value)}
                      placeholder="Hızlı giriş: 2. Test harflerini yapıştır"
                      className="sm:w-72 px-4 py-2 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {selectedKey2.items.map((item) => {
                      const val = manualMarks2[item.questionNumber] || 'BOS';
                      return (
                        <div
                          key={`opt2-${item.questionNumber}`}
                          className="p-2.5 rounded-2xl soft-glass-sub flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-bold text-[#0B57D0] dark:text-[#A8C7FA] tabular-nums w-7">
                            {String(item.questionNumber).padStart(2, '0')}.
                          </span>
                          <div className="flex items-center gap-1">
                            {OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setManualMarks2((prev) => ({
                                    ...prev,
                                    [item.questionNumber]: prev[item.questionNumber] === opt ? 'BOS' : opt,
                                  }));
                                  setAnalysisError(null);
                                }}
                                className={`w-7 h-7 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                                  val === opt
                                    ? 'bg-[#0B57D0] text-white shadow-sm'
                                    : 'bg-white dark:bg-[#151F32] text-[#445369] dark:text-[#B4C8E6] border border-[#C4D1E6] dark:border-[#26354E] hover:border-violet-500'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setManualMarks2((prev) => ({
                                ...prev,
                                [item.questionNumber]: 'BOS',
                              }));
                              setAnalysisError(null);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                              val === 'BOS'
                                ? 'bg-slate-600 text-white'
                                : 'bg-white dark:bg-[#151F32] text-[#5A6D88] dark:text-[#9FB0CC] border border-[#C4D1E6] dark:border-[#26354E]'
                            }`}
                          >
                            Boş
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 rounded-3xl soft-glass-sub border-dashed text-center space-y-2">
              <ClipboardCheck className="w-7 h-7 text-[#0D84FF] mx-auto" />
              <p className="text-xs font-bold text-[#0D1B2A] dark:text-white">
                Önce sol taraftan bir kitap veya deneme cevap anahtarı seçin
              </p>
              <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                Cevap anahtarı seçtiğinizde tıpkı cevap anahtarı ekranındaki gibi soru ve şık kutucukları burada açılacaktır.
              </p>
            </div>
          )}

          {/* Compact Optional Optical Photo/PDF Upload Strip */}
          <div className="rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {opticalFile?.previewUrl ? (
                <img
                  src={opticalFile.previewUrl}
                  alt="Yüklenen optik form"
                  className="w-11 h-11 rounded-2xl border border-[#0D84FF] object-cover shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Upload className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 block">
                  Kâğıt Optik Fotoğrafı / PDF Yükle (Opsiyonel)
                </span>
                <span className="text-[11px] font-medium text-[#445369] dark:text-[#B4C8E6] block truncate">
                  {opticalFile
                    ? `${opticalFile.name} yüklendi`
                    : 'Şıkları yukarıdan işaretlediysen fotoğraf yüklemen gerekmez; dilersen fotoğraf da gönderebilirsin.'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {opticalFile && (
                <button
                  type="button"
                  onClick={() => setOpticalFile(null)}
                  className="px-3.5 py-2 rounded-full bg-white dark:bg-[#151F32] border border-rose-300 dark:border-rose-700 text-[11px] font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-[#3A1624] cursor-pointer transition-colors"
                >
                  Kaldır
                </button>
              )}
              <label className="px-4 py-2 rounded-full bg-white dark:bg-[#151F32] hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-300 border border-[#C4D1E6] dark:border-[#2D4060] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors">
                <Camera className="w-3.5 h-3.5" />
                <span>{opticalFile ? 'Değiştir' : 'Fotoğraf / PDF Seç'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleOpticalUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Optional Question Page Upload / Topic Notes for Exact Topic Gap Detection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Soru Konu Notu (Opsiyonel)
              </label>
              <input
                type="text"
                value={questionTopicsNote}
                onChange={(e) => setQuestionTopicsNote(e.target.value)}
                placeholder="Örn: 1-5 Tam Sayılar, 6-15 Rasyonel Sayılar"
                className="w-full px-4 py-2.5 rounded-full soft-glass-sub text-xs font-medium text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] block">
                Test Sorularının Fotoğrafı (Opsiyonel)
              </label>
              <label className="w-full px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] flex items-center justify-between gap-2 cursor-pointer transition-colors">
                <span className="truncate">
                  {questionPagesFile ? questionPagesFile.name : 'AI konularını görsün istersen ekle'}
                </span>
                <Camera className="w-4 h-4 text-[#0D84FF] shrink-0" />
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleQuestionPagesUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {analysisError && (
            <div className="p-3.5 rounded-3xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyzeOptical}
            disabled={analyzing}
            className="w-full py-3.5 px-6 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-none transition-colors"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI Optik Okuyor &amp; Eksik Konuları Analiz Ediyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Optiği Gönder &amp; AI Analiz Raporu Oluştur</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </section>
      </div>

      {/* AI Analysis Report Section */}
      {currentReport && (
        <div
          ref={reportSectionRef}
          className="rounded-[30px] soft-glass-card border-[#0D84FF] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#C4D1E6] dark:border-[#26354E] pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>AI Analiz Tamamlandı · {currentReport.bookTitle}</span>
              </div>
              <h2 className="hyper-title text-xl sm:text-2xl font-bold text-[#0D1B2A] dark:text-white">
                {currentReport.subject} · {currentReport.testSummaryLabel}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadReportPdf(currentReport)}
              disabled={exportingReportPdf}
              className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 shrink-0 shadow-none transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{exportingReportPdf ? 'PDF Hazırlanıyor...' : 'Eksik Konu & Analiz Raporunu İndir (PDF)'}</span>
            </button>
          </div>

          {/* 5 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-center">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">DOĞRU</span>
              <span className="hyper-num text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                {currentReport.correctCount}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-center">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-300 block">YANLIŞ</span>
              <span className="hyper-num text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                {currentReport.wrongCount}
              </span>
            </div>
            <div className="p-4 rounded-3xl soft-glass-sub text-center">
              <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] block">BOŞ</span>
              <span className="hyper-num text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                {currentReport.blankCount}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-center">
              <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 block">NET (3Y=1D)</span>
              <span className="hyper-num text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                {currentReport.netScore}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1 p-4 rounded-3xl bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 text-center">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block">BAŞARI</span>
              <span className="hyper-num text-2xl font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                %{currentReport.accuracyPercent}
              </span>
            </div>
          </div>

          {/* AI Overall Summary */}
          <div className="p-5 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] space-y-1.5">
            <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              okulGO AI Genel Değerlendirme
            </span>
            <p className="text-xs sm:text-sm font-medium text-[#283B54] dark:text-[#E2EBFA] leading-relaxed">
              {currentReport.overallSummary}
            </p>
          </div>

          {/* Missing Topics Diagnosis */}
          <div className="space-y-3">
            <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
              Tespit Edilen Eksik Konular &amp; Nasıl Telafi Edilir?
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {currentReport.missingTopics.map((mt, idx) => (
                <div
                  key={`${mt.topicName}-${idx}`}
                  className="p-4 rounded-3xl soft-glass-sub space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0D1B2A] dark:text-white">
                      {mt.topicName}
                    </span>
                    <span
                      className={`px-3 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${
                        mt.severity === 'Kritik'
                          ? 'bg-rose-50 dark:bg-[#3A1624] border-rose-200 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                          : mt.severity === 'Orta'
                          ? 'bg-orange-50 dark:bg-[#2E1E12] border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-300'
                          : 'bg-emerald-50 dark:bg-[#133227] border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {mt.severity} Öncelik
                    </span>
                  </div>

                  {(mt.wrongQuestions.length > 0 || mt.blankQuestions.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      {mt.wrongQuestions.length > 0 && (
                        <span className="px-3 py-0.5 rounded-full bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300">
                          Yanlış Sorular: {mt.wrongQuestions.join(', ')}
                        </span>
                      )}
                      {mt.blankQuestions.length > 0 && (
                        <span className="px-3 py-0.5 rounded-full bg-[#DCE7FA] dark:bg-[#26354E] text-[#445369] dark:text-[#B4C8E6]">
                          Boş Sorular: {mt.blankQuestions.join(', ')}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed">
                    {mt.explanation}
                  </p>
                  <p className="text-xs text-[#0D84FF] dark:text-sky-400 font-bold leading-relaxed">
                    Çalışma Önerisi: {mt.studyAdvice}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Question-by-Question Table */}
          <div className="space-y-3">
            <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
              Soru Bazlı Doğru / Yanlış / Boş Kontrolü
            </h3>
            <div className="overflow-x-auto rounded-3xl soft-glass-sub">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#E8F0FE] dark:bg-[#111827] text-[#0D1B2A] dark:text-white border-b border-[#C4D1E6] dark:border-[#26354E] font-bold">
                    <th className="py-3 px-3.5 whitespace-nowrap">Test / Soru</th>
                    <th className="py-3 px-3.5">Konu / Kazanım</th>
                    <th className="py-3 px-3 text-center">Senin</th>
                    <th className="py-3 px-3 text-center">Doğru</th>
                    <th className="py-3 px-3 text-center">Durum</th>
                    <th className="py-3 px-3.5">AI Öğretmen Notu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#26354E]">
                  {currentReport.questionResults.map((q) => (
                    <tr
                      key={`${q.testIndex}-${q.questionNumber}`}
                      className="hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] transition-colors"
                    >
                      <td className="py-2.5 px-3.5 font-bold text-[#0D1B2A] dark:text-white whitespace-nowrap tabular-nums">
                        {q.testIndex}. Test · S{String(q.questionNumber).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
                        {q.topic}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold tabular-nums">
                        {q.studentAnswer === 'BOS' ? 'Boş' : q.studentAnswer}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                        {q.correctAnswer}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        {q.status === 'DOGRU' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Doğru
                          </span>
                        ) : q.status === 'YANLIS' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            Yanlış
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-300 font-bold">
                            <MinusCircle className="w-3.5 h-3.5" />
                            Boş
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#283B54] dark:text-[#E2EBFA] font-medium leading-snug">
                        {q.teachingNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Plan */}
          {currentReport.actionPlan.length > 0 && (
            <div className="p-5 rounded-3xl bg-indigo-50 dark:bg-[#1E1F3A] border border-indigo-200 dark:border-indigo-700 space-y-2.5">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300 block">
                SONRAKİ ADIM · KİŞİSEL ÇALIŞMA PLANIN
              </span>
              <ul className="space-y-1.5">
                {currentReport.actionPlan.map((step, idx) => (
                  <li key={idx} className="text-xs font-medium text-[#283B54] dark:text-[#E2EBFA] flex items-start gap-2">
                    <span className="font-bold text-indigo-600 dark:text-indigo-300 tabular-nums">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Recent Optical Reports History */}
      {recentReports.length > 0 && (
        <div className="rounded-[28px] soft-glass-card p-5 sm:p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0D1B2A] dark:text-white">
            Son Optik Analiz Raporların
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recentReports.map((rep) => (
              <div
                key={rep.reportId}
                className="p-3.5 rounded-3xl soft-glass-sub flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="text-[10px] font-bold text-[#0D84FF] dark:text-sky-400 block">
                    {rep.subject} · {new Date(rep.analyzedAt).toLocaleDateString('tr-TR')}
                  </span>
                  <h4 className="text-xs font-bold text-[#0D1B2A] dark:text-white truncate mt-0.5">
                    {rep.bookTitle} ({rep.testSummaryLabel})
                  </h4>
                  <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums mt-1">
                    {rep.correctCount}D · {rep.wrongCount}Y · {rep.blankCount}B · Net: {rep.netScore} (%{rep.accuracyPercent})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentReport(rep);
                      reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex-1 py-1.5 px-3 rounded-full bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-[11px] font-bold text-[#16263D] dark:text-white hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] cursor-pointer transition-colors"
                  >
                    Görüntüle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReportPdf(rep)}
                    className="py-1.5 px-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-sm transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>PDF</span>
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
