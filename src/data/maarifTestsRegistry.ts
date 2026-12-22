import {
  MaarifSubjectName,
  MaarifTopicGame,
  VisualLabChallenge,
} from './grade7GamesData';
import { getGamesForGrade, MaarifGradeKey, normalizeGradeKey } from './maarifGamesRegistry';
import { GRADE7_MATH_ORDERED_TESTS } from './grade7MathOrderedTests';
import { GRADE7_TURKCE_ORDERED_TESTS } from './grade7TurkceOrderedTests';
import { GRADE7_DIN_ORDERED_TESTS } from './grade7DinOrderedTests';
import { GRADE7_FEN_ORDERED_TESTS } from './grade7FenOrderedTests';

export interface MaarifTestQuestion {
  id: string;
  subject: MaarifSubjectName;
  topicName: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  visualChallenge?: VisualLabChallenge;
}

export interface MaarifTest {
  id: string;
  grade: MaarifGradeKey;
  subject: MaarifSubjectName | 'Karma Deneme';
  orderNumber?: number;
  themeLabel?: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  isMixed?: boolean;
  questions: MaarifTestQuestion[];
}

export interface TestProgressRecord {
  bestPercent: number;
  bestScore: number;
  completedCount: number;
  lastCorrect: number;
  lastTotal: number;
}

export function getTestsProgressStorageKey(userId?: string | null): string {
  return userId ? `okulgo_maarif_tests_progress_v1_${userId}` : 'okulgo_maarif_tests_progress_v1';
}

function deterministicPickOptions(
  correctAnswer: string,
  pool: string[],
  seed: number
): { options: string[]; correctIndex: number } {
  const distractors: string[] = [];
  for (const item of pool) {
    if (item && item !== correctAnswer && !distractors.includes(item)) {
      distractors.push(item);
    }
    if (distractors.length >= 3) break;
  }

  if (distractors.length === 0) {
    distractors.push('Diğer kavram', 'İlgisiz seçenek', 'Hiçbiri');
  }

  const all = [correctAnswer, ...distractors.slice(0, 3)];
  const targetIdx = seed % all.length;
  if (targetIdx !== 0) {
    [all[0], all[targetIdx]] = [all[targetIdx], all[0]];
  }
  return { options: all, correctIndex: targetIdx };
}

function harvestQuestionsFromGame(game: MaarifTopicGame): MaarifTestQuestion[] {
  const list: MaarifTestQuestion[] = [];

  // 1. Multiple-choice Boss Quiz items
  if (game.quizQuestions) {
    game.quizQuestions.forEach((q) => {
      list.push({
        id: `${game.id}_q_${q.id}`,
        subject: game.subject,
        topicName: game.topicName,
        prompt: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      });
    });
  }

  // 2. Visual Lab items (keep visualChallenge so SVG renders in test too!)
  if (game.visualChallenges) {
    game.visualChallenges.forEach((v) => {
      list.push({
        id: `${game.id}_v_${v.id}`,
        subject: game.subject,
        topicName: game.topicName,
        prompt: v.prompt,
        options: v.options,
        correctIndex: v.correctIndex,
        explanation: v.explanation,
        visualChallenge: v,
      });
    });
  }

  // 3. Interactive Builder classify items -> multiple-choice
  if (game.builderItems && game.builderCategories && game.builderCategories.length >= 2) {
    game.builderItems.forEach((item) => {
      const idx = game.builderCategories!.indexOf(item.category);
      if (idx >= 0) {
        list.push({
          id: `${game.id}_b_${item.id}`,
          subject: game.subject,
          topicName: game.topicName,
          prompt: `"${item.label}" ifadesi veya kavramı hangi gruba aittir?`,
          options: [...game.builderCategories!],
          correctIndex: idx,
          explanation: item.explanation,
        });
      }
    });
  }

  // 4. True / False Sprint items
  if (game.sprintStatements) {
    game.sprintStatements.forEach((s) => {
      list.push({
        id: `${game.id}_s_${s.id}`,
        subject: game.subject,
        topicName: game.topicName,
        prompt: `Doğru mu Yanlış mı? — ${s.statement}`,
        options: ['Doğru', 'Yanlış'],
        correctIndex: s.isTrue ? 0 : 1,
        explanation: s.explanation,
      });
    });
  }

  // 5. Memory Match pairs -> 4-choice concept matching questions
  if (game.memoryPairs && game.memoryPairs.length >= 3) {
    const allRights = game.memoryPairs.map((p) => p.right);
    game.memoryPairs.forEach((pair, idx) => {
      const { options, correctIndex } = deterministicPickOptions(pair.right, allRights, idx + 1);
      list.push({
        id: `${game.id}_m_${pair.id}`,
        subject: game.subject,
        topicName: game.topicName,
        prompt: `"${pair.left}" kavramının doğru karşılığı veya açıklaması hangisidir?`,
        options,
        correctIndex,
        explanation: `"${pair.left}" kavramının doğru karşılığı "${pair.right}" ifadesidir.`,
      });
    });
  }

  // 6. Word Puzzle rounds -> clue-based recognition question
  if (game.wordRounds && game.wordRounds.length >= 2) {
    const allWords = game.wordRounds.map((w) => w.word);
    game.wordRounds.forEach((wr, idx) => {
      const pool = [
        ...allWords,
        ...game.wordRounds!.map((w) => w.word.split('').reverse().join('')),
      ];
      const { options, correctIndex } = deterministicPickOptions(wr.word, pool, idx + 2);
      list.push({
        id: `${game.id}_w_${wr.id}`,
        subject: game.subject,
        topicName: game.topicName,
        prompt: `İpucu: "${wr.clue}" — Bu açıklamaya karşılık gelen kavram hangisidir?`,
        options,
        correctIndex,
        explanation: `Doğru kavram "${wr.word}" (${wr.extraHint}).`,
      });
    });
  }

  return list;
}

