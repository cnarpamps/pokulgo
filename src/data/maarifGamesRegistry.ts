import { MaarifTopicGame } from './grade7GamesData';
import { GRADE_5_TOPIC_GAMES } from './grade5GamesData';
import { GRADE_6_TOPIC_GAMES } from './grade6GamesData';
import { GRADE_7_TOPIC_GAMES } from './grade7GamesData';
import { GRADE_8_TOPIC_GAMES } from './grade8GamesData';
import { expandGradeGamesToThreePerTopic } from './expandTopicGames';

export type MaarifGradeKey = '5. Sınıf' | '6. Sınıf' | '7. Sınıf' | '8. Sınıf (LGS)';

export function normalizeGradeKey(grade?: string | null): MaarifGradeKey {
  const g = (grade || '').toLowerCase();
  if (g.includes('5')) return '5. Sınıf';
  if (g.includes('6')) return '6. Sınıf';
  if (g.includes('8')) return '8. Sınıf (LGS)';
  return '7. Sınıf';
}

export const MAARIF_GAMES_BY_GRADE: Record<MaarifGradeKey, MaarifTopicGame[]> = {
  '5. Sınıf': expandGradeGamesToThreePerTopic(GRADE_5_TOPIC_GAMES, '5. Sınıf'),
  '6. Sınıf': expandGradeGamesToThreePerTopic(GRADE_6_TOPIC_GAMES, '6. Sınıf'),
  '7. Sınıf': expandGradeGamesToThreePerTopic(
    GRADE_7_TOPIC_GAMES.map((g) => ({ ...g, grade: '7. Sınıf' })),
    '7. Sınıf'
  ),
  '8. Sınıf (LGS)': expandGradeGamesToThreePerTopic(GRADE_8_TOPIC_GAMES, '8. Sınıf (LGS)'),
};

export const TOTAL_MAARIF_GAMES_COUNT = Object.values(MAARIF_GAMES_BY_GRADE).reduce(
  (sum, list) => sum + list.length,
  0
);

export function getGamesForGrade(grade?: string | null): MaarifTopicGame[] {
  const key = normalizeGradeKey(grade);
  return MAARIF_GAMES_BY_GRADE[key] || [];
}

export function findTopicGames(
  grade: string | undefined | null,
  subject: string,
  topicName: string
): MaarifTopicGame[] {
  const list = getGamesForGrade(grade);
  return list.filter((g) => g.subject === subject && g.topicName === topicName);
}

export function findTopicGame(
  grade: string | undefined | null,
  subject: string,
  topicName: string
): MaarifTopicGame | undefined {
  return findTopicGames(grade, subject, topicName)[0];
}

export function getGamesProgressStorageKey(userId?: string | null): string {
  return userId ? `okulgo_maarif_games_progress_v1_${userId}` : 'okulgo_grade7_games_progress_v1';
}
