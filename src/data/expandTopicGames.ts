import {
  MaarifTopicGame,
  GameMechanicType,
  MemoryPair,
  BossQuizQuestion,
  SprintStatement,
} from './grade7GamesData';

const MECHANIC_LABELS: Record<GameMechanicType, string> = {
  memory_match: 'Kavram Eşleştirme',
  interactive_builder: 'Sınıflandırma',
  visual_lab: 'Görsel Laboratuvar',
  word_puzzle: 'Kavram Avcısı',
  true_false_sprint: 'Doğru / Yanlış',
  boss_quiz: 'Konu Quizi',
};

function shortenText(text: string, maxLen = 58): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function makeUniquePairTexts(items: Array<{ left: string; right: string; fallback?: string }>): Array<{ left: string; right: string }> {
  const usedLeft = new Set<string>();
  const usedRight = new Set<string>();

  return items.map((item, idx) => {
    let left = item.left;
    if (usedLeft.has(left)) {
      left = `${shortenText(left, 44)} (${idx + 1})`;
    }
    usedLeft.add(left);

    let right = item.right;
    if (usedRight.has(right)) {
      const extra = item.fallback ? shortenText(item.fallback, 24) : `${idx + 1}. soru`;
      right = `${shortenText(right, 34)} · ${extra}`;
      if (usedRight.has(right)) {
        right = `${shortenText(item.right, 38)} (${idx + 1})`;
      }
    }
    usedRight.add(right);

    return { left, right };
  });
}