export function getTestsForGrade(grade: MaarifGradeKey): MaarifTest[] {
  const games = getGamesForGrade(grade);
  const subjects: MaarifSubjectName[] = [];
  games.forEach((g) => {
    if (!subjects.includes(g.subject)) {
      subjects.push(g.subject);
    }
  });

  const subjectTests: MaarifTest[] = [];
  const questionsPerSubjectPool: Record<string, MaarifTestQuestion[]> = {};

  subjects.forEach((subject) => {
    if (grade === '7. Sınıf' && subject === 'Matematik') {
      // Exact 1-to-1 ordered 9 Matematik Tema Tests for 7th Grade
      const orderedPool: MaarifTestQuestion[] = [];
      GRADE7_MATH_ORDERED_TESTS.forEach((temaTest) => {
        subjectTests.push(temaTest);
        orderedPool.push(...temaTest.questions);
      });
      questionsPerSubjectPool[subject] = orderedPool;
      return;
    }

    if (grade === '7. Sınıf' && subject === 'Türkçe') {
      // Exact 1-to-1 ordered 6 Türkçe Tema Tests for 7th Grade (TYMM 2026-2027)
      const orderedPool: MaarifTestQuestion[] = [];
      GRADE7_TURKCE_ORDERED_TESTS.forEach((temaTest) => {
        subjectTests.push(temaTest);
        orderedPool.push(...temaTest.questions);
      });
      questionsPerSubjectPool[subject] = orderedPool;
      return;
    }

    if (grade === '7. Sınıf' && subject === 'Fen Bilimleri') {
      // Exact 1-to-1 ordered 7 Fen Bilimleri Ünite Tests for 7th Grade (TYMM 2026-2027)
      const orderedPool: MaarifTestQuestion[] = [];
      GRADE7_FEN_ORDERED_TESTS.forEach((uniteTest) => {
        subjectTests.push(uniteTest);
        orderedPool.push(...uniteTest.questions);
      });
      questionsPerSubjectPool[subject] = orderedPool;
      return;
    }

    if (grade === '7. Sınıf' && subject === 'Din Kültürü ve A.B.') {
      // Exact 1-to-1 ordered 5 Din Kültürü Ünite Tests for 7th Grade (TYMM 2026-2027)
      const orderedPool: MaarifTestQuestion[] = [];
      GRADE7_DIN_ORDERED_TESTS.forEach((uniteTest) => {
        subjectTests.push(uniteTest);
        orderedPool.push(...uniteTest.questions);
      });
      questionsPerSubjectPool[subject] = orderedPool;
      return;
    }

    const allSubjectGames = games.filter((g) => g.subject === subject);
    const seenTopicNames = new Set<string>();
    const subjectGames = allSubjectGames.filter((g) => {
      if (seenTopicNames.has(g.topicName)) return false;
      seenTopicNames.add(g.topicName);
      return true;
    });
    // Pick up to 2 representative questions from every topic so all topics of the subject are covered!
    const harvestedPerGame = subjectGames.map((g) => harvestQuestionsFromGame(g));
    const selected: MaarifTestQuestion[] = [];

    // Pass 1: 1 question from every topic
    harvestedPerGame.forEach((qs) => {
      if (qs[0]) selected.push(qs[0]);
    });
    // Pass 2: 2nd question from each topic up to max 10 questions
    harvestedPerGame.forEach((qs) => {
      if (selected.length < 10 && qs[1]) {
        selected.push(qs[1]);
      }
    });

    questionsPerSubjectPool[subject] = harvestedPerGame.flat();

    if (selected.length > 0) {
      const slug = subject.toLowerCase().replace(/[^a-z0-9]/g, '-');
      subjectTests.push({
        id: `test-${grade.replace(/[^0-9]/g, '')}-${slug}`,
        grade,
        subject,
        title: `${grade} ${subject} Maarif Konu Testi`,
        description: `${subject} dersindeki tüm ${grade} Maarif konularını tarayan ${selected.length} soruluk kapsamlı değerlendirme testi.`,
        estimatedMinutes: Math.max(5, Math.round(selected.length * 1.2)),
        questions: selected,
      });
    }
  });

  // Mixed Grade-Wide Mock Test (2 questions from every subject in this grade)
  const mixedQuestions: MaarifTestQuestion[] = [];
  subjects.forEach((subject) => {
    const pool = questionsPerSubjectPool[subject] || [];
    // Prefer items not already in first slot of subject test if available
    const candidateA = pool[2] || pool[0];
    const candidateB = pool[4] || pool[1];
    if (candidateA) mixedQuestions.push({ ...candidateA, id: `mix_${candidateA.id}` });
    if (candidateB && candidateB.id !== candidateA?.id) {
      mixedQuestions.push({ ...candidateB, id: `mix_${candidateB.id}` });
    }
  });

  if (mixedQuestions.length > 0) {
    subjectTests.unshift({
      id: `test-${grade.replace(/[^0-9]/g, '')}-karma-deneme`,
      grade,
      subject: 'Karma Deneme',
      title: `${grade} Genel Maarif Karma Denemesi`,
      description: `${subjects.length} dersin tamamından seçilen ${mixedQuestions.length} soruluk karma deneme sınavı. Yanlışların otomatik Hata Kutusuna eklenir.`,
      estimatedMinutes: Math.max(8, Math.round(mixedQuestions.length * 1.2)),
      isMixed: true,
      questions: mixedQuestions,
    });
  }

  return subjectTests;
}

