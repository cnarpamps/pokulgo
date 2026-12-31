import React, { useState } from 'react';
import {
  Box,
  Calculator,
  BookOpen,
  Atom,
  Globe2,
  Landmark,
  Languages,
  Play,
  Trophy,
  Sparkles,
  RotateCcw,
  ArrowLeft,
  Layers,
  CheckCircle2,
  Flame,
  Lock,
} from 'lucide-react';
import {
  BETA_3D_GAMES,
  flattenSubjectQuestions,
  type Beta3DQuestion,
  type Beta3DSubjectGame,
  type Beta3DSubjectId,
} from '../data/beta3dGamesData';
import { Beta3DGameCanvas } from './Beta3DGameCanvas';
import { normalizeGradeKey } from '../data/maarifGamesRegistry';
import type { User } from '../types';

const BETA_3D_SCORES_KEY = 'okulgo_beta_3d_scores_v1';
const BETA_3D_TOPIC_SCORES_KEY = 'okulgo_beta_3d_topic_scores_v1';

interface SavedScoreRecord {
  bestScore: number;
  bestAccuracy: number;
  plays: number;
}

type SubjectScoreMap = Partial<Record<Beta3DSubjectId, SavedScoreRecord>>;
type TopicScoreMap = Record<string, SavedScoreRecord>;

interface ActiveSession {
  game: Beta3DSubjectGame;
  topicId: string | null;
  topicTitle: string;
  questions: Beta3DQuestion[];
  sessionKey: number;
}

interface CompletedResult {
  game: Beta3DSubjectGame;
  topicId: string | null;
  topicTitle: string;
  questions: Beta3DQuestion[];
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  isNewRecord: boolean;
}

function getSubjectIcon(id: Beta3DSubjectId) {
  switch (id) {
    case 'matematik':
      return Calculator;
    case 'turkce':
      return BookOpen;
    case 'fen':
      return Atom;
    case 'sosyal':
      return Globe2;
    case 'din':
      return Landmark;
    case 'ingilizce':
      return Languages;
  }
}

interface Beta3DGamesHubProps {
  user?: User | null;
}

