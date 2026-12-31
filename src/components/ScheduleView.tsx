import React, { useState } from 'react';
import {
  Download,
  Calendar,
  CheckCircle2,
  Circle,
  BookOpen,
  Sparkles,
  Trash2,
  Printer,
  LayoutGrid,
  Table2,
  Info,
  X,
  Rocket,
  ClipboardCheck,
} from 'lucide-react';
import { AISchedule, SavedScheduleItem, User } from '../types';
import { ScheduleSubjectChart } from './ScheduleSubjectChart';
import { exportScheduleToPDF, exportOpticalFormToPDF, exportDenemeOpticalForm20ToPDF } from '../utils/pdfExport';
import {
  loadCompletedTasksMap,
  saveCompletedTasksMap,
  addStudyMinutesToDay,
} from '../utils/studyProgress';
import { refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';

interface ScheduleViewProps {
  schedule: AISchedule | null;
  activeScheduleId?: string | null;
  notice?: string | null;
  onDismissNotice?: () => void;
  user: User | null;
  savedSchedules: SavedScheduleItem[];
  onSelectSavedSchedule: (item: SavedScheduleItem) => void;
  onDeleteSchedule: (id: string) => void;
  onGoToCreator: () => void;
  isDarkMode?: boolean;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  schedule,
  activeScheduleId,
  notice,
  onDismissNotice,
  user,
  savedSchedules,
  onSelectSavedSchedule,
  onDeleteSchedule,
  onGoToCreator,
  isDarkMode = false,
}) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(-1); // -1 for all days
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(() =>
    loadCompletedTasksMap()
  );
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingOptik, setIsExportingOptik] = useState(false);
  const [isExportingDeneme20, setIsExportingDeneme20] = useState(false);

  if (!schedule) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl soft-glass-sub text-[#0D84FF] dark:text-sky-400 flex items-center justify-center mx-auto shadow-none">
          <Calendar className="w-9 h-9" />
        </div>
        <h2 className="hyper-title text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white">
          Henüz Bir Çalışma Programı Oluşturmadın
        </h2>
        <p className="text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-md mx-auto">
          Ders programını yükleyerek ve çalışma saatlerini seçerek Türkiye Yüzyılı Maarif Modeli müfredatına uyumlu 7 günlük çalışma planını oluştur.
        </p>
        <button
          type="button"
          onClick={onGoToCreator}
          className="px-7 py-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>Hemen Program Oluştur</span>
        </button>
      </div>
    );
  }

  const toggleTaskCompleted = (taskId: string) => {
    setCompletedTasks((prev) => {
      const nextVal = !prev[taskId];
      const updated = { ...prev, [taskId]: nextVal };
      saveCompletedTasksMap(updated);

      const [dayName, slotIdxStr] = taskId.split('_');
      const dayObj = schedule.weeklyDays.find((d) => d.dayName === dayName);
      const slot = dayObj?.timeSlots?.[Number(slotIdxStr)];
      if (slot && slot.durationMinutes) {
        addStudyMinutesToDay(dayName, nextVal ? slot.durationMinutes : -slot.durationMinutes);
        if (nextVal && user && slot.durationMinutes > 0) {
          const updatedUser: User = {
            ...user,
            totalStudyMinutes: (user.totalStudyMinutes || 0) + slot.durationMinutes,
          };
          refreshStoredAuth(undefined, updatedUser);
          void syncUserProfileToFirestore(updatedUser);
        }
      }

      return updated;
    });
  };

  const daysToRender =
    selectedDayIndex === -1
      ? schedule.weeklyDays
      : [schedule.weeklyDays[selectedDayIndex]].filter(Boolean);

  const totalSlotsCount = (schedule.weeklyDays || []).reduce(
    (acc, d) => acc + (d.timeSlots || []).length,
    0
  );
  const completedSlotsCount = Object.values(completedTasks).filter(Boolean).length;
  const progressPercent =
    totalSlotsCount > 0 ? Math.round((completedSlotsCount / totalSlotsCount) * 100) : 0;

  const handlePdfDownload = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportScheduleToPDF(
        schedule,
        user || { id: 'guest', name: 'Ortaokul Öğrencisi', email: '', grade: schedule.studentGrade }
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOptikDownload = async () => {
    if (isExportingOptik) return;
    setIsExportingOptik(true);
    try {
      await exportOpticalFormToPDF({
        studentName: user?.name,
        grade: schedule.studentGrade || user?.grade,
      });
    } finally {
      setIsExportingOptik(false);
    }
  };

  const handleDeneme20Download = async () => {
    if (isExportingDeneme20) return;
    setIsExportingDeneme20(true);
    try {
      await exportDenemeOpticalForm20ToPDF({
        studentName: user?.name,
        grade: schedule.studentGrade || user?.grade,
      });
    } finally {
      setIsExportingDeneme20(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getSubjectBadgeStyle = (subjectName: string) => {
    const s = subjectName.toLowerCase();
    if (s.includes('matematik'))
      return 'bg-sky-50 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400 border-sky-200 dark:border-[#2D4060]';
    if (s.includes('fen'))
      return 'bg-emerald-50 text-emerald-700 dark:bg-[#133227] dark:text-emerald-400 border-emerald-200 dark:border-emerald-700';
    if (s.includes('türkçe'))
      return 'bg-amber-50 text-amber-700 dark:bg-[#2B2010] dark:text-amber-400 border-amber-200 dark:border-amber-700';
    if (s.includes('tarih') || s.includes('sosyal') || s.includes('inkılap'))
      return 'bg-rose-50 text-rose-700 dark:bg-[#3A1624] dark:text-rose-400 border-rose-200 dark:border-rose-700';
    if (s.includes('ingilizce') || s.includes('dil'))
      return 'bg-violet-50 text-violet-700 dark:bg-[#231B3E] dark:text-[#A8C7FA] border-violet-200 dark:border-violet-700';
    if (s.includes('din'))
      return 'bg-indigo-50 text-indigo-700 dark:bg-[#1E1F3A] dark:text-indigo-400 border-indigo-200 dark:border-indigo-700';
    return 'bg-[#E8F0FE] text-[#283B54] dark:bg-[#1D2A42] dark:text-[#E2EBFA] border-[#C4D1E6] dark:border-[#2D4060]';
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Info Notice (if fallback motor was used) */}
      {notice && (
        <div className="no-print p-4 bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] rounded-3xl flex items-start justify-between gap-3 text-xs font-medium text-[#283B54] dark:text-[#E2EBFA] shadow-sm">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#0D84FF] shrink-0 mt-0.5" />
            <span className="leading-relaxed">{notice}</span>
          </div>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Bildirimi Kapat"
              className="p-1.5 rounded-full hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Top Saved Schedules Switcher with Delete Action */}
      {savedSchedules.length > 0 && (
        <div className="no-print soft-glass-card rounded-[28px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <Calendar className="w-4 h-4 text-[#0D84FF]" />
            <span className="text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] whitespace-nowrap">
              Kayıtlı Programlarım ({savedSchedules.length}):
            </span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {savedSchedules.map((sch) => {
              const isActive = sch.id === activeScheduleId;
              return (
                <div
                  key={sch.id}
                  className={`flex items-center rounded-full border transition-colors shrink-0 ${
                    isActive
                      ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                      : 'soft-glass-sub'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSavedSchedule(sch)}
                    className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? 'text-[#0D84FF] dark:text-sky-400'
                        : 'text-[#445369] dark:text-[#B4C8E6] hover:text-[#0D84FF] dark:hover:text-sky-400'
                    }`}
                  >
                    <span className="max-w-[200px] truncate">{sch.title}</span>
                    <span className="text-[10px] text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                      ({new Date(sch.createdAt).toLocaleDateString('tr-TR')})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSchedule(sch.id)}
                    title="Programı Sil"
                    aria-label={`${sch.title} programını sil`}
                    className="pr-3 pl-1 py-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Schedule Header Card */}
      <div className="soft-glass-card rounded-[30px] p-5 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 border-b border-[#C4D1E6] dark:border-[#26354E] pb-5 sm:pb-6">
          <div className="space-y-2">
            {/* Clean metadata row */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#445369] dark:text-[#B4C8E6]">
              <span className="px-3 py-0.5 rounded-full soft-glass-sub text-[#0D84FF] dark:text-sky-400 font-semibold">
                {schedule.studentGrade || user?.grade || '8. Sınıf (LGS)'}
              </span>
              {schedule.studyMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{schedule.studyMode}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Maarif Modeli Uyumlu</span>
            </div>

            <h1 className="hyper-title text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white [text-wrap:balance]">
              {schedule.programTitle || 'Haftalık Çalışma Programım'}
            </h1>
            <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] leading-relaxed max-w-2xl">
              {schedule.summaryAdvice}
            </p>
          </div>

          {/* Actions: Download PDF, Print & New Program */}
          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePdfDownload}
              disabled={isExportingPdf}
              className="px-4 py-2.5 bg-[#0D84FF] hover:bg-[#006EE6] shadow-none disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 text-white text-xs sm:text-sm rounded-full font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'PDF Hazırlanıyor...' : 'PDF Program İndir'}</span>
            </button>

            <button
              type="button"
              onClick={handleOptikDownload}
              disabled={isExportingOptik}
              title="Tek sayfa, birbirinden bağımsız 2 adet 15 soruluk (Test No kutulu · 4 şıklı) günlük test optik formu"
              className="px-4 py-2.5 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-[#0D84FF] dark:text-sky-400 text-xs sm:text-sm rounded-full font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>{isExportingOptik ? 'Hazırlanıyor...' : '2×15 Optik Form'}</span>
            </button>

            <button
              type="button"
              onClick={handleDeneme20Download}
              disabled={isExportingDeneme20}
              title="Tek sayfa, 20 soruluk deneme sınavı optik cevap formu (01–20)"
              className="px-4 py-2.5 bg-violet-50 dark:bg-[#231B3E] hover:bg-violet-100 dark:hover:bg-[#2E2450] border border-violet-200 dark:border-violet-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-violet-700 dark:text-violet-300 text-xs sm:text-sm rounded-full font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>{isExportingDeneme20 ? 'Hazırlanıyor...' : '20 Soruluk Deneme Optiği'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#283B54] dark:text-[#E2EBFA] text-xs sm:text-sm font-semibold rounded-full transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Yazdır</span>
            </button>

            <button
              type="button"
              onClick={onGoToCreator}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-[#26354E] dark:hover:bg-[#324666] text-white text-xs sm:text-sm rounded-full font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              Yeni Program
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
          <div className="p-4 bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] rounded-3xl">
            <span className="text-xs font-semibold text-[#0D84FF] dark:text-sky-400 block">
              Haftalık Çalışma
            </span>
            <span className="hyper-num text-xl font-extrabold text-[#0D1B2A] dark:text-white mt-1 block tabular-nums">
              {schedule.totalWeeklyHours || 18} Saat
            </span>
          </div>

          <div className="p-4 bg-violet-50 dark:bg-[#231B3E] border border-violet-200 dark:border-violet-700 rounded-3xl">
            <span className="text-xs font-semibold text-violet-700 dark:text-[#A8C7FA] block">
              Pomodoro Düzeni
            </span>
            <span className="text-sm font-bold text-[#0D1B2A] dark:text-white mt-1 block">
              {schedule.pomodoroPattern || '25dk Ders + 5dk Mola'}
            </span>
          </div>

          <div className="p-4 bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 rounded-3xl">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block">
              Tamamlanan Görevler
            </span>
            <span className="hyper-num text-xl font-extrabold text-[#0D1B2A] dark:text-white mt-1 block tabular-nums">
              %{progressPercent}{' '}
              <span className="text-xs font-semibold text-[#5A6D88] dark:text-[#9FB0CC]">
                ({completedSlotsCount}/{totalSlotsCount})
              </span>
            </span>
          </div>

          <div className="p-4 bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 rounded-3xl">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 block">
              Öncelikli Dersler
            </span>
            <span className="text-xs font-bold text-[#0D1B2A] dark:text-white mt-1 block truncate">
              {(schedule.subjectBreakdown || [])
                .slice(0, 2)
                .map((s) => s.subjectName)
                .join(', ')}
            </span>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="mt-5 p-4 rounded-3xl soft-glass-sub space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2 text-[#16263D] dark:text-[#E2EBFA]">
              <Rocket className="w-4 h-4 text-[#0D84FF]" />
              <span>Haftalık Tamamlanma Durumu</span>
            </div>
            <span className="text-[#0D84FF] dark:text-sky-400 font-bold tabular-nums">
              %{progressPercent}
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-[#DCE7FA] dark:bg-[#111827] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D84FF] transition-all duration-300"
              style={{ width: `${Math.max(4, progressPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Study Time Per Subject Recharts Dashboard Module */}
      <ScheduleSubjectChart
        schedule={schedule}
        completedTasks={completedTasks}
        isDarkMode={isDarkMode}
      />

      {/* View Switcher & Day Filter Bar */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Day Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          <button
            type="button"
            onClick={() => setSelectedDayIndex(-1)}
            className={`px-4 py-2 text-xs rounded-full font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
              selectedDayIndex === -1
                ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-none'
                : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-sky-300'
            }`}
          >
            Tüm Hafta (7 Gün)
          </button>
          {(schedule.weeklyDays || []).map((day, idx) => (
            <button
              type="button"
              key={day.dayName}
              onClick={() => setSelectedDayIndex(idx)}
              className={`px-4 py-2 text-xs rounded-full font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                selectedDayIndex === idx
                  ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-none'
                  : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-sky-300'
              }`}
            >
              {day.dayName}
            </button>
          ))}
        </div>

        {/* Cards vs Weekly Table Toggle */}
        <div className="flex items-center gap-1 p-1 soft-glass-card rounded-full self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`px-4 py-1.5 text-xs rounded-full font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              viewMode === 'cards'
                ? 'bg-[#0D84FF] text-white shadow-sm'
                : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Günlük Kartlar</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-4 py-1.5 text-xs rounded-full font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              viewMode === 'table'
                ? 'bg-[#0D84FF] text-white shadow-sm'
                : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Haftalık Tablo</span>
          </button>
        </div>
      </div>

      {/* View Content: Cards or Weekly Table */}
      {viewMode === 'table' ? (
        <div className="soft-glass-card rounded-[28px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF4FF] dark:bg-[#111827] text-[#283B54] dark:text-[#E2EBFA] text-xs font-bold border-b border-[#C4D1E6] dark:border-[#26354E]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Gün</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Saat</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Ders</th>
                  <th className="py-3.5 px-4">Maarif Teması / Konu</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Çalışma Türü</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-right">Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#26354E] text-xs font-medium">
                {daysToRender.map((day) =>
                  (day.timeSlots || []).map((slot, sIdx) => {
                    const taskId = `${day.dayName}_${sIdx}`;
                    const isDone = completedTasks[taskId] || false;
                    return (
                      <tr
                        key={taskId}
                        onClick={() => toggleTaskCompleted(taskId)}
                        className={`cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-emerald-50 dark:bg-[#133227]'
                            : 'hover:bg-[#DCE7FA] dark:hover:bg-[#1D2A42]'
                        }`}
                      >
                        <td className="py-3 px-4 text-[#0D1B2A] dark:text-white whitespace-nowrap font-bold">
                          {day.dayName}
                        </td>
                        <td className="py-3 px-4 text-[#445369] dark:text-[#9FB0CC] whitespace-nowrap tabular-nums">
                          {slot.timeRange}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getSubjectBadgeStyle(slot.subject)}`}>
                            {slot.subject}
                          </span>
                        </td>
                        <td className={`py-3 px-4 text-[#16263D] dark:text-[#E2EBFA] ${isDone ? 'line-through' : ''}`}>
                          {slot.mebTopic}
                        </td>
                        <td className="py-3 px-4 text-[#445369] dark:text-[#9FB0CC] whitespace-nowrap">
                          {slot.activityType}
                        </td>
                        <td className="py-3 px-4 text-right text-[#0D84FF] dark:text-sky-400 font-bold whitespace-nowrap tabular-nums">
                          {slot.durationMinutes} dk
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {daysToRender.map((day) => {
            const daySlots = day.timeSlots || [];
            return (
              <div
                key={day.dayName}
                className="soft-glass-card rounded-[28px] overflow-hidden"
              >
                <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#C4D1E6] dark:border-[#26354E] pb-3">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-extrabold text-[#0D1B2A] dark:text-white">
                        {day.dayName}
                      </h3>
                    </div>
                    <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6]">
                      &ldquo;{day.dailyMotivation}&rdquo;
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {daySlots.map((slot, sIdx) => {
                      const taskId = `${day.dayName}_${sIdx}`;
                      const isDone = completedTasks[taskId] || false;
                      const badgeStyle = getSubjectBadgeStyle(slot.subject);

                      return (
                        <div
                          key={taskId}
                          onClick={() => toggleTaskCompleted(taskId)}
                          className={`p-4 rounded-3xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isDone
                              ? 'bg-emerald-50 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700'
                              : 'soft-glass-sub hover:border-[#0D84FF]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              aria-label="Görevi Tamamla"
                              className="mt-0.5 text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
                            >
                                {isDone ? (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                                ) : (
                                  <Circle className="w-5 h-5 text-slate-400 dark:text-[#9FB0CC] shrink-0" />
                                )}
                              </button>

                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 flex-wrap text-xs font-medium">
                                  <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${badgeStyle}`}>
                                    {slot.subject}
                                  </span>
                                  <span className="text-[#445369] dark:text-[#B4C8E6] tabular-nums">
                                    {slot.timeRange} ({slot.durationMinutes} dk)
                                  </span>
                                  <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                                    ·
                                  </span>
                                  <span className="text-[#283B54] dark:text-[#E2EBFA]">
                                    {slot.activityType}
                                  </span>
                                </div>
                                <p
                                  className={`text-sm font-semibold ${
                                    isDone ? 'line-through text-[#5A6D88] dark:text-[#9FB0CC]' : 'text-[#0D1B2A] dark:text-white'
                                }`}
                              >
                                Maarif Teması: {slot.mebTopic}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Maarif Subject Breakdown Section */}
      <div className="soft-glass-card rounded-[28px] p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl soft-glass-sub text-[#0D84FF] dark:text-sky-400 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
            Maarif Modeli Ders Bazlı Haftalık Süre &amp; Hedef Temalar
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(schedule.subjectBreakdown || []).map((sb) => {
            const maxHrs = Math.max(
              1,
              ...(schedule.subjectBreakdown || []).map((item) => item.weeklyHours || 1)
            );
            const widthPct = Math.min(100, Math.max(12, Math.round(((sb.weeklyHours || 1) / maxHrs) * 100)));
            return (
              <div
                key={sb.subjectName}
                className="p-4 rounded-3xl soft-glass-sub space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0D1B2A] dark:text-white">{sb.subjectName}</h4>
                  <span className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums whitespace-nowrap">
                    {sb.weeklyHours} Saat / Hafta
                  </span>
                </div>

                {/* Visual Hours Bar */}
                <div className="h-2 w-full rounded-full bg-[#DCE7FA] dark:bg-[#111827] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D84FF]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-[#445369] dark:text-[#9FB0CC] block mb-1.5">
                    Hedef Maarif Temaları / Konuları:
                  </span>
                  <ul className="space-y-1">
                    {(sb.focusedMebTopics || []).map((t, idx) => (
                      <li
                        key={idx}
                        className="text-xs font-normal text-[#283B54] dark:text-[#B4C8E6] leading-snug"
                      >
                        {idx + 1}. {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* LGS & Rehberlik Taktikleri */}
      {schedule.lgsOrStudyTips && schedule.lgsOrStudyTips.length > 0 && (
        <div className="soft-glass-card rounded-[28px] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Rocket className="w-4 h-4 text-[#0D84FF]" />
            <h3 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">Başarı ve Sınav Önerileri</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {schedule.lgsOrStudyTips.map((tip, idx) => (
              <div
                key={idx}
                className="p-3.5 soft-glass-sub rounded-2xl text-xs font-normal text-[#283B54] dark:text-[#B4C8E6] leading-relaxed flex items-start gap-2.5"
              >
                <span className="text-[#0D84FF] dark:text-sky-400 font-bold tabular-nums">{idx + 1}.</span>
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
