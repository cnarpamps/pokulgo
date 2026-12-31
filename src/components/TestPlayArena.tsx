import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
  Flame,
  ClipboardCheck,
  AlertTriangle,
} from 'lucide-react';
import { MaarifTest, TestProgressRecord } from '../data/maarifTestsRegistry';
import { MaarifGradeKey } from '../data/maarifGamesRegistry';
import { GRADE7_SUBJECT_STYLES } from '../data/grade7GamesData';
import { playGameSound } from '../utils/gameAudio';
import { NewMistakeInput } from '../utils/mistakeBox';
import { VisualLabStage } from './GamePlayArena';
import { RobiMascotIcon } from './RobiMascotIcon';

interface TestPlayArenaProps {
  test: MaarifTest;
  gradeLabel: MaarifGradeKey;
  savedProgress?: TestProgressRecord;
  onSaveProgress: (
    testId: string,
    percent: number,
    score: number,
    correctCount: number,
    totalCount: number
  ) => void;
  onRecordMistake: (mistake: NewMistakeInput) => void;
  onBackToTests: () => void;
  onOpenMistakeBox: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export const TestPlayArena: React.FC<TestPlayArenaProps> = ({
  test,
  gradeLabel,
  savedProgress,
  onSaveProgress,
  onRecordMistake,
  onBackToTests,
  onOpenMistakeBox,
}) => {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);

  const resetTest = () => {
    setQuestionIdx(0);
    setSelectedIdx(null);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setWrongCount(0);
    setFinished(false);
  };

  useEffect(() => {
    resetTest();
  }, [test.id]);

  const currentQuestion = test.questions[questionIdx];
  const totalQuestions = test.questions.length;

