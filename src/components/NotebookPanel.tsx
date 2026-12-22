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
} from 'lucide-react';
import { User } from '../types';
import { summarizeNoteWithGemini } from '../services/geminiClient';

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
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const noteFileInputRef = useRef<HTMLInputElement | null>(null);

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
            <span>Kişisel Çalışma & Hata Analiz Defteri</span>
          </div>
          <h1 className="hyper-title text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Not Defterim
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            Ders özetlerini, formülleri ve yanlış soru analizlerini derslere göre düzenli tut.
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
                      {note.content.trim() || 'Boş sayfa — not yazmak için tıkla.'}
                    </p>

                    {note.checklist.length > 0 && (
                      <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        ✓ {doneCount}/{note.checklist.length} madde tamamlandı
                      </div>
                    )}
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
                    onClick={handleSummarizeNote}
                    disabled={summarizingNoteId === selectedNote.id}
                    title="Ders notunu AI ile özetle ve önemli kavramları listele"
                    className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 transition-colors"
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

                {/* Writing Area */}
                <textarea
                  value={selectedNote.content}
                  onChange={(e) => updateSelectedNote({ content: e.target.value })}
                  rows={10}
                  placeholder="Buraya ders notlarını, formülleri, öğrendiğin kuralları veya deneme analizlerini yaz..."
                  className="w-full resize-y rounded-3xl p-4 text-sm font-medium text-slate-900 dark:text-white soft-glass-sub leading-7 focus:border-[#0D84FF] focus:outline-none"
                />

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
                  Not Defterin Hazır!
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