export function getQuestionsPoolForGrade(
  grade: string | undefined | null,
  subjectFilter?: string,
  topicFilter?: string
): MaarifTestQuestion[] {
  const normGrade = normalizeGradeKey(grade);
  const games = getGamesForGrade(grade);
  const extraMathQuestions: MaarifTestQuestion[] =
    normGrade === '7. Sınıf' && (!subjectFilter || subjectFilter === 'Tümü' || subjectFilter === 'Matematik')
      ? GRADE7_MATH_ORDERED_TESTS.flatMap((t) => t.questions).filter((q) => {
          if (topicFilter && topicFilter !== 'Tümü' && q.topicName !== topicFilter) return false;
          return true;
        })
      : [];
  const extraTurkceQuestions: MaarifTestQuestion[] =
    normGrade === '7. Sınıf' && (!subjectFilter || subjectFilter === 'Tümü' || subjectFilter === 'Türkçe')
      ? GRADE7_TURKCE_ORDERED_TESTS.flatMap((t) => t.questions).filter((q) => {
          if (topicFilter && topicFilter !== 'Tümü' && q.topicName !== topicFilter) return false;
          return true;
        })
      : [];
  const extraFenQuestions: MaarifTestQuestion[] =
    normGrade === '7. Sınıf' && (!subjectFilter || subjectFilter === 'Tümü' || subjectFilter === 'Fen Bilimleri')
      ? GRADE7_FEN_ORDERED_TESTS.flatMap((t) => t.questions).filter((q) => {
          if (topicFilter && topicFilter !== 'Tümü' && q.topicName !== topicFilter) return false;
          return true;
        })
      : [];
  const extraDinQuestions: MaarifTestQuestion[] =
    normGrade === '7. Sınıf' &&
    (!subjectFilter || subjectFilter === 'Tümü' || subjectFilter === 'Din Kültürü ve A.B.')
      ? GRADE7_DIN_ORDERED_TESTS.flatMap((t) => t.questions).filter((q) => {
          if (topicFilter && topicFilter !== 'Tümü' && q.topicName !== topicFilter) return false;
          return true;
        })
      : [];

  const filtered = games.filter((g) => {
    if (subjectFilter && subjectFilter !== 'Tümü' && g.subject !== subjectFilter) return false;
    if (topicFilter && topicFilter !== 'Tümü' && g.topicName !== topicFilter) return false;
    return true;
  });
  const pool = [
    ...extraMathQuestions,
    ...extraTurkceQuestions,
    ...extraFenQuestions,
    ...extraDinQuestions,
    ...filtered.flatMap((g) => harvestQuestionsFromGame(g)),
  ];
  if (pool.length > 0) return pool;
  return games.flatMap((g) => harvestQuestionsFromGame(g));
}

