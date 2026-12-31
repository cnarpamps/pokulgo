import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpenCheck,
  ClipboardList,
  NotebookPen,
  Upload,
  FileText,
  Download,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
  Calendar,
  UserPlus,
  Paperclip,
  Check,
  GraduationCap,
  Cloud,
} from 'lucide-react';
import { TeacherResourceItem, TeacherResourceType, User } from '../types';
import { HyperIconTile } from './HyperWidgets';
import {
  deleteTeacherResourceFromFirestore,
  loadCachedTeacherResources,
  publishTeacherResourceToFirestore,
  saveCachedTeacherResources,
  subscribeTeacherResourcesFromFirestore,
  toggleTeacherResourceCompleteInFirestore,
} from '../services/firestoreTeacher';

interface TeacherResourcesPanelProps {
  user: User | null;
  onOpenAuth: () => void;
  onOpenTeacherAuth: () => void;
  onStreakTouch?: () => void;
}

const SUBJECT_OPTIONS = [
  'Matematik',
  'Fen Bilimleri',
  'Türkçe',
  'Sosyal Bilgiler',
  'T.C. İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü ve A.B.',
  'Rehberlik',
  'Genel',
];

const GRADE_OPTIONS = [
  'Tüm Sınıflar',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf (LGS)',
];

const SECTION_OPTIONS = [
  'Tüm Şubeler',
  'A Şubesi',
  'B Şubesi',
  'C Şubesi',
  'D Şubesi',
  'E Şubesi',
  'F Şubesi',
  'G Şubesi',
  'H Şubesi',
];

