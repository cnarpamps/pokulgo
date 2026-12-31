import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import {
  BarChart3,
  Clock,
  CheckCircle2,
  Plus,
  Star,
  Gamepad2,
  CalendarPlus,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { AISchedule, User } from '../types';
import { AppTab } from './HomePage';
import { normalizeGradeKey } from '../data/maarifGamesRegistry';
import {
  loadWeeklyStudyLog,
  addStudyMinutesToDay,
  getTodayTurkishDayName,
  loadCompletedTasksMap,
  loadGamesProgress,
  buildWeeklyHoursChartData,
  buildSubjectSuccessData,
  saveWeeklyStudyLog,
} from '../utils/studyProgress';

import { recordLocalStreakDay } from '../utils/streakStorage';
import { refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';

interface ProgressDashboardProps {
  user: User | null;
  currentSchedule: AISchedule | null;
  activeGrade: string;
  isDarkMode?: boolean;
  onNavigate: (tab: AppTab) => void;
  onPlayGame?: (gameId: string) => void;
  onOpenAuth?: () => void;
  onStreakTouch?: () => void;
}

const SUBJECT_BAR_COLORS: Record<string, string> = {
  Matematik: '#0D84FF',
  'Fen Bilimleri': '#10B981',
  Türkçe: '#F43F5E',
  'Sosyal Bilgiler': '#F97316',
  'T.C. İnkılap Tarihi': '#F97316',
  İngilizce: '#F59E0B',
  'Din Kültürü ve A.B.': '#8B5CF6',
};

const SUBJECT_BAR_COLORS_DARK: Record<string, string> = {
  Matematik: '#38BDF8',
  'Fen Bilimleri': '#34D399',
  Türkçe: '#FB7185',
  'Sosyal Bilgiler': '#FB923C',
  'T.C. İnkılap Tarihi': '#FB923C',
  İngilizce: '#FBBF24',
  'Din Kültürü ve A.B.': '#A78BFA',
};

function HoursTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;
  const fullDay = payload[0]?.payload?.fullDay || label;
  return (
    <div className="rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] shadow-none text-[#0D1B2A] dark:text-white px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-bold text-[#0D84FF] dark:text-sky-400">{fullDay}</div>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="font-medium text-[#5A6D88] dark:text-[#9FB0CC]">{entry.name}:</span>
          <span className="font-bold text-[#0D1B2A] dark:text-white">{entry.value} sa</span>
        </div>
      ))}
    </div>
  );
}

function SubjectTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] shadow-none text-[#0D1B2A] dark:text-white px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-bold text-[#0D84FF] dark:text-sky-400">{item.subject}</div>
      <div className="tabular-nums font-bold text-[#0D1B2A] dark:text-white">
        Konu Başarısı: %{item.basariYuzdesi}
      </div>
      <div className="tabular-nums font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
        Tamamlanan Konu: {item.tamamlananKonu} / {item.toplamKonu}
      </div>
    </div>
  );
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  user,
  currentSchedule,
  activeGrade,
  isDarkMode = false,
  onNavigate,
  onPlayGame,
  onOpenAuth,
  onStreakTouch,
}) => {
  const [studyLog, setStudyLog] = useState(() => loadWeeklyStudyLog());
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>('Matematik');

  const completedTasks = useMemo(() => loadCompletedTasksMap(), []);
  const gamesProgress = useMemo(
    () => (user ? loadGamesProgress(user.id, activeGrade) : {}),
    [user, activeGrade]
  );
  const canLaunchTopicGame = Boolean(
    user && onPlayGame && normalizeGradeKey(user.grade) === normalizeGradeKey(activeGrade)
  );

  const weeklyData = useMemo(
    () => buildWeeklyHoursChartData(currentSchedule, studyLog),
    [currentSchedule, studyLog]
  );

  const subjectData = useMemo(
    () => buildSubjectSuccessData(currentSchedule, activeGrade, gamesProgress, completedTasks),
    [currentSchedule, activeGrade, gamesProgress, completedTasks]
  );

  const todayName = getTodayTurkishDayName();

  const totalPlannedHours =
    Math.round(weeklyData.reduce((s, d) => s + d.planlananSaat, 0) * 10) / 10;
  const totalStudiedHours =
    Math.round(weeklyData.reduce((s, d) => s + d.calisilanSaat, 0) * 10) / 10;

  const totalTopics = subjectData.reduce((s, d) => s + d.toplamKonu, 0);
  const completedTopics = subjectData.reduce((s, d) => s + d.tamamlananKonu, 0);
  const overallSuccess =
    subjectData.length > 0
      ? Math.round(subjectData.reduce((s, d) => s + d.basariYuzdesi, 0) / subjectData.length)
      : 0;

  const activeSubjectDetail =
    subjectData.find((s) => s.subject === selectedSubjectName) || subjectData[0];

  const handleQuickAddStudy = (minutes: number) => {
    const next = addStudyMinutesToDay(todayName, minutes);
    setStudyLog(next);
    recordLocalStreakDay();
    onStreakTouch?.();
    if (user && minutes > 0) {
      const updatedUser: User = {
        ...user,
        totalStudyMinutes: (user.totalStudyMinutes || 0) + minutes,
      };
      refreshStoredAuth(undefined, updatedUser);
      void syncUserProfileToFirestore(updatedUser);
    }
  };

  const handleResetLog = () => {
    saveWeeklyStudyLog({});
    setStudyLog({});
  };

  const gridStroke = isDarkMode ? '#24324B' : '#E2E8F0';
  const axisTickColor = isDarkMode ? '#CBD5E1' : '#475569';
  const yCategoryColor = isDarkMode ? '#F8FAFC' : '#0F172A';
  const plannedBarColor = isDarkMode ? '#334155' : '#CBD5E1';
  const studiedBarColor = isDarkMode ? '#38BDF8' : '#0D84FF';

  return (
    <section aria-label="İlerleme Takip Paneli" className="space-y-3.5 sm:space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400">
            <BarChart3 className="w-4 h-4" />
            <span>Haftalık Performans &amp; Konu Analizi</span>
          </div>
          <h2 className="hyper-title text-xl sm:text-[26px] text-[#0D1B2A] dark:text-white tracking-tight">
            İlerleme Takip Paneli
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleQuickAddStudy(30)}
            className="px-4.5 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer rounded-full transition-colors shadow-none whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Bugüne +30 dk Ekle ({todayName})</span>
          </button>

          {totalStudiedHours > 0 && (
            <button
              type="button"
              onClick={handleResetLog}
              title="Haftalık çalışma kaydını sıfırla"
              className="px-4 py-2 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer rounded-full transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sıfırla</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Dashboard Surface */}
      <div className="soft-glass-card rounded-[30px] overflow-hidden">
        <div className="p-4 sm:p-7 space-y-5 sm:space-y-6">
        {/* 4 KPI Summary Cells */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 pb-4 sm:pb-5 border-b border-[#C4D1E6] dark:border-[#1F2A3E]">
          <div className="p-3.5 sm:p-4 rounded-3xl soft-glass-sub space-y-1">
            <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC] block">
              Haftalık Planlanan
            </span>
            <span className="text-xl sm:text-3xl text-[#0D1B2A] dark:text-white block hyper-num">
              {totalPlannedHours} sa
            </span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] space-y-1">
            <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 block">
              Tamamlanan Çalışma
            </span>
            <span className="text-xl sm:text-3xl text-[#006EE6] dark:text-white block hyper-num">
              {totalStudiedHours} sa
            </span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-3xl bg-amber-100 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-800 space-y-1">
            <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
              Çalışılan Konu
            </span>
            <span className="text-xl sm:text-3xl text-amber-800 dark:text-amber-200 block hyper-num">
              {completedTopics}/{totalTopics}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-3xl bg-emerald-100 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 space-y-1">
            <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block leading-tight">
              Konu Başarısı ({activeGrade})
            </span>
            <span className="text-xl sm:text-3xl text-emerald-800 dark:text-emerald-200 block hyper-num">
              %{overallSuccess}
            </span>
          </div>
        </div>

        {/* Empty State Guide */}
        {!currentSchedule && totalStudiedHours === 0 && completedTopics === 0 && (
          <div className="rounded-3xl soft-glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#445369] dark:text-[#B4C8E6] leading-relaxed font-medium">
              Henüz planlı çalışma veya konu verin yok. Program oluşturduğunda, Pomodoro oturumu tamamladığında veya Maarif oyunlarını oynadığında grafiklerin otomatik dolacak!
            </p>
            <button
              type="button"
              onClick={() => onNavigate('creator')}
              className="px-4.5 py-2 bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer rounded-full shadow-none whitespace-nowrap transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span>İlk Programı Kur</span>
            </button>
          </div>
        )}

        {/* Two Recharts Panels Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Chart 1: Weekly Study Hours */}
          <div className="lg:col-span-7 soft-glass-sub rounded-3xl p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-[#0D84FF] dark:text-sky-400 shrink-0" />
                <h3 className="text-xs sm:text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                  Haftalık Çalışma Saatleri (Pzt – Paz)
                </h3>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-full soft-glass-card text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  className={`px-3 py-1 rounded-full cursor-pointer transition-colors font-bold ${
                    chartType === 'bar'
                      ? 'bg-[#0D84FF] text-white'
                      : 'text-[#5A6D88] dark:text-[#9FB0CC] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Çubuk
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('area')}
                  className={`px-3 py-1 rounded-full cursor-pointer transition-colors font-bold ${
                    chartType === 'area'
                      ? 'bg-[#0D84FF] text-white'
                      : 'text-[#5A6D88] dark:text-[#9FB0CC] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Alan
                </button>
              </div>
            </div>

            <div className="h-[220px] sm:h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: axisTickColor, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: axisTickColor, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      unit="s"
                    />
                    <Tooltip content={<HoursTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px', color: axisTickColor, fontWeight: 700 }} />
                    <Bar
                      dataKey="planlananSaat"
                      name="Planlanan (sa)"
                      fill={plannedBarColor}
                      radius={[8, 8, 0, 0]}
                      maxBarSize={26}
                    />
                    <Bar
                      dataKey="calisilanSaat"
                      name="Tamamlanan (sa)"
                      fill={studiedBarColor}
                      radius={[8, 8, 0, 0]}
                      maxBarSize={26}
                    />
                  </BarChart>
                ) : (
                  <AreaChart data={weeklyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: axisTickColor, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: axisTickColor, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      unit="s"
                    />
                    <Tooltip content={<HoursTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px', color: axisTickColor, fontWeight: 700 }} />
                    <Area
                      type="monotone"
                      dataKey="planlananSaat"
                      name="Planlanan (sa)"
                      stroke={plannedBarColor}
                      strokeWidth={2}
                      fill={isDarkMode ? '#1E293B' : '#E2E8F0'}
                    />
                    <Area
                      type="monotone"
                      dataKey="calisilanSaat"
                      name="Tamamlanan (sa)"
                      stroke={studiedBarColor}
                      strokeWidth={3}
                      fill={isDarkMode ? '#143354' : '#DBEAFE'}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Success Rate by Subject */}
          <div className="lg:col-span-5 soft-glass-sub rounded-3xl p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#0D84FF] dark:text-sky-400 shrink-0" />
                <h3 className="text-xs sm:text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                  Derslere Göre Konu Başarısı (%)
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
                {activeGrade}
              </span>
            </div>

            <div className="h-[220px] sm:h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: axisTickColor, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="shortSubject"
                    width={66}
                    tick={{ fontSize: 11, fill: yCategoryColor, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<SubjectTooltip />} />
                  <Bar dataKey="basariYuzdesi" name="Başarı (%)" radius={[0, 8, 8, 0]} maxBarSize={20}>
                    {subjectData.map((entry) => (
                      <Cell
                        key={entry.subject}
                        fill={
                          (isDarkMode ? SUBJECT_BAR_COLORS_DARK : SUBJECT_BAR_COLORS)[entry.subject] ||
                          studiedBarColor
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Topic-Level Success Explorer */}
        {activeSubjectDetail && (
          <div className="pt-5 border-t border-[#C4D1E6] dark:border-[#1F2A3E] space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A6D88] dark:text-[#9FB0CC]">
                Konulara Göre Başarı Detayı:
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {subjectData.map((s) => (
                  <button
                    key={s.subject}
                    type="button"
                    onClick={() => setSelectedSubjectName(s.subject)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      activeSubjectDetail.subject === s.subject
                        ? 'bg-[#0D84FF] border-[#0D84FF] text-white shadow-sm'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:border-[#0D84FF]'
                    }`}
                  >
                    {s.shortSubject} (%{s.basariYuzdesi})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeSubjectDetail.topics.map((topic) => (
                <div
                  key={topic.topicName}
                  className="p-3.5 rounded-3xl soft-glass-sub flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#0D1B2A] dark:text-white font-bold truncate">
                        {topic.topicName}
                      </span>
                      <span className="text-[#0D84FF] dark:text-sky-400 font-extrabold tabular-nums shrink-0">
                        %{topic.masteryPercent}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DCE7FA] dark:bg-[#151F32] overflow-hidden">
                      <div
                        className="h-full bg-[#0D84FF] rounded-full transition-all duration-300"
                        style={{ width: `${topic.masteryPercent}%` }}
                      />
                    </div>
                  </div>

                  {topic.stars > 0 ? (
                    <span className="flex items-center gap-0.5 shrink-0" title={`${topic.stars}/3 Yıldız`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= topic.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </span>
                  ) : topic.gameId && canLaunchTopicGame ? (
                    <button
                      type="button"
                      onClick={() => onPlayGame!(topic.gameId!)}
                      className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer shadow-sm transition-colors"
                    >
                      <Gamepad2 className="w-3 h-3" />
                      <span>Oyna</span>
                    </button>
                  ) : topic.gameId && !user && onOpenAuth ? (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      title="Oyunları açmak için kayıt ol veya giriş yap"
                      className="px-3.5 py-1.5 rounded-full soft-glass-card hover:bg-[#0D84FF] text-[#445369] dark:text-[#B4C8E6] hover:text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    >
                      <Lock className="w-2.5 h-2.5" />
                      <span>Kayıt Özel</span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] shrink-0">
                      {topic.scheduledDone ? 'Planlandı' : 'Bekliyor'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>
    </section>
  );
};
