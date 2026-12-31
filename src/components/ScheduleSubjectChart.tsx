import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BarChart3, Clock, CheckCircle2, Award, Layers } from 'lucide-react';
import { AISchedule } from '../types';

interface ScheduleSubjectChartProps {
  schedule: AISchedule;
  completedTasks: Record<string, boolean>;
  isDarkMode?: boolean;
}

interface SubjectStudyDatum {
  subject: string;
  shortSubject: string;
  plannedMinutes: number;
  completedMinutes: number;
  plannedHours: number;
  completedHours: number;
  sessionCount: number;
  completedSessions: number;
}

const SUBJECT_COLORS_LIGHT: Record<string, string> = {
  matematik: '#0D84FF',
  fen: '#10B981',
  türkçe: '#F59E0B',
  sosyal: '#8B5CF6',
  inkılap: '#8B5CF6',
  tarih: '#EF4444',
  ingilizce: '#0EA5E9',
  din: '#6366F1',
};

const SUBJECT_COLORS_DARK: Record<string, string> = {
  matematik: '#38BDF8',
  fen: '#34D399',
  türkçe: '#FBBF24',
  sosyal: '#A78BFA',
  inkılap: '#A78BFA',
  tarih: '#F87171',
  ingilizce: '#60A5FA',
  din: '#818CF8',
};

const FALLBACK_COLORS_LIGHT = ['#0D84FF', '#10B981', '#F59E0B', '#8B5CF6', '#0EA5E9', '#EF4444'];
const FALLBACK_COLORS_DARK = ['#38BDF8', '#34D399', '#FBBF24', '#A78BFA', '#60A5FA', '#F87171'];

function getSubjectColor(subject: string, index: number, isDarkMode: boolean): string {
  const lower = subject.toLocaleLowerCase('tr-TR');
  const map = isDarkMode ? SUBJECT_COLORS_DARK : SUBJECT_COLORS_LIGHT;
  for (const [key, color] of Object.entries(map)) {
    if (lower.includes(key)) return color;
  }
  const palette = isDarkMode ? FALLBACK_COLORS_DARK : FALLBACK_COLORS_LIGHT;
  return palette[index % palette.length];
}

function shortenSubjectLabel(name: string): string {
  const lower = name.toLocaleLowerCase('tr-TR');
  if (lower.includes('din')) return 'Din K.';
  if (lower.includes('sosyal')) return 'Sosyal B.';
  if (lower.includes('inkılap')) return 'İnkılap';
  if (lower.includes('fen')) return 'Fen Bil.';
  if (lower.includes('matematik')) return 'Matematik';
  if (lower.includes('türkçe')) return 'Türkçe';
  if (lower.includes('ingilizce')) return 'İngilizce';
  return name.length > 11 ? `${name.slice(0, 10)}…` : name;
}

function SubjectTimeTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ payload?: SubjectStudyDatum }>;
  unit: 'hours' | 'minutes';
}) {
  if (!active || !payload || !payload.length || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  const completionPct =
    item.plannedMinutes > 0
      ? Math.min(100, Math.round((item.completedMinutes / item.plannedMinutes) * 100))
      : 0;

  return (
    <div className="rounded-3xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-white px-4 py-3 text-xs shadow-none space-y-1.5 min-w-[190px]">
      <div className="font-bold text-[#0D84FF] dark:text-sky-400">{item.subject}</div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="font-medium text-[#5A6D88] dark:text-[#9FB0CC]">Planlanan Süre:</span>
        <span className="font-bold text-[#0D1B2A] dark:text-white">
          {unit === 'hours' ? `${item.plannedHours} sa` : `${item.plannedMinutes} dk`}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="font-medium text-[#5A6D88] dark:text-[#9FB0CC]">Tamamlanan:</span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          {unit === 'hours' ? `${item.completedHours} sa` : `${item.completedMinutes} dk`} (%{completionPct})
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums pt-1 border-t border-[#C4D1E6] dark:border-[#2E4163] text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
        <span>Oturum Sayısı:</span>
        <span>
          {item.completedSessions}/{item.sessionCount}
        </span>
      </div>
    </div>
  );
}

export const ScheduleSubjectChart: React.FC<ScheduleSubjectChartProps> = ({
  schedule,
  completedTasks,
  isDarkMode = false,
}) => {
  const [unit, setUnit] = useState<'hours' | 'minutes'>('hours');

  const chartData = useMemo<SubjectStudyDatum[]>(() => {
    const map = new Map<
      string,
      {
        subject: string;
        plannedMinutes: number;
        completedMinutes: number;
        sessionCount: number;
        completedSessions: number;
      }
    >();

    (schedule.weeklyDays || []).forEach((day) => {
      (day.timeSlots || []).forEach((slot, sIdx) => {
        const subjectName = (slot.subject || '').trim();
        if (!subjectName) return;
        const key = subjectName.toLocaleLowerCase('tr-TR');
        const duration = Math.max(0, Number(slot.durationMinutes) || 0);
        const taskId = `${day.dayName}_${sIdx}`;
        const isDone = Boolean(completedTasks[taskId]);

        const existing = map.get(key) || {
          subject: subjectName,
          plannedMinutes: 0,
          completedMinutes: 0,
          sessionCount: 0,
          completedSessions: 0,
        };

        existing.plannedMinutes += duration;
        existing.sessionCount += 1;
        if (isDone) {
          existing.completedMinutes += duration;
          existing.completedSessions += 1;
        }
        map.set(key, existing);
      });
    });

    (schedule.subjectBreakdown || []).forEach((sb) => {
      const subjectName = (sb.subjectName || '').trim();
      if (!subjectName) return;
      const key = subjectName.toLocaleLowerCase('tr-TR');
      const existing = map.get(key);
      const breakdownMinutes = Math.max(0, Math.round((Number(sb.weeklyHours) || 0) * 60));

      if (!existing) {
        map.set(key, {
          subject: subjectName,
          plannedMinutes: breakdownMinutes,
          completedMinutes: 0,
          sessionCount: 0,
          completedSessions: 0,
        });
      } else if (existing.plannedMinutes === 0 && breakdownMinutes > 0) {
        existing.plannedMinutes = breakdownMinutes;
      }
    });

    return Array.from(map.values())
      .filter((item) => item.plannedMinutes > 0)
      .sort((a, b) => b.plannedMinutes - a.plannedMinutes)
      .map((item) => ({
        ...item,
        shortSubject: shortenSubjectLabel(item.subject),
        plannedHours: Math.round((item.plannedMinutes / 60) * 10) / 10,
        completedHours: Math.round((item.completedMinutes / 60) * 10) / 10,
      }));
  }, [schedule, completedTasks]);

  if (chartData.length === 0) return null;

  const totalPlannedMinutes = chartData.reduce((s, d) => s + d.plannedMinutes, 0);
  const totalCompletedMinutes = chartData.reduce((s, d) => s + d.completedMinutes, 0);
  const totalPlannedHours = Math.round((totalPlannedMinutes / 60) * 10) / 10;
  const totalCompletedHours = Math.round((totalCompletedMinutes / 60) * 10) / 10;
  const topSubject = chartData[0];

  const gridStroke = isDarkMode ? '#1E293B' : '#E2E8F0';
  const tickColor = isDarkMode ? '#94A3B8' : '#64748B';

  return (
    <section
      aria-label="Derslere Göre Çalışma Süresi Paneli"
      className="no-print soft-glass-card rounded-[28px] overflow-hidden"
    >
      <div className="p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0D84FF] dark:text-sky-400">
            <BarChart3 className="w-4 h-4" />
            <span>Programım · Ders Dağılımı Analizi</span>
          </div>
          <h2 className="hyper-title text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white tracking-tight">
            Derslere Göre Çalışma Süresi
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full soft-glass-sub self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUnit('hours')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              unit === 'hours'
                ? 'bg-[#0D84FF] text-white shadow-sm'
                : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Saat (sa)
          </button>
          <button
            type="button"
            onClick={() => setUnit('minutes')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              unit === 'minutes'
                ? 'bg-[#0D84FF] text-white shadow-sm'
                : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Dakika (dk)
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-3xl soft-glass-sub space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0D84FF] dark:text-sky-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Toplam Planlanan</span>
          </div>
          <span className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white block hyper-num">
            {unit === 'hours' ? `${totalPlannedHours} sa` : `${totalPlannedMinutes} dk`}
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Tamamlanan Süre</span>
          </div>
          <span className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white block hyper-num">
            {unit === 'hours' ? `${totalCompletedHours} sa` : `${totalCompletedMinutes} dk`}
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            <Award className="w-3.5 h-3.5" />
            <span>En Yoğun Ders</span>
          </div>
          <span className="text-sm sm:text-base font-extrabold text-[#0D1B2A] dark:text-white block truncate">
            {topSubject.subject}
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-sky-50 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0D84FF] dark:text-sky-400">
            <Layers className="w-3.5 h-3.5" />
            <span>Programdaki Ders</span>
          </div>
          <span className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white block hyper-num">
            {chartData.length} Ders
          </span>
        </div>
      </div>

      {/* BarChart */}
      <div className="soft-glass-sub rounded-3xl p-4 sm:p-5">
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="shortSubject"
                tick={{ fontSize: 11, fill: tickColor }}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis
                tick={{ fontSize: 11, fill: tickColor }}
                axisLine={false}
                tickLine={false}
                unit={unit === 'hours' ? ' sa' : ' dk'}
              />
              <Tooltip
                cursor={{ fill: isDarkMode ? '#1D2A42' : '#E0F2FE' }}
                content={<SubjectTimeTooltip unit={unit} />}
              />
              <Bar
                dataKey={unit === 'hours' ? 'plannedHours' : 'plannedMinutes'}
                name={unit === 'hours' ? 'Planlanan (sa)' : 'Planlanan (dk)'}
                radius={[8, 8, 0, 0]}
                maxBarSize={44}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.subject}
                    fill={getSubjectColor(entry.subject, idx, isDarkMode)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      </div>
    </section>
  );
};