  const handleSelectOption = (idx: number) => {
    if (selectedIdx !== null || !currentQuestion) return;
    setSelectedIdx(idx);

    const isCorrect = idx === currentQuestion.correctIndex;
    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 20 + nextStreak * 5);
      setCorrectCount((c) => c + 1);
      playGameSound('correct', muted);
    } else {
      setStreak(0);
      setWrongCount((w) => w + 1);
      playGameSound('wrong', muted);
      onRecordMistake({
        itemKey: `${test.id}_${currentQuestion.id}`,
        grade: gradeLabel,
        subject: currentQuestion.subject,
        topicName: currentQuestion.topicName,
        sourceType: 'test',
        sourceTitle: test.title,
        prompt: currentQuestion.prompt,
        options: currentQuestion.options,
        correctIndex: currentQuestion.correctIndex,
        userWrongAnswer: currentQuestion.options[idx] || '-',
        explanation: currentQuestion.explanation,
        visualChallenge: currentQuestion.visualChallenge,
      });
    }
  };

  const handleNext = () => {
    playGameSound('click', muted);
    if (questionIdx + 1 >= totalQuestions) {
      const percent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      onSaveProgress(test.id, percent, score, correctCount, totalQuestions);
      playGameSound('win', muted);
      setFinished(true);
      return;
    }
    setQuestionIdx((i) => i + 1);
    setSelectedIdx(null);
  };

  const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const progressWidth = Math.max(
    4,
    ((questionIdx + (selectedIdx !== null ? 1 : 0)) / Math.max(1, totalQuestions)) * 100
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 soft-glass-card rounded-[26px] px-4 py-3">
        <button
          type="button"
          onClick={onBackToTests}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full soft-glass-sub text-xs sm:text-sm font-semibold text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF] hover:text-[#0D84FF] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Testlere Dön</span>
        </button>

        <div className="flex items-center gap-2.5 text-xs">
          <span className="px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 font-semibold">
            {gradeLabel} · {test.subject}
          </span>
          <span className="text-[#5A6D88] dark:text-[#9FB0CC] font-medium hidden sm:inline">
            {test.title}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-2 rounded-full soft-glass-sub text-[#5A6D88] dark:text-[#9FB0CC] hover:border-[#0D84FF] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!finished && currentQuestion ? (
        <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-6">
          {/* HUD & Clean Progress Bar */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 font-bold tabular-nums">
                  Soru {questionIdx + 1} / {totalQuestions}
                </span>
                <span className="px-3.5 py-1 rounded-full bg-amber-100 dark:bg-[#2B2010] text-amber-700 dark:text-amber-400 font-bold inline-flex items-center gap-1 tabular-nums">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{score} XP</span>
                </span>
                {streak >= 2 && (
                  <span className="px-3.5 py-1 rounded-full bg-orange-100 dark:bg-[#2E1E12] text-orange-600 dark:text-orange-400 font-bold inline-flex items-center gap-1 tabular-nums">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{streak}x Seri</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">{correctCount} Doğru</span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-rose-600 dark:text-rose-400 tabular-nums">{wrongCount} Yanlış</span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-[#DCE7FA] dark:bg-[#1D2A42] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0D84FF] rounded-full transition-all duration-300"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>

          {/* Topic & Subject Tag */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`px-3.5 py-1 rounded-full font-bold border ${
                GRADE7_SUBJECT_STYLES[currentQuestion.subject].bgLight
              } ${GRADE7_SUBJECT_STYLES[currentQuestion.subject].textAccent} ${
                GRADE7_SUBJECT_STYLES[currentQuestion.subject].borderAccent
              }`}
            >
              {currentQuestion.subject}
            </span>
            <span className="text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
              Konu: {currentQuestion.topicName}
            </span>
          </div>

          {/* Optional Visual Stage */}
          {currentQuestion.visualChallenge && (
            <VisualLabStage challenge={currentQuestion.visualChallenge} />
          )}

          {/* Question Card */}
          <div className="rounded-3xl soft-glass-sub p-5">
            <h2 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white leading-relaxed">
              {currentQuestion.prompt}
            </h2>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isPicked = selectedIdx === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              const answered = selectedIdx !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(idx)}
                  className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-medium flex items-start gap-3 transition-all cursor-pointer ${
                    answered
                      ? isCorrect
                        ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-400 dark:border-emerald-600 text-emerald-800 dark:text-emerald-300 shadow-sm'
                        : isPicked
                        ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-400 dark:border-rose-600 text-rose-800 dark:text-rose-300'
                        : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                      : 'soft-glass-sub text-[#16263D] dark:text-[#E2EBFA] hover:border-[#0D84FF] hover:bg-sky-50 dark:hover:bg-[#1D2A42]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${
                      answered
                        ? isCorrect
                          ? 'bg-emerald-500 border-emerald-600 text-white'
                          : isPicked
                          ? 'bg-rose-500 border-rose-600 text-white'
                          : 'bg-[#DCE7FA] dark:bg-[#1D2A42] border-[#A8BBD6] dark:border-[#2D4060] text-[#5A6D88]'
                        : 'bg-sky-100 dark:bg-[#1D2A42] border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400'
                    }`}
                  >
                    {OPTION_LETTERS[idx] || idx + 1}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Feedback Sheet & Continue */}
          {selectedIdx !== null && (
            <div
              className={`rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                selectedIdx === currentQuestion.correctIndex
                  ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300'
              }`}
            >
              <div className="space-y-1 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  {selectedIdx === currentQuestion.correctIndex ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                  <span className="font-bold">
                    {selectedIdx === currentQuestion.correctIndex
                      ? 'Harika! Doğru yanıtladın.'
                      : 'Yanlış yanıt — Tekrar etmek için Hata Kutusuna eklendi.'}
                  </span>
                </div>
                <p className="pl-7 font-normal">{currentQuestion.explanation}</p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={`px-5 py-2.5 rounded-full shadow-sm text-white font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-end sm:self-center transition-all ${
                  selectedIdx === currentQuestion.correctIndex
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <span>{questionIdx + 1 >= totalQuestions ? 'Testi Bitir' : 'Sonraki Soru'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* TEST RESULT SUMMARY */
        <div className="soft-glass-card rounded-[30px] p-7 sm:p-9 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <RobiMascotIcon
              useUserAvatar={false}
              className="w-16 h-18 robi-float"
            />
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-100 dark:bg-[#133227] border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" />
              <span>Test Tamamlandı!</span>
            </span>
            <h2 className="hyper-title text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white">
              {accuracyPercent >= 80
                ? 'Süper Başarı! Konulara Hakimsin!'
                : accuracyPercent >= 50
                ? 'İyi Gidiyorsun! Hatalarını Tekrar Et'
                : 'Başlangıç Tamam! Hata Kutusuyla Güçlen'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
              {test.title}
              {savedProgress ? ` · Önceki En İyi: %${savedProgress.bestPercent}` : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
            <div className="rounded-3xl bg-sky-100 dark:bg-[#1D2A42] p-3.5 border border-sky-200 dark:border-[#2D4060]">
              <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 uppercase block">Başarı</span>
              <span className="hyper-num text-2xl font-extrabold text-[#0D1B2A] dark:text-white tabular-nums">
                %{accuracyPercent}
              </span>
            </div>
            <div className="rounded-3xl bg-emerald-100 dark:bg-[#133227] p-3.5 border border-emerald-200 dark:border-emerald-700">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">Doğru</span>
              <span className="hyper-num text-2xl font-extrabold text-[#0D1B2A] dark:text-white tabular-nums">{correctCount}</span>
            </div>
            <div className="rounded-3xl bg-rose-100 dark:bg-[#3A1624] p-3.5 border border-rose-200 dark:border-rose-700">
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 uppercase block">Yanlış</span>
              <span className="hyper-num text-2xl font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">{wrongCount}</span>
            </div>
            <div className="rounded-3xl bg-amber-100 dark:bg-[#2B2010] p-3.5 border border-amber-200 dark:border-amber-700">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase block">Puan</span>
              <span className="hyper-num text-2xl font-extrabold text-[#0D1B2A] dark:text-white tabular-nums">{score} XP</span>
            </div>
          </div>

          {wrongCount > 0 && (
            <div className="max-w-lg mx-auto rounded-3xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 p-4 flex items-center justify-between gap-3 text-left">
              <div className="flex items-start gap-2.5 text-xs font-medium text-rose-800 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>
                  Bu testte yanlış yaptığın <strong>{wrongCount} soru</strong> otomatik olarak Hata Kutusuna kaydedildi.
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenMistakeBox}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 cursor-pointer shadow-sm"
              >
                Hataları Tekrar Et
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetTest}
              className="px-5 py-3 rounded-full soft-glass-sub hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Testi Tekrar Çöz</span>
            </button>

            <button
              type="button"
              onClick={onBackToTests}
              className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-semibold cursor-pointer transition-all"
            >
              Test Listesine Dön
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