export const TeacherResourcesPanel: React.FC<TeacherResourcesPanelProps> = ({
  user,
  onOpenAuth,
  onOpenTeacherAuth,
  onStreakTouch,
}) => {
  const [resources, setResources] = useState<TeacherResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterType, setFilterType] = useState<'all' | TeacherResourceType>('all');
  const [filterGrade, setFilterGrade] = useState<string>(() =>
    user?.grade && GRADE_OPTIONS.includes(user.grade) && user.role === 'student' ? user.grade : 'Tümü'
  );
  const [filterSection, setFilterSection] = useState<string>(() =>
    user?.section && SECTION_OPTIONS.includes(user.section) && user.role === 'student' ? user.section : 'Tümü'
  );
  const [filterSubject, setFilterSubject] = useState<string>('Tümü');
  const [onlyMine, setOnlyMine] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cloudSynced, setCloudSynced] = useState(false);

  // Teacher composer state
  const [composerType, setComposerType] = useState<TeacherResourceType>('homework');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(() => user?.branch || 'Matematik');
  const [grade, setGrade] = useState(() =>
    user?.grade && GRADE_OPTIONS.includes(user.grade) ? user.grade : 'Tüm Sınıflar'
  );
  const [section, setSection] = useState(() =>
    user?.section && SECTION_OPTIONS.includes(user.section) ? user.section : 'Tüm Şubeler'
  );
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewItem, setPreviewItem] = useState<TeacherResourceItem | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const canPublish = user?.role === 'teacher' || user?.role === 'admin';

  useEffect(() => {
    if (user?.branch && SUBJECT_OPTIONS.includes(user.branch)) {
      setSubject(user.branch);
    }
  }, [user?.branch]);

  useEffect(() => {
    setLoading(true);
    const cached = loadCachedTeacherResources();
    if (cached.length > 0) {
      setResources(cached);
    }
    const unsubscribe = subscribeTeacherResourcesFromFirestore(
      user?.firebaseUid || user?.id,
      (items) => {
        setResources(items);
        setCloudSynced(true);
        setLoading(false);
      },
      () => {
        setCloudSynced(false);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [user?.id, user?.firebaseUid]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canPublish) {
      setFeedback({ type: 'error', text: 'Paylaşım yapmak için Öğretmen hesabıyla giriş yapmalısınız.' });
      return;
    }

    if (composerType === 'file' && !attachmentFile) {
      setFeedback({ type: 'error', text: 'Lütfen yüklemek için bir dosya seçiniz.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      let attachmentUrl: string | undefined;
      if (attachmentFile && attachmentFile.size <= 550 * 1024) {
        attachmentUrl = await new Promise<string | undefined>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
          reader.onerror = () => resolve(undefined);
          reader.readAsDataURL(attachmentFile);
        });
      }

      const rawItem: TeacherResourceItem = {
        id: `tres_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: composerType,
        title: title.trim() || attachmentFile?.name || 'Öğretmen Paylaşımı',
        subject,
        grade,
        section,
        school: user.school,
        dueDate: composerType === 'homework' ? dueDate || undefined : undefined,
        description: description.trim(),
        content: composerType === 'note' ? content.trim() : undefined,
        attachmentName: attachmentFile?.name,
        attachmentMimeType: attachmentFile?.type,
        attachmentSize: attachmentFile?.size,
        attachmentUrl,
        authorId: user.firebaseUid || user.id,
        authorName: user.name,
        authorBranch: user.branch,
        createdAt: new Date().toISOString(),
        completedCount: 0,
        completedByMe: false,
      };

      const published = await publishTeacherResourceToFirestore(rawItem);

      setResources((prev) => {
        const next = [published, ...prev.filter((r) => r.id !== published.id)];
        saveCachedTeacherResources(next);
        return next;
      });
      setFeedback({
        type: 'success',
        text: attachmentFile && !attachmentUrl
          ? 'Paylaşım buluta yayınlandı (550 KB üzeri ekler için yalnızca dosya bilgisi paylaşıldı).'
          : 'Paylaşım buluta başarıyla yayınlandı! Öğrenciler anında görebilir.',
      });
      setTitle('');
      setDescription('');
      setContent('');
      setDueDate('');
      setAttachmentFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Bir hata oluştu.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTeacherResourceFromFirestore(id);
      setResources((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveCachedTeacherResources(next);
        return next;
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Silme işlemi başarısız oldu.' });
    }
  };

  const handleToggleComplete = async (item: TeacherResourceItem) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setTogglingId(item.id);
    try {
      const uid = user.firebaseUid || user.id;
      const result = await toggleTeacherResourceCompleteInFirestore(item.id, uid);
      setResources((prev) => {
        const next = prev.map((r) => {
          if (r.id !== item.id) return r;
          const prevList = Array.isArray(r.completedBy) ? r.completedBy : [];
          const nextList = result.completedByMe
            ? Array.from(new Set([...prevList, uid]))
            : prevList.filter((x) => x !== uid);
          return {
            ...r,
            completedBy: nextList,
            completedByMe: result.completedByMe,
            completedCount: result.completedCount,
          };
        });
        saveCachedTeacherResources(next);
        return next;
      });
      onStreakTouch?.();
    } catch {
      // Fallback local toggle if offline
      setResources((prev) => {
        const next = prev.map((r) => {
          if (r.id !== item.id) return r;
          const nextDone = !r.completedByMe;
          return {
            ...r,
            completedByMe: nextDone,
            completedCount: Math.max(0, (r.completedCount || 0) + (nextDone ? 1 : -1)),
          };
        });
        saveCachedTeacherResources(next);
        return next;
      });
    } finally {
      setTogglingId(null);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getTypeMeta = (type: TeacherResourceType) => {
    if (type === 'homework') {
      return {
        label: 'Ödev',
        badgeClass: 'bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-700',
        iconBg: 'bg-orange-500 text-white shadow-sm',
        icon: <ClipboardList className="w-5 h-5" />,
      };
    }
    if (type === 'note') {
      return {
        label: 'Ders Notu',
        badgeClass: 'bg-indigo-100 dark:bg-[#1E1F3A] text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-700',
        iconBg: 'bg-[#0B57D0] text-white shadow-sm',
        icon: <NotebookPen className="w-5 h-5" />,
      };
    }
    return {
      label: 'Dosya',
      badgeClass: 'bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 border-sky-200 dark:border-[#2D4060]',
      iconBg: 'bg-[#0D84FF] text-white shadow-sm',
      icon: <FileText className="w-5 h-5" />,
    };
  };

  const filteredResources = resources.filter((item) => {
    const matchType = filterType === 'all' || item.type === filterType;
    const matchGrade =
      filterGrade === 'Tümü' || item.grade === filterGrade || item.grade === 'Tüm Sınıflar';
    const itemSection = item.section || 'Tüm Şubeler';
    const matchSection =
      filterSection === 'Tümü' || itemSection === filterSection || itemSection === 'Tüm Şubeler';
    const matchSubject = filterSubject === 'Tümü' || item.subject === filterSubject;
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const matchSearch =
      !q ||
      item.title.toLocaleLowerCase('tr-TR').includes(q) ||
      item.description.toLocaleLowerCase('tr-TR').includes(q) ||
      (item.content || '').toLocaleLowerCase('tr-TR').includes(q) ||
      item.authorName.toLocaleLowerCase('tr-TR').includes(q) ||
      item.subject.toLocaleLowerCase('tr-TR').includes(q) ||
      itemSection.toLocaleLowerCase('tr-TR').includes(q) ||
      (item.school || '').toLocaleLowerCase('tr-TR').includes(q);
    const matchMine =
      !onlyMine ||
      (user && (item.authorId === user.id || item.authorId === user.firebaseUid));
    return matchType && matchGrade && matchSection && matchSubject && matchSearch && Boolean(matchMine);
  });

  const homeworkCount = resources.filter((r) => r.type === 'homework').length;
  const noteCount = resources.filter((r) => r.type === 'note').length;
  const fileCount = resources.filter((r) => r.type === 'file').length;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-7">
      {/* Top Soft Glass Banner */}
      <div className="soft-glass-card rounded-[30px] p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
          <HyperIconTile shape="squircle" bgClass="bg-[#0D84FF] text-white shadow-sm" sizeClass="w-12 h-12 sm:w-16 sm:h-16 shrink-0">
            <BookOpenCheck className="w-6 h-6 sm:w-8 sm:h-8" />
          </HyperIconTile>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 border border-sky-200 dark:border-[#2D4060] text-xs font-bold">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>
                  {canPublish
                    ? user?.role === 'admin'
                      ? 'Ultra & Öğretmen Paylaşım Merkezi'
                      : `Öğretmen Hesabı · ${user?.branch || 'Genel'}`
                    : 'Öğretmen Paylaşımları · Ödev, Not & Dosyalar'}
                </span>
              </div>
              {cloudSynced && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-[#133227] text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <Cloud className="w-3 h-3" />
                  <span>Bulut Aktif</span>
                </span>
              )}
            </div>
            <h1 className="hyper-title text-2xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white">
              Öğretmen Merkezi: Ödev, Ders Notu &amp; Dosya
            </h1>
            <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] max-w-2xl font-medium leading-relaxed">
              Öğretmenler sınıf bazlı ödev, ders notu ve çalışma dosyalarını bulut üzerinden anlık paylaşabilir; öğrenciler ise cihaz fark etmeksizin inceleyip tamamlandı olarak işaretleyebilir.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="px-3.5 py-2 rounded-3xl bg-orange-100 dark:bg-[#2E1E12] border border-orange-200 dark:border-orange-700 text-center">
              <div className="text-base font-bold text-orange-600 dark:text-orange-300 tabular-nums">{homeworkCount}</div>
              <div className="text-[10px] font-bold text-[#445369] dark:text-[#B4C8E6]">Ödev</div>
            </div>
            <div className="px-3.5 py-2 rounded-3xl bg-indigo-100 dark:bg-[#1E1F3A] border border-indigo-200 dark:border-indigo-700 text-center">
              <div className="text-base font-bold text-indigo-600 dark:text-indigo-300 tabular-nums">{noteCount}</div>
              <div className="text-[10px] font-bold text-[#445369] dark:text-[#B4C8E6]">Not</div>
            </div>
            <div className="px-3.5 py-2 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-center">
              <div className="text-base font-bold text-[#0D84FF] dark:text-sky-300 tabular-nums">{fileCount}</div>
              <div className="text-[10px] font-bold text-[#445369] dark:text-[#B4C8E6]">Dosya</div>
            </div>
          </div>

          {!canPublish && (
            <button
              type="button"
              onClick={onOpenTeacherAuth}
              className="px-5 py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Öğretmen Kaydı Ol</span>
            </button>
          )}
        </div>
      </div>

      {/* TEACHER COMPOSER (Only for role === 'teacher' | 'admin') */}
      {canPublish && (
        <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C4D1E6] dark:border-[#26354E] pb-4">
            <div className="flex items-center gap-3">
              <HyperIconTile shape="squircle" bgClass="bg-[#0D84FF] text-white shadow-sm" sizeClass="w-10 h-10 sm:w-11 sm:h-11">
                <Upload className="w-5 h-5" />
              </HyperIconTile>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
                  Yeni Paylaşım Oluştur (Öğretmen Paneli)
                </h2>
                <p className="text-xs text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
                  Öğrencilerinize ödev verin, ders notu yazın veya PDF/görsel çalışma föyü yükleyin.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap soft-glass-sub rounded-full p-1 gap-1 self-start sm:self-auto max-w-full">
              {[
                { id: 'homework' as TeacherResourceType, label: 'Ödev Paylaş', icon: ClipboardList },
                { id: 'note' as TeacherResourceType, label: 'Ders Notu Ekle', icon: NotebookPen },
                { id: 'file' as TeacherResourceType, label: 'Dosya Yükle', icon: FileText },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = composerType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setComposerType(tab.id);
                      setFeedback(null);
                    }}
                    className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-3xl border text-xs font-bold flex items-center gap-2.5 ${
                feedback.type === 'success'
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div className={composerType === 'homework' ? 'sm:col-span-2 lg:col-span-1' : 'sm:col-span-2'}>
                <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                  Başlık {composerType !== 'file' ? '*' : '(Opsiyonel)'}
                </label>
                <input
                  type="text"
                  required={composerType !== 'file'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    composerType === 'homework'
                      ? 'Örn: Tam Sayılar Hafta Sonu Ödevi'
                      : composerType === 'note'
                      ? 'Örn: Hücre ve Organeller Özeti'
                      : 'Örn: 7. Sınıf Deneme Föyü'
                  }
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                  Ders / Branş
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                >
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                  Hedef Sınıf
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                  Hedef Şube
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  aria-label="Hedef şube seçimi"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                >
                  {SECTION_OPTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              {composerType === 'homework' && (
                <div>
                  <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                    Son Teslim Tarihi
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                {composerType === 'homework'
                  ? 'Ödev Açıklaması / Sayfa & Kazanım Talimatı'
                  : 'Kısa Açıklama'}
              </label>
              <textarea
                rows={composerType === 'homework' ? 3 : 2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  composerType === 'homework'
                    ? 'Örn: Ders kitabından sayfa 42-45 arasındaki alıştırmaları çözüp ekteki çalışma kağıdını tamamlayın.'
                    : 'Örn: Yazılı öncesi önemli formüller ve konu özeti.'
                }
                className="w-full px-4 py-3 text-xs sm:text-sm font-medium soft-glass-sub rounded-3xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
              />
            </div>

            {composerType === 'note' && (
              <div>
                <label className="block text-xs font-bold text-[#0D1B2A] dark:text-white mb-1.5">
                  Ders Notu İçeriği
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Öğrencilerin doğrudan okuyabileceği konu özetini, formülleri ve örnek soruları buraya yazabilirsiniz..."
                  className="w-full px-4 py-3 text-xs sm:text-sm font-medium soft-glass-sub rounded-3xl text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
                />
              </div>
            )}

            <div className="p-4 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-dashed border-[#0D84FF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Paperclip className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0D1B2A] dark:text-white truncate">
                    {attachmentFile
                      ? `${attachmentFile.name} (${formatSize(attachmentFile.size)})`
                      : composerType === 'file'
                      ? 'Dosya Seçin (Zorunlu · Maks. 20 MB)'
                      : 'Ek Dosya Yükle (Opsiyonel · PDF, Görsel, DOCX, XLSX)'}
                  </div>
                  <div className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    PDF çalışma kağıdı, slayt, fotoğraf veya metin dosyası ekleyebilirsiniz.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                  onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                  className="text-xs text-[#5A6D88] file:mr-2 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#0D84FF] file:text-white hover:file:bg-[#006EE6] cursor-pointer max-w-[230px]"
                />
                {attachmentFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-2 rounded-full bg-rose-100 dark:bg-[#3A1624] text-rose-600 dark:text-rose-300 cursor-pointer"
                    title="Seçili dosyayı kaldır"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:bg-slate-400 dark:disabled:bg-slate-700 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Paylaşılıyor...'
                    : composerType === 'homework'
                    ? 'Ödevi Yayınla'
                    : composerType === 'note'
                    ? 'Ders Notunu Paylaş'
                    : 'Dosyayı Yükle & Yayınla'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESOURCES FEED & FILTERS */}
      <div className="soft-glass-card rounded-[30px] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C4D1E6] dark:border-[#26354E] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0D1B2A] dark:text-white">
              Öğretmen Paylaşımları ({filteredResources.length})
            </h2>
            <p className="text-xs text-[#5A6D88] dark:text-[#9FB0CC] font-medium mt-0.5">
              Derslere ve sınıflara göre öğretmenlerin paylaştığı tüm ödev, ders notu ve dosyalar.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ödev, ders, öğretmen ara..."
              className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm font-medium soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:border-[#0D84FF] focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 soft-glass-sub rounded-full overflow-x-auto">
            {[
              { id: 'all' as const, label: 'Tümü' },
              { id: 'homework' as const, label: 'Ödevler' },
              { id: 'note' as const, label: 'Ders Notları' },
              { id: 'file' as const, label: 'Dosyalar' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  filterType === f.id
                    ? 'bg-[#0D84FF] text-white shadow-sm'
                    : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              aria-label="Sınıf filtresi"
              className="px-4 py-2 text-xs font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            >
              <option value="Tümü">Sınıf: Tümü</option>
              {GRADE_OPTIONS.filter((g) => g !== 'Tüm Sınıflar').map((g) => (
                <option key={g} value={g}>
                  Sınıf: {g}
                </option>
              ))}
            </select>

            <select
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
              aria-label="Şube filtresi"
              className="px-4 py-2 text-xs font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            >
              <option value="Tümü">Şube: Tümü</option>
              {SECTION_OPTIONS.filter((s) => s !== 'Tüm Şubeler').map((sec) => (
                <option key={sec} value={sec}>
                  Şube: {sec}
                </option>
              ))}
            </select>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              aria-label="Ders filtresi"
              className="px-4 py-2 text-xs font-bold soft-glass-sub rounded-full text-[#0D1B2A] dark:text-white focus:border-[#0D84FF] focus:outline-none"
            >
              <option value="Tümü">Ders: Tümü</option>
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {canPublish && (
              <button
                type="button"
                onClick={() => setOnlyMine((prev) => !prev)}
                className={`px-4 py-2 text-xs font-bold rounded-full cursor-pointer transition-colors ${
                  onlyMine
                    ? 'bg-[#0B57D0] text-white shadow-sm'
                    : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA]'
                }`}
              >
                Benim Paylaşımlarım
              </button>
            )}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="py-12 text-center text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
            Paylaşımlar yükleniyor...
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="py-12 text-center space-y-2.5 rounded-3xl soft-glass-sub">
            <BookOpenCheck className="w-9 h-9 text-[#0D84FF] mx-auto" />
            <p className="text-sm font-bold text-[#0D1B2A] dark:text-white">
              Bu kriterlere uygun öğretmen paylaşımı henüz yok.
            </p>
            <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              {canPublish
                ? 'Yukarıdaki formdan ilk ödevi, ders notunu veya çalışma dosyasını paylaşabilirsiniz.'
                : 'Öğretmenler ödev, ders notu veya dosya yüklediğinde burada listelenecektir.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResources.map((item) => {
              const meta = getTypeMeta(item.type);
              const canDelete =
                user?.role === 'admin' ||
                Boolean(
                  user &&
                    (user.id === item.authorId || user.firebaseUid === item.authorId)
                );
              const hasInlinePreview =
                Boolean(item.content) ||
                Boolean(
                  item.attachmentMimeType &&
                    (item.attachmentMimeType.startsWith('image/') ||
                      item.attachmentMimeType.includes('pdf'))
                );

              return (
                <div
                  key={item.id}
                  className="rounded-[28px] soft-glass-sub p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconBg}`}>
                          {meta.icon}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                            <span className="px-3 py-0.5 rounded-full soft-glass-sub text-[10px] font-bold text-[#0D1B2A] dark:text-white">
                              {item.subject}
                            </span>
                            <span className="px-3 py-0.5 rounded-full soft-glass-sub text-[10px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                              {item.grade} · {item.section || 'Tüm Şubeler'}
                            </span>
                            {item.school && (
                              <span className="px-3 py-0.5 rounded-full soft-glass-sub text-[10px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                                {item.school}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-[#0D1B2A] dark:text-white leading-snug">
                            {item.title}
                          </h3>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Paylaşımı Sil"
                          className="p-2 rounded-full soft-glass-sub hover:bg-rose-100 dark:hover:bg-[#3A1624] text-[#5A6D88] hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.content && (
                      <div className="p-3.5 rounded-2xl soft-glass-sub text-xs text-[#283B54] dark:text-[#E2EBFA] font-medium whitespace-pre-line line-clamp-4">
                        {item.content}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                      <span className="font-bold text-[#0D1B2A] dark:text-white">
                        {item.authorName}
                        {item.authorBranch ? ` (${item.authorBranch})` : ''}
                      </span>
                      {item.dueDate && (
                        <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 font-bold tabular-nums">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Son Teslim: {new Date(item.dueDate).toLocaleDateString('tr-TR')}</span>
                        </span>
                      )}
                      <span className="tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                      {item.completedCount > 0 && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {item.completedCount} öğrenci tamamladı
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#C4D1E6] dark:border-[#26354E] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {hasInlinePreview && (
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="px-4 py-2 rounded-full soft-glass-sub hover:bg-sky-100 dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0D84FF]" />
                          <span>{item.content ? 'Notu Oku' : 'Önizle'}</span>
                        </button>
                      )}

                      {item.attachmentUrl && (
                        <a
                          href={item.attachmentUrl}
                          className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>
                            {item.attachmentName
                              ? `${item.attachmentName.slice(0, 18)}${item.attachmentName.length > 18 ? '...' : ''}`
                              : 'Dosyayı İndir'}
                          </span>
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => handleToggleComplete(item)}
                      className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 ${
                        item.completedByMe
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'soft-glass-sub hover:bg-emerald-100 dark:hover:bg-[#133227] text-[#16263D] dark:text-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{item.completedByMe ? 'Tamamlandı' : 'Tamamladım'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview / Read Full Note Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950">
          <div className="w-full max-w-3xl bg-white dark:bg-[#151F32] rounded-[32px] border border-[#C4D1E6] dark:border-[#26354E] shadow-none overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 border-b border-[#C4D1E6] dark:border-[#26354E] bg-sky-50 dark:bg-[#1D2A42] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
                  {previewItem.subject} · {previewItem.grade} · {previewItem.section || 'Tüm Şubeler'} · {previewItem.authorName}
                </div>
                <h3 className="text-base font-bold text-[#0D1B2A] dark:text-white truncate">
                  {previewItem.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewItem.attachmentUrl && (
                  <a
                    href={previewItem.attachmentUrl}
                    className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-sm text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>İndir</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-2 rounded-full soft-glass-sub text-[#5A6D88] dark:text-[#B4C8E6] hover:border-rose-500 hover:text-rose-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 space-y-4">
              {previewItem.description && (
                <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed">
                  {previewItem.description}
                </p>
              )}

              {previewItem.content && (
                <div className="p-5 rounded-3xl soft-glass-sub text-xs sm:text-sm text-[#0D1B2A] dark:text-white whitespace-pre-wrap leading-relaxed font-medium">
                  {previewItem.content}
                </div>
              )}

              {previewItem.attachmentUrl && previewItem.attachmentMimeType?.startsWith('image/') && (
                <img
                  src={`${previewItem.attachmentUrl}?inline=1`}
                  alt={previewItem.title}
                  className="max-w-full max-h-[60vh] mx-auto rounded-3xl border border-[#C4D1E6] dark:border-[#2E4163]"
                />
              )}

              {previewItem.attachmentUrl && previewItem.attachmentMimeType?.includes('pdf') && (
                <iframe
                  src={`${previewItem.attachmentUrl}?inline=1`}
                  title={previewItem.title}
                  className="w-full h-[60vh] rounded-3xl border border-[#C4D1E6] dark:border-[#2E4163] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
