import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  NotebookPen,
  Plus,
  Search,
  Pin,
  Trash2,
  Download,
  Copy,
  Check,
  CheckSquare,
  Square,
  X,
  FileText,
  Sparkles,
  Upload,
  BookOpen,
  AlertCircle,
  Loader2,
  PenTool,
  Wand2,
  Columns2,
  AlignLeft,
  ArrowDownToLine,
  Replace,
} from 'lucide-react';
import { User } from '../types';
import {
  summarizeNoteWithGemini,
  recognizeAndPolishHandwritingWithGemini,
  recognizeLiveWordAndMatchFontWithGemini,
  analyzeNoteTopicWithRobiGemini,
  HandwritingCorrectionResult,
  NoteTopicAnalysisResult,
  HandwritingFontId,
  HANDWRITING_FONT_OPTIONS,
} from '../services/geminiClient';
import {
  HandwritingCanvas,
  HandwritingCanvasHandle,
  HandwritingStroke,
  HandwritingTextElement,
  PaperStyleKey,
  StrokeChunkPayload,
} from './HandwritingCanvas';
import { NoteTopicAnalysisCard } from './NoteTopicAnalysisCard';
import { RobiMascotIcon } from './RobiMascotIcon';

export type NoteColorKey = 'blue' | 'amber' | 'emerald' | 'rose' | 'indigo';

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteAiSummary {
  summary: string;
  keyConcepts: Array<{ term: string; explanation: string }>;
  studyTips?: string[];
  generatedAt: string;
}

export interface NotebookNote {
  id: string;
  title: string;
  subject: string;
  color: NoteColorKey;
  content: string;
  checklist: NoteChecklistItem[];
  pinned: boolean;
  updatedAt: string;
  aiSummary?: NoteAiSummary;
  editorMode?: 'text' | 'handwriting' | 'hybrid';
  handwritingPaper?: PaperStyleKey;
  handwritingStrokes?: HandwritingStroke[];
  handwritingTexts?: HandwritingTextElement[];
  matchedFontId?: HandwritingFontId;
  matchedFontReason?: string;
  handwritingCorrection?: HandwritingCorrectionResult & { generatedAt: string };
  topicAnalysis?: NoteTopicAnalysisResult;
}

const NOTE_SUBJECTS = [
  'Genel',
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
] as const;

const NOTE_COLOR_STYLES: Record<
  NoteColorKey,
  {
    label: string;
    dot: string;
    accentBar: string;
    cardTone: string;
    selectedTone: string;
    badge: string;
    paperTint: string;
  }
> = {
  blue: {
    label: 'Mavi',
    dot: 'bg-[#0D84FF]',
    accentBar: 'bg-[#0D84FF]',
    cardTone: 'border-slate-200 dark:border-[#26354E] hover:border-[#0D84FF]',
    selectedTone: 'bg-sky-50 dark:bg-[#1D2A42] border-[#0D84FF]',
    badge: 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300',
    paperTint: 'bg-sky-50 dark:bg-[#111827]',
  },
  amber: {
    label: 'Turuncu',
    dot: 'bg-orange-500',
    accentBar: 'bg-orange-500',
    cardTone: 'border-slate-200 dark:border-[#26354E] hover:border-orange-500',
    selectedTone: 'bg-orange-50 dark:bg-[#2E1E12] border-orange-500',
    badge: 'bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-300',
    paperTint: 'bg-amber-50 dark:bg-[#111827]',
  },
  emerald: {
    label: 'Yeşil',
    dot: 'bg-emerald-500',
    accentBar: 'bg-emerald-500',
    cardTone: 'border-slate-200 dark:border-[#26354E] hover:border-emerald-500',
    selectedTone: 'bg-emerald-50 dark:bg-[#133227] border-emerald-500',
    badge: 'bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300',
    paperTint: 'bg-emerald-50 dark:bg-[#111827]',
  },
  rose: {
    label: 'Kırmızı',
    dot: 'bg-rose-500',
    accentBar: 'bg-rose-500',
    cardTone: 'border-slate-200 dark:border-[#26354E] hover:border-rose-500',
    selectedTone: 'bg-rose-50 dark:bg-[#3A1624] border-rose-500',
    badge: 'bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300',
    paperTint: 'bg-rose-50 dark:bg-[#111827]',
  },
  indigo: {
    label: 'Mor',
    dot: 'bg-violet-500',
    accentBar: 'bg-violet-500',
    cardTone: 'border-slate-200 dark:border-[#26354E] hover:border-violet-500',
    selectedTone: 'bg-violet-50 dark:bg-[#231B3E] border-violet-500',
    badge: 'bg-violet-100 dark:bg-[#231B3E] text-violet-700 dark:text-violet-300',
    paperTint: 'bg-violet-50 dark:bg-[#111827]',
  },
};

