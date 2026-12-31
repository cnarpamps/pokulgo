import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  RotateCcw,
  Star,
  Trophy,
  Heart,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Play,
  ArrowRight,
  Flame,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  Grade7TopicGame,
  GRADE7_SUBJECT_STYLES,
  VisualLabChallenge,
} from '../data/grade7GamesData';
import { playGameSound } from '../utils/gameAudio';
import { NewMistakeInput } from '../utils/mistakeBox';
import { RobiMascotIcon } from './RobiMascotIcon';
import { MaarifGradeKey, normalizeGradeKey } from '../data/maarifGamesRegistry';
import { GameReportPayload, GameReportRoundItem } from '../types';
import { exportGameReportToPDF } from '../utils/pdfExport';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export interface GameProgressRecord {
  stars: number; // 1-3
  bestScore: number;
  completedCount: number;
}

interface GamePlayArenaProps {
  game: Grade7TopicGame;
  gradeLabel?: string;
  studentName?: string;
  onBackToHub: () => void;
  onNextGame?: () => void;
  hasNextGame?: boolean;
  onSaveProgress: (gameId: string, stars: number, score: number) => void;
  savedProgress?: GameProgressRecord;
  onRecordMistake?: (mistake: NewMistakeInput) => void;
  onOpenMistakeBox?: () => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Live SVG Visual Canvas for visual_lab challenges
export function VisualLabStage({ challenge }: { challenge: VisualLabChallenge }) {
  const { visualKind, paramA, paramB, paramC, tagLabel } = challenge;

  return (
    <div className="rounded-[28px] soft-glass-card text-[#0D1B2A] dark:text-white p-4 space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-bold text-[#0D84FF] dark:text-sky-400">
        <span>Görsel Laboratuvar Sahnesi</span>
        {tagLabel && <span className="text-indigo-600 dark:text-indigo-400 font-bold">{tagLabel}</span>}
      </div>

      <div className="w-full flex items-center justify-center soft-glass-sub rounded-3xl p-3">
        {visualKind === 'number_line' && (
          <svg viewBox="0 0 420 110" className="w-full max-w-md h-auto">
            <line x1="25" y1="62" x2="395" y2="62" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
            <polygon points="20,62 30,56 30,68" fill="#64748B" />
            <polygon points="400,62 390,56 390,68" fill="#64748B" />
            {[-2, -1, 0, 1, 2].map((val, i) => {
              const x = 65 + i * 72;
              return (
                <g key={val}>
                  <line x1={x} y1="52" x2={x} y2="72" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2.5" />
                  <text x={x} y="92" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300" fontSize="13" fontWeight="700">
                    {val}
                  </text>
                </g>
              );
            })}
            {[1, 2, 3].map((step) => {
              const x = 65 + step * (72 / 4);
              const isTarget = step === 3 && paramA === -2;
              return (
                <g key={step}>
                  <line
                    x1={x}
                    y1={isTarget ? 44 : 56}
                    x2={x}
                    y2={68}
                    stroke={isTarget ? '#0D84FF' : '#94A3B8'}
                    strokeWidth={isTarget ? 3 : 1.5}
                  />
                  {isTarget && (
                    <>
                      <circle cx={x} cy="40" r="9" fill="#0D84FF" stroke="#E0F2FE" strokeWidth="2" />
                      <text x={x} y="44" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
                        A
                      </text>
                    </>
                  )}
                </g>
              );
            })}
            <rect x="24" y="10" width="372" height="22" rx="6" className="fill-sky-100 dark:fill-slate-900" />
            <text x="210" y="25" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="11" fontWeight="700">
              {tagLabel || 'Sayı Doğrusu & Oran Analizi'}
            </text>
          </svg>
        )}

        {visualKind === 'coordinate_reflect' && (
          <svg viewBox="0 0 300 200" className="w-full max-w-xs h-auto">
            {[40, 70, 100, 130, 160].map((y) => (
              <line key={`hy-${y}`} x1="40" y1={y} x2="260" y2={y} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
            ))}
            {[60, 90, 120, 150, 180, 210, 240].map((x) => (
              <line key={`vx-${x}`} x1={x} y1="20" x2={x} y2="180" className="stroke-slate-200 dark:stroke-slate-700" strokeWidth="1" />
            ))}
            <line x1="35" y1="100" x2="265" y2="100" stroke="#64748B" strokeWidth="2" />
            <line x1="150" y1="18" x2="150" y2="182" stroke="#64748B" strokeWidth="2" />
            <text x="268" y="104" fill="#64748B" fontSize="11" fontWeight="700">x</text>
            <text x="155" y="22" fill="#64748B" fontSize="11" fontWeight="700">y</text>

            {(() => {
              const px = 150 + paramA * 18;
              const py = 100 - paramB * 18;
              const rx = paramC === 2 ? 150 - paramA * 18 : px;
              const ry = paramC === 1 ? 100 + paramB * 18 : py;
              return (
                <>
                  <line
                    x1={px}
                    y1={py}
                    x2={rx}
                    y2={ry}
                    stroke="#0D84FF"
                    strokeDasharray="4 4"
                    strokeWidth="2"
                  />
                  <circle cx={px} cy={py} r="6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
                  <text x={px + 9} y={py - 6} className="fill-amber-600 dark:fill-amber-400" fontSize="11" fontWeight="700">
                    ({paramA}, {paramB})
                  </text>
                  <circle cx={rx} cy={ry} r="6" fill="none" stroke="#4F46E5" strokeDasharray="3 2" strokeWidth="2" />
                  <text x={rx + 9} y={ry + 12} className="fill-indigo-600 dark:fill-indigo-400" fontSize="11" fontWeight="700">
                    ?
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {visualKind === 'triangle_lines' && (
          <svg viewBox="0 0 320 185" className="w-full max-w-xs h-auto">
            <polygon
              points="155,22 45,160 275,160"
              className="fill-sky-100 dark:fill-slate-900"
              stroke="#64748B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <text x="155" y="15" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200" fontSize="12" fontWeight="700">A</text>
            <text x="35" y="168" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200" fontSize="12" fontWeight="700">B</text>
            <text x="285" y="168" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200" fontSize="12" fontWeight="700">C</text>

            {paramA === 1 && (
              <>
                <line x1="155" y1="22" x2="160" y2="160" stroke="#0D84FF" strokeWidth="3" />
                <circle cx="160" cy="160" r="4" fill="#0D84FF" />
                <line x1="98" y1="154" x2="104" y2="166" stroke="#4F46E5" strokeWidth="2.5" />
                <line x1="214" y1="154" x2="220" y2="166" stroke="#4F46E5" strokeWidth="2.5" />
                <text x="172" y="105" className="fill-[#006EE6] dark:fill-sky-400" fontSize="11" fontWeight="700">|BD| = |DC|</text>
              </>
            )}

            {paramA === 2 && (
              <>
                <line x1="155" y1="22" x2="155" y2="160" stroke="#EF4444" strokeWidth="3" />
                <polyline points="155,146 169,146 169,160" fill="none" stroke="#EF4444" strokeWidth="2" />
                <circle cx="162" cy="153" r="1.8" fill="#EF4444" />
                <text x="174" y="138" className="fill-rose-600 dark:fill-rose-400" fontSize="11" fontWeight="700">90°</text>
              </>
            )}

            {paramA === 3 && (
              <>
                <line x1="155" y1="22" x2="158" y2="160" stroke="#F59E0B" strokeWidth="3" />
                <path d="M138 44 Q147 52 156 49" fill="none" stroke="#F59E0B" strokeWidth="2" />
                <path d="M156 49 Q166 52 174 44" fill="none" stroke="#F59E0B" strokeWidth="2" />
                <text x="180" y="55" className="fill-amber-600 dark:fill-amber-400" fontSize="11" fontWeight="700">35° / 35°</text>
              </>
            )}
          </svg>
        )}

        {visualKind === 'prism_volume' && (
          <svg viewBox="0 0 320 185" className="w-full max-w-xs h-auto">
            <polygon points="85,65 195,65 235,35 125,35" fill="#7DD3FC" stroke="#006EE6" strokeWidth="2" />
            <polygon points="85,65 195,65 195,150 85,150" fill="#BAE6FD" stroke="#006EE6" strokeWidth="2" />
            <polygon points="195,65 235,35 235,120 195,150" fill="#38BDF8" stroke="#006EE6" strokeWidth="2" />
            <text x="140" y="168" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="12" fontWeight="700">
              a = {paramA} cm
            </text>
            <text x="242" y="142" className="fill-indigo-600 dark:fill-indigo-400" fontSize="12" fontWeight="700">
              b = {paramB} cm
            </text>
            <text x="64" y="112" textAnchor="end" className="fill-amber-600 dark:fill-amber-400" fontSize="12" fontWeight="700">
              h = {paramC ?? paramA} cm
            </text>
          </svg>
        )}

        {visualKind === 'energy_ramp' && (
          <svg viewBox="0 0 340 165" className="w-full max-w-sm h-auto">
            <line x1="25" y1="140" x2="315" y2="140" stroke="#64748B" strokeWidth="3" />
            <polygon points="35,140 35,45 160,140" className="fill-slate-300 dark:fill-slate-700 stroke-slate-400" strokeWidth="2" />
            <rect x="175" y="102" width="48" height="38" rx="6" fill="#4F46E5" stroke="#E0F2FE" strokeWidth="2" />
            <line x1="226" y1="121" x2="290" y2="121" stroke="#0D84FF" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="296,121 284,114 284,128" fill="#0D84FF" />
            <text x="260" y="108" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="11" fontWeight="700">
              F = {paramA} N
            </text>
            <text x="235" y="156" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200" fontSize="11" fontWeight="700">
              Yol (x) = {paramB} m
            </text>
          </svg>
        )}

        {visualKind === 'optics_lens' && (
          <svg viewBox="0 0 340 160" className="w-full max-w-sm h-auto">
            <line x1="20" y1="80" x2="320" y2="80" stroke="#64748B" strokeWidth="1.5" strokeDasharray="5 4" />
            {paramA === 1 ? (
              <>
                <path d="M170,22 Q192,80 170,138 Q148,80 170,22 Z" fill="#BAE6FD" stroke="#006EE6" strokeWidth="2.5" />
                <line x1="30" y1="45" x2="170" y2="45" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="30" y1="115" x2="170" y2="115" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="170" y1="45" x2="285" y2="96" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="170" y1="115" x2="285" y2="64" stroke="#FBBF24" strokeWidth="2.5" />
                <circle cx="248" cy="80" r="4" fill="#EF4444" />
                <text x="248" y="68" textAnchor="middle" className="fill-rose-600 dark:fill-rose-400" fontSize="11" fontWeight="700">Odak (F)</text>
              </>
            ) : (
              <>
                <path d="M154,22 Q170,80 154,138 L186,138 Q170,80 186,22 Z" fill="#BAE6FD" stroke="#006EE6" strokeWidth="2.5" />
                <line x1="30" y1="48" x2="165" y2="48" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="30" y1="112" x2="165" y2="112" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="165" y1="48" x2="295" y2="24" stroke="#FBBF24" strokeWidth="2.5" />
                <line x1="165" y1="112" x2="295" y2="136" stroke="#FBBF24" strokeWidth="2.5" />
              </>
            )}
          </svg>
        )}

        {visualKind === 'fraction_bar' && (
          <svg viewBox="0 0 360 120" className="w-full max-w-sm h-auto">
            {(() => {
              const total = Math.max(2, Math.min(10, paramB || 4));
              const filled = Math.max(1, Math.min(total, paramA || 1));
              const barW = 300;
              const segW = barW / total;
              return (
                <>
                  <rect x="30" y="34" width={barW} height="44" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-700" strokeWidth="2" />
                  {Array.from({ length: total }).map((_, idx) => (
                    <rect
                      key={idx}
                      x={30 + idx * segW + 1.5}
                      y={35.5}
                      width={Math.max(4, segW - 3)}
                      height={41}
                      rx="4"
                      className={
                        idx < filled
                          ? 'fill-[#0D84FF] stroke-[#006EE6]'
                          : 'fill-slate-200 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700'
                      }
                      strokeWidth="1"
                    />
                  ))}
                  <text x="180" y="22" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="12" fontWeight="700">
                    {tagLabel || `${filled}/${total} Modeli`}
                  </text>
                  <text x="180" y="102" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200" fontSize="11" fontWeight="700">
                    Taralı Parça: {filled} / {total}
                  </text>
                </>
              );
            })()}
          </svg>
        )}

        {visualKind === 'solar_system' && (
          <svg viewBox="0 0 360 150" className="w-full max-w-sm h-auto">
            <circle cx="40" cy="24" r="1.5" fill="#94A3B8" />
            <circle cx="310" cy="28" r="1.5" fill="#94A3B8" />
            <circle cx="280" cy="126" r="1.5" fill="#94A3B8" />
            <circle cx="95" cy="130" r="1.5" fill="#94A3B8" />
            <circle cx="62" cy="76" r="34" fill="#FBBF24" stroke="#FDE68A" strokeWidth="3" />
            <text x="62" y="128" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400" fontSize="11" fontWeight="700">Güneş</text>
            <ellipse cx="220" cy="76" rx="95" ry="44" fill="none" className="stroke-slate-300 dark:stroke-slate-700" strokeDasharray="4 4" strokeWidth="1.5" />
            {paramA === 1 ? (
              <>
                <circle cx="155" cy="76" r="9" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" />
                <text x="155" y="102" textAnchor="middle" className="fill-slate-600 dark:fill-slate-200" fontSize="10" fontWeight="700">Ay</text>
                <circle cx="240" cy="76" r="18" fill="#0D84FF" stroke="#7DD3FC" strokeWidth="2" />
                <text x="240" y="110" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="11" fontWeight="700">Dünya</text>
              </>
            ) : (
              <>
                <circle cx="205" cy="76" r="18" fill="#0D84FF" stroke="#7DD3FC" strokeWidth="2" />
                <text x="205" y="110" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="11" fontWeight="700">Dünya</text>
                <circle cx="275" cy="76" r="9" fill="#94A3B8" stroke="#64748B" strokeWidth="1.5" />
                <text x="275" y="102" textAnchor="middle" className="fill-slate-600 dark:fill-slate-200" fontSize="10" fontWeight="700">Ay</text>
              </>
            )}
          </svg>
        )}

        {visualKind === 'angle_polygon' && (
          <svg viewBox="0 0 320 165" className="w-full max-w-xs h-auto">
            {paramB >= 5 ? (
              <>
                <polygon
                  points="160,22 232,74 204,146 116,146 88,74"
                  className="fill-sky-100 dark:fill-[#1D2A42]"
                  stroke="#006EE6"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <text x="160" y="92" textAnchor="middle" className="fill-[#006EE6] dark:fill-sky-400" fontSize="12" fontWeight="700">
                  {paramB} Kenarlı Çokgen
                </text>
              </>
            ) : (
              <>
                <line x1="90" y1="130" x2="255" y2="130" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                {(() => {
                  const deg = Math.max(15, Math.min(165, paramA || 90));
                  const rad = (deg * Math.PI) / 180;
                  const x2 = 90 + Math.cos(rad) * 135;
                  const y2 = 130 - Math.sin(rad) * 110;
                  return (
                    <>
                      <line x1="90" y1="130" x2={x2} y2={y2} stroke="#0D84FF" strokeWidth="3" strokeLinecap="round" />
                      <path
                        d={`M 132 130 A 42 42 0 0 0 ${90 + Math.cos(rad) * 42} ${130 - Math.sin(rad) * 42}`}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="2.5"
                      />
                      <circle cx="90" cy="130" r="4" fill="#F59E0B" />
                      <text x="155" y="108" className="fill-amber-600 dark:fill-amber-400" fontSize="13" fontWeight="700">
                        {deg}°
                      </text>
                    </>
                  );
                })()}
              </>
            )}
          </svg>
        )}
      </div>
    </div>
  );
}

export const GamePlayArena: React.FC<GamePlayArenaProps> = ({
  game,
  gradeLabel,
  studentName,
  onBackToHub,
  onNextGame,
  hasNextGame,
  onSaveProgress,
  savedProgress,
  onRecordMistake,
  onOpenMistakeBox,
}) => {
  const resolvedGrade: MaarifGradeKey = normalizeGradeKey(gradeLabel || game.grade);
  const style = GRADE7_SUBJECT_STYLES[game.subject];
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [muted, setMuted] = useState(false);
  const [showMascotHintBox, setShowMascotHintBox] = useState(false);
  const [mascotChoice, setMascotChoice] = useState<'kupi' | 'kurbi'>('kupi');

  // Shared HUD score & combo state
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [sessionMistakesCount, setSessionMistakesCount] = useState(0);

  // PDF Session Report Log
  const sessionLogRef = useRef<GameReportRoundItem[]>([]);
  const pdfTriggeredRef = useRef(false);
  const [lastReport, setLastReport] = useState<GameReportPayload | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  // --- Memory Match state ---
  const [memoryCards, setMemoryCards] = useState<Array<{ uid: string; pairId: string; text: string; side: 'L' | 'R' }>>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [memoryLock, setMemoryLock] = useState(false);

  // --- Quiz / Visual / Builder / Sprint step index & feedback ---
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | string | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [lives, setLives] = useState(3);

  // --- Word Puzzle state ---
  const [wordGuess, setWordGuess] = useState<Array<{ letter: string; tileIdx: number }>>([]);
  const [scrambledTiles, setScrambledTiles] = useState<Array<{ idx: number; letter: string }>>([]);
  const [showExtraHint, setShowExtraHint] = useState(false);

  const appendLogItem = (entry: Omit<GameReportRoundItem, 'roundNumber'>) => {
    sessionLogRef.current.push({
      roundNumber: sessionLogRef.current.length + 1,
      ...entry,
    });
  };

  const resetAllStates = () => {
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setTotalAttempts(0);
    setSessionMistakesCount(0);
    setRoundIndex(0);
    setSelectedOption(null);
    setFeedback(null);
    setLives(3);
    setFlippedUids([]);
    setMatchedPairIds([]);
    setMemoryLock(false);
    setShowExtraHint(false);
    sessionLogRef.current = [];
    pdfTriggeredRef.current = false;
    setLastReport(null);

    if (game.mechanic === 'memory_match' && game.memoryPairs) {
      const expanded = game.memoryPairs.flatMap((pair) => [
        { uid: `${pair.id}-L`, pairId: pair.id, text: pair.left, side: 'L' as const },
        { uid: `${pair.id}-R`, pairId: pair.id, text: pair.right, side: 'R' as const },
      ]);
      setMemoryCards(shuffleArray(expanded));
    }

    if (game.mechanic === 'word_puzzle' && game.wordRounds?.[0]) {
      setupWordRound(game.wordRounds[0].word);
    }
  };

  const setupWordRound = (word: string) => {
    const letters = word.split('');
    const shuffled = shuffleArray(letters.map((letter, idx) => ({ idx, letter })));
    setScrambledTiles(shuffled);
    setWordGuess([]);
    setShowExtraHint(false);
    setFeedback(null);
  };

  useEffect(() => {
    setGameState('TITLE_MENU');
    resetAllStates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);

  const finishGame = (finalScore: number, finalCorrect: number, finalAttempts: number) => {
    const safeAttempts = Math.max(finalAttempts, finalCorrect);
    const accuracy = safeAttempts > 0 ? finalCorrect / safeAttempts : 0.75;
    const accPercent = Math.round(accuracy * 100);
    const stars = accuracy >= 0.85 ? 3 : accuracy >= 0.55 ? 2 : 1;
    onSaveProgress(game.id, stars, finalScore);
    playGameSound('win', muted);

    const payload: GameReportPayload = {
      studentName: studentName || 'Öğrenci',
      grade: resolvedGrade,
      subject: game.subject,
      topicName: game.topicName,
      gameTitle: game.gameTitle,
      mechanicLabel: game.mechanicLabel,
      score: finalScore,
      correctCount: finalCorrect,
      wrongCount: Math.max(0, safeAttempts - finalCorrect),
      totalAttempts: safeAttempts,
      accuracyPercent: accPercent,
      stars,
      completedAt: new Date().toISOString(),
      itemsLog: [...sessionLogRef.current],
    };
    setLastReport(payload);
    setGameState('GAME_OVER');

    if (!pdfTriggeredRef.current) {
      pdfTriggeredRef.current = true;
      exportGameReportToPDF(payload).catch((err) => console.warn('Game PDF export error:', err));
    }
  };

  const handleStart = () => {
    playGameSound('click', muted);
    resetAllStates();
    setGameState('PLAYING');
  };

  // --- MEMORY MATCH HANDLER ---
  const handleCardFlip = (uid: string) => {
    if (memoryLock) return;
    if (flippedUids.includes(uid)) return;
    const card = memoryCards.find((c) => c.uid === uid);
    if (!card || matchedPairIds.includes(card.pairId)) return;

    playGameSound('click', muted);
    const nextFlipped = [...flippedUids, uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryLock(true);
      const [firstUid, secondUid] = nextFlipped;
      const firstCard = memoryCards.find((c) => c.uid === firstUid)!;
      const secondCard = memoryCards.find((c) => c.uid === secondUid)!;
      const nextAttempts = totalAttempts + 1;
      setTotalAttempts(nextAttempts);

      if (firstCard.pairId === secondCard.pairId) {
        const nextStreak = streak + 1;
        const gained = 25 + nextStreak * 5;
        const nextScore = score + gained;
        const nextCorrect = correctCount + 1;
        const nextMatched = [...matchedPairIds, firstCard.pairId];

        const matchedPair = game.memoryPairs?.find((p) => p.id === firstCard.pairId);
        appendLogItem({
          prompt: `Eşleştirme: ${firstCard.text}`,
          studentAnswer: secondCard.text,
          correctAnswer: matchedPair ? `${matchedPair.left} ↔ ${matchedPair.right}` : secondCard.text,
          isCorrect: true,
          explanation: 'Doğru kavram çifti eşleştirildi.',
        });

        setScore(nextScore);
        setStreak(nextStreak);
        setCorrectCount(nextCorrect);
        setMatchedPairIds(nextMatched);
        setFlippedUids([]);
        setMemoryLock(false);
        playGameSound('correct', muted);

        if (nextMatched.length === (game.memoryPairs?.length || 0)) {
          setTimeout(() => {
            finishGame(nextScore, nextCorrect, nextAttempts);
          }, 450);
        }
      } else {
        setStreak(0);
        playGameSound('wrong', muted);
        const targetPair = game.memoryPairs?.find((p) => p.id === firstCard.pairId);
        appendLogItem({
          prompt: `Eşleştirme: ${firstCard.text}`,
          studentAnswer: secondCard.text,
          correctAnswer: targetPair ? (firstCard.side === 'L' ? targetPair.right : targetPair.left) : '-',
          isCorrect: false,
          explanation: targetPair ? `"${targetPair.left}" ile "${targetPair.right}" eşleşir.` : 'Yanlış eşleşme.',
        });
        if (onRecordMistake && game.memoryPairs) {
          if (targetPair) {
            const distractors = game.memoryPairs
              .filter((p) => p.id !== targetPair.id)
              .map((p) => (firstCard.side === 'L' ? p.right : p.left))
              .slice(0, 3);
            const expectedAnswer = firstCard.side === 'L' ? targetPair.right : targetPair.left;
            const opts = [expectedAnswer, ...distractors];
            const targetIdx = (game.memoryPairs.indexOf(targetPair) + 1) % opts.length;
            if (targetIdx !== 0) {
              [opts[0], opts[targetIdx]] = [opts[targetIdx], opts[0]];
            }
            onRecordMistake({
              itemKey: `${game.id}_mem_${targetPair.id}`,
              grade: resolvedGrade,
              subject: game.subject,
              topicName: game.topicName,
              sourceType: 'game',
              sourceTitle: game.gameTitle,
              prompt: `"${firstCard.text}" kartının doğru eşleşmesi hangisidir?`,
              options: opts,
              correctIndex: targetIdx,
              userWrongAnswer: secondCard.text,
              explanation: `"${targetPair.left}" ile "${targetPair.right}" birbiriyle eşleşir.`,
            });
            setSessionMistakesCount((m) => m + 1);
          }
        }
        setTimeout(() => {
          setFlippedUids([]);
          setMemoryLock(false);
        }, 700);
      }
    }
  };

  // --- VISUAL LAB & BOSS QUIZ HANDLER ---
  const currentVisual = game.visualChallenges?.[roundIndex];
  const currentQuiz = game.quizQuestions?.[roundIndex];

  const handleMultipleChoicePick = (idx: number, correctIdx: number, explanation: string, _totalLen: number) => {
    if (feedback) return;
    setSelectedOption(idx);
    const isCorrect = idx === correctIdx;
    const nextAttempts = totalAttempts + 1;
    setTotalAttempts(nextAttempts);

    if (game.mechanic === 'visual_lab' && currentVisual) {
      appendLogItem({
        prompt: currentVisual.prompt,
        studentAnswer: currentVisual.options[idx] || '-',
        correctAnswer: currentVisual.options[correctIdx] || '-',
        isCorrect,
        explanation: currentVisual.explanation,
      });
    } else if (game.mechanic === 'boss_quiz' && currentQuiz) {
      appendLogItem({
        prompt: currentQuiz.question,
        studentAnswer: currentQuiz.options[idx] || '-',
        correctAnswer: currentQuiz.options[correctIdx] || '-',
        isCorrect,
        explanation: currentQuiz.explanation,
      });
    }

    if (isCorrect) {
      const nextStreak = streak + 1;
      const gained = 30 + nextStreak * 10;
      setScore((s) => s + gained);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      playGameSound('correct', muted);
    } else {
      setStreak(0);
      playGameSound('wrong', muted);
      if (onRecordMistake) {
        if (game.mechanic === 'visual_lab' && currentVisual) {
          onRecordMistake({
            itemKey: `${game.id}_vis_${currentVisual.id}`,
            grade: resolvedGrade,
            subject: game.subject,
            topicName: game.topicName,
            sourceType: 'game',
            sourceTitle: game.gameTitle,
            prompt: currentVisual.prompt,
            options: currentVisual.options,
            correctIndex: currentVisual.correctIndex,
            userWrongAnswer: currentVisual.options[idx] || '-',
            explanation: currentVisual.explanation,
            visualChallenge: currentVisual,
          });
          setSessionMistakesCount((m) => m + 1);
        } else if (game.mechanic === 'boss_quiz' && currentQuiz) {
          onRecordMistake({
            itemKey: `${game.id}_quiz_${currentQuiz.id}`,
            grade: resolvedGrade,
            subject: game.subject,
            topicName: game.topicName,
            sourceType: 'game',
            sourceTitle: game.gameTitle,
            prompt: currentQuiz.question,
            options: currentQuiz.options,
            correctIndex: currentQuiz.correctIndex,
            userWrongAnswer: currentQuiz.options[idx] || '-',
            explanation: currentQuiz.explanation,
          });
          setSessionMistakesCount((m) => m + 1);
        }
      }
    }

    setFeedback({ isCorrect, text: explanation });
  };

  const handleAdvanceRound = (totalLen: number) => {
    playGameSound('click', muted);
    if (roundIndex + 1 >= totalLen) {
      finishGame(score, correctCount, totalAttempts);
      return;
    }
    setRoundIndex((r) => r + 1);
    setSelectedOption(null);
    setFeedback(null);
  };

  // --- INTERACTIVE BUILDER (CLASSIFY) HANDLER ---
  const currentBuilderItem = game.builderItems?.[roundIndex];
  const handleCategoryPick = (category: string) => {
    if (!currentBuilderItem || feedback) return;
    setSelectedOption(category);
    const isCorrect = currentBuilderItem.category === category;
    const nextAttempts = totalAttempts + 1;
    setTotalAttempts(nextAttempts);

    appendLogItem({
      prompt: `Sınıflandırma: "${currentBuilderItem.label}"`,
      studentAnswer: category,
      correctAnswer: currentBuilderItem.category,
      isCorrect,
      explanation: currentBuilderItem.explanation,
    });

    if (isCorrect) {
      const nextStreak = streak + 1;
      setScore((s) => s + 25 + nextStreak * 10);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      playGameSound('correct', muted);
    } else {
      setStreak(0);
      playGameSound('wrong', muted);
      if (onRecordMistake && game.builderCategories) {
        const correctIdx = game.builderCategories.indexOf(currentBuilderItem.category);
        if (correctIdx >= 0) {
          onRecordMistake({
            itemKey: `${game.id}_bld_${currentBuilderItem.id}`,
            grade: resolvedGrade,
            subject: game.subject,
            topicName: game.topicName,
            sourceType: 'game',
            sourceTitle: game.gameTitle,
            prompt: `"${currentBuilderItem.label}" hangi gruba veya kategoriye aittir?`,
            options: [...game.builderCategories],
            correctIndex: correctIdx,
            userWrongAnswer: category,
            explanation: currentBuilderItem.explanation,
          });
          setSessionMistakesCount((m) => m + 1);
        }
      }
    }

    setFeedback({ isCorrect, text: currentBuilderItem.explanation });
  };

  // --- TRUE / FALSE SPRINT HANDLER ---
  const currentSprint = game.sprintStatements?.[roundIndex];
  const handleSprintPick = (choice: boolean) => {
    if (!currentSprint || feedback) return;
    setSelectedOption(choice ? 'true' : 'false');
    const isCorrect = currentSprint.isTrue === choice;
    const nextAttempts = totalAttempts + 1;
    setTotalAttempts(nextAttempts);

    appendLogItem({
      prompt: currentSprint.statement,
      studentAnswer: choice ? 'Doğru' : 'Yanlış',
      correctAnswer: currentSprint.isTrue ? 'Doğru' : 'Yanlış',
      isCorrect,
      explanation: currentSprint.explanation,
    });

    if (isCorrect) {
      const nextStreak = streak + 1;
      setScore((s) => s + 20 + nextStreak * 10);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      playGameSound('correct', muted);
      setFeedback({ isCorrect: true, text: currentSprint.explanation });
    } else {
      const nextLives = lives - 1;
      setLives(nextLives);
      setStreak(0);
      playGameSound('wrong', muted);
      if (onRecordMistake) {
        onRecordMistake({
          itemKey: `${game.id}_spr_${currentSprint.id}`,
          grade: resolvedGrade,
          subject: game.subject,
          topicName: game.topicName,
          sourceType: 'game',
          sourceTitle: game.gameTitle,
          prompt: `Doğru mu Yanlış mı? — ${currentSprint.statement}`,
          options: ['Doğru', 'Yanlış'],
          correctIndex: currentSprint.isTrue ? 0 : 1,
          userWrongAnswer: choice ? 'Doğru' : 'Yanlış',
          explanation: currentSprint.explanation,
        });
        setSessionMistakesCount((m) => m + 1);
      }
      setFeedback({ isCorrect: false, text: currentSprint.explanation });
      if (nextLives <= 0) {
        setTimeout(() => {
          finishGame(score, correctCount, nextAttempts);
        }, 1200);
      }
    }
  };

  // --- WORD PUZZLE HANDLERS ---
  const currentWordRound = game.wordRounds?.[roundIndex];
  const usedTileIndices = useMemo(() => new Set(wordGuess.map((g) => g.tileIdx)), [wordGuess]);

  const handleTileClick = (tileIdx: number, letter: string) => {
    if (!currentWordRound || feedback || usedTileIndices.has(tileIdx)) return;
    playGameSound('click', muted);
    const nextGuess = [...wordGuess, { letter, tileIdx }];
    setWordGuess(nextGuess);

    if (nextGuess.length === currentWordRound.word.length) {
      const formed = nextGuess.map((g) => g.letter).join('');
      const nextAttempts = totalAttempts + 1;
      setTotalAttempts(nextAttempts);

      appendLogItem({
        prompt: `Kelime İpucu: "${currentWordRound.clue}"`,
        studentAnswer: formed,
        correctAnswer: currentWordRound.word,
        isCorrect: formed === currentWordRound.word,
        explanation: currentWordRound.extraHint,
      });

      if (formed === currentWordRound.word) {
        const nextStreak = streak + 1;
        setScore((s) => s + (showExtraHint ? 25 : 40) + nextStreak * 10);
        setStreak(nextStreak);
        setCorrectCount((c) => c + 1);
        playGameSound('correct', muted);
        setFeedback({ isCorrect: true, text: `Harika! "${currentWordRound.word}" kelimesini doğru buldun.` });
      } else {
        setStreak(0);
        playGameSound('wrong', muted);
        if (onRecordMistake) {
          const otherWords = (game.wordRounds || [])
            .map((w) => w.word)
            .filter((w) => w !== currentWordRound.word);
          const distractors = Array.from(new Set([formed, ...otherWords])).filter(
            (w) => w && w !== currentWordRound.word
          );
          while (distractors.length < 3) {
            distractors.push(currentWordRound.word.split('').reverse().join('') + (distractors.length + 1));
          }
          const opts = [currentWordRound.word, ...distractors.slice(0, 3)];
          const targetIdx = (roundIndex + 1) % opts.length;
          if (targetIdx !== 0) {
            [opts[0], opts[targetIdx]] = [opts[targetIdx], opts[0]];
          }
          onRecordMistake({
            itemKey: `${game.id}_wrd_${currentWordRound.id}`,
            grade: resolvedGrade,
            subject: game.subject,
            topicName: game.topicName,
            sourceType: 'game',
            sourceTitle: game.gameTitle,
            prompt: `İpucu: "${currentWordRound.clue}" — Doğru kavram hangisidir?`,
            options: opts,
            correctIndex: targetIdx,
            userWrongAnswer: formed,
            explanation: `Doğru yanıt "${currentWordRound.word}" (${currentWordRound.extraHint}).`,
          });
          setSessionMistakesCount((m) => m + 1);
        }
        setFeedback({
          isCorrect: false,
          text: `Doğru yanıt "${currentWordRound.word}" olacaktı. Bu soru Hata Kutusuna eklendi!`,
        });
      }
    }
  };

  const handleRevealNextLetter = () => {
    if (!currentWordRound || feedback) return;
    const pos = wordGuess.length;
    if (pos >= currentWordRound.word.length) return;
    const neededLetter = currentWordRound.word[pos];
    const matchingTile = scrambledTiles.find(
      (t) => t.letter === neededLetter && !usedTileIndices.has(t.idx)
    );
    if (matchingTile) {
      playGameSound('hint', muted);
      handleTileClick(matchingTile.idx, matchingTile.letter);
    }
  };

  const handleNextWordRound = () => {
    if (!game.wordRounds) return;
    playGameSound('click', muted);
    if (roundIndex + 1 >= game.wordRounds.length) {
      finishGame(score, correctCount, totalAttempts);
      return;
    }
    const nextIdx = roundIndex + 1;
    setRoundIndex(nextIdx);
    setupWordRound(game.wordRounds[nextIdx].word);
  };

  const totalStepsCount =
    game.mechanic === 'memory_match'
      ? game.memoryPairs?.length || 6
      : game.mechanic === 'visual_lab'
      ? game.visualChallenges?.length || 4
      : game.mechanic === 'interactive_builder'
      ? game.builderItems?.length || 6
      : game.mechanic === 'true_false_sprint'
      ? game.sprintStatements?.length || 5
      : game.mechanic === 'word_puzzle'
      ? game.wordRounds?.length || 4
      : game.quizQuestions?.length || 4;

  const accuracyPercent = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 100;
  const earnedStars = accuracyPercent >= 85 ? 3 : accuracyPercent >= 55 ? 2 : 1;

  const progressWidth = Math.max(
    4,
    game.mechanic === 'memory_match'
      ? (matchedPairIds.length / Math.max(1, totalStepsCount)) * 100
      : ((roundIndex + (feedback ? 1 : 0)) / Math.max(1, totalStepsCount)) * 100
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      {/* Top Game HUD Bar */}
      <div className="soft-glass-card rounded-[26px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full soft-glass-sub text-xs font-bold text-[#283B54] dark:text-[#E2EBFA] hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Oyunlara Dön</span>
        </button>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-[#2B2010] border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 font-bold">
            <Trophy className="w-4 h-4" />
            <span>{score} XP</span>
          </div>

          {streak > 1 && (
            <div className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-orange-100 dark:bg-[#2E1E12] border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-300 font-bold">
              <Flame className="w-4 h-4" />
              <span>{streak}x Seri</span>
            </div>
          )}

          {game.mechanic === 'true_false_sprint' && gameState === 'PLAYING' && (
            <div className="flex items-center gap-1 text-rose-500">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-5 h-5 ${idx < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'}`}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="p-2.5 rounded-full soft-glass-sub text-[#5A6D88] dark:text-[#B4C8E6] hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* TITLE MENU STATE */}
      {gameState === 'TITLE_MENU' && (
        <div className="soft-glass-card rounded-[30px] p-6 sm:p-8 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <RobiMascotIcon
              useUserAvatar={false}
              className="w-16 h-18 robi-float"
            />
            <div className="space-y-1.5">
              <span className={`text-xs px-3.5 py-1 rounded-full font-bold border inline-block ${style.bgLight} ${style.textAccent} ${style.borderAccent}`}>
                {gradeLabel || game.grade || '7. Sınıf'} {game.subject} · {game.mechanicLabel}
              </span>
              <h1 className="hyper-title text-2xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white tracking-tight pt-1">
                {game.gameTitle}
              </h1>
              <p className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
                Konu: {game.topicName}
              </p>
            </div>
          </div>

          <div className="max-w-lg mx-auto rounded-3xl soft-glass-sub p-4 sm:p-5 text-xs sm:text-sm text-[#283B54] dark:text-[#E2EBFA] font-medium space-y-2">
            <p>{game.description}</p>
            <p className="text-[#0D84FF] dark:text-sky-400 font-bold">
              Nasıl Oynanır: {game.howToPlay}
            </p>
          </div>

          {savedProgress && savedProgress.stars > 0 && (
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-bold text-[#0D84FF] dark:text-sky-400">
              <span className="flex items-center gap-0.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${
                      n <= savedProgress.stars ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
              </span>
              <span>En Yüksek Puan: {savedProgress.bestScore}</span>
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-sm font-bold tracking-wide cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Oyunu Başlat</span>
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE PLAYING STATE */}
      {gameState === 'PLAYING' && (
        <div className="soft-glass-card rounded-[30px] p-5 sm:p-7 space-y-6">
          {/* Sub-header & Soft Progress Bar */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC]">
              <span>{game.gameTitle}</span>
              <span className="tabular-nums text-[#0D84FF] dark:text-sky-400">
                {game.mechanic === 'memory_match'
                  ? `Eşleşen: ${matchedPairIds.length} / ${totalStepsCount}`
                  : `Adım: ${Math.min(roundIndex + 1, totalStepsCount)} / ${totalStepsCount}`}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] overflow-hidden">
              <div
                className="h-full bg-[#0D84FF] rounded-full transition-all duration-300"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>

          {/* Mascot Hint Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl soft-glass-sub">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMascotChoice(mascotChoice === 'kupi' ? 'kurbi' : 'kupi')}
                className="flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#1D2A42] border border-[#C4D1E6] dark:border-[#2D4060] text-xs font-bold cursor-pointer"
                title="Maskot Değiştir"
              >
                <div className="w-7 h-7 overflow-hidden rounded-full flex items-center justify-center shrink-0">
                  <img
                    src={
                      mascotChoice === 'kupi'
                        ? '/assets/kubi-mascot.png'
                        : '/assets/kurbi-mascot.png'
                    }
                    alt={mascotChoice === 'kupi' ? 'Kupi' : 'Kurbi'}
                    className="w-6 h-6 object-contain"
                  />
                </div>
                <span className="text-[#0D1B2A] dark:text-white">
                  {mascotChoice === 'kupi' ? 'Kupi (Kırmızı)' : 'Kurbi (Yeşil)'}
                </span>
              </button>
              <span className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                · Sorularda takıldığında maskotundan ipucu iste!
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowMascotHintBox((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 dark:bg-[#2B2010] dark:hover:bg-amber-900 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span>{showMascotHintBox ? 'İpucunu Kapat' : 'Maskot İpucu Al'}</span>
            </button>
          </div>

          {showMascotHintBox && (
            <div className="p-4 rounded-3xl bg-amber-50 dark:bg-[#2B2010] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold flex items-start gap-3">
              <div className="w-11 h-11 overflow-hidden rounded-full flex items-center justify-center shrink-0">
                <img
                  src={
                    mascotChoice === 'kupi'
                      ? '/assets/kubi-mascot.png'
                      : '/assets/kurbi-mascot.png'
                  }
                  alt={mascotChoice === 'kupi' ? 'Kupi' : 'Kurbi'}
                  className="w-10 h-10 object-contain"
                />
              </div>
              <div className="space-y-1 flex-1">
                <span className="font-extrabold block text-amber-700 dark:text-amber-400">
                  {mascotChoice === 'kupi' ? 'Kupi' : 'Kurbi'} İpucu Veriyor:
                </span>
                <p>
                  {game.description || 'Bu soruda temel formülleri ve kavram tanımını dikkatlice incele.'}
                </p>
              </div>
            </div>
          )}

          {/* 1. MEMORY MATCH ARENA */}
          {game.mechanic === 'memory_match' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {memoryCards.map((card) => {
                const isMatched = matchedPairIds.includes(card.pairId);
                const isFlipped = flippedUids.includes(card.uid) || isMatched;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleCardFlip(card.uid)}
                    disabled={isMatched || memoryLock}
                    className={`min-h-[104px] p-3 rounded-3xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      isMatched
                        ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                        : isFlipped
                        ? 'bg-sky-100 dark:bg-[#1D2A42] border-sky-400 dark:border-[#2D4060] text-[#0D1B2A] dark:text-white'
                        : 'bg-[#0D84FF] hover:bg-[#006EE6] border-[#006EE6] text-white shadow-none'
                    }`}
                  >
                    {isFlipped ? (
                      <>
                        <span className="text-[10px] uppercase tracking-wider text-[#0D84FF] dark:text-sky-400 font-bold">
                          {card.side === 'L' ? 'Kavram' : 'Açıklama'}
                        </span>
                        <span className="text-xs font-bold leading-snug">{card.text}</span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <Sparkles className="w-5 h-5 text-white" />
                        <span className="text-[11px] text-white font-bold">Kartı Aç</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2. VISUAL LAB ARENA */}
          {game.mechanic === 'visual_lab' && currentVisual && game.visualChallenges && (
            <div className="space-y-5">
              <VisualLabStage challenge={currentVisual} />

              <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white leading-snug">
                {currentVisual.prompt}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentVisual.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === currentVisual.correctIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() =>
                        handleMultipleChoicePick(
                          idx,
                          currentVisual.correctIndex,
                          currentVisual.explanation,
                          game.visualChallenges!.length
                        )
                      }
                      className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        feedback
                          ? isCorrect
                            ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                            : isPicked
                            ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-400 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                            : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                          : 'soft-glass-sub text-[#16263D] dark:text-white hover:border-[#0D84FF] hover:bg-sky-50 dark:hover:bg-[#1D2A42]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <FeedbackBanner
                  isCorrect={feedback.isCorrect}
                  text={feedback.text}
                  isLast={roundIndex + 1 >= game.visualChallenges.length}
                  onNext={() => handleAdvanceRound(game.visualChallenges!.length)}
                />
              )}
            </div>
          )}

          {/* 3. INTERACTIVE BUILDER (CLASSIFY) */}
          {game.mechanic === 'interactive_builder' &&
            currentBuilderItem &&
            game.builderCategories &&
            game.builderItems && (
              <div className="space-y-5">
                <div className="rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-5 text-center space-y-2">
                  <span className="text-[11px] text-[#0D84FF] dark:text-sky-400 font-bold uppercase tracking-wider">
                    Sınıflandırılacak Kart
                  </span>
                  <p className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white">
                    {currentBuilderItem.label}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {game.builderCategories.map((cat) => {
                    const isPicked = selectedOption === cat;
                    const isCorrect = currentBuilderItem.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => handleCategoryPick(cat)}
                        className={`p-4 rounded-2xl border text-center text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                          feedback
                            ? isCorrect
                              ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                              : isPicked
                              ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-400 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                              : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                            : 'soft-glass-sub text-[#16263D] dark:text-white hover:border-[#0D84FF] hover:bg-sky-50 dark:hover:bg-[#1D2A42]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <FeedbackBanner
                    isCorrect={feedback.isCorrect}
                    text={feedback.text}
                    isLast={roundIndex + 1 >= game.builderItems.length}
                    onNext={() => handleAdvanceRound(game.builderItems!.length)}
                  />
                )}
              </div>
            )}

          {/* 4. WORD PUZZLE ARENA */}
          {game.mechanic === 'word_puzzle' && currentWordRound && game.wordRounds && (
            <div className="space-y-5">
              <div className="rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-5 space-y-2">
                <span className="text-[11px] text-[#0D84FF] dark:text-sky-400 font-bold uppercase tracking-wider">
                  Kavram İpucu
                </span>
                <p className="text-sm sm:text-base font-bold text-[#0D1B2A] dark:text-white">
                  {currentWordRound.clue}
                </p>
                {showExtraHint && (
                  <p className="text-xs text-[#0D84FF] dark:text-sky-400 font-bold">
                    Ek İpucu: {currentWordRound.extraHint}
                  </p>
                )}
              </div>

              {/* Target Letter Boxes */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {currentWordRound.word.split('').map((_, idx) => {
                  const placed = wordGuess[idx];
                  return (
                    <div
                      key={idx}
                      className={`w-10 h-11 sm:w-12 sm:h-12 rounded-2xl border flex items-center justify-center text-base sm:text-lg font-bold ${
                        placed
                          ? 'bg-[#0D84FF] text-white border-[#006EE6] shadow-none'
                          : 'soft-glass-sub text-slate-400'
                      }`}
                    >
                      {placed ? placed.letter : ''}
                    </div>
                  );
                })}
              </div>

              {/* Scrambled Letter Tiles */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {scrambledTiles.map((tile) => {
                  const used = usedTileIndices.has(tile.idx);
                  return (
                    <button
                      key={tile.idx}
                      type="button"
                      disabled={used || Boolean(feedback)}
                      onClick={() => handleTileClick(tile.idx, tile.letter)}
                      className={`w-10 h-11 sm:w-11 sm:h-12 rounded-2xl border text-sm sm:text-base font-bold transition-colors ${
                        used
                          ? 'bg-[#DCE7FA] dark:bg-[#0F172A] border-[#A8BBD6] dark:border-[#24324B] text-slate-400 dark:text-[#9FB0CC] cursor-default'
                          : 'soft-glass-sub hover:border-[#0D84FF] hover:bg-sky-100 dark:hover:bg-[#26354E] text-[#0D1B2A] dark:text-white shadow-sm cursor-pointer'
                      }`}
                    >
                      {tile.letter}
                    </button>
                  );
                })}
              </div>

              {/* Hint & Reset Controls */}
              {!feedback && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playGameSound('hint', muted);
                      setShowExtraHint(true);
                    }}
                    className="px-4 py-2 rounded-full bg-amber-100 hover:bg-amber-200 dark:bg-[#2B2010] dark:hover:bg-amber-900 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>İpucu Göster</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRevealNextLetter}
                    className="px-4 py-2 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-[#1D2A42] dark:hover:bg-[#26354E] border border-sky-300 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Harf Aç</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWordGuess([])}
                    className="px-4 py-2 rounded-full soft-glass-sub hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] text-[#445369] dark:text-[#B4C8E6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Temizle</span>
                  </button>
                </div>
              )}

              {feedback && (
                <FeedbackBanner
                  isCorrect={feedback.isCorrect}
                  text={feedback.text}
                  isLast={roundIndex + 1 >= game.wordRounds.length}
                  onNext={handleNextWordRound}
                />
              )}
            </div>
          )}

          {/* 5. TRUE / FALSE SPRINT */}
          {game.mechanic === 'true_false_sprint' && currentSprint && game.sprintStatements && (
            <div className="space-y-5">
              <div className="rounded-3xl soft-glass-sub p-6 text-center">
                <p className="text-base sm:text-xl font-bold text-[#0D1B2A] dark:text-white leading-relaxed">
                  {currentSprint.statement}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleSprintPick(true)}
                  className={`py-4 px-5 rounded-full border text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    feedback && currentSprint.isTrue
                      ? 'bg-emerald-600 border-emerald-500 text-white shadow-none'
                      : feedback && selectedOption === 'true' && !currentSprint.isTrue
                      ? 'bg-rose-600 border-rose-500 text-white shadow-none'
                      : 'bg-emerald-100 hover:bg-emerald-600 hover:text-white dark:bg-[#133227] dark:hover:bg-emerald-600 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>DOĞRU</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleSprintPick(false)}
                  className={`py-4 px-5 rounded-full border text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    feedback && !currentSprint.isTrue
                      ? 'bg-emerald-600 border-emerald-500 text-white shadow-none'
                      : feedback && selectedOption === 'false' && currentSprint.isTrue
                      ? 'bg-rose-600 border-rose-500 text-white shadow-none'
                      : 'bg-rose-100 hover:bg-rose-600 hover:text-white dark:bg-[#3A1624] dark:hover:bg-rose-600 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  <XCircle className="w-5 h-5" />
                  <span>YANLIŞ</span>
                </button>
              </div>

              {feedback && lives > 0 && (
                <FeedbackBanner
                  isCorrect={feedback.isCorrect}
                  text={feedback.text}
                  isLast={roundIndex + 1 >= game.sprintStatements.length}
                  onNext={() => handleAdvanceRound(game.sprintStatements!.length)}
                />
              )}
            </div>
          )}

          {/* 6. BOSS QUIZ ARENA */}
          {game.mechanic === 'boss_quiz' && currentQuiz && game.quizQuestions && (
            <div className="space-y-5">
              <div className="rounded-3xl soft-glass-sub p-5 sm:p-6">
                <h3 className="text-base sm:text-lg font-bold text-[#0D1B2A] dark:text-white leading-snug">
                  {currentQuiz.question}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuiz.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === currentQuiz.correctIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() =>
                        handleMultipleChoicePick(
                          idx,
                          currentQuiz.correctIndex,
                          currentQuiz.explanation,
                          game.quizQuestions!.length
                        )
                      }
                      className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        feedback
                          ? isCorrect
                            ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                            : isPicked
                            ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-400 dark:border-rose-700 text-rose-600 dark:text-rose-300'
                            : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                          : 'soft-glass-sub text-[#16263D] dark:text-white hover:border-[#0D84FF] hover:bg-sky-50 dark:hover:bg-[#1D2A42]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <FeedbackBanner
                  isCorrect={feedback.isCorrect}
                  text={feedback.text}
                  isLast={roundIndex + 1 >= game.quizQuestions.length}
                  onNext={() => handleAdvanceRound(game.quizQuestions!.length)}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* GAME OVER / VICTORY MODAL */}
      {gameState === 'GAME_OVER' && (
        <div className="soft-glass-card rounded-[30px] p-7 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <RobiMascotIcon
              useUserAvatar={false}
              className="w-16 h-18 robi-float"
            />
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-9 h-9 ${
                    n <= earnedStars ? 'fill-amber-400 text-amber-500' : 'text-slate-300 dark:text-slate-700'
                  }`}
                />
              ))}
            </div>
            <h2 className="hyper-title text-2xl sm:text-3xl font-bold text-[#0D1B2A] dark:text-white">
              {earnedStars === 3
                ? 'Harika! Konuyu Tamamladın!'
                : earnedStars === 2
                ? 'Tebrikler! Çok İyi İlerledin'
                : 'Güzel Başlangıç! Tekrar Deneyebilirsin'}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              {game.subject} · {game.topicName}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-3xl bg-amber-100 dark:bg-[#2B2010] p-3.5 border border-amber-200 dark:border-amber-700">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 uppercase block">Toplam Puan</span>
              <span className="hyper-num text-lg font-bold text-[#0D1B2A] dark:text-white tabular-nums">{score} XP</span>
            </div>
            <div className="rounded-3xl bg-emerald-100 dark:bg-[#133227] p-3.5 border border-emerald-200 dark:border-emerald-700">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase block">Doğru</span>
              <span className="hyper-num text-lg font-bold text-[#0D1B2A] dark:text-white tabular-nums">
                {correctCount}/{totalAttempts || correctCount}
              </span>
            </div>
            <div className="rounded-3xl bg-sky-100 dark:bg-[#1D2A42] p-3.5 border border-sky-200 dark:border-[#2D4060]">
              <span className="text-[11px] font-bold text-[#0D84FF] dark:text-sky-400 uppercase block">Başarı</span>
              <span className="hyper-num text-lg font-bold text-[#0D1B2A] dark:text-white tabular-nums">%{accuracyPercent}</span>
            </div>
          </div>

          <div className="rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] px-4 py-2 text-xs font-bold text-[#0D84FF] dark:text-sky-400 inline-flex items-center gap-2 mx-auto">
            <FileText className="w-4 h-4 shrink-0" />
            <span>Oyun performans raporun PDF olarak otomatik indirildi!</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {lastReport && (
              <button
                type="button"
                disabled={exportingPdf}
                onClick={async () => {
                  setExportingPdf(true);
                  try {
                    await exportGameReportToPDF(lastReport);
                  } finally {
                    setExportingPdf(false);
                  }
                }}
                className="px-5 py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] disabled:bg-slate-400 dark:disabled:bg-slate-700 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>{exportingPdf ? 'Hazırlanıyor...' : 'Oyun Raporunu İndir (PDF)'}</span>
              </button>
            )}

            {sessionMistakesCount > 0 && onOpenMistakeBox && (
              <button
                type="button"
                onClick={onOpenMistakeBox}
                className="px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Hata Kutusunda Tekrar Et ({sessionMistakesCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="px-5 py-3 rounded-full soft-glass-sub hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tekrar Oyna</span>
            </button>

            {hasNextGame && onNextGame && (
              <button
                type="button"
                onClick={onNextGame}
                className="px-6 py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] shadow-none text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>Sonraki Konu Oyunu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onBackToHub}
              className="px-5 py-3 rounded-full soft-glass-sub hover:bg-[#DCE7FA] dark:hover:bg-[#26354E] text-[#445369] dark:text-[#B4C8E6] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              Oyun Listesine Dön
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function FeedbackBanner({
  isCorrect,
  text,
  isLast,
  onNext,
}: {
  isCorrect: boolean;
  text: string;
  isLast: boolean;
  onNext: () => void;
}) {
  return (
    <div
      className={`rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isCorrect
          ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
          : 'bg-rose-100 dark:bg-[#3A1624] border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300'
      }`}
    >
      <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold">
        {isCorrect ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        )}
        <span>{text}</span>
      </div>

      <button
        type="button"
        onClick={onNext}
        className={`px-5 py-2.5 rounded-full shadow-none text-white text-xs font-bold tracking-wide inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-end sm:self-auto transition-colors ${
          isCorrect
            ? 'bg-emerald-600 hover:bg-emerald-700'
            : 'bg-rose-600 hover:bg-rose-700'
        }`}
      >
        <span>{isLast ? 'Sonucu Gör' : 'Devam Et'}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
