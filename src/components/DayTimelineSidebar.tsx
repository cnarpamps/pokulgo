import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Plus, Clock, ArrowRight } from 'lucide-react';
import type { AISchedule, TimeSlot } from '../types';
import type { AppTab } from './HomePage';

interface DayTimelineSidebarProps {
  currentSchedule: AISchedule | null;
  onNavigate: (tab: AppTab) => void;
}

const WEEKDAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const WEEKDAY_FULL = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

const START_HOUR = 8;
const END_HOUR = 23;
const HOUR_HEIGHT = 40; // compact airy hourly rhythm

interface ParsedSlot {
  slot: TimeSlot;
  startMinutes: number;
  endMinutes: number;
  idx: number;
}

function getMondayOfWeek(base: Date): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const jsDay = d.getDay(); // 0=Sun, 1=Mon
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + diff);
  return d;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseTimeRangeToMinutes(
  timeRange: string,
  durationMinutes: number
): { start: number; end: number } | null {
  const matches = timeRange.match(/(\d{1,2})[:.](\d{2})/g);
  if (!matches || matches.length === 0) return null;

  const toMins = (t: string) => {
    const [h, m] = t.split(/[:.]/).map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };

  const start = toMins(matches[0]);
  if (start === null) return null;

  if (matches.length >= 2) {
    const end = toMins(matches[1]);
    if (end !== null && end > start) {
      return { start, end };
    }
  }
  const dur = Math.max(20, Number(durationMinutes) || 40);
  return { start, end: Math.min(24 * 60, start + dur) };
}

function normalizeTurkishDay(str: string): string {
  return str.trim().toLocaleLowerCase('tr-TR');
}

const SLOT_TINTS = [
  'bg-[#D8EAFF]/90 dark:bg-[#0B69E3]/30 border-[#0B69E3]/28 dark:border-[#82BFFF]/35 text-[#06285A] dark:text-[#EAF2FF]',
  'bg-[#E6E0FF]/90 dark:bg-[#5E5699]/35 border-[#5E5699]/26 dark:border-[#C9BFFF]/35 text-[#1E174E] dark:text-[#F0ECFF]',
  'bg-[#DCE7FF]/90 dark:bg-[#2B4678]/45 border-[#435E91]/26 dark:border-[#ADC6FF]/35 text-[#0B2352] dark:text-[#EAF2FF]',
];