const NOTE_TEMPLATES: Array<{
  label: string;
  title: string;
  subject: string;
  color: NoteColorKey;
  content: string;
  checklist: string[];
}> = [
  {
    label: 'Yanlış Soru Analizi',
    title: 'Yanlış Soru Analiz Defteri',
    subject: 'Matematik',
    color: 'rose',
    content:
      'Konu:\nSoru Kaynağı / Sayfa:\n\nNeden Yanlış Yaptım?\n- İşlem hatası mı, kavram eksiği mi?\n\nDoğru Çözüm Yolu:\n',
    checklist: [
      'Soruyu çözüme bakmadan tekrar çöz',
      'Benzer 3 soru daha çözerek pekiştir',
    ],
  },
  {
    label: 'Formül & Kural Özeti',
    title: 'Haftalık Formül & Kavram Kartı',
    subject: 'Fen Bilimleri',
    color: 'emerald',
    content:
      'Önemli Kavramlar:\n1. \n2. \n3. \n\nUnutmamam Gereken Püf Nokta:\n',
    checklist: ['Kısa tekrar yap', 'Konu oyununu oynayarak test et'],
  },
  {
    label: 'Yazılı Hazırlık Listesi',
    title: 'Yazılı Öncesi Son Tekrar',
    subject: 'Türkçe',
    color: 'amber',
    content:
      'Yazılıda Çıkacak Temalar:\n- \n- \n\nÖzet Notlarım:\n',
    checklist: [
      'Ders defterindeki örnekleri incele',
      'Özet notları sesli oku',
      '20 dakika Pomodoro denemesi yap',
    ],
  },
];

function getStorageKey(userId?: string | null): string {
  return `okulgo_notebook_v1_${userId || 'guest'}`;
}

