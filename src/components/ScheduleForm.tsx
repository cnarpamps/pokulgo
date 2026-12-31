import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  X,
  ArrowRight,
  ArrowLeft,
  FolderOpen,
  Copy,
  Download,
  FileSpreadsheet,
  Check,
  Paperclip,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  AdminFileItem,
  AISchedule,
  MEB_GRADES_DATA,
  TIMETABLE_TEMPLATE_CSV,
  TIMETABLE_TEMPLATE_TEXT,
  User,
} from '../types';
import { BannerPresetPayload } from './HomeBanners';
import { RobiMascotIcon } from './RobiMascotIcon';
import { exportTemplateToPDF } from '../utils/pdfExport';
import { safeJsonFetch } from '../utils/safeFetch';
import { generateStudyScheduleWithGemini } from '../services/geminiClient';
import { upsertLocalSchedule } from '../utils/localSchedules';

interface ScheduleFormProps {
  user: User | null;
  onOpenAuth: () => void;
  onScheduleGenerated: (schedule: AISchedule, scheduleId: string, notice?: string) => void;
  selectedAdminFile?: AdminFileItem | null;
  onClearAdminFile?: () => void;
  onOpenAdminPanel?: () => void;
  pendingPreset?: BannerPresetPayload | null;
  onClearPendingPreset?: () => void;
  pendingOpenTemplate?: boolean;
  onClearPendingOpenTemplate?: () => void;
  onBackToHome?: () => void;
}

const STUDY_MODES = [
  {
    id: 'Normal Okul Haftası',
    label: 'Normal Hafta',
    desc: 'Günü gününe tekrar & ödev',
  },
  {
    id: 'Yazılılar Başladı (Sınav Haftası)',
    label: 'Yazılılar Başladı',
    desc: 'Özet & yazılı provası',
  },
  {
    id: 'Ara Tatil Kampı',
    label: 'Ara Tatil Kampı',
    desc: 'Sabah odaklı eksik kapama',
  },
  {
    id: 'LGS Hızlandırma',
    label: 'LGS Hızlandırma',
    desc: 'Yeni nesil soru & deneme',
  },
];

const QUICK_GRADE_PRESETS = [
  {
    title: '5. Sınıf Örneği',
    grade: '5. Sınıf',
    weaks: ['Matematik', 'Fen Bilimleri'],
    sample:
      'Pazartesi: Matematik (2s), Türkçe (2s)\nSalı: Fen Bilimleri (2s), Sosyal Bilgiler (2s)\nÇarşamba: Matematik (2s), İngilizce (2s)\nPerşembe: Türkçe (2s), Din Kültürü (2s)\nCuma: Fen Bilimleri (2s), Müzik (2s)',
  },
  {
    title: '6. Sınıf Örneği',
    grade: '6. Sınıf',
    weaks: ['Matematik', 'Türkçe'],
    sample:
      'Pazartesi: Matematik (2s), Fen Bilimleri (2s)\nSalı: Türkçe (2s), Sosyal Bilgiler (2s)\nÇarşamba: Matematik (2s), Din Kültürü (2s)\nPerşembe: İngilizce (2s), Fen Bilimleri (2s)\nCuma: Türkçe (2s), Görsel Sanatlar (2s)',
  },
  {
    title: '7. Sınıf Örneği',
    grade: '7. Sınıf',
    weaks: ['Matematik', 'Fen Bilimleri', 'Türkçe'],
    sample:
      'Pazartesi: Matematik (2s), Fen Bilimleri (2s)\nSalı: Türkçe (2s), Sosyal Bilgiler (2s)\nÇarşamba: Matematik (2s), İngilizce (2s)\nPerşembe: Fen Bilimleri (2s), Din Kültürü (2s)\nCuma: Türkçe (2s), Beden Eğitimi (2s)',
  },
  {
    title: '8. Sınıf LGS Örneği',
    grade: '8. Sınıf (LGS)',
    weaks: ['Matematik', 'Fen Bilimleri', 'T.C. İnkılap Tarihi'],
    sample:
      'Pazartesi: Matematik (2s), Türkçe (2s), Fen Bilimleri (2s)\nSalı: T.C. İnkılap Tarihi (2s), İngilizce (2s)\nÇarşamba: Matematik (2s), Fen Bilimleri (2s)\nPerşembe: Türkçe (2s), Din Kültürü (2s)\nCuma: Matematik (2s), Fen Bilimleri (2s), Genel Deneme (1s)',
  },
];