export const Beta3DGamesHub: React.FC<Beta3DGamesHubProps> = ({ user }) => {
  const [subjectScores, setSubjectScores] = useState<SubjectScoreMap>(() => {
    try {
      const raw = localStorage.getItem(BETA_3D_SCORES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [topicScores, setTopicScores] = useState<TopicScoreMap>(() => {
    try {
      const raw = localStorage.getItem(BETA_3D_TOPIC_SCORES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [selectedSubjectId, setSelectedSubjectId] = useState<Beta3DSubjectId>('matematik');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [completedResult, setCompletedResult] = useState<CompletedResult | null>(null);

  const selectedGame =
    BETA_3D_GAMES.find((g) => g.id === selectedSubjectId) ?? BETA_3D_GAMES[0];

  const isGrade7Eligible =
    !user ||
    user.role === 'admin' ||
    user.role === 'teacher' ||
    normalizeGradeKey(user.grade) === '7. Sınıf';

  if (!isGrade7Eligible) {
    return (
      <section
        aria-label="Beta 3D Eğitici Oyunlar - 7. Sınıf Özel"
        className="rounded-[32px] bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#D3E3FD] flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-0.5 rounded-xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] text-xs font-extrabold">
                SADECE 7. SINIFLAR İÇİN
              </span>
              <span className="px-3 py-0.5 rounded-xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] text-[#5A6D88] dark:text-[#9FB0CC] text-xs font-bold">
                Mevcut Sınıfın: {user?.grade || 'Belirtilmedi'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-[#0D1B2A] dark:text-white">
              7. Sınıf Beta 3D Oyun Laboratuvarı
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-2xl">
              Bu bölümdeki 6 ders ve 41 ayrı 3B sahne yalnızca 7. sınıf müfredatı için hazırlanmıştır. Diğer sınıf seviyeleri için yakında yeni 3D içerikler eklenecektir.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const startAllTopics = (game: Beta3DSubjectGame) => {
    const allQuestions = flattenSubjectQuestions(game);
    setCompletedResult(null);
    setActiveSession({
      game,
      topicId: null,
      topicTitle: `Tüm Konular (${game.topics.length} Ayrı 3B Sahne)`,
      questions: allQuestions,
      sessionKey: Date.now(),
    });
  };

  const startSingleTopic = (game: Beta3DSubjectGame, topicId: string) => {
    const topic = game.topics.find((t) => t.id === topicId);
    if (!topic) return;
    setCompletedResult(null);
    setActiveSession({
      game,
      topicId: topic.id,
      topicTitle: `${topic.title} · ${topic.gameTitle}`,
      questions: topic.questions.map((q) => ({
        ...q,
        topicLabel: `${topic.title} · ${q.topicLabel}`,
      })),
      sessionKey: Date.now(),
    });
  };

  const handleSessionComplete = (res: {
    score: number;
    correctCount: number;
    totalQuestions: number;
    maxCombo: number;
  }) => {
    if (!activeSession) return;
    const { game, topicId, topicTitle, questions } = activeSession;
    const accuracy =
      res.totalQuestions > 0 ? Math.round((res.correctCount / res.totalQuestions) * 100) : 0;

    let isNewRecord = false;

    if (topicId) {
      const prevTopic = topicScores[topicId];
      isNewRecord = !prevTopic || res.score > prevTopic.bestScore;
      const nextTopicMap: TopicScoreMap = {
        ...topicScores,
        [topicId]: {
          bestScore: Math.max(prevTopic?.bestScore ?? 0, res.score),
          bestAccuracy: Math.max(prevTopic?.bestAccuracy ?? 0, accuracy),
          plays: (prevTopic?.plays ?? 0) + 1,
        },
      };
      setTopicScores(nextTopicMap);
      try {
        localStorage.setItem(BETA_3D_TOPIC_SCORES_KEY, JSON.stringify(nextTopicMap));
      } catch {
        // ignore storage errors
      }
    }

    const prevSubject = subjectScores[game.id];
    if (!topicId) {
      isNewRecord = !prevSubject || res.score > prevSubject.bestScore;
    }
    const nextSubjectMap: SubjectScoreMap = {
      ...subjectScores,
      [game.id]: {
        bestScore: Math.max(prevSubject?.bestScore ?? 0, res.score),
        bestAccuracy: Math.max(prevSubject?.bestAccuracy ?? 0, accuracy),
        plays: (prevSubject?.plays ?? 0) + 1,
      },
    };
    setSubjectScores(nextSubjectMap);
    try {
      localStorage.setItem(BETA_3D_SCORES_KEY, JSON.stringify(nextSubjectMap));
    } catch {
      // ignore storage errors
    }

    setCompletedResult({
      game,
      topicId,
      topicTitle,
      questions,
      score: res.score,
      correctCount: res.correctCount,
      totalQuestions: res.totalQuestions,
      maxCombo: res.maxCombo,
      isNewRecord,
    });
    setActiveSession(null);
  };

  // Active 3D Arena View
  if (activeSession) {
    return (
      <div className="space-y-3">
        <Beta3DGameCanvas
          key={activeSession.sessionKey}
          game={activeSession.game}
          topicTitle={activeSession.topicTitle}
          questions={activeSession.questions}
          onExit={() => setActiveSession(null)}
          onComplete={handleSessionComplete}
        />
      </div>
    );
  }

  // Round Completion Summary View
  if (completedResult) {
    const accuracy =
      completedResult.totalQuestions > 0
        ? Math.round((completedResult.correctCount / completedResult.totalQuestions) * 100)
        : 0;

    return (
      <div className="rounded-[32px] bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] flex items-center justify-center shrink-0">
              <Trophy className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-0.5 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-xs font-bold">
                  {completedResult.game.subjectName} · 3B Oyun Tamamlandı
                </span>
                {completedResult.isNewRecord && (
                  <span className="px-3 py-0.5 rounded-xl bg-[#FFDEAA] dark:bg-[#5E4200] text-[#281800] dark:text-[#FFDEAA] text-xs font-bold inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Yeni Konu Rekoru!</span>
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#0D1B2A] dark:text-white mt-1">
                {completedResult.topicTitle}
              </h3>
              <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                {completedResult.game.gameTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCompletedResult(null)}
            className="px-4 py-2.5 rounded-2xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D3E3FD] dark:hover:bg-[#1E2E4A] transition-colors self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Konulara Dön</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] p-4 space-y-1">
            <div className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">Toplam Puan</div>
            <div className="text-2xl font-extrabold text-[#0B57D0] dark:text-[#A8C7FA]">
              {completedResult.score} P
            </div>
          </div>
          <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] p-4 space-y-1">
            <div className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">Doğruluk</div>
            <div className="text-2xl font-extrabold text-[#0D1B2A] dark:text-white inline-flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
              <span>
                %{accuracy} ({completedResult.correctCount}/{completedResult.totalQuestions})
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] p-4 space-y-1">
            <div className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">En Yüksek Seri</div>
            <div className="text-2xl font-extrabold text-[#0D1B2A] dark:text-white inline-flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-[#F59E0B]" />
              <span>x{completedResult.maxCombo}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const { game, topicId, topicTitle, questions } = completedResult;
              setCompletedResult(null);
              setActiveSession({
                game,
                topicId,
                topicTitle,
                questions,
                sessionKey: Date.now(),
              });
            }}
            className="px-5 py-3 rounded-2xl bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tekrar Oyna</span>
          </button>

          <button
            type="button"
            onClick={() => setCompletedResult(null)}
            className="px-5 py-3 rounded-2xl bg-[#D3E3FD] hover:bg-[#BBD4FC] dark:bg-[#0842A0] dark:hover:bg-[#0B57D0] text-[#041E49] dark:text-[#D3E3FD] text-sm font-bold cursor-pointer transition-colors"
          >
            Başka Konu Seç
          </button>
        </div>
      </div>
    );
  }

  // Main 6-Subject Beta 3D Games Launcher Hub (Every single topic has its own 3D game!)
  const SelectedIcon = getSubjectIcon(selectedGame.id);
  const completedTopicsCount = selectedGame.topics.filter(
    (t) => (topicScores[t.id]?.plays ?? 0) > 0
  ).length;
  const totalTopicsAcrossApp = BETA_3D_GAMES.reduce((acc, g) => acc + g.topics.length, 0);

  return (
    <section
      aria-label="Beta 3D Eğitici Oyunlar"
      className="rounded-[32px] bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] p-5 sm:p-7 space-y-6"
    >
      {/* Hub Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] text-xs font-extrabold">
              SADECE 7. SINIFLAR İÇİN
            </span>
            <span className="px-3 py-1 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-xs font-extrabold">
              HER KONUYA ÖZEL AYRI 3D OYUN
            </span>
            <span className="px-3 py-1 rounded-xl bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] text-[#0B57D0] dark:text-[#A8C7FA] text-xs font-bold">
              6 Ders · {totalTopicsAcrossApp} Ayrı 3B Sahne
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D1B2A] dark:text-white">
            7. Sınıf Konu Konu Beta 3D Oyunlar
          </h2>
          <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-2xl">
            {user?.name ? `${user.name}, ` : ''}yalnızca 7. sınıflara özel hazırlanan 6 dersten birini seç ve oynamak istediğin tema/ünitenin kendi 3B sahnesini ayrı ayrı başlat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => startSingleTopic(selectedGame, selectedGame.topics[0].id)}
          className="px-5 py-3 rounded-2xl bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#D3E3FD] text-white dark:text-[#041E49] text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>İlk Konuyla Başla</span>
        </button>
      </div>

      {/* 6 Subject Selector Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {BETA_3D_GAMES.map((game) => {
          const Icon = getSubjectIcon(game.id);
          const isSelected = game.id === selectedGame.id;
          const doneCount = game.topics.filter((t) => (topicScores[t.id]?.plays ?? 0) > 0).length;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setSelectedSubjectId(game.id)}
              className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] border-[#0B57D0] dark:border-[#A8C7FA] text-white dark:text-[#041E49]'
                  : 'bg-[#EFF4FF] dark:bg-[#17233B] border-[#C4D1E6] dark:border-[#26354E] text-[#0D1B2A] dark:text-[#E2EBFA] hover:bg-[#D3E3FD] dark:hover:bg-[#1E2E4A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#0842A0] dark:bg-[#041E49] text-white dark:text-[#A8C7FA]'
                      : 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#0B57D0] dark:text-[#D3E3FD]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-[#0842A0] dark:bg-[#041E49] text-white dark:text-[#A8C7FA]'
                      : 'bg-white dark:bg-[#111A2C] text-[#0B57D0] dark:text-[#A8C7FA]'
                  }`}
                >
                  {doneCount}/{game.topics.length}
                </span>
              </div>

              <div className="space-y-0.5">
                <div className="text-sm font-extrabold leading-tight">{game.subjectName}</div>
                <div
                  className={`text-[11px] font-bold ${
                    isSelected
                      ? 'text-[#D3E3FD] dark:text-[#0842A0]'
                      : 'text-[#5A6D88] dark:text-[#9FB0CC]'
                  }`}
                >
                  {game.topics.length} Ayrı Oyun
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Subject Spotlight + Individual Standalone Topic Games */}
      <div className="rounded-[28px] bg-[#EFF4FF] dark:bg-[#17233B] border border-[#C4D1E6] dark:border-[#26354E] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C4D1E6] dark:border-[#26354E] pb-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] flex items-center justify-center shrink-0">
              <SelectedIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-[11px] font-bold">
                  {selectedGame.curriculumTag}
                </span>
                <span className="px-2.5 py-0.5 rounded-xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] text-[#0B57D0] dark:text-[#A8C7FA] text-[11px] font-bold">
                  Tamamlanan: {completedTopicsCount}/{selectedGame.topics.length} Konu
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#0D1B2A] dark:text-white">
                {selectedGame.gameTitle} ({selectedGame.topics.length} Ayrı 3D Oyun)
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#445369] dark:text-[#B4C8E6] max-w-3xl">
                {selectedGame.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startAllTopics(selectedGame)}
            className="px-4 py-2.5 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] text-[#0B57D0] dark:text-[#A8C7FA] text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span>Tüm Konuları Sırayla Oyna ({flattenSubjectQuestions(selectedGame).length} Soru)</span>
          </button>
        </div>

        {/* Individual Standalone Topic 3D Game Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {selectedGame.topics.map((topic) => {
            const savedTopic = topicScores[topic.id];
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => startSingleTopic(selectedGame, topic.id)}
                className="p-4 rounded-2xl bg-white dark:bg-[#111A2C] border border-[#C4D1E6] dark:border-[#26354E] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] text-left flex flex-col justify-between gap-3.5 transition-colors cursor-pointer group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] text-[10.5px] font-extrabold truncate">
                      {topic.sceneLabel}
                    </span>
                    {savedTopic && savedTopic.bestScore > 0 ? (
                      <span className="px-2 py-0.5 rounded-lg bg-[#D1FAE5] dark:bg-[#0F3526] text-[#064E3B] dark:text-[#A7F3D0] text-[10px] font-extrabold shrink-0 inline-flex items-center gap-1">
                        <Trophy className="w-3 h-3" />
                        <span>{savedTopic.bestScore} P</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-[#EFF4FF] dark:bg-[#17233B] text-[#0B57D0] dark:text-[#A8C7FA] text-[10px] font-bold shrink-0">
                        {topic.questions.length} Soru
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-[#0B57D0] dark:text-[#A8C7FA]">
                      {topic.title}
                    </div>
                    <div className="text-sm sm:text-base font-extrabold text-[#0D1B2A] dark:text-white group-hover:text-[#0B57D0] dark:group-hover:text-[#A8C7FA] transition-colors leading-snug mt-0.5">
                      {topic.gameTitle}
                    </div>
                  </div>

                  <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] leading-relaxed">
                    {topic.summary}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EFF4FF] dark:border-[#1E2E4A] flex items-center justify-between text-xs font-extrabold text-[#0B57D0] dark:text-[#A8C7FA]">
                  <span>{savedTopic ? 'Tekrar Oyna' : 'Bu Konuyu 3D Oyna'}</span>
                  <span className="w-7 h-7 rounded-xl bg-[#D3E3FD] dark:bg-[#0842A0] flex items-center justify-center group-hover:bg-[#0B57D0] group-hover:text-white dark:group-hover:bg-[#A8C7FA] dark:group-hover:text-[#041E49] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