function loadNotes(storageKey: string): NotebookNote[] {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveNotes(storageKey: string, notes: NotebookNote[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

interface NotebookPanelProps {
  user: User | null;
}

export const NotebookPanel: React.FC<NotebookPanelProps> = ({ user }) => {
  const storageKey = getStorageKey(user?.id);

  const [notes, setNotes] = useState<NotebookNote[]>(() => loadNotes(storageKey));
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState<string>('Tümü');
  const [newCheckText, setNewCheckText] = useState('');
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);
  const [summarizingNoteId, setSummarizingNoteId] = useState<string | null>(null);
  const [summarizeError, setSummarizeError] = useState<string | null>(null);
  const [correctingNoteId, setCorrectingNoteId] = useState<string | null>(null);
  const [analyzingTopicNoteId, setAnalyzingTopicNoteId] = useState<string | null>(null);
  const [liveHandwritingMode, setLiveHandwritingMode] = useState<boolean>(false);
  const [processingLiveNoteId, setProcessingLiveNoteId] = useState<string | null>(null);
  const [liveStatusText, setLiveStatusText] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const noteFileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HandwritingCanvasHandle | null>(null);
  const liveStatusTimerRef = useRef<number | null>(null);

  // Reload notes when user changes
  useEffect(() => {
    const loaded = loadNotes(storageKey);
    setNotes(loaded);
    setSelectedNoteId(loaded[0]?.id || null);
    setSummarizeError(null);
  }, [storageKey]);

  // Select first note on initial mount if none selected
  useEffect(() => {
    if (!selectedNoteId && notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  const persistNotes = (next: NotebookNote[]) => {
    setNotes(next);
    saveNotes(storageKey, next);
  };

  const createNote = (template?: (typeof NOTE_TEMPLATES)[number]) => {
    const now = new Date().toISOString();
    const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newNote: NotebookNote = {
      id,
      title: template?.title || 'Yeni Ders Notu',
      subject: template?.subject || (filterSubject !== 'Tümü' ? filterSubject : 'Genel'),
      color: template?.color || 'blue',
      content: template?.content || '',
      checklist: (template?.checklist || []).map((text, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        text,
        done: false,
      })),
      pinned: false,
      updatedAt: now,
    };
    const next = [newNote, ...notes];
    persistNotes(next);
    setSelectedNoteId(id);
  };

  const updateSelectedNote = (patch: Partial<NotebookNote>) => {
    if (!selectedNoteId) return;
    const now = new Date().toISOString();
    const next = notes.map((n) =>
      n.id === selectedNoteId ? { ...n, ...patch, updatedAt: now } : n
    );
    persistNotes(next);
  };

  const deleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    persistNotes(next);
    if (selectedNoteId === id) {
      setSelectedNoteId(next[0]?.id || null);
    }
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCheckText.trim();
    if (!trimmed || !selectedNote) return;
    const item: NoteChecklistItem = {
      id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      text: trimmed,
      done: false,
    };
    updateSelectedNote({ checklist: [...selectedNote.checklist, item] });
    setNewCheckText('');
  };

  const toggleChecklistItem = (itemId: string) => {
    if (!selectedNote) return;
    updateSelectedNote({
      checklist: selectedNote.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    });
  };

  const removeChecklistItem = (itemId: string) => {
    if (!selectedNote) return;
    updateSelectedNote({
      checklist: selectedNote.checklist.filter((item) => item.id !== itemId),
    });
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (filterSubject !== 'Tümü' && n.subject !== filterSubject) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.subject.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [notes, searchQuery, filterSubject]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) || null;

  const formatNoteAsText = (note: NotebookNote) => {
    const lines = [
      `[${note.subject}] ${note.title}`,
      '----------------------------------------',
      note.content.trim(),
    ];
    if (note.checklist.length > 0) {
      lines.push('', 'Kontrol Listesi:');
      note.checklist.forEach((c) => {
        lines.push(`${c.done ? '[x]' : '[ ]'} ${c.text}`);
      });
    }
    return lines.join('\n');
  };

  const handleCopyNote = async () => {
    if (!selectedNote) return;
    try {
      await navigator.clipboard.writeText(formatNoteAsText(selectedNote));
      setCopiedNoteId(selectedNote.id);
      setTimeout(() => setCopiedNoteId(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadTxt = () => {
    if (!selectedNote) return;
    const text = formatNoteAsText(selectedNote);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeTitle = (selectedNote.title || 'not').replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ _-]/g, '_');
    a.href = url;
    a.download = `${safeTitle}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadNoteFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadNotice(null);
    setSummarizeError(null);

    if (file.size > 1024 * 1024) {
      setUploadNotice('Dosya boyutu en fazla 1 MB olabilir.');
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setUploadNotice('Seçilen dosya boş görünüyor.');
        return;
      }
      const now = new Date().toISOString();
      const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '') || 'Yüklenen Ders Notu';
      const newNote: NotebookNote = {
        id,
        title: cleanTitle,
        subject: filterSubject !== 'Tümü' ? filterSubject : 'Genel',
        color: 'blue',
        content: text.trim().slice(0, 20000),
        checklist: [],
        pinned: false,
        updatedAt: now,
      };
      const next = [newNote, ...notes];
      persistNotes(next);
      setSelectedNoteId(id);
    } catch {
      setUploadNotice('Ders notu dosyası açılamıyor. Lütfen .txt veya .md metin dosyası seçin.');
    }
  };

  const handleSummarizeNote = async () => {
    if (!selectedNote || summarizingNoteId) return;
    const content = selectedNote.content.trim();
    if (content.length < 15) {
      setSummarizeError(
        'Özet çıkarabilmek için lütfen en az birkaç cümlelik ders notu yazın veya bir not dosyası yükleyin.'
      );
      return;
    }

    const targetNoteId = selectedNote.id;
    setSummarizingNoteId(targetNoteId);
    setSummarizeError(null);

    try {
      const data = await summarizeNoteWithGemini({
        title: selectedNote.title,
        subject: selectedNote.subject,
        content,
        grade: user?.grade,
      });

      const aiSummary: NoteAiSummary = {
        summary: data.summary,
        keyConcepts: Array.isArray(data.keyConcepts) ? data.keyConcepts : [],
        studyTips: Array.isArray(data.studyTips) ? data.studyTips : [],
        generatedAt: new Date().toISOString(),
      };

      const now = new Date().toISOString();
      setNotes((prev) => {
        const updated = prev.map((n) =>
          n.id === targetNoteId ? { ...n, aiSummary, updatedAt: now } : n
        );
        saveNotes(storageKey, updated);
        return updated;
      });
    } catch (err: any) {
      setSummarizeError(err?.message || 'Yapay zekâ özeti için lütfen birkaç saniye sonra tekrar deneyin.');
    } finally {
      setSummarizingNoteId(null);
    }
  };

  const handleAddConceptsToChecklist = () => {
    if (!selectedNote?.aiSummary?.keyConcepts?.length) return;
    const existingTexts = new Set(selectedNote.checklist.map((c) => c.text.toLowerCase()));
    const newItems: NoteChecklistItem[] = selectedNote.aiSummary.keyConcepts
      .filter((k) => !existingTexts.has(`kavramı tekrar et: ${k.term}`.toLowerCase()))
      .map((k, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        text: `Kavramı tekrar et: ${k.term}`,
        done: false,
      }));
    if (newItems.length > 0) {
      updateSelectedNote({ checklist: [...selectedNote.checklist, ...newItems] });
    }
  };

  const handleAddStudyPlanToChecklist = (items: string[]) => {
    if (!selectedNote || !items.length) return;
    const existingTexts = new Set(selectedNote.checklist.map((c) => c.text.toLowerCase()));
    const newItems: NoteChecklistItem[] = items
      .filter((t) => t.trim() && !existingTexts.has(t.trim().toLowerCase()))
      .map((t, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        text: t.trim(),
        done: false,
      }));
    if (newItems.length > 0) {
      updateSelectedNote({ checklist: [...selectedNote.checklist, ...newItems] });
    }
  };

  const runHandwritingCorrectionFromBase64 = async (
    targetNoteId: string,
    imageBase64: string,
    imageMimeType: string,
    subjectHint: string
  ) => {
    setCorrectingNoteId(targetNoteId);
    setSummarizeError(null);
    try {
      const result = await recognizeAndPolishHandwritingWithGemini({
        imageBase64,
        imageMimeType,
        subjectHint,
        grade: user?.grade,
      });
      const stamped = {
        ...result,
        generatedAt: new Date().toISOString(),
      };
      const now = new Date().toISOString();
      setNotes((prev) => {
        const updated = prev.map((n) =>
          n.id === targetNoteId
            ? {
                ...n,
                handwritingCorrection: stamped,
                subject:
                  n.subject === 'Genel' && result.detectedSubject && NOTE_SUBJECTS.includes(result.detectedSubject as any)
                    ? result.detectedSubject
                    : n.subject,
                updatedAt: now,
              }
            : n
        );
        saveNotes(storageKey, updated);
        return updated;
      });
    } catch (err: any) {
      setSummarizeError(
        err?.message || 'El yazısı okunurken bir sorun oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setCorrectingNoteId(null);
    }
  };

  const flashLiveStatus = (msg: string, ms = 2600) => {
    setLiveStatusText(msg);
    if (liveStatusTimerRef.current) window.clearTimeout(liveStatusTimerRef.current);
    liveStatusTimerRef.current = window.setTimeout(() => {
      setLiveStatusText(null);
    }, ms);
  };

  const handleProcessLiveChunk = async (chunk: StrokeChunkPayload, forceFontMatch: boolean) => {
    if (!selectedNote || processingLiveNoteId) return;
    const targetNoteId = selectedNote.id;
    const existingTexts = selectedNote.handwritingTexts || [];
    const surroundingText = existingTexts
      .slice(-6)
      .map((t) => t.text)
      .join(' ');

    setProcessingLiveNoteId(targetNoteId);
    setSummarizeError(null);
    try {
      const result = await recognizeLiveWordAndMatchFontWithGemini({
        imageBase64: chunk.imageBase64,
        imageMimeType: 'image/png',
        subjectHint: selectedNote.subject,
        grade: user?.grade,
        needFontMatch: forceFontMatch || !selectedNote.matchedFontId,
        currentFontId: selectedNote.matchedFontId,
        surroundingText,
      });

      if (result.isDrawingOnly || !result.correctedText) {
        flashLiveStatus('Çizim olarak korundu', 1500);
        return;
      }

      const lineCount = Math.max(1, result.correctedText.split('\n').length);
      const rawLineHeight = chunk.bbox.height / lineCount;
      const computedFontSize = Math.max(
        20,
        Math.min(50, Math.round(rawLineHeight * 0.92))
      );

      const newElement: HandwritingTextElement = {
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        text: result.correctedText,
        rawText: result.rawWord,
        x: chunk.bbox.x,
        y: chunk.bbox.y,
        width: Math.max(40, chunk.bbox.width),
        height: Math.max(26, chunk.bbox.height),
        fontSize: computedFontSize,
        color: chunk.color,
        fontId: result.matchedFontId,
        wasSpellCorrected: result.wasSpellCorrected,
      };

      const removeIdSet = new Set(chunk.strokeIds);
      const now = new Date().toISOString();
      setNotes((prev) => {
        const updated = prev.map((n) => {
          if (n.id !== targetNoteId) return n;
          const nextStrokes = (n.handwritingStrokes || []).filter((s) => !removeIdSet.has(s.id));
          const nextTexts = [...(n.handwritingTexts || []), newElement];
          return {
            ...n,
            handwritingStrokes: nextStrokes,
            handwritingTexts: nextTexts,
            matchedFontId: result.matchedFontId,
            matchedFontReason: result.fontMatchReason,
            updatedAt: now,
          };
        });
        saveNotes(storageKey, updated);
        return updated;
      });

      const matchedLabel =
        HANDWRITING_FONT_OPTIONS.find((f) => f.id === result.matchedFontId)?.label ||
        result.matchedFontId;
      if (result.wasSpellCorrected && result.rawWord && result.rawWord !== result.correctedText) {
        flashLiveStatus(`“${result.rawWord}” → “${result.correctedText}” · ${matchedLabel}`);
      } else {
        flashLiveStatus(`“${result.correctedText}” · ${matchedLabel}`);
      }
    } catch (err: any) {
      setSummarizeError(
        err?.message || 'Canlı el yazısı algılanamadı. Lütfen birkaç saniye sonra tekrar deneyin.'
      );
    } finally {
      setProcessingLiveNoteId(null);
    }
  };

  const handleSyncTextsToNote = () => {
    if (!selectedNote?.handwritingTexts?.length) return;
    const sorted = [...selectedNote.handwritingTexts].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 22) return a.y - b.y;
      return a.x - b.x;
    });
    const merged = sorted.map((t) => t.text.trim()).filter(Boolean).join(' ');
    if (!merged) return;
    const nextContent = selectedNote.content.trim()
      ? `${selectedNote.content.trim()}\n\n${merged}`
      : merged;
    updateSelectedNote({ content: nextContent });
    flashLiveStatus('Temiz metin nota aktarıldı!');
  };

  const handleCorrectHandwritingCanvas = async () => {
    if (!selectedNote || correctingNoteId) return;
    const dataUrl = canvasRef.current?.exportCleanPngDataUrl();
    if (!dataUrl) {
      setSummarizeError('Önce el yazısı tuvaline birkaç kelime yazın veya bir defter fotoğrafı yükleyin.');
      return;
    }
    await runHandwritingCorrectionFromBase64(
      selectedNote.id,
      dataUrl,
      'image/png',
      selectedNote.subject
    );
  };

  const handleUploadHandwritingPhoto = async (file: File) => {
    if (!selectedNote || correctingNoteId) return;
    if (file.size > 6 * 1024 * 1024) {
      setSummarizeError('Fotoğraf boyutu en fazla 6 MB olabilir.');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
        reader.readAsDataURL(file);
      });
      await runHandwritingCorrectionFromBase64(
        selectedNote.id,
        dataUrl,
        file.type || 'image/jpeg',
        selectedNote.subject
      );
    } catch {
      setSummarizeError('Seçilen fotoğraf açılamadı. Lütfen geçerli bir görsel seçin.');
    }
  };

  const handleApplyCorrectedText = (mode: 'append' | 'replace') => {
    if (!selectedNote?.handwritingCorrection?.correctedText) return;
    const polished = selectedNote.handwritingCorrection.correctedText.trim();
    const nextContent =
      mode === 'replace' || !selectedNote.content.trim()
        ? polished
        : `${selectedNote.content.trim()}\n\n${polished}`;
    updateSelectedNote({ content: nextContent });
  };

  const handleRunRobiTopicAnalysis = async (overrideText?: string) => {
    if (!selectedNote || analyzingTopicNoteId) return;
    const targetNoteId = selectedNote.id;
    const textToAnalyze = (
      overrideText ??
      (selectedNote.content.trim() || selectedNote.handwritingCorrection?.correctedText || '')
    ).trim();
    const canvasDataUrl = canvasRef.current?.exportCleanPngDataUrl() || null;

    if (!canvasDataUrl && textToAnalyze.length < 10) {
      setSummarizeError(
        'Robi AI konu analizi için en az birkaç cümlelik not yazın veya el yazısı tuvaline not alın.'
      );
      return;
    }

    setAnalyzingTopicNoteId(targetNoteId);
    setSummarizeError(null);
    try {
      const analysis = await analyzeNoteTopicWithRobiGemini({
        title: selectedNote.title,
        subject: selectedNote.subject,
        content: textToAnalyze,
        handwritingImageBase64: canvasDataUrl,
        handwritingImageMimeType: 'image/png',
        grade: user?.grade,
      });

      const now = new Date().toISOString();
      setNotes((prev) => {
        const updated = prev.map((n) =>
          n.id === targetNoteId
            ? {
                ...n,
                topicAnalysis: analysis,
                subject:
                  n.subject === 'Genel' &&
                  analysis.detectedSubject &&
                  NOTE_SUBJECTS.includes(analysis.detectedSubject as any)
                    ? analysis.detectedSubject
                    : n.subject,
                updatedAt: now,
              }
            : n
        );
        saveNotes(storageKey, updated);
        return updated;
      });
    } catch (err: any) {
      setSummarizeError(
        err?.message || 'Robi AI konu analizi sırasında bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setAnalyzingTopicNoteId(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const selectedColorStyle =
    (selectedNote && NOTE_COLOR_STYLES[selectedNote.color]) || NOTE_COLOR_STYLES.blue;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-bold text-[#0D84FF] dark:text-sky-300">
            <NotebookPen className="w-4 h-4" />
            <span>El Yazısı &amp; Robi AI Konu Analiz Stüdyosu</span>
          </div>
          <h1 className="hyper-title text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Robi Notes
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            Yazarak veya el yazısıyla not al, otomatik düzeltmeyle temizle ve Robi AI ile konu analizi yap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={noteFileInputRef}
            type="file"
            accept=".txt,.md,.csv,.text"
            onChange={handleUploadNoteFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => noteFileInputRef.current?.click()}
            className="px-4 py-3 rounded-full soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4 text-[#0D84FF]" />
            <span>Not Yükle (.txt)</span>
          </button>

          <button
            type="button"
            onClick={() => createNote()}
            className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-md text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Not Ekle</span>
          </button>
        </div>
      </div>

      {uploadNotice && (
        <div className="p-4 rounded-3xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="p-1.5 rounded-full hover:bg-rose-100 dark:hover:bg-[#4A1C2E] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Starter Template Bar */}
      <div className="flex flex-wrap items-center gap-2 p-3.5 rounded-[28px] soft-glass-card">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 mr-1 pl-1">
          <Sparkles className="w-3.5 h-3.5 text-[#0D84FF]" />
          <span>Hızlı Şablonlar:</span>
        </span>
        {NOTE_TEMPLATES.map((tpl) => (
          <button
            key={tpl.label}
            type="button"
            onClick={() => createNote(tpl)}
            className="px-4 py-1.5 rounded-full soft-glass-sub hover:bg-sky-50 dark:hover:bg-[#26354E] hover:text-[#0D84FF] dark:hover:text-sky-300 text-xs font-bold text-slate-800 dark:text-white hover:border-[#0D84FF] transition-colors cursor-pointer"
          >
            + {tpl.label}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Filters + Notes List */}
        <div className="lg:col-span-4 space-y-3">
          {/* Search + Subject Filter */}
          <div className="soft-glass-card rounded-[28px] p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Notlarda ara..."
                className="w-full pl-10 pr-4 py-2.5 text-xs font-medium soft-glass-sub rounded-full text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {['Tümü', ...NOTE_SUBJECTS].map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setFilterSubject(subj)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    filterSubject === subj
                      ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                      : 'soft-glass-sub text-slate-600 dark:text-slate-300 hover:border-[#0D84FF]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          {/* Notes List */}
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
            {filteredNotes.length === 0 ? (
              <div className="soft-glass-card rounded-[28px] border-dashed p-6 text-center space-y-2">
                <FileText className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {notes.length === 0
                    ? 'Henüz not eklemedin. "Yeni Not Ekle" veya yukarıdaki şablonlardan biriyle başla!'
                    : 'Arama kriterine uygun not bulunamadı.'}
                </p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = note.id === selectedNoteId;
                const colorStyle = NOTE_COLOR_STYLES[note.color] || NOTE_COLOR_STYLES.blue;
                const doneCount = note.checklist.filter((c) => c.done).length;

                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(note.id);
                      setSummarizeError(null);
                    }}
                    className={`w-full text-left rounded-3xl p-4 border shadow-sm transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? colorStyle.selectedTone
                        : `soft-glass-sub ${colorStyle.cardTone}`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold ${colorStyle.badge}`}>
                        {note.subject}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {note.pinned && <Pin className="w-3 h-3 text-orange-500 fill-current" />}
                        <span>{formatDate(note.updatedAt)}</span>
                      </div>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {note.title || 'Başlıksız Not'}
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug font-medium">
                      {note.content.trim() ||
                        (note.handwritingStrokes?.length
                          ? '✍️ El yazısı notu içeriyor'
                          : 'Boş sayfa — not yazmak için tıkla.')}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                      {note.checklist.length > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                          ✓ {doneCount}/{note.checklist.length}
                        </span>
                      )}
                      {(note.handwritingStrokes?.length ?? 0) > 0 && (
                        <span className="text-[#0D84FF] dark:text-sky-300">✍️ El Yazısı</span>
                      )}
                      {note.topicAnalysis && (
                        <span className="text-indigo-600 dark:text-indigo-300">
                          🤖 Analiz %{note.topicAnalysis.masteryScore}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor */}
        <div className="lg:col-span-8">
          {selectedNote ? (
            <div className="soft-glass-card rounded-[30px] overflow-hidden">
              {/* Accent Bar */}
              <div className={`h-1.5 w-full ${selectedColorStyle.accentBar}`} />

              {/* Editor Toolbar */}
              <div
                className={`px-5 py-3.5 border-b border-slate-200 dark:border-[#26354E] flex flex-wrap items-center justify-between gap-3 ${selectedColorStyle.paperTint}`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={selectedNote.subject}
                    onChange={(e) => updateSelectedNote({ subject: e.target.value })}
                    aria-label="Ders Seçimi"
                    className="px-4 py-1.5 rounded-full text-xs font-bold soft-glass-sub text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF] cursor-pointer"
                  >
                    {NOTE_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>

                  {/* Color Dots */}
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full soft-glass-sub">
                    {(Object.keys(NOTE_COLOR_STYLES) as NoteColorKey[]).map((cKey) => (
                      <button
                        key={cKey}
                        type="button"
                        onClick={() => updateSelectedNote({ color: cKey })}
                        title={NOTE_COLOR_STYLES[cKey].label}
                        className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                          NOTE_COLOR_STYLES[cKey].dot
                        } ${
                          selectedNote.color === cKey
                            ? 'ring-2 ring-offset-2 ring-[#0D84FF] scale-110'
                            : 'scale-95'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRunRobiTopicAnalysis()}
                    disabled={analyzingTopicNoteId === selectedNote.id}
                    title="Notunu Robi AI ile konu bazlı analiz et ve mini test çöz"
                    className="px-3.5 py-2 rounded-full bg-gradient-to-r from-[#0D84FF] to-indigo-600 hover:from-[#006EE6] hover:to-indigo-700 shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {analyzingTopicNoteId === selectedNote.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RobiMascotIcon className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {analyzingTopicNoteId === selectedNote.id ? 'Analiz...' : 'Robi Konu Analizi'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSummarizeNote}
                    disabled={summarizingNoteId === selectedNote.id}
                    title="Ders notunu AI ile özetle ve önemli kavramları listele"
                    className="px-3.5 py-2 rounded-full soft-glass-sub hover:border-[#0D84FF] text-[#0D84FF] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {summarizingNoteId === selectedNote.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{summarizingNoteId === selectedNote.id ? 'Özetleniyor...' : 'Özetle'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSelectedNote({ pinned: !selectedNote.pinned })}
                    title={selectedNote.pinned ? 'Sabitlemeyi Kaldır' : 'Notu Sabitle'}
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      selectedNote.pinned
                        ? 'bg-orange-50 dark:bg-[#2E1E12] border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-300'
                        : 'soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{selectedNote.pinned ? 'Sabit' : 'Sabitle'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyNote}
                    title="Notu Kopyala"
                    className="px-3.5 py-1.5 rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {copiedNoteId === selectedNote.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {copiedNoteId === selectedNote.id ? 'Kopyalandı' : 'Kopyala'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    title="Metin (.txt) Olarak İndir"
                    className="px-3.5 py-1.5 rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 hover:border-[#0D84FF] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">İndir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteNote(selectedNote.id)}
                    title="Notu Sil"
                    className="p-2 rounded-full soft-glass-sub text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-[#3A1624] text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Notebook Page Body */}
              <div className="p-5 sm:p-7 space-y-5">
                {/* Note Title */}
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => updateSelectedNote({ title: e.target.value })}
                  placeholder="Not başlığını yaz..."
                  className="w-full text-xl sm:text-2xl font-bold text-slate-900 dark:text-white bg-transparent border-b border-slate-200 dark:border-[#26354E] pb-2.5 focus:border-[#0D84FF] focus:outline-none"
                />

                {/* Editor Mode Switcher: Text / Handwriting / Hybrid */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-1 rounded-full soft-glass-sub">
                    {(
                      [
                        { id: 'text', label: 'Yazı', icon: AlignLeft },
                        { id: 'handwriting', label: 'El Yazısı', icon: PenTool },
                        { id: 'hybrid', label: 'Karma', icon: Columns2 },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => {
                      const active = (selectedNote.editorMode || 'text') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateSelectedNote({ editorMode: id })}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0D84FF] text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {(selectedNote.editorMode || 'text') === 'handwriting'
                      ? 'Kalem/parmakla yaz; çizgi ve yazım otomatik düzeltilir'
                      : (selectedNote.editorMode || 'text') === 'hybrid'
                      ? 'Üstte el yazısı al, altta düzeltilmiş metni düzenle'
                      : 'Metni yaz veya üstten El Yazısı moduna geç'}
                  </span>
                </div>

                {/* Handwriting Studio (shown in handwriting & hybrid modes) */}
                {((selectedNote.editorMode || 'text') === 'handwriting' ||
                  (selectedNote.editorMode || 'text') === 'hybrid') && (
                  <HandwritingCanvas
                    ref={canvasRef}
                    noteId={selectedNote.id}
                    strokes={selectedNote.handwritingStrokes || []}
                    textElements={selectedNote.handwritingTexts || []}
                    paperStyle={selectedNote.handwritingPaper || 'lined'}
                    matchedFontId={selectedNote.matchedFontId}
                    matchedFontReason={selectedNote.matchedFontReason}
                    liveMode={liveHandwritingMode}
                    onToggleLiveMode={setLiveHandwritingMode}
                    onChangeState={(nextStrokes, nextTexts) =>
                      updateSelectedNote({
                        handwritingStrokes: nextStrokes,
                        handwritingTexts: nextTexts,
                      })
                    }
                    onChangePaperStyle={(next) => updateSelectedNote({ handwritingPaper: next })}
                    onSelectFontId={(fontId) =>
                      updateSelectedNote({
                        matchedFontId: fontId,
                        matchedFontReason: 'Sen seçtin',
                      })
                    }
                    onProcessLiveChunk={handleProcessLiveChunk}
                    onRequestAiCorrection={handleCorrectHandwritingCanvas}
                    onUploadHandwritingPhoto={handleUploadHandwritingPhoto}
                    onSyncTextsToNote={handleSyncTextsToNote}
                    isCorrectingAi={correctingNoteId === selectedNote.id}
                    isProcessingLiveChunk={processingLiveNoteId === selectedNote.id}
                    liveStatusText={liveStatusText}
                    heightClass={
                      (selectedNote.editorMode || 'text') === 'hybrid'
                        ? 'h-[280px] sm:h-[320px]'
                        : 'h-[380px] sm:h-[440px]'
                    }
                  />
                )}

                {/* Handwriting Auto-Correction Result Card */}
                {selectedNote.handwritingCorrection && (
                  <div className="rounded-3xl bg-emerald-50/90 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/70 p-4 sm:p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/70 dark:border-emerald-800/60 pb-2.5">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                        <Wand2 className="w-4 h-4" />
                        <span>Otomatik El Yazısı Düzeltme Sonucu</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateSelectedNote({ handwritingCorrection: undefined })}
                        title="Sonucu Kapat"
                        className="p-1 rounded-full text-emerald-700/70 dark:text-emerald-300/70 hover:text-emerald-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="rounded-2xl soft-glass-sub p-3.5 space-y-1">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Düzeltilmiş Temiz Metin
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white whitespace-pre-wrap leading-relaxed">
                        {selectedNote.handwritingCorrection.correctedText ||
                          'Okunabilir metin bulunamadı.'}
                      </p>
                    </div>

                    {selectedNote.handwritingCorrection.corrections.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Yapılan Düzeltmeler ({selectedNote.handwritingCorrection.corrections.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNote.handwritingCorrection.corrections.map((c, idx) => (
                            <div
                              key={idx}
                              title={c.reason}
                              className="px-2.5 py-1 rounded-full soft-glass-sub text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                            >
                              <span className="line-through text-rose-500">{c.original}</span>
                              <span>→</span>
                              <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                                {c.corrected}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="text-[11px] font-medium text-emerald-800/80 dark:text-emerald-200/80">
                      {selectedNote.handwritingCorrection.readabilityNote}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplyCorrectedText('append')}
                        className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        <span>Nota Ekle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyCorrectedText('replace')}
                        className="px-3.5 py-1.5 rounded-full soft-glass-sub hover:border-emerald-500 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Replace className="w-3.5 h-3.5" />
                        <span>Not Metnini Değiştir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleRunRobiTopicAnalysis(selectedNote.handwritingCorrection?.correctedText)
                        }
                        disabled={analyzingTopicNoteId === selectedNote.id}
                        className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
                      >
                        <RobiMascotIcon className="w-3.5 h-3.5" />
                        <span>Robi ile Konuyu Analiz Et</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Writing Area (shown in text & hybrid modes) */}
                {(selectedNote.editorMode || 'text') !== 'handwriting' && (
                  <textarea
                    value={selectedNote.content}
                    onChange={(e) => updateSelectedNote({ content: e.target.value })}
                    rows={(selectedNote.editorMode || 'text') === 'hybrid' ? 6 : 10}
                    placeholder="Buraya ders notlarını, formülleri, öğrendiğin kuralları veya deneme analizlerini yaz..."
                    className="w-full resize-y rounded-3xl p-4 text-sm font-medium text-slate-900 dark:text-white soft-glass-sub leading-7 focus:border-[#0D84FF] focus:outline-none"
                  />
                )}

                {/* AI Summary Error */}
                {summarizeError && (
                  <div className="p-4 rounded-3xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{summarizeError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSummarizeError(null)}
                      className="p-1.5 rounded-full hover:bg-rose-100 dark:hover:bg-[#4A1C2E] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Robi AI Topic Analysis Card */}
                {selectedNote.topicAnalysis && (
                  <NoteTopicAnalysisCard
                    noteId={selectedNote.id}
                    analysis={selectedNote.topicAnalysis}
                    onClose={() => updateSelectedNote({ topicAnalysis: undefined })}
                    onAddStudyPlanToChecklist={handleAddStudyPlanToChecklist}
                  />
                )}

                {/* AI Summary & Key Concepts Card */}
                {selectedNote.aiSummary && (
                  <div className="rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 dark:border-[#2D4060] pb-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                        <Sparkles className="w-4 h-4" />
                        <span>AI Ders Notu Özeti & Önemli Kavramlar</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedNote.aiSummary.keyConcepts.length > 0 && (
                          <button
                            type="button"
                            onClick={handleAddConceptsToChecklist}
                            className="px-3.5 py-1 rounded-full soft-glass-sub text-[11px] font-bold text-[#0D84FF] dark:text-sky-300 cursor-pointer transition-colors"
                          >
                            + Kavramları Görevlere Ekle
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateSelectedNote({ aiSummary: undefined })}
                          title="Özeti Kapat"
                          className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Automatic Summary */}
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Otomatik Özet
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                        {selectedNote.aiSummary.summary}
                      </p>
                    </div>

                    {/* Key Concepts */}
                    {selectedNote.aiSummary.keyConcepts.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#0D84FF]" />
                          <span>Önemli Kavramlar ({selectedNote.aiSummary.keyConcepts.length})</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {selectedNote.aiSummary.keyConcepts.map((concept, idx) => (
                            <div
                              key={`${concept.term}-${idx}`}
                              className="p-3.5 rounded-2xl soft-glass-sub space-y-1"
                            >
                              <div className="text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                                {concept.term}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-snug">
                                {concept.explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Study Tips */}
                    {selectedNote.aiSummary.studyTips && selectedNote.aiSummary.studyTips.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-sky-200 dark:border-[#2D4060]">
                        <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-300 uppercase tracking-wider">
                          Hızlı Tekrar İpuçları
                        </h4>
                        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-200 font-medium list-disc list-inside">
                          {selectedNote.aiSummary.studyTips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Embedded Checklist */}
                <div className="pt-4 border-t border-slate-200 dark:border-[#26354E] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                      <CheckSquare className="w-4 h-4 text-[#0D84FF]" />
                      <span>Çalışma & Görev Maddeleri</span>
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {selectedNote.checklist.filter((c) => c.done).length}/{selectedNote.checklist.length}
                    </span>
                  </div>

                  {selectedNote.checklist.length > 0 && (
                    <div className="space-y-1.5">
                      {selectedNote.checklist.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl soft-glass-sub"
                        >
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(item.id)}
                            className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                          >
                            {item.done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span
                              className={`text-xs truncate font-bold ${
                                item.done
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-800 dark:text-white'
                              }`}
                            >
                              {item.text}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeChecklistItem(item.id)}
                            aria-label="Maddeyi sil"
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleAddChecklistItem} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCheckText}
                      onChange={(e) => setNewCheckText(e.target.value)}
                      placeholder="Yeni görev veya tekrar maddesi ekle..."
                      className="flex-1 px-4 py-2.5 text-xs font-medium soft-glass-sub rounded-full text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newCheckText.trim()}
                      className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ekle</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            <div className="soft-glass-card rounded-[30px] border-dashed p-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] flex items-center justify-center mx-auto">
                <NotebookPen className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Robi Notes Hazır!
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                  İlk ders notunu veya yanlış soru analizini oluşturarak düzenli çalışmaya başla. Notların cihazında otomatik olarak saklanır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => createNote()}
                className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-md text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>İlk Notumu Oluştur</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
