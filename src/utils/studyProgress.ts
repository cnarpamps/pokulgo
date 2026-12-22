import { AISchedule, MEB_GRADES_DATA } from '../types';
import {
  findTopicGame,
  getGamesProgressStorageKey,
  normalizeGradeKey,
} from '../data/maarifGamesRegistry';
import type { GameProgressRecord } from '../components/GamePlayArena';

export const STUDY_LOG_STORAGE_KEY = 'okulgo_weekly_study_log_v1';
export const COMPLETED_TASKS_STORAGE_KEY = 'okulgo_completed_tasks_v1';
export const GAMES_PROGRESS_STORAGE_KEY = 'okulgo_grade7_games_progress_v1';

export const WEEKDAYS_TR = [
  { full: 'Pazartesi', short: 'Pzt' },
  { full: 'Salı', short: 'Sal' },
  { full: 'Çarşamba', short: 'Çar' },
  { full: 'Perşembe', short: 'Per' },
  { full: 'Cuma', short: 'Cum' },
  { full: 'Cumartesi', short: 'Cmt' },
  { full: 'Pazar', short: 'Paz' },
] as const;

export type WeeklyStudyLog = Record<string, number>; // full day name -> minutes

export function getTodayTurkishDayName(): string {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const map = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  return map[jsDay] || 'Pazartesi';
}

export function loadWeeklyStudyLog(): WeeklyStudyLog {
  try {
    const raw = localStorage.getItem(STUDY_LOG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveWeeklyStudyLog(log: WeeklyStudyLog): void {
  try {
    localStorage.setItem(STUDY_LOG_STORAGE_KEY, JSON.stringify(log));
  } catch {
    // ignore storage errors
  }
}

export function addStudyMinutesToDay(dayName: string, deltaMinutes: number): WeeklyStudyLog {
  const current = loadWeeklyStudyLog();
  const nextVal = Math.max(0, Math.round((current[dayName] || 0) + deltaMinutes));
  const updated: WeeklyStudyLog = { ...current, [dayName]: nextVal };
  saveWeeklyStudyLog(updated);
  return updated;
}

export function loadCompletedTasksMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(COMPLETED_TASKS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCompletedTasksMap(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(COMPLETED_TASKS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function loadGamesProgress(
  userId?: string | null,
  grade?: string | null
): Record<string, GameProgressRecord> {
  if (!userId) return {};
  try {
    const key = getGamesProgressStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    if (normalizeGradeKey(grade) === '7. Sınıf') {
      const legacy = localStorage.getItem(GAMES_PROGRESS_STORAGE_KEY);
      return legacy ? JSON.parse(legacy) : {};
    }
    return {};
  } catch {
    return {};
  }
}

export interface WeeklyHoursPoint {
  day: string;
  fullDay: string;
  planlananSaat: number;
  calisilanSaat: number;
}

export function buildWeeklyHoursChartData(
  schedule: AISchedule | null,
  studyLog: WeeklyStudyLog
): WeeklyHoursPoint[] {
  return WEEKDAYS_TR.map(({ full, short }) => {
    const dayObj = schedule?.weeklyDays?.find(
      (d) => d.dayName.toLowerCase().includes(full.toLowerCase())
    );
    const plannedMinutes = (dayObj?.timeSlots || []).reduce(
      (sum, slot) => sum + (Number(slot.durationMinutes) || 0),
      0
    );
    const loggedMinutes = Number(studyLog[full] || 0);

    return {
      day: short,
      fullDay: full,
      planlananSaat: Math.round((plannedMinutes / 60) * 10) / 10,
      calisilanSaat: Math.round((loggedMinutes / 60) * 10) / 10,
    };
  });
}

export interface TopicSuccessItem {
  topicName: string;
  gameId?: string;
  stars: number; // 0-3
  bestScore: number;
  scheduledDone: boolean;
  masteryPercent: number;
}

export interface SubjectSuccessPoint {
  subject: string;
  shortSubject: string;
  basariYuzdesi: number;
  tamamlananKonu: number;
  toplamKonu: number;
  haftalikSaat: number;
  topics: TopicSuccessItem[];
}

function shortenSubject(name: string): string {
  if (name.includes('Din')) return 'Din K.';
  if (name.includes('Sosyal')) return 'Sosyal';
  if (name.includes('İnkılap')) return 'İnkılap';
  if (name.includes('Fen')) return 'Fen Bil.';
  if (name.includes('Matematik')) return 'Matematik';
  if (name.includes('Türkçe')) return 'Türkçe';
  if (name.includes('İngilizce')) return 'İngilizce';
  return name.slice(0, 9);
}

export function buildSubjectSuccessData(
  schedule: AISchedule | null,
  activeGrade: string,
  gamesProgress: Record<string, GameProgressRecord>,
  completedTasks: Record<string, boolean>
): SubjectSuccessPoint[] {
  const gradeData = MEB_GRADES_DATA[activeGrade] || MEB_GRADES_DATA['7. Sınıf'];

  // Collect completed schedule topics per subject
  const completedTopicsBySubject: Record<string, Set<string>> = {};
  if (schedule?.weeklyDays) {
    schedule.weeklyDays.forEach((day) => {
      (day.timeSlots || []).forEach((slot, sIdx) => {
        const key = `${day.dayName}_${sIdx}`;
        if (completedTasks[key]) {
          const subj = slot.subject;
          if (!completedTopicsBySubject[subj]) completedTopicsBySubject[subj] = new Set();
          completedTopicsBySubject[subj].add((slot.mebTopic || '').toLowerCase());
        }
      });
    });
  }

  return gradeData.subjects.map((subj) => {
    const breakdownEntry = schedule?.subjectBreakdown?.find(
      (b) => b.subjectName.toLowerCase() === subj.name.toLowerCase()
    );
    const haftalikSaat = breakdownEntry ? Number(breakdownEntry.weeklyHours) || 0 : 0;

    const topics: TopicSuccessItem[] = subj.keyTopics.map((topicName) => {
      const matchedGame = findTopicGame(activeGrade, subj.name, topicName);
      const gameRec = matchedGame ? gamesProgress[matchedGame.id] : undefined;
      const stars = gameRec?.stars || 0;
      const bestScore = gameRec?.bestScore || 0;

      const doneSet = completedTopicsBySubject[subj.name];
      const scheduledDone = Boolean(
        doneSet &&
          Array.from(doneSet).some(
            (t) =>
              t.includes(topicName.toLowerCase().slice(0, 12)) ||
              topicName.toLowerCase().includes(t.slice(0, 12))
          )
      );

      let masteryPercent = 0;
      if (stars > 0) {
        masteryPercent = Math.round((stars / 3) * 100);
      } else if (scheduledDone) {
        masteryPercent = 75;
      }

      return {
        topicName,
        gameId: matchedGame?.id,
        stars,
        bestScore,
        scheduledDone,
        masteryPercent,
      };
    });

    const toplamKonu = topics.length;
    const tamamlananKonu = topics.filter((t) => t.masteryPercent > 0).length;
    const basariYuzdesi =
      toplamKonu > 0
        ? Math.round(topics.reduce((sum, t) => sum + t.masteryPercent, 0) / toplamKonu)
        : 0;

    return {
      subject: subj.name,
      shortSubject: shortenSubject(subj.name),
      basariYuzdesi,
      tamamlananKonu,
      toplamKonu,
      haftalikSaat,
      topics,
    };
  });
}