export const DayTimelineSidebar: React.FC<DayTimelineSidebarProps> = ({
  currentSchedule,
  onNavigate,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedOffset, setSelectedOffset] = useState<number>(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 6 : jsDay - 1;
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const weekDates = useMemo(() => {
    const monday = getMondayOfWeek(now);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [now]);

  const selectedDate = weekDates[selectedOffset] || now;
  const selectedIsToday = isSameCalendarDay(selectedDate, now);
  const selectedDayName = WEEKDAY_FULL[selectedOffset] || 'Pazartesi';

  const monthHeading = useMemo(() => {
    const raw = new Intl.DateTimeFormat('tr-TR', { month: 'long' }).format(selectedDate);
    return raw.charAt(0).toLocaleUpperCase('tr-TR') + raw.slice(1);
  }, [selectedDate]);

  const parsedSlots = useMemo<ParsedSlot[]>(() => {
    if (!currentSchedule?.weeklyDays?.length) return [];
    const target = normalizeTurkishDay(selectedDayName);
    const dayEntry = currentSchedule.weeklyDays.find((d) =>
      normalizeTurkishDay(d.dayName).includes(target)
    );
    if (!dayEntry?.timeSlots?.length) return [];

    const out: ParsedSlot[] = [];
    dayEntry.timeSlots.forEach((slot, idx) => {
      const range = parseTimeRangeToMinutes(slot.timeRange || '', slot.durationMinutes);
      if (!range) return;
      out.push({
        slot,
        startMinutes: range.start,
        endMinutes: range.end,
        idx,
      });
    });
    return out.sort((a, b) => a.startMinutes - b.startMinutes);
  }, [currentSchedule, selectedDayName]);

  const hours = useMemo(
    () => Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i),
    []
  );

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const minTimelineMinutes = START_HOUR * 60;
  const maxTimelineMinutes = (END_HOUR + 1) * 60;
  const showNowLine =
    selectedIsToday && nowMinutes >= minTimelineMinutes && nowMinutes <= maxTimelineMinutes;
  const nowTopPx = ((nowMinutes - minTimelineMinutes) / 60) * HOUR_HEIGHT;

  const totalHeightPx = hours.length * HOUR_HEIGHT;

  const handleResetToday = () => {
    const jsDay = now.getDay();
    setSelectedOffset(jsDay === 0 ? 6 : jsDay - 1);
  };

  return (
    <aside
      aria-label="Günlük Takvim ve Zaman Çizelgesi"
      className="flex flex-col w-full rounded-[28px] soft-glass-card border border-white/85 dark:border-[#82BFFF]/22 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_12px_30px_-16px_rgba(11,105,227,0.18)] max-h-[calc(100vh-92px)]"
    >
      {/* Month Header */}
      <div className="flex items-center justify-between gap-2 px-1 pb-3">
        <h2 className="text-[20px] font-extrabold tracking-tight text-[#0F1E36] dark:text-[#EAF2FF]">
          {monthHeading}
        </h2>
        <div className="flex items-center gap-1.5">
          {!selectedIsToday && (
            <button
              type="button"
              onClick={handleResetToday}
              className="px-2.5 py-1 rounded-full hyper-capsule-glass text-[10.5px] font-bold text-[#0B69E3] dark:text-[#82BFFF] cursor-pointer"
            >
              Bugün
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('view')}
            title="Ders Programını Aç"
            className="w-8 h-8 rounded-full hyper-capsule-glass flex items-center justify-center text-[#415572] dark:text-[#B4C8E6] hover:text-[#0B69E3] dark:hover:text-[#82BFFF] cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Strip */}
      <div className="grid grid-cols-7 gap-1 pb-3 border-b border-[#0B69E3]/10 dark:border-white/10">
        {weekDates.map((d, idx) => {
          const isSelected = idx === selectedOffset;
          const isToday = isSameCalendarDay(d, now);
          return (
            <button
              key={WEEKDAY_SHORT[idx]}
              type="button"
              onClick={() => setSelectedOffset(idx)}
              className="flex flex-col items-center gap-1.5 py-1 rounded-2xl cursor-pointer transition-colors hover:bg-white/45 dark:hover:bg-white/6"
            >
              <span
                className={`text-[10.5px] font-bold leading-none ${
                  isSelected
                    ? 'text-[#0B69E3] dark:text-[#82BFFF]'
                    : 'text-[#64748B] dark:text-[#9CB2D4]'
                }`}
              >
                {WEEKDAY_SHORT[idx]}
              </span>
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-extrabold tabular-nums transition-all ${
                  isSelected
                    ? 'bg-[#0B69E3] dark:bg-[#82BFFF] text-white dark:text-[#06285A] shadow-[0_4px_12px_-3px_rgba(11,105,227,0.5)]'
                    : isToday
                    ? 'border border-[#0B69E3]/55 dark:border-[#82BFFF]/55 text-[#0B69E3] dark:text-[#82BFFF]'
                    : 'text-[#0F1E36] dark:text-[#EAF2FF]'
                }`}
              >
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Hourly Timeline */}
      <div className="flex-1 overflow-y-auto no-scrollbar pt-3 pb-2 pr-0.5">
        <div className="relative" style={{ height: `${totalHeightPx}px` }}>
          {/* Hour guide lines */}
          {hours.map((hour, i) => (
            <div
              key={hour}
              className="absolute left-0 right-0 flex items-start gap-2 pointer-events-none"
              style={{ top: `${i * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
            >
              <span className="w-7 text-[10px] font-semibold text-[#64748B] dark:text-[#8CA4C9] tabular-nums -mt-1.5 shrink-0 text-right">
                {String(hour).padStart(2, '0')}
              </span>
              <div className="flex-1 border-t border-[#0B69E3]/8 dark:border-white/8" />
            </div>
          ))}

          {/* Scheduled study blocks */}
          {parsedSlots.map(({ slot, startMinutes, endMinutes, idx }) => {
            const clampedStart = Math.max(minTimelineMinutes, startMinutes);
            const clampedEnd = Math.min(maxTimelineMinutes, Math.max(clampedStart + 30, endMinutes));
            if (clampedEnd <= minTimelineMinutes || clampedStart >= maxTimelineMinutes) return null;
            const topPx = ((clampedStart - minTimelineMinutes) / 60) * HOUR_HEIGHT + 2;
            const heightPx = Math.max(
              32,
              ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT - 4
            );
            const tint = SLOT_TINTS[idx % SLOT_TINTS.length];
            return (
              <button
                key={`${slot.timeRange}-${slot.subject}-${idx}`}
                type="button"
                onClick={() => onNavigate('view')}
                style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                title={`${slot.subject} · ${slot.mebTopic || slot.activityType}`}
                className={`absolute left-9 right-0 rounded-[14px] border px-2.5 py-1.5 text-left overflow-hidden cursor-pointer transition-transform active:scale-[0.98] hover:brightness-98 ${tint}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-extrabold leading-tight truncate">
                    {slot.subject}
                  </span>
                  <span className="text-[9.5px] font-bold opacity-75 shrink-0 tabular-nums">
                    {slot.durationMinutes} dk
                  </span>
                </div>
                {heightPx >= 42 && (
                  <p className="text-[10px] font-medium opacity-80 leading-tight truncate mt-0.5">
                    {slot.mebTopic || slot.activityType}
                  </p>
                )}
              </button>
            );
          })}

          {/* Current-time okulGO blue horizontal line */}
          {showNowLine && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-7 right-0 z-20 flex items-center"
              style={{ top: `${nowTopPx}px`, transform: 'translateY(-50%)' }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#0B69E3] dark:bg-[#82BFFF] shadow-[0_0_0_3px_rgba(11,105,227,0.18)] shrink-0" />
              <div className="flex-1 h-[2px] bg-[#0B69E3] dark:bg-[#82BFFF] rounded-full" />
            </div>
          )}
        </div>
      </div>

      {/* Subtle Footer Action */}
      <div className="pt-2.5 mt-1 border-t border-[#0B69E3]/10 dark:border-white/10">
        {parsedSlots.length > 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('view')}
            className="w-full h-9 rounded-full hyper-capsule-glass px-3 flex items-center justify-between gap-2 text-[11.5px] font-bold text-[#0B69E3] dark:text-[#82BFFF] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{parsedSlots.length} ders planlandı</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('creator')}
            className="w-full h-9 rounded-full bg-[#0B69E3] hover:bg-[#0854BA] dark:bg-[#82BFFF] dark:hover:bg-[#A8D2FF] text-white dark:text-[#06285A] px-3 flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold cursor-pointer shadow-[0_6px_16px_-6px_rgba(11,105,227,0.45)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>{selectedDayName} için plan ekle</span>
          </button>
        )}
      </div>
    </aside>
  );
};
