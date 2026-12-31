import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Trophy,
  Star,
  Sparkles,
  Flame,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Award,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MaarifGradeKey, getGamesForGrade } from '../data/maarifGamesRegistry';
import { MaarifSubjectName } from '../data/grade7GamesData';
import { NewMistakeInput } from '../utils/mistakeBox';
import { playGameSound } from '../utils/gameAudio';
import { generateSportMatchQuestions } from '../data/sportLeaguesQuestions';

interface MascotGoalGamePanelProps {
  gradeLabel: string;
  studentName?: string;
  onBack: () => void;
  onRecordMistake?: (mistake: NewMistakeInput) => void;
  onSaveProgress?: (gameId: string, stars: number, score: number) => void;
}

type CharacterChoice = 'kupi' | 'kurbi';
type GamePhase = 'SETUP' | 'PLAYING' | 'GOAL_CELEBRATION' | 'GAME_OVER';

interface QuestionItem {
  id: string;
  subject: MaarifSubjectName;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  matchSituation?: string;
}

export const MascotGoalGamePanel: React.FC<MascotGoalGamePanelProps> = ({
  gradeLabel,
  studentName = 'Öğrenci',
  onBack,
  onRecordMistake,
  onSaveProgress,
}) => {
  const resolvedGrade = gradeLabel as MaarifGradeKey;
  const gradeGames = useMemo(() => getGamesForGrade(resolvedGrade), [resolvedGrade]);

  // Available subjects in this grade
  const subjects = useMemo(() => {
    const set = new Set<MaarifSubjectName>();
    gradeGames.forEach((g) => set.add(g.subject));
    return Array.from(set);
  }, [gradeGames]);

  const [selectedSubject, setSelectedSubject] = useState<MaarifSubjectName>(subjects[0] || 'Matematik');

  // Topics for selected subject
  const topics = useMemo(() => {
    const set = new Set<string>();
    gradeGames.filter((g) => g.subject === selectedSubject).forEach((g) => set.add(g.topicName));
    return Array.from(set);
  }, [gradeGames, selectedSubject]);

  const [selectedTopic, setSelectedTopic] = useState<string>(topics[0] || 'Genel Konular');
  const [chosenCharacter, setChosenCharacter] = useState<CharacterChoice>('kupi');
  const [phase, setPhase] = useState<GamePhase>('SETUP');

  // Game state
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [muted, setMuted] = useState(false);
  const [goalAnimActive, setGoalAnimActive] = useState(false);

  // Update topic when subject changes
  const handleSubjectChange = (subj: MaarifSubjectName) => {
    setSelectedSubject(subj);
    const matchingTopics = Array.from(
      new Set(gradeGames.filter((g) => g.subject === subj).map((g) => g.topicName))
    );
    setSelectedTopic(matchingTopics[0] || 'Genel Konular');
  };

  const handleStartGame = () => {
    playGameSound('click', muted);
    const built = generateSportMatchQuestions(
      'football',
      resolvedGrade,
      selectedSubject,
      selectedTopic,
      chosenCharacter
    );

    setQuestions(built);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setSelectedOption(null);
    setFeedback(null);
    setShowHint(false);
    setPhase('PLAYING');
  };

  const currentQ = questions[currentIndex];

  const handleAnswerPick = (idx: number) => {
    if (feedback || goalAnimActive) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentQ.correctIndex;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const gained = 50 + nextStreak * 10;
      setScore((s) => s + gained);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      playGameSound('win', muted);
      setGoalAnimActive(true);
      setPhase('GOAL_CELEBRATION');

      setTimeout(() => {
        setGoalAnimActive(false);
        if (currentIndex + 1 >= questions.length) {
          setPhase('GAME_OVER');
          if (onSaveProgress) {
            onSaveProgress('goal_league', score >= 150 ? 3 : score >= 80 ? 2 : 1, score + gained);
          }
        } else {
          setCurrentIndex((i) => i + 1);
          setSelectedOption(null);
          setFeedback(null);
          setShowHint(false);
          setPhase('PLAYING');
        }
      }, 2500);
    } else {
      setStreak(0);
      playGameSound('wrong', muted);
      setFeedback({ isCorrect: false, text: currentQ.explanation });

      if (onRecordMistake) {
        onRecordMistake({
          itemKey: `goal_${currentQ.id}`,
          grade: resolvedGrade,
          subject: currentQ.subject,
          topicName: currentQ.topic,
          sourceType: 'game',
          sourceTitle: 'Kupi & Kurbi Gol Ligi',
          prompt: currentQ.prompt,
          options: currentQ.options,
          correctIndex: currentQ.correctIndex,
          userWrongAnswer: currentQ.options[idx] || '-',
          explanation: currentQ.explanation,
        });
      }
    }
  };

  const handleNextAfterWrong = () => {
    playGameSound('click', muted);
    if (currentIndex + 1 >= questions.length) {
      setPhase('GAME_OVER');
      if (onSaveProgress) {
        onSaveProgress('goal_league', score >= 100 ? 3 : 2, score);
      }
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setFeedback(null);
      setShowHint(false);
      setPhase('PLAYING');
    }
  };

  const charName = chosenCharacter === 'kupi' ? 'Kupi' : 'Kurbi';
  const charImg =
    chosenCharacter === 'kupi'
      ? '/assets/kubi-mascot.png'
      : '/assets/kurbi-mascot.png';

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Top Header */}
      <div className="soft-glass-card rounded-[26px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full soft-glass-sub text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Geri Dön</span>
        </button>

        <div className="flex items-center gap-3 text-xs tabular-nums font-bold">
          <div className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 dark:bg-[#2B2010] border border-amber-200 dark:border-amber-700 text-amber-700 dark:text-amber-300">
            <Trophy className="w-4 h-4" />
            <span>{score} Puan</span>
          </div>
          {streak > 1 && (
            <div className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-orange-50 dark:bg-[#2E1E12] border border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-300">
              <Flame className="w-4 h-4" />
              <span>{streak}x Gol Serisi</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2.5 rounded-full soft-glass-sub text-[#5A6D88] dark:text-[#B4C8E6] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* SETUP PHASE: Select Subject, Topic & Character */}
      {phase === 'SETUP' && (
        <div className="soft-glass-card rounded-[30px] p-6 sm:p-9 space-y-7 text-[#0D1B2A] dark:text-white">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 text-xs font-bold uppercase tracking-wider">
              ⚽ Kupi &amp; Kurbi Gol Ligi
            </span>
            <h1 className="hyper-title text-2xl sm:text-4xl font-bold tracking-tight">
              Ders, Konu ve Maskotunu Seç
            </h1>
            <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] font-medium leading-relaxed">
              Soruları doğru bil, seçtiğin maskot (Kupi veya Kurbi) şutu çekip topu ağlara yollasın ve GOL olsun!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Subject Selector */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] uppercase tracking-wider">
                1. Ders Seçimi
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => handleSubjectChange(e.target.value as MaarifSubjectName)}
                className="w-full px-4 py-3 rounded-2xl soft-glass-sub text-xs sm:text-sm font-bold text-[#0D1B2A] dark:text-white border border-[#C4D1E6] dark:border-[#2D4060] focus:outline-none focus:border-[#0D84FF]"
              >
                {subjects.map((subj) => (
                  <option key={subj} value={subj} className="bg-white dark:bg-[#151F32]">
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Selector */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] uppercase tracking-wider">
                2. Konu Seçimi
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl soft-glass-sub text-xs sm:text-sm font-bold text-[#0D1B2A] dark:text-white border border-[#C4D1E6] dark:border-[#2D4060] focus:outline-none focus:border-[#0D84FF]"
              >
                {topics.map((t) => (
                  <option key={t} value={t} className="bg-white dark:bg-[#151F32]">
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Character Picker: Kupi vs Kurbi */}
          <div className="space-y-3 max-w-2xl mx-auto">
            <label className="block text-xs font-bold text-[#283B54] dark:text-[#B4C8E6] uppercase tracking-wider text-center">
              3. Karakterini Seç (Golcü Maskot)
            </label>
            <div className="grid grid-cols-2 gap-6 max-w-md mx-auto">
              {/* Kupi (Red) */}
              <button
                type="button"
                onClick={() => setChosenCharacter('kupi')}
                className={`p-3 rounded-[28px] transition-all cursor-pointer flex flex-col items-center justify-center ${
                  chosenCharacter === 'kupi'
                    ? 'ring-4 ring-rose-500 bg-rose-50 dark:bg-[#3A1624] scale-105'
                    : 'bg-[#E8F0FE] dark:bg-[#1D2A42] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                }`}
              >
                <div className="w-24 h-24 flex items-center justify-center">
                  <img
                    src="/assets/kubi-mascot.png"
                    alt="Kupi"
                    className="w-24 h-24 object-contain robi-float drop-shadow-md"
                  />
                </div>
              </button>

              {/* Kurbi (Green) */}
              <button
                type="button"
                onClick={() => setChosenCharacter('kurbi')}
                className={`p-3 rounded-[28px] transition-all cursor-pointer flex flex-col items-center justify-center ${
                  chosenCharacter === 'kurbi'
                    ? 'ring-4 ring-emerald-500 bg-emerald-50 dark:bg-[#133227] scale-105'
                    : 'bg-[#E8F0FE] dark:bg-[#1D2A42] hover:bg-[#D0DFF7] dark:hover:bg-[#26354E]'
                }`}
              >
                <div className="w-24 h-24 flex items-center justify-center">
                  <img
                    src="/assets/kurbi-mascot.png"
                    alt="Kurbi"
                    className="w-24 h-24 object-contain robi-float drop-shadow-md"
                  />
                </div>
              </button>
            </div>
          </div>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={handleStartGame}
              className="px-9 py-4 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white font-extrabold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-none cursor-pointer transition-colors"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Maçı Başlat (Sahaya Çık!)</span>
            </button>
          </div>
        </div>
      )}

      {/* FOOTBALL PITCH PLAYING & GOAL CELEBRATION PHASE */}
      {(phase === 'PLAYING' || phase === 'GOAL_CELEBRATION') && currentQ && (
        <div className="rounded-[32px] bg-emerald-800 border-2 border-emerald-500 shadow-none p-5 sm:p-8 space-y-6 relative overflow-hidden text-white">
          {/* Football Pitch Turf Background Overlay */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <svg viewBox="0 0 600 300" className="w-full h-full">
              <rect x="50" y="20" width="500" height="260" fill="none" stroke="#10B981" strokeWidth="4" />
              <line x1="300" y1="20" x2="300" y2="280" stroke="#10B981" strokeWidth="4" />
              <circle cx="300" cy="150" r="50" fill="none" stroke="#10B981" strokeWidth="4" />
              <circle cx="300" cy="150" r="6" fill="#10B981" />
              <rect x="50" y="90" width="100" height="120" fill="none" stroke="#10B981" strokeWidth="4" />
              <rect x="450" y="90" width="100" height="120" fill="none" stroke="#10B981" strokeWidth="4" />
            </svg>
          </div>

          {/* Goal Celebration Overlay */}
          {phase === 'GOAL_CELEBRATION' && (
            <div className="absolute inset-0 z-30 bg-emerald-950 flex flex-col items-center justify-center text-center p-6 space-y-5 animate-bounce">
              <div className="px-8 py-3 rounded-full bg-amber-400 text-[#0D1B2A] font-black text-2xl sm:text-4xl shadow-none tracking-wider uppercase">
                ⚽ G O L ! AĞLARI DELDİ! ⚽
              </div>
              <div className="flex items-center gap-5">
                <img src={charImg} alt={charName} className="w-32 h-36 object-contain robi-float" />
                <div className="text-left space-y-1 text-white">
                  <h3 className="text-xl sm:text-2xl font-black">{charName} Muhteşem Şut Çekti!</h3>
                  <p className="text-sm text-sky-300 font-bold">+50 Gol Puanı Kazandın!</p>
                </div>
              </div>
            </div>
          )}

          {/* Question Header & Mascot Helper on Pitch */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-700 pb-4">
            <div className="flex items-center gap-3">
              <div className="relative p-2 rounded-2xl bg-emerald-900 border border-emerald-500">
                <img src={charImg} alt={charName} className="w-12 h-14 object-contain robi-float" />
                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#0D84FF] text-white text-[9px] font-extrabold">
                  {charName}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider block">
                  Futbol Sahası · Soru {currentIndex + 1} / {questions.length} · {currentQ.subject}
                </span>
                <span className="text-xs text-emerald-100 font-bold">
                  {currentQ.topic}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="px-4 py-2 rounded-full bg-emerald-900 hover:bg-emerald-950 border border-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors self-start sm:self-auto"
            >
              <Lightbulb className="w-4 h-4 text-amber-300" />
              <span>{charName}&apos;den Saha İpucu Al</span>
            </button>
          </div>

          {/* Mascot Hint Box */}
          {showHint && (
            <div className="relative z-10 p-4 rounded-3xl bg-amber-950 border border-amber-500 text-white text-xs sm:text-sm font-semibold flex items-start gap-3">
              <img src={charImg} alt={charName} className="w-10 h-11 object-contain shrink-0" />
              <div className="space-y-1 flex-1">
                <span className="font-extrabold block text-amber-300">
                  {charName} Taktik Veriyor:
                </span>
                <p>{currentQ.hint}</p>
              </div>
            </div>
          )}

          {/* Question Prompt Card */}
          <div className="relative z-10 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#2D4060] shadow-none text-sm sm:text-base font-extrabold text-[#0D1B2A] dark:text-white leading-relaxed space-y-2">
            {currentQ.matchSituation && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 dark:bg-[#133227] text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                {currentQ.matchSituation}
              </div>
            )}
            <p>{currentQ.prompt}</p>
          </div>

          {/* Options */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOpt = idx === currentQ.correctIndex;

              let btnStyle = 'bg-white dark:bg-[#151F32] hover:bg-[#DCE7FA] dark:hover:bg-[#1D2A42] text-[#0D1B2A] dark:text-white border-[#C4D1E6] dark:border-[#2D4060]';
              if (selectedOption !== null) {
                if (isCorrectOpt) {
                  btnStyle = 'bg-emerald-600 text-white border-emerald-400 shadow-none';
                } else if (isSelected) {
                  btnStyle = 'bg-rose-600 text-white border-rose-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleAnswerPick(idx)}
                  className={`p-4 rounded-3xl border text-left font-bold text-xs sm:text-sm flex items-center justify-between gap-3 cursor-pointer transition-all ${btnStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-300 flex items-center justify-center text-xs shrink-0 font-extrabold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="truncate">{opt}</span>
                  </div>
                  {selectedOption !== null && isCorrectOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
                  )}
                  {selectedOption !== null && isSelected && !isCorrectOpt && (
                    <XCircle className="w-5 h-5 text-rose-200 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Wrong feedback & Next button */}
          {feedback && !feedback.isCorrect && (
            <div className="relative z-10 p-5 rounded-3xl bg-rose-950 border border-rose-500 text-white space-y-3">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-rose-300">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>Kurtarış! Kaleci şutu çıkardı. Doğru Yanıt ve Açıklama:</span>
              </div>
              <p className="text-xs sm:text-sm text-rose-100 font-medium leading-relaxed">
                {feedback.text}
              </p>
              <button
                type="button"
                onClick={handleNextAfterWrong}
                className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
              >
                <span>Sonraki Atışa Geç</span>
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* GAME OVER PHASE */}
      {phase === 'GAME_OVER' && (
        <div className="soft-glass-card rounded-[30px] p-7 sm:p-10 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-amber-50 dark:bg-[#2B2010] border-2 border-amber-400 flex items-center justify-center mx-auto text-amber-500 shadow-none">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white">
              Maç Sona Erdi! Tebrikler {studentName}!
            </h2>
            <p className="text-xs sm:text-sm text-[#445369] dark:text-[#B4C8E6] font-medium">
              {charName} ile çıktığın {selectedSubject} ({selectedTopic}) Gol Ligi maçında toplam <strong className="text-[#0D84FF] dark:text-sky-400">{score} Puan</strong> kazandın.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="px-6 py-3 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Yeniden Maç Yap</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-none"
            >
              <Trophy className="w-4 h-4" />
              <span>Oyunlara Dön</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