export const ScheduleForm: React.FC<ScheduleFormProps> = ({
  user,
  onOpenAuth,
  onScheduleGenerated,
  selectedAdminFile,
  onClearAdminFile,
  onOpenAdminPanel,
  pendingPreset,
  onClearPendingPreset,
  pendingOpenTemplate,
  onClearPendingOpenTemplate,
  onBackToHome,
}) => {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [grade, setGrade] = useState<string>(user?.grade || '8. Sınıf (LGS)');
  const [studyMode, setStudyMode] = useState<string>(
    (user?.grade || '').includes('8') ? 'LGS Hızlandırma' : 'Normal Okul Haftası'
  );
  const [timetableText, setTimetableText] = useState<string>(
    'Pazartesi: Matematik (2s), Türkçe (2s), Fen Bilimleri (2s)\nSalı: Sosyal Bilgiler (2s), İngilizce (2s), Din Kültürü (2s)\nÇarşamba: Matematik (2s), Fen Bilimleri (2s), Türkçe (2s)\nPerşembe: İngilizce (2s), Müzik/Beden (2s), Matematik (2s)\nCuma: Türkçe (2s), Fen Bilimleri (2s), T.C. İnkılap Tarihi (2s)'
  );
  const [timetableImageBase64, setTimetableImageBase64] = useState<string | null>(null);
  const [timetableImageMimeType, setTimetableImageMimeType] = useState<string>('image/png');
  const [timetableImagePreview, setTimetableImagePreview] = useState<string | null>(null);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);

  const [preferredTimeSlots, setPreferredTimeSlots] = useState<string[]>(['Akşam (18:00 - 21:30)']);
  const [dailyStudyHours, setDailyStudyHours] = useState<number>(2.5);
  const [pomodoroDuration, setPomodoroDuration] = useState<string>('25 dk Ders + 5 dk Mola');
  const [weakSubjects, setWeakSubjects] = useState<string[]>(['Matematik', 'Fen Bilimleri']);
  const [lgsTarget, setLgsTarget] = useState<string>('LGS 450+ Puan ve Fen Lisesi Hedefi');
  const [customNotes, setCustomNotes] = useState<string>('Haftada 1 gün genel deneme sınavı çözmek istiyorum.');

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingStep, setGeneratingStep] = useState<string>('Ders programın analiz ediliyor...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);
  const [adminTimetables, setAdminTimetables] = useState<AdminFileItem[]>([]);

  // Template Modal States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateTab, setTemplateTab] = useState<'txt' | 'csv'>('txt');
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [isExportingTemplatePdf, setIsExportingTemplatePdf] = useState(false);

  const handleDownloadTemplatePdf = async () => {
    if (isExportingTemplatePdf) return;
    setIsExportingTemplatePdf(true);
    try {
      await exportTemplateToPDF(grade);
    } finally {
      setIsExportingTemplatePdf(false);
    }
  };

  useEffect(() => {
    if (user?.grade) {
      setGrade(user.grade);
      if (user.grade.includes('8')) {
        setStudyMode((prev) => (prev === 'Normal Okul Haftası' ? 'LGS Hızlandırma' : prev));
      }
    }
  }, [user?.grade]);

  useEffect(() => {
    setAdminTimetables([]);
  }, []);

  const applyAdminFile = async (file: AdminFileItem) => {
    if (file.grade && file.grade !== 'Tüm Sınıflar') {
      setGrade(file.grade);
    }
    if (file.textPreview) {
      setTimetableText(file.textPreview);
      setTimetableImageBase64(null);
      setTimetableImagePreview(null);
      setAttachedFileName(file.originalName);
      setBannerFeedback(`"${file.title}" ders programına aktarıldı.`);
    }
  };

  useEffect(() => {
    if (selectedAdminFile) {
      applyAdminFile(selectedAdminFile);
      onClearAdminFile?.();
    }
  }, [selectedAdminFile]);

  const handleBannerPreset = (preset: BannerPresetPayload) => {
    if (preset.studyMode) setStudyMode(preset.studyMode);
    if (preset.grade) setGrade(preset.grade);
    if (preset.dailyHours) setDailyStudyHours(preset.dailyHours);
    if (preset.preferredSlot) setPreferredTimeSlots([preset.preferredSlot]);
    if (preset.notes) setCustomNotes(preset.notes);

    setBannerFeedback(
      `${preset.studyMode || 'Seçili'} modu uygulandı. Programı oluştur butonuna basabilirsin.`
    );
  };

  useEffect(() => {
    if (pendingPreset) {
      handleBannerPreset(pendingPreset);
      onClearPendingPreset?.();
    }
  }, [pendingPreset]);

  useEffect(() => {
    if (pendingOpenTemplate) {
      setIsTemplateModalOpen(true);
      onClearPendingOpenTemplate?.();
    }
  }, [pendingOpenTemplate]);

  const downloadTemplateFile = (format: 'txt' | 'csv') => {
    const content = format === 'csv' ? TIMETABLE_TEMPLATE_CSV : TIMETABLE_TEMPLATE_TEXT;
    const mimeType = format === 'csv' ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;';
    const filename =
      format === 'csv' ? 'okulGO_Ders_Programi_Sablonu.csv' : 'okulGO_Ders_Programi_Sablonu.txt';
    const blob = new Blob(['\ufeff' + content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyTemplate = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const applyTemplateToForm = () => {
    setTimetableText(
      'Pazartesi: Matematik (2s), Türkçe (2s), Fen Bilimleri (2s), İngilizce (1s)\nSalı: T.C. İnkılap Tarihi (2s), Matematik (2s), Din Kültürü ve A.B. (2s)\nÇarşamba: Fen Bilimleri (2s), Türkçe (2s), Matematik (2s)\nPerşembe: İngilizce (2s), Görsel/Müzik (2s), T.C. İnkılap Tarihi (1s), Türkçe (1s)\nCuma: Matematik (2s), Fen Bilimleri (2s), Beden Eğitimi (2s), Rehberlik (1s)'
    );
    setTimetableImageBase64(null);
    setTimetableImagePreview(null);
    setAttachedFileName(null);
    setIsTemplateModalOpen(false);
    setBannerFeedback('Hazır ders programı şablonu kutuya eklendi.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setTimetableImageBase64(result.split(',')[1]);
          setTimetableImageMimeType(file.type);
          setTimetableImagePreview(result);
          setAttachedFileName(file.name);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          setTimetableText(content);
          setAttachedFileName(file.name);
        }
      };
      reader.readAsText(file);
    }
  };

  const removeUploadedImage = () => {
    setTimetableImageBase64(null);
    setTimetableImagePreview(null);
    setAttachedFileName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const loadPresetTimetable = (presetGrade: string, sampleText: string, weakList: string[]) => {
    setGrade(presetGrade);
    setTimetableText(sampleText);
    setWeakSubjects(weakList);
    setTimetableImageBase64(null);
    setTimetableImagePreview(null);
    setAttachedFileName(null);

    executeGenerate({
      gradeParam: presetGrade,
      timetableTextParam: sampleText,
      weakSubjectsParam: weakList,
    });
  };

  const togglePreferredTime = (time: string) => {
    if (preferredTimeSlots.includes(time)) {
      if (preferredTimeSlots.length === 1) return;
      setPreferredTimeSlots(preferredTimeSlots.filter((t) => t !== time));
    } else {
      setPreferredTimeSlots([...preferredTimeSlots, time]);
    }
  };

  const toggleWeakSubject = (subject: string) => {
    if (weakSubjects.includes(subject)) {
      setWeakSubjects(weakSubjects.filter((s) => s !== subject));
    } else {
      setWeakSubjects([...weakSubjects, subject]);
    }
  };

  const executeGenerate = async (overrideParams?: {
    gradeParam?: string;
    timetableTextParam?: string;
    weakSubjectsParam?: string[];
  }) => {
    setErrorMessage(null);
    setIsGenerating(true);
    setGeneratingStep('Ders programın analiz ediliyor...');

    const intervalId = setInterval(() => {
      setGeneratingStep((prev) => {
        if (prev.includes('analiz')) return 'Maarif Modeli konuları ders saatlerinle eşleştiriliyor...';
        if (prev.includes('eşleştiriliyor')) return '7 günlük çalışma planın hazırlanıyor...';
        return 'Son düzenlemeler yapılıyor...';
      });
    }, 1000);

    try {
      const targetGrade = overrideParams?.gradeParam || grade;
      const targetTimetableText = overrideParams?.timetableTextParam || timetableText;
      const targetWeakSubjects = overrideParams?.weakSubjectsParam || weakSubjects;

      const schedule = await generateStudyScheduleWithGemini({
        grade: targetGrade,
        userName: user?.name,
        studyMode,
        timetableText: targetTimetableText,
        timetableImageBase64,
        timetableImageMimeType,
        preferredTimeSlots,
        dailyStudyHours,
        pomodoroDuration,
        weakSubjects: targetWeakSubjects,
        lgsTarget,
        customNotes,
      });

      const scheduleId = `sch_${Date.now()}`;
      upsertLocalSchedule(user?.id, {
        id: scheduleId,
        userId: user?.id || 'guest',
        title: schedule.programTitle || `${targetGrade} Haftalık Çalışma Programı`,
        grade: targetGrade,
        createdAt: new Date().toISOString(),
        timetableData: {
          timetableText: targetTimetableText,
          preferredTimeSlots,
          dailyStudyHours,
          pomodoroDuration,
          weakSubjects: targetWeakSubjects,
          studyMode,
          lgsTarget,
        },
        aiSchedule: schedule,
      });

      onScheduleGenerated(schedule, scheduleId);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Program oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      clearInterval(intervalId);
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeGenerate();
  };

  const currentGradeData = MEB_GRADES_DATA[grade] || MEB_GRADES_DATA['8. Sınıf (LGS)'];

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Greeting Header */}
      <div className="space-y-2.5 pt-1">
        {onBackToHome && (
          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs font-semibold text-[#5A6D88] hover:text-[#0D84FF] dark:text-[#9FB0CC] dark:hover:text-sky-400 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ana Sayfaya Dön</span>
          </button>
        )}
        <div className="flex items-center gap-3.5">
          <RobiMascotIcon className="w-12 h-14 shrink-0 robi-float" />
          <div>
            <h1 className="hyper-title text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white tracking-tight [text-wrap:balance]">
              {user ? `Merhaba ${user.name.split(' ')[0]}, programını planlayalım` : 'Haftalık Çalışma Programı Oluştur'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              Okul ders programını yaz veya hazır şablonlardan seç; Robi sana uygun Türkiye Yüzyılı Maarif Modeli planını hazırlasın.
            </p>
          </div>
        </div>
      </div>

      {/* Quiet Guest Save Hint */}
      {!user && (
        <div className="px-4 py-3 bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] rounded-3xl flex items-center justify-between gap-3 text-xs shadow-sm">
          <span className="font-medium text-[#283B54] dark:text-[#E2EBFA]">
            Misafir olarak da program oluşturabilirsin. Hesabına kaydetmek için giriş yap.
          </span>
          <button
            type="button"
            onClick={onOpenAuth}
            className="text-[#0D84FF] dark:text-sky-400 font-bold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            okulGO Plus&apos;lı Ol! →
          </button>
        </div>
      )}

      {bannerFeedback && (
        <div className="px-4 py-3 bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 rounded-3xl flex items-center justify-between gap-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{bannerFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerFeedback(null)}
            className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-[#184434] rounded-full cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="px-4 py-3 bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 rounded-3xl text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium flex items-center gap-2.5 shadow-sm">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Quick Launch & Template Bar */}
      <div className="soft-glass-card rounded-[28px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#445369] dark:text-[#B4C8E6]">
            Tek tıkla hazır program oluştur veya şablon indir
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadTemplatePdf}
              disabled={isExportingTemplatePdf}
              className="px-3.5 py-1.5 bg-sky-100 dark:bg-[#1D2A42] hover:bg-sky-200 dark:hover:bg-[#26354E] text-[#0D84FF] dark:text-sky-400 border border-sky-200 dark:border-[#2D4060] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingTemplatePdf ? 'Hazırlanıyor...' : 'PDF Şablonu'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsTemplateModalOpen(true)}
              className="px-3.5 py-1.5 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#283B54] dark:text-[#E2EBFA] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D84FF]" />
              <span>Şablonu Gör</span>
            </button>
            {onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#445369] dark:text-[#B4C8E6] hover:text-[#0D84FF] dark:hover:text-sky-400 hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Kaynaklar</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_GRADE_PRESETS.map((preset) => (
            <button
              type="button"
              key={preset.title}
              onClick={() => loadPresetTimetable(preset.grade, preset.sample, preset.weaks)}
              className="px-3.5 py-3 rounded-2xl soft-glass-sub hover:bg-sky-50 dark:hover:bg-[#1D2A42] hover:border-sky-300 dark:hover:border-sky-500 text-left transition-all cursor-pointer group"
            >
              <span className="text-xs font-bold text-[#0D1B2A] dark:text-white group-hover:text-[#0D84FF] dark:group-hover:text-sky-400 block">
                {preset.title}
              </span>
              <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] flex items-center gap-1 mt-0.5">
                <span>Otomatik Kur</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          ))}
        </div>

        {adminTimetables.length > 0 && (
          <div className="pt-2.5 border-t border-[#C4D1E6] dark:border-[#26354E] flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">Admin Ders Programları:</span>
            {adminTimetables.slice(0, 4).map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => applyAdminFile(item)}
                className="px-3 py-1 soft-glass-sub rounded-full text-[11px] font-semibold text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF] hover:text-[#0D84FF] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileText className="w-3 h-3 text-[#0D84FF]" />
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Unified Schedule Workspace Form */}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="soft-glass-card rounded-[30px] p-5 sm:p-6 space-y-6 scroll-mt-24 overflow-hidden"
      >
        {/* Grade & Mode Selectors */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC] mb-2">
              Sınıf Seviyesi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {['5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf (LGS)'].map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGrade(g)}
                  className={`py-2.5 px-3 rounded-full text-xs font-bold transition-all text-center cursor-pointer whitespace-nowrap border ${
                    grade === g
                      ? 'bg-[#0D84FF] hover:bg-[#006EE6] text-white border-[#0D84FF] shadow-none'
                      : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-sky-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC] mb-2">
              Çalışma Dönemi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STUDY_MODES.map((mode) => {
                const isSelected = studyMode === mode.id;
                return (
                  <button
                    type="button"
                    key={mode.id}
                    onClick={() => setStudyMode(mode.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D1B2A] dark:text-white shadow-sm'
                        : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-sky-300'
                    }`}
                  >
                    <span className="text-xs font-bold block">{mode.label}</span>
                    <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC] block mt-0.5 leading-snug">
                      {mode.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Prompt Box for Timetable Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC]">
              Okul Ders Programın
            </label>
            <button
              type="button"
              onClick={applyTemplateToForm}
              className="text-xs font-semibold text-[#0D84FF] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Örnek Ders Programını Doldur
            </button>
          </div>

          <div className="rounded-3xl soft-glass-sub focus-within:border-[#0D84FF] transition-all overflow-hidden">
            {timetableImagePreview && (
              <div className="px-3.5 pt-3 flex items-center gap-3">
                <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-medium">
                  <img
                    src={timetableImagePreview}
                    alt="Ders Programı"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <span className="text-[#0D1B2A] dark:text-white max-w-[180px] truncate">
                    {attachedFileName || 'Ders Programı Görseli'}
                  </span>
                  <button
                    type="button"
                    onClick={removeUploadedImage}
                    aria-label="Görseli Kaldır"
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <textarea
              rows={5}
              value={timetableText}
              onChange={(e) => setTimetableText(e.target.value)}
              placeholder="Örn: Pazartesi: Matematik (2s), Türkçe (2s), Fen Bilimleri (2s)..."
              className="w-full p-4 text-xs sm:text-sm font-normal bg-transparent border-0 focus:outline-none text-[#0D1B2A] dark:text-white placeholder:text-slate-400 leading-relaxed resize-y"
            />

            {/* Prompt Box Bottom Action Toolbar */}
            <div className="px-3.5 py-2.5 border-t border-[#C4D1E6] dark:border-[#26354E] bg-[#EFF4FF] dark:bg-[#111827] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.txt,.json,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Paperclip className="w-3.5 h-3.5 text-[#0D84FF]" />
                  <span>Fotoğraf veya Dosya Ekle</span>
                </button>
                {attachedFileName && !timetableImagePreview && (
                  <span className="text-[11px] font-medium text-[#0D84FF] dark:text-sky-400 truncate max-w-[160px]">
                    {attachedFileName}
                  </span>
                )}
              </div>

              <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
                .png, .jpg, .txt, .csv desteklenir
              </span>
            </div>
          </div>
        </div>

        {/* Time & Preferences Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-[#C4D1E6] dark:border-[#26354E]">
          {/* Zaman Dilimi */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC] mb-2">
              Çalışma Zamanı
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'Sabah (08:30 - 12:00)', label: 'Sabah (08:30-12:00)' },
                { id: 'Öğleden Sonra (13:30 - 17:00)', label: 'Öğle (13:30-17:00)' },
                { id: 'Akşam (18:00 - 21:30)', label: 'Akşam (18:00-21:30)' },
                { id: 'Gece (20:00 - 23:00)', label: 'Gece (20:00-23:00)' },
              ].map((slot) => {
                const isSelected = preferredTimeSlots.includes(slot.id);
                return (
                  <button
                    type="button"
                    key={slot.id}
                    onClick={() => togglePreferredTime(slot.id)}
                    className={`px-3 py-2 rounded-full border text-[11px] font-semibold text-left transition-colors cursor-pointer whitespace-nowrap truncate ${
                      isSelected
                        ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-400'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:border-sky-300'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Hours & Pomodoro */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-bold text-[#5A6D88] dark:text-[#9FB0CC]">Günlük Çalışma Süresi</label>
                <span className="text-[#0D84FF] dark:text-sky-400 font-extrabold tabular-nums">
                  {dailyStudyHours} Saat
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={0.5}
                value={dailyStudyHours}
                onChange={(e) => setDailyStudyHours(parseFloat(e.target.value))}
                className="w-full accent-[#0D84FF] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1.5">
                Pomodoro Düzeni
              </label>
              <select
                value={pomodoroDuration}
                onChange={(e) => setPomodoroDuration(e.target.value)}
                className="w-full px-4 py-2.5 text-xs font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
              >
                <option value="25 dk Ders + 5 dk Mola">25 dk Ders + 5 dk Mola</option>
                <option value="40 dk Ders + 10 dk Mola">40 dk Ders + 10 dk Mola</option>
                <option value="50 dk Ders + 10 dk Mola">50 dk Ders + 10 dk Mola</option>
              </select>
            </div>
          </div>
        </div>

        {/* Priority Subjects */}
        <div className="space-y-2 pt-3 border-t border-[#C4D1E6] dark:border-[#26354E]">
          <label className="block text-xs font-bold uppercase tracking-wide text-[#5A6D88] dark:text-[#9FB0CC]">
            Öncelikli / Zorlanılan Dersler
          </label>
          <div className="flex flex-wrap gap-2">
            {currentGradeData.subjects.map((subj) => {
              const isSelected = weakSubjects.includes(subj.name);
              return (
                <button
                  type="button"
                  key={subj.name}
                  onClick={() => toggleWeakSubject(subj.name)}
                  className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-400'
                      : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:border-sky-300'
                  }`}
                >
                  <span>{subj.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#0D84FF]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Target & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#C4D1E6] dark:border-[#26354E]">
          <div>
            <label className="block text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
              Hedef (Opsiyonel)
            </label>
            <input
              type="text"
              value={lgsTarget}
              onChange={(e) => setLgsTarget(e.target.value)}
              placeholder="Örn: LGS 450+ Puan"
              className="w-full px-4 py-2.5 text-xs font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] mb-1">
              Özel Not (Opsiyonel)
            </label>
            <input
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Örn: Cumartesi deneme ekle"
              className="w-full px-4 py-2.5 text-xs font-medium soft-glass-sub rounded-full focus:border-[#0D84FF] focus:outline-none text-[#0D1B2A] dark:text-white"
            />
          </div>
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={isGenerating}
          className="w-full py-3.5 px-6 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white font-bold text-sm transition-all flex items-center justify-center gap-2.5 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>{generatingStep}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Çalışma Programını Oluştur</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Program Şablonu Modal */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#070B14] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#151F32] rounded-[32px] border border-[#C4D1E6] dark:border-[#26354E] shadow-none max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#C4D1E6] dark:border-[#1F2A3E] bg-[#EFF4FF] dark:bg-[#111827]">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4 text-[#0D84FF]" />
                <div>
                  <h3 className="text-sm font-bold text-[#0D1B2A] dark:text-white">
                    okulGO Ders Programı Şablonu
                  </h3>
                  <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    PDF olarak indir veya metni forma aktar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="p-2 rounded-full soft-glass-sub text-[#5A6D88] hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 soft-glass-sub rounded-full">
                  <button
                    type="button"
                    onClick={() => setTemplateTab('txt')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-full cursor-pointer ${
                      templateTab === 'txt'
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'text-[#445369] dark:text-[#B4C8E6]'
                    }`}
                  >
                    Metin (.txt)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplateTab('csv')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-full cursor-pointer ${
                      templateTab === 'csv'
                        ? 'bg-[#0D84FF] text-white shadow-sm'
                        : 'text-[#445369] dark:text-[#B4C8E6]'
                    }`}
                  >
                    Tablo (.csv)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyTemplate(
                        templateTab === 'txt' ? TIMETABLE_TEMPLATE_TEXT : TIMETABLE_TEMPLATE_CSV
                      )
                    }
                    className="px-3.5 py-1.5 soft-glass-sub hover:bg-sky-50 dark:hover:bg-[#1D2A42] text-[#283B54] dark:text-[#E2EBFA] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {copiedTemplate ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopyala</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTemplateFile(templateTab)}
                    className="px-3.5 py-1.5 soft-glass-sub hover:bg-sky-50 dark:hover:bg-[#1D2A42] text-[#283B54] dark:text-[#E2EBFA] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.{templateTab}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplatePdf}
                    disabled={isExportingTemplatePdf}
                    className="px-4 py-1.5 bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 text-white rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isExportingTemplatePdf ? 'Hazırlanıyor...' : 'PDF İndir'}</span>
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-3xl soft-glass-sub text-[#16263D] dark:text-[#E2EBFA] text-xs overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {templateTab === 'txt' ? TIMETABLE_TEMPLATE_TEXT : TIMETABLE_TEMPLATE_CSV}
              </pre>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#445369] dark:text-[#B4C8E6] soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] rounded-full cursor-pointer"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  onClick={applyTemplateToForm}
                  className="px-5 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold rounded-full cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shadow-none transition-all"
                >
                  <span>Şablonu Forma Aktar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