function buildQuizOptions(correct: string, pool: string[], seed: number): { options: string[]; correctIndex: number } {
  const distractors: string[] = [];
  for (const candidate of pool) {
    if (candidate && candidate !== correct && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
    if (distractors.length >= 3) break;
  }

  const fallbacks = ['Diğer kavram', 'Farklı terim', 'İlgisiz seçenek'];
  for (const fb of fallbacks) {
    if (distractors.length >= 3) break;
    if (fb !== correct && !distractors.includes(fb)) {
      distractors.push(fb);
    }
  }

  const options = [correct, ...distractors.slice(0, 3)];
  const targetIdx = seed % options.length;
  if (targetIdx !== 0) {
    [options[0], options[targetIdx]] = [options[targetIdx], options[0]];
  }
  return { options, correctIndex: targetIdx };
}

function createVariantTwoAndThree(base: MaarifTopicGame): [MaarifTopicGame, MaarifTopicGame] {
  const baseGrade = base.grade || '7. Sınıf';

  // 1. Base: visual_lab -> Game 2: true_false_sprint, Game 3: memory_match
  if (base.mechanic === 'visual_lab' && base.visualChallenges && base.visualChallenges.length > 0) {
    const challenges = base.visualChallenges;

    const sprintStatements: SprintStatement[] = challenges.map((v, idx) => {
      const correctOpt = v.options[v.correctIndex];
      const makeTrue = idx % 2 === 0;
      const wrongOpt = v.options.find((_, optIdx) => optIdx !== v.correctIndex) || 'Yanlış değer';
      const shownOpt = makeTrue ? correctOpt : wrongOpt;

      return {
        id: `${base.id}_g2_s${idx + 1}`,
        statement: `${shortenText(v.prompt, 92)} → Doğru sonuç "${shownOpt}" ifadesidir.`,
        isTrue: makeTrue,
        explanation: v.explanation,
      };
    });

    const rawPairs = challenges.map((v) => ({
      left: shortenText(v.prompt, 56),
      right: shortenText(v.options[v.correctIndex], 52),
      fallback: v.tagLabel || v.explanation,
    }));
    const uniquePairs = makeUniquePairTexts(rawPairs);
    const memoryPairs: MemoryPair[] = uniquePairs.map((p, idx) => ({
      id: `${base.id}_g3_p${idx + 1}`,
      left: p.left,
      right: p.right,
    }));

    return [
      {
        id: `${base.id}_g2`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Hızlı D/Y Analizi`,
        mechanic: 'true_false_sprint',
        mechanicLabel: MECHANIC_LABELS.true_false_sprint,
        description: `${base.topicName} görsel problemleri için hızlı Doğru / Yanlış doğrulama oyunu.`,
        howToPlay: 'Verilen işlem veya durum ifadesini incele, Doğru ya da Yanlış butonunu seç.',
        estimatedMinutes: 3,
        sprintStatements,
      },
      {
        id: `${base.id}_g3`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Çözüm Kartları`,
        mechanic: 'memory_match',
        mechanicLabel: MECHANIC_LABELS.memory_match,
        description: `${base.topicName} konusundaki soruları doğru sonuçlarıyla eşleştiren hafıza oyunu.`,
        howToPlay: 'İki kart açarak soruyu doğru sonucuyla eşleştir.',
        estimatedMinutes: 3,
        memoryPairs,
      },
    ];
  }

  // 2. Base: boss_quiz -> Game 2: true_false_sprint, Game 3: memory_match
  if (base.mechanic === 'boss_quiz' && base.quizQuestions && base.quizQuestions.length > 0) {
    const questions = base.quizQuestions;

    const sprintStatements: SprintStatement[] = questions.map((q, idx) => {
      const correctOpt = q.options[q.correctIndex];
      const makeTrue = idx % 2 === 0;
      const wrongOpt = q.options.find((_, optIdx) => optIdx !== q.correctIndex) || 'Farklı seçenek';
      const shownOpt = makeTrue ? correctOpt : wrongOpt;

      return {
        id: `${base.id}_g2_s${idx + 1}`,
        statement: `${shortenText(q.question, 92)} → Yanıt "${shownOpt}" olur.`,
        isTrue: makeTrue,
        explanation: q.explanation,
      };
    });

    const rawPairs = questions.map((q) => ({
      left: shortenText(q.question, 56),
      right: shortenText(q.options[q.correctIndex], 52),
      fallback: q.explanation,
    }));
    const uniquePairs = makeUniquePairTexts(rawPairs);
    const memoryPairs: MemoryPair[] = uniquePairs.map((p, idx) => ({
      id: `${base.id}_g3_p${idx + 1}`,
      left: p.left,
      right: p.right,
    }));

    return [
      {
        id: `${base.id}_g2`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Doğru / Yanlış Sprint`,
        mechanic: 'true_false_sprint',
        mechanicLabel: MECHANIC_LABELS.true_false_sprint,
        description: `${base.topicName} kazanımlarını hızlı Doğru / Yanlış önermeleriyle test et.`,
        howToPlay: 'Her cümlenin doğru mu yanlış mı olduğunu 3 canın bitmeden seç.',
        estimatedMinutes: 3,
        sprintStatements,
      },
      {
        id: `${base.id}_g3`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Bilgi Eşleştirme`,
        mechanic: 'memory_match',
        mechanicLabel: MECHANIC_LABELS.memory_match,
        description: `${base.topicName} soru-cevap çiftlerini hafızandan eşleştirerek pekiştir.`,
        howToPlay: 'Kapalı kartları aç, kavram ve doğru yanıtını eşleştir.',
        estimatedMinutes: 3,
        memoryPairs,
      },
    ];
  }

  // 3. Base: memory_match -> Game 2: boss_quiz, Game 3: true_false_sprint
  if (base.mechanic === 'memory_match' && base.memoryPairs && base.memoryPairs.length > 0) {
    const pairs = base.memoryPairs;
    const allRights = pairs.map((p) => p.right);

    const quizQuestions: BossQuizQuestion[] = pairs.slice(0, 5).map((pair, idx) => {
      const { options, correctIndex } = buildQuizOptions(pair.right, allRights, idx + 1);
      return {
        id: `${base.id}_g2_q${idx + 1}`,
        question: `"${pair.left}" kavramının doğru karşılığı veya açıklaması hangisidir?`,
        options,
        correctIndex,
        explanation: `"${pair.left}" kavramı "${pair.right}" ifadesiyle eşleşir.`,
      };
    });

    const sprintStatements: SprintStatement[] = pairs.map((pair, idx) => {
      const makeTrue = idx % 2 === 0;
      const wrongRight = pairs[(idx + 1) % pairs.length]?.right || pair.right;
      const shownRight = makeTrue ? pair.right : wrongRight;
      return {
        id: `${base.id}_g3_s${idx + 1}`,
        statement: `"${pair.left}" kavramı "${shownRight}" ifadesi ile eşleşir.`,
        isTrue: makeTrue,
        explanation: `Doğru eşleşme: "${pair.left}" ↔ "${pair.right}".`,
      };
    });

    return [
      {
        id: `${base.id}_g2`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Konu Ustası Quizi`,
        mechanic: 'boss_quiz',
        mechanicLabel: MECHANIC_LABELS.boss_quiz,
        description: `${base.topicName} kavramlarını 4 şıklı hızlı test mücadelesiyle pekiştir.`,
        howToPlay: 'Her kavramın doğru karşılığını 4 seçenek arasından seç.',
        estimatedMinutes: 3,
        quizQuestions,
      },
      {
        id: `${base.id}_g3`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Kavram D/Y Maratonu`,
        mechanic: 'true_false_sprint',
        mechanicLabel: MECHANIC_LABELS.true_false_sprint,
        description: `${base.topicName} eşleşmelerinin doğru olup olmadığını saniyeler içinde yakala.`,
        howToPlay: 'Önerme doğru eşleştirildiyse DOĞRU, yanlışsa YANLIŞ butonuna bas.',
        estimatedMinutes: 3,
        sprintStatements,
      },
    ];
  }

  // 4. Base: interactive_builder -> Game 2: boss_quiz, Game 3: true_false_sprint
  if (
    base.mechanic === 'interactive_builder' &&
    base.builderItems &&
    base.builderCategories &&
    base.builderCategories.length >= 2
  ) {
    const categories = base.builderCategories;
    const items = base.builderItems;

    const quizQuestions: BossQuizQuestion[] = items.slice(0, 5).map((item, idx) => {
      const correctIdx = Math.max(0, categories.indexOf(item.category));
      return {
        id: `${base.id}_g2_q${idx + 1}`,
        question: `"${item.label}" örneği veya kavramı hangi gruba aittir?`,
        options: [...categories],
        correctIndex: correctIdx,
        explanation: item.explanation,
      };
    });

    const sprintStatements: SprintStatement[] = items.map((item, idx) => {
      const makeTrue = idx % 2 === 0;
      const otherCat = categories.find((c) => c !== item.category) || categories[0];
      const shownCat = makeTrue ? item.category : otherCat;
      return {
        id: `${base.id}_g3_s${idx + 1}`,
        statement: `"${item.label}" ifadesi "${shownCat}" kategorisine aittir.`,
        isTrue: makeTrue,
        explanation: item.explanation,
      };
    });

    return [
      {
        id: `${base.id}_g2`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Grup Seçme Quizi`,
        mechanic: 'boss_quiz',
        mechanicLabel: MECHANIC_LABELS.boss_quiz,
        description: `${base.topicName} kavramlarının hangi kategoriye girdiğini hızlı testle bul.`,
        howToPlay: 'Verilen örneğin ait olduğu doğru grubu seçeneklerden işaretle.',
        estimatedMinutes: 3,
        quizQuestions,
      },
      {
        id: `${base.id}_g3`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Kategori D/Y Sprint`,
        mechanic: 'true_false_sprint',
        mechanicLabel: MECHANIC_LABELS.true_false_sprint,
        description: `${base.topicName} sınıflandırmalarının doğruluğunu hızlıca kontrol et.`,
        howToPlay: 'Verilen kategori eşleştirmesi doğruysa DOĞRU, yanlışsa YANLIŞ de.',
        estimatedMinutes: 3,
        sprintStatements,
      },
    ];
  }

  // 5. Base: true_false_sprint -> Game 2: interactive_builder, Game 3: memory_match
  if (base.mechanic === 'true_false_sprint' && base.sprintStatements && base.sprintStatements.length > 0) {
    const statements = base.sprintStatements;

    const builderCategories = ['Doğru Bilgi', 'Yanlış İfade'];
    const builderItems = statements.map((s, idx) => ({
      id: `${base.id}_g2_b${idx + 1}`,
      label: s.statement,
      category: s.isTrue ? 'Doğru Bilgi' : 'Yanlış İfade',
      explanation: s.explanation,
    }));

    const rawPairs = statements.map((s) => ({
      left: shortenText(s.statement, 56),
      right: `${s.isTrue ? 'Doğru' : 'Yanlış'}: ${shortenText(s.explanation, 48)}`,
      fallback: s.explanation,
    }));
    const uniquePairs = makeUniquePairTexts(rawPairs);
    const memoryPairs: MemoryPair[] = uniquePairs.map((p, idx) => ({
      id: `${base.id}_g3_p${idx + 1}`,
      left: p.left,
      right: p.right,
    }));

    return [
      {
        id: `${base.id}_g2`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Doğru / Yanlış Kutusu`,
        mechanic: 'interactive_builder',
        mechanicLabel: MECHANIC_LABELS.interactive_builder,
        description: `${base.topicName} ifadelerini Doğru Bilgi ve Yanlış İfade kutularına ayır.`,
        howToPlay: 'Her bilgi kartını okuyup doğru kutuya yerleştir.',
        estimatedMinutes: 3,
        builderCategories,
        builderItems,
      },
      {
        id: `${base.id}_g3`,
        grade: baseGrade,
        subject: base.subject,
        topicName: base.topicName,
        gameTitle: `${base.topicName}: Gerekçe Eşleştirme`,
        mechanic: 'memory_match',
        mechanicLabel: MECHANIC_LABELS.memory_match,
        description: `${base.topicName} önermelerini bilimsel/kavramsal açıklamalarıyla eşleştir.`,
        howToPlay: 'İfade kartını doğru değerlendirme ve açıklamasıyla eşleştir.',
        estimatedMinutes: 3,
        memoryPairs,
      },
    ];
  }

  // 6. Base: word_puzzle -> Game 2: memory_match, Game 3: boss_quiz
  const rounds = base.wordRounds || [];
  const rawPairs = rounds.map((wr) => ({
    left: wr.word,
    right: shortenText(wr.clue, 56),
    fallback: wr.extraHint,
  }));
  const uniquePairs = makeUniquePairTexts(rawPairs);
  const memoryPairs: MemoryPair[] = uniquePairs.map((p, idx) => ({
    id: `${base.id}_g2_p${idx + 1}`,
    left: p.left,
    right: p.right,
  }));

  const allWords = rounds.map((w) => w.word);
  const quizQuestions: BossQuizQuestion[] = rounds.map((wr, idx) => {
    const { options, correctIndex } = buildQuizOptions(wr.word, allWords, idx + 2);
    return {
      id: `${base.id}_g3_q${idx + 1}`,
      question: `İpucu: "${wr.clue}" — Bu açıklamaya karşılık gelen kavram hangisidir?`,
      options,
      correctIndex,
      explanation: `Doğru kavram "${wr.word}" (${wr.extraHint}).`,
    };
  });

  return [
    {
      id: `${base.id}_g2`,
      grade: baseGrade,
      subject: base.subject,
      topicName: base.topicName,
      gameTitle: `${base.topicName}: Kavram & İpucu Kartları`,
      mechanic: 'memory_match',
      mechanicLabel: MECHANIC_LABELS.memory_match,
      description: `${base.topicName} temel terimlerini ipuçlarıyla eşleştiren hafıza oyunu.`,
      howToPlay: 'Kavram adını kendi tanım veya ipucu kartıyla eşleştir.',
      estimatedMinutes: 3,
      memoryPairs,
    },
    {
      id: `${base.id}_g3`,
      grade: baseGrade,
      subject: base.subject,
      topicName: base.topicName,
      gameTitle: `${base.topicName}: Terim Avcısı Quizi`,
      mechanic: 'boss_quiz',
      mechanicLabel: MECHANIC_LABELS.boss_quiz,
      description: `${base.topicName} kavram ipuçlarından doğru terimi 4 şık arasından bul.`,
      howToPlay: 'Verilen tanıma göre doğru anahtar kavramı seç.',
      estimatedMinutes: 3,
      quizQuestions,
    },
  ];
}

export function expandGradeGamesToThreePerTopic(
  baseGames: MaarifTopicGame[],
  gradeLabel: string
): MaarifTopicGame[] {
  const expanded: MaarifTopicGame[] = [];

  for (const rawBase of baseGames) {
    const base: MaarifTopicGame = { ...rawBase, grade: rawBase.grade || gradeLabel };
    const [variant2, variant3] = createVariantTwoAndThree(base);
    expanded.push(base, variant2, variant3);
  }

  return expanded;
}
