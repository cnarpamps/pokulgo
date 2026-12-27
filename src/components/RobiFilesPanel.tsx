import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FolderOpen,
  Upload,
  FileText,
  Image as ImageIcon,
  Download,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
  Calendar,
  File as FileIcon,
  BookOpen,
  Printer,
  CheckSquare,
  Plus,
} from 'lucide-react';
import { AdminFileItem, User } from '../types';
import { AppTab } from './HomePage';
import { RobiMascotIcon } from './RobiMascotIcon';
import {
  exportOkulGo2027CalendarToPDF,
  exportTemplateToPDF,
  exportDenemeOpticalForm20ToPDF,
  exportOpticalFormToPDF,
} from '../utils/pdfExport';

interface StoredRobiFileItem extends AdminFileItem {
  dataUrl?: string;
}

const ROBI_FILES_STORAGE_KEY = 'okulgo_admin_files_v1';

const CATEGORIES = [
  'Tümü',
  'Ders Programı',
  'Çalışma Föyü / Not',
  'Ödev',
  'Ders Notu',
  'Deneme Sınavı',
  'MEB Müfredat',
];

const GRADES = [
  'Tümü',
  'Tüm Sınıflar',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf (LGS)',
];

function readStoredFiles(): StoredRobiFileItem[] {
  try {
    const raw = localStorage.getItem(ROBI_FILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredFiles(items: StoredRobiFileItem[]): void {
  try {
    localStorage.setItem(ROBI_FILES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function readFileDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface RobiFilesPanelProps {
  user: User | null;
  onUseInGenerator: (file: AdminFileItem) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
}

export const RobiFilesPanel: React.FC<RobiFilesPanelProps> = ({
  user,
  onUseInGenerator,
  onNavigate,
  onOpenAuth,
}) => {
  const [files, setFiles] = useState<StoredRobiFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [filterCategory, setFilterCategory] = useState('Tümü');
  const [filterGrade, setFilterGrade] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const [showUploadDrawer, setShowUploadDrawer] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Çalışma Föyü / Not');
  const [grade, setGrade] = useState(() => user?.grade || '8. Sınıf (LGS)');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [downloadingTemplateId, setDownloadingTemplateId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<StoredRobiFileItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setFiles(readStoredFiles());
    setLoadingFiles(false);

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === ROBI_FILES_STORAGE_KEY) {
        setFiles(readStoredFiles());
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    if (user?.grade) {
      setGrade(user.grade);
    }
  }, [user?.grade]);

  const handleSelectFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const list = Array.from(incoming).filter((f) => f.size <= 20 * 1024 * 1024);
    if (list.length < incoming.length) {
      setUploadFeedback({
        type: 'error',
        text: '20 MB üzerindeki dosyalar atlandı.',
      });
    } else {
      setUploadFeedback(null);
    }
    setSelectedFiles(list);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (selectedFiles.length === 0) {
      setUploadFeedback({
        type: 'error',
        text: 'Lütfen önce bir dosya seçin.',
      });
      return;
    }

    setUploading(true);
    setUploadFeedback(null);
    try {
      const newItems: StoredRobiFileItem[] = [];
      for (const f of selectedFiles) {
        const isSmall = f.size <= 1.2 * 1024 * 1024;
        const dataUrl = isSmall ? await readFileDataUrl(f) : undefined;
        let textPreview: string | undefined;
        if (
          (f.type.startsWith('text/') || f.name.endsWith('.txt') || f.name.endsWith('.md')) &&
          f.size <= 300000
        ) {
          textPreview = (await f.text()).slice(0, 8000);
        }
        newItems.push({
          id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: title.trim() || f.name,
          description: description.trim() || `${grade} · ${category}`,
          category,
          grade,
          originalName: f.name,
          storedName: f.name,
          mimeType: f.type || 'application/octet-stream',
          size: f.size,
          uploadedBy: user.name || 'Öğrenci',
          uploadedByEmail: user.email || '',
          uploadedByUserId: user.id,
          uploadedByRole: user.role || 'student',
          downloadCount: 0,
          textPreview,
          createdAt: new Date().toISOString(),
          dataUrl,
        });
      }

      const nextFiles = [...newItems, ...readStoredFiles()];
      writeStoredFiles(nextFiles);
      setFiles(nextFiles);
      setUploadFeedback({
        type: 'success',
        text: `${newItems.length} dosya Robi Files arşivine kaydedildi.`,
      });
      setSelectedFiles([]);
      setTitle('');
      setDescription('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Yükleme sırasında bir hata oluştu.';
      setUploadFeedback({ type: 'error', text: message });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = (id: string) => {
    const nextFiles = files.filter((f) => f.id !== id);
    writeStoredFiles(nextFiles);
    setFiles(nextFiles);
    if (previewFile?.id === id) {
      setPreviewFile(null);
    }
  };

  const handleTrackDownload = (id: string) => {
    const nextFiles = files.map((f) =>
      f.id === id ? { ...f, downloadCount: (f.downloadCount || 0) + 1 } : f
    );
    writeStoredFiles(nextFiles);
    setFiles(nextFiles);
  };

  const handleDownloadReadyPdf = async (
    templateId: string,
    exporter: () => Promise<void>
  ) => {
    setDownloadingTemplateId(templateId);
    try {
      await exporter();
    } finally {
      setDownloadingTemplateId(null);
    }
  };

  const getFileIcon = (mimeType: string, originalName: string) => {
    if (mimeType.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5 text-white" />;
    }
    if (mimeType.includes('pdf') || originalName.toLowerCase().endsWith('.pdf')) {
      return <FileText className="w-5 h-5 text-white" />;
    }
    return <FileIcon className="w-5 h-5 text-white" />;
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return files.filter((f) => {
      const matchGrade =
        filterGrade === 'Tümü' || f.grade === filterGrade || f.grade === 'Tüm Sınıflar';
      const matchCategory = filterCategory === 'Tümü' || f.category === filterCategory;
      const matchSearch =
        !q ||
        f.title.toLocaleLowerCase('tr-TR').includes(q) ||
        f.originalName.toLocaleLowerCase('tr-TR').includes(q) ||
        (f.description || '').toLocaleLowerCase('tr-TR').includes(q);
      return matchGrade && matchCategory && matchSearch;
    });
  }, [files, filterGrade, filterCategory, searchQuery]);

  const readyPdfs = [
    {
      id: 'calendar-2027',
      title: 'Robi 2027 Eğitim Takvimi',
      meta: 'PDF · Tatil & Sınav Günleri · Robi Maskotlu',
      icon: Calendar,
      accentClass: 'bg-[#0D84FF] text-white',
      onDownload: () => exportOkulGo2027CalendarToPDF(),
    },
    {
      id: 'blue-template',
      title: 'Mavi Ders Programı Şablonu',
      meta: `PDF · ${user?.grade || '8. Sınıf (LGS)'} · Yazıcı Dostu`,
      icon: Printer,
      accentClass: 'bg-[#2E52CC] text-white',
      onDownload: () => exportTemplateToPDF(user?.grade || '8. Sınıf (LGS)'),
    },
    {
      id: 'optical-20',
      title: '20 Soruluk Deneme Optiği',
      meta: 'PDF · Optik Analiz Uyumlu Cevap Kağıdı',
      icon: CheckSquare,
      accentClass: 'bg-[#0284C7] text-white',
      onDownload: () =>
        exportDenemeOpticalForm20ToPDF({
          studentName: user?.name,
          grade: user?.grade,
        }),
    },
    {
      id: 'optical-15',
      title: 'Konu Testi Optik Formu',
      meta: 'PDF · Çift 15 Soruluk Pratik Optik',
      icon: BookOpen,
      accentClass: 'bg-[#0B4FA8] text-white',
      onDownload: () =>
        exportOpticalFormToPDF({
          studentName: user?.name,
          grade: user?.grade,
        }),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6 text-slate-900 dark:text-slate-100">
      {/* Header Section */}
      <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-16 h-16 m3-poly-12 bg-sky-100 dark:bg-[#172844] flex items-center justify-center shrink-0">
            <RobiMascotIcon useUserAvatar={false} className="w-10 h-11" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Dosya &amp; Kaynak Merkezi</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{files.length} Kayıtlı Dosya</span>
              <span aria-hidden="true">·</span>
              <span>4 Hazır PDF</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Robi Files
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 max-w-2xl">
              Ders föylerin, Robi 2027 Takvimi, optik formlar ve çalışma dosyaların tek arşivde. İndir, önizle veya doğrudan AI programına aktar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('resourceLesson')}
            className="px-4 py-2.5 rounded-full soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Kaynaktan Ders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                onOpenAuth();
                return;
              }
              setShowUploadDrawer((prev) => !prev);
            }}
            className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {showUploadDrawer ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showUploadDrawer ? 'Yüklemeyi Kapat' : 'Dosya Yükle'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Upload Panel */}
      {showUploadDrawer && (
        <div className="soft-glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#26354E] pb-3.5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Robi Files’a Dosya Ekle
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                PDF, görsel (PNG/JPG), TXT, Markdown veya ders föylerini yükleyebilirsin (Maks. 20 MB).
              </p>
            </div>
          </div>

          {uploadFeedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
                uploadFeedback.type === 'success'
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
              }`}
            >
              {uploadFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Dosya Başlığı (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: 8. Sınıf Fen Özeti veya Haftalık Program"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white cursor-pointer"
                >
                  {CATEGORIES.filter((c) => c !== 'Tümü').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Sınıf
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white cursor-pointer"
                >
                  {GRADES.filter((g) => g !== 'Tümü').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Kısa Açıklama (Opsiyonel)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Dosya hakkında kısa bir not ekleyebilirsin..."
                className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleSelectFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 rounded-3xl border-2 border-dashed text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#0D84FF] bg-sky-50/70 dark:bg-[#172C4B]'
                  : 'border-slate-300 dark:border-[#2E4263] hover:border-[#0D84FF] soft-glass-sub'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleSelectFiles(e.target.files)}
              />
              <Upload className="w-7 h-7 text-[#0D84FF] mx-auto mb-2" />
              {selectedFiles.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {selectedFiles.length} dosya seçildi
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md mx-auto">
                    {selectedFiles.map((f) => `${f.name} (${formatSize(f.size)})`).join(', ')}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    Dosyaları buraya sürükle ya da seçmek için tıkla
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    PDF, PNG, JPG, TXT, MD ve ders materyalleri desteklenir
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowUploadDrawer(false);
                  setSelectedFiles([]);
                }}
                className="px-4 py-2.5 rounded-full soft-glass-sub text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={uploading || selectedFiles.length === 0}
                className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                {uploading ? 'Kaydediliyor...' : 'Arşive Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Featured Ready okulGO PDFs Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
            Robi Hazır PDF &amp; Çalışma Şablonları
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Material 3 Expressive · Yazıcı uyumlu
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {readyPdfs.map((item) => {
            const Icon = item.icon;
            const busy = downloadingTemplateId === item.id;
            return (
              <div
                key={item.id}
                className="soft-glass-card rounded-[24px] p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 m3-poly flex items-center justify-center shrink-0 ${item.accentClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                      {item.meta}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownloadReadyPdf(item.id, item.onDownload)}
                  className="w-full py-2 px-3.5 rounded-full bg-slate-900 dark:bg-white hover:bg-[#0D84FF] dark:hover:bg-[#0D84FF] text-white dark:text-slate-900 dark:hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{busy ? 'Hazırlanıyor...' : 'PDF İndir'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shared & Personal Files Archive */}
      <section className="soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#26354E] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Kayıtlı Dosyalar ({filteredFiles.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Yüklediğin çalışma notları, ders programları, PDF föyleri ve öğretmen paylaşımları burada listelenir.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Dosya veya konu ara..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Category & Grade Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1.5 soft-glass-sub rounded-full overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3.5 py-2 text-xs font-bold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#26354E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            aria-label="Sınıf Filtresi"
            className="px-4 py-2.5 text-xs font-bold soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-slate-900 dark:text-white cursor-pointer"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Sınıf: {g}
              </option>
            ))}
          </select>
        </div>

        {/* File Rows */}
        {loadingFiles ? (
          <div className="py-12 text-center text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Dosyalar yükleniyor...
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3 soft-glass-sub rounded-3xl">
            <div className="w-14 h-14 m3-poly-12 bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 flex items-center justify-center mx-auto">
              <FolderOpen className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {searchQuery || filterCategory !== 'Tümü' || filterGrade !== 'Tümü'
                ? 'Arama veya filtreye uygun dosya bulunamadı.'
                : 'Henüz kayıtlı bir dosya bulunmuyor.'}
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Yukarıdaki Dosya Yükle butonundan kendi çalışma föylerini ve notlarını ekleyebilir veya hazır PDF şablonlarını indirebilirsin.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth();
                    return;
                  }
                  setShowUploadDrawer(true);
                }}
                className="px-5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>İlk Dosyayı Yükle</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-[#26354E] rounded-[24px] overflow-hidden soft-glass-sub">
            {filteredFiles.map((file) => {
              const canPreview =
                file.mimeType.startsWith('image/') ||
                file.mimeType.includes('pdf') ||
                Boolean(file.textPreview);
              const canUseInGenerator =
                Boolean(file.textPreview) || file.mimeType.startsWith('image/');
              const canDelete =
                isAdmin ||
                (user &&
                  ((file.uploadedByUserId && file.uploadedByUserId === user.id) ||
                    (file.uploadedByEmail &&
                      file.uploadedByEmail.toLowerCase() === user.email.toLowerCase())));

              return (
                <div
                  key={file.id}
                  className="p-4 sm:p-5 hover:bg-slate-100/80 dark:hover:bg-[#223149] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-12 h-12 m3-poly bg-[#0D84FF] flex items-center justify-center shrink-0 mt-0.5">
                      {getFileIcon(file.mimeType, file.originalName)}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {file.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
                        {file.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-bold text-[#0D84FF] dark:text-sky-300">
                          {file.grade}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{file.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.uploadedBy}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.originalName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatSize(file.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(file.createdAt).toLocaleDateString('tr-TR')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{file.downloadCount} İndirme</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {canUseInGenerator && (
                      <button
                        type="button"
                        onClick={() => onUseInGenerator(file)}
                        className="px-4 py-2 bg-[#DCE4FF] dark:bg-[#1F2F6B] hover:bg-[#2E52CC] text-[#1D358A] dark:text-[#A6C0FF] hover:text-white border border-[#BDD5F2] dark:border-[#25406B] text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Programda Kullan</span>
                      </button>
                    )}

                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        className="px-4 py-2 soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0D84FF]" />
                        <span>Önizle</span>
                      </button>
                    )}

                    {file.dataUrl ? (
                      <a
                        href={file.dataUrl}
                        download={file.originalName}
                        onClick={() => handleTrackDownload(file.id)}
                        className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>İndir</span>
                      </a>
                    ) : (
                      <span className="px-4 py-2 bg-slate-200 dark:bg-[#1D2A42] text-slate-500 dark:text-slate-400 text-xs font-bold rounded-full flex items-center gap-1.5 whitespace-nowrap">
                        <Download className="w-3.5 h-3.5" />
                        <span>Yerel Kayıt Yok</span>
                      </span>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(file.id)}
                        title="Dosyayı Sil"
                        className="p-2 soft-glass-sub hover:bg-rose-100 dark:hover:bg-[#3A1624] hover:border-rose-400 text-slate-500 hover:text-rose-600 rounded-full transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-white dark:bg-[#151F32] rounded-[32px] border border-slate-200 dark:border-[#26354E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#26354E] bg-slate-100 dark:bg-[#0F172A] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {previewFile.title}
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {previewFile.originalName} · {formatSize(previewFile.size)}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewFile.dataUrl && (
                  <a
                    href={previewFile.dataUrl}
                    download={previewFile.originalName}
                    onClick={() => handleTrackDownload(previewFile.id)}
                    className="px-4 py-2 bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold rounded-full transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>İndir</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="p-2 rounded-full soft-glass-sub text-slate-500 dark:text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 bg-slate-50 dark:bg-[#0B1220]">
              {previewFile.mimeType.startsWith('image/') && previewFile.dataUrl ? (
                <img
                  src={previewFile.dataUrl}
                  alt={previewFile.title}
                  className="max-w-full max-h-[70vh] mx-auto rounded-3xl border border-slate-200 dark:border-[#26354E]"
                />
              ) : previewFile.mimeType.includes('pdf') && previewFile.dataUrl ? (
                <iframe
                  src={previewFile.dataUrl}
                  title={previewFile.title}
                  className="w-full h-[70vh] rounded-3xl border border-slate-200 dark:border-[#26354E] bg-white"
                />
              ) : previewFile.textPreview ? (
                <pre className="p-5 soft-glass-sub rounded-3xl text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-pre-wrap overflow-x-auto">
                  {previewFile.textPreview}
                </pre>
              ) : (
                <div className="text-center py-12 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Bu dosya türü veya boyutu için tarayıcı önizlemesi bulunmuyor.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
