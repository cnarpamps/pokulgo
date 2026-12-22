import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Swords,
  Users,
  Copy,
  Check,
  Play,
  Trophy,
  FileText,
  RefreshCw,
  Wifi,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { MaarifSubjectName } from '../data/grade7GamesData';
import { MaarifGradeKey } from '../data/maarifGamesRegistry';
import { getQuestionsPoolForGrade, MaarifTestQuestion } from '../data/maarifTestsRegistry';
import { playGameSound } from '../utils/gameAudio';
import { exportDuelReportToPDF } from '../utils/pdfExport';

interface DuelArenaPanelProps {
  gradeLabel: MaarifGradeKey;
  studentName?: string;
  onStreakTouch?: () => void;
}

interface WsDuelPlayer {
  playerId: string;
  name: string;
  grade: string;
  score: number;
  correctCount: number;
  answeredCurrent: boolean;
}

interface WsDuelRoomState {
  code: string;
  grade: string;
  subject: string;
  topicName: string;
  hostName: string;
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  currentRound: number;
  totalQuestions: number;
  players: WsDuelPlayer[];
  currentQuestion: {
    index: number;
    total: number;
    subject: string;
    topicName: string;
    prompt: string;
    options: string[];
  } | null;
}

interface OpenRoomSummary {
  code: string;
  grade: string;
  subject: string;
  topicName: string;
  hostName: string;
  questionCount: number;
  playerCount: number;
}

export const DuelArenaPanel: React.FC<DuelArenaPanelProps> = ({
  gradeLabel,
  studentName,
  onStreakTouch,
}) => {
  const [duelMode, setDuelMode] = useState<'online' | 'local'>('local');
  const [selectedSubject, setSelectedSubject] = useState<'Karma' | MaarifSubjectName>('Karma');
  const [questionCount, setQuestionCount] = useState<5 | 10>(5);

  const gradePool = useMemo(() => getQuestionsPoolForGrade(gradeLabel), [gradeLabel]);
  const availableSubjects = useMemo(() => {
    const list: MaarifSubjectName[] = [];
    gradePool.forEach((q) => {
      if (!list.includes(q.subject)) list.push(q.subject);
    });
    return list;
  }, [gradePool]);

  const buildQuestionsSlice = (count: number) => {
    let pool =
      selectedSubject === 'Karma'
        ? gradePool
        : getQuestionsPoolForGrade(gradeLabel, selectedSubject);
    if (pool.length < count) {
      pool = gradePool;
    }
    return [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(count, pool.length));
  };

  // --- LIVE WEBSOCKET MULTIPLAYER STATE ---
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>(studentName || 'Öğrenci 1');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [roomState, setRoomState] = useState<WsDuelRoomState | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [pickedWsOption, setPickedWsOption] = useState<number | null>(null);
  const [roundReveal, setRoundReveal] = useState<{
    correctIndex: number;
    explanation: string;
  } | null>(null);
  const [finishedSummary, setFinishedSummary] = useState<
    Array<{ prompt: string; correctAnswer: string }>
  >([]);
  const [exportingPdf, setExportingPdf] = useState(false);

  const fetchOpenRooms = async () => {
    setOpenRooms([]);
  };

  useEffect(() => {
    setWsConnected(false);
    if (duelMode === 'online') {
      setWsError(
        'Çevrimiçi canlı düello sunucusu statik sürümde kapalıdır. Aynı Ekranda 2 Kişilik Düelloyu hemen oynayabilirsin.'
      );
    } else {
      setWsError(null);
    }
  }, [duelMode, gradeLabel]);

  const sendWs = (payload: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      setWsError('WebSocket bağlantısı henüz hazır değil, sayfayı yenile veya 2 Kişilik yerel modu seç.');
    }
  };

  const handleCreateWsRoom = () => {
    const questions = buildQuestionsSlice(questionCount).map((q) => ({
      id: q.id,
      subject: q.subject,
      topicName: q.topicName,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    }));
    setFinishedSummary([]);
    sendWs({
      type: 'duel:create',
      playerName: playerName.trim() || 'Öğrenci 1',
      grade: gradeLabel,
      subject: selectedSubject,
      topicName: selectedSubject === 'Karma' ? 'Maarif Karma Düello' : `${selectedSubject} Konuları`,
      questions,
    });
  };

  const handleJoinWsRoom = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setFinishedSummary([]);
    sendWs({
      type: 'duel:join',
      code: clean,
      playerName: playerName.trim() || 'Öğrenci 2',
      grade: gradeLabel,
    });
  };

  const handlePickWsOption = (idx: number) => {
    if (pickedWsOption !== null || !roomState || roomState.status !== 'PLAYING') return;
    setPickedWsOption(idx);
    playGameSound('click', false);
    sendWs({ type: 'duel:answer', optionIndex: idx });
  };

  // --- LOCAL 2-PLAYER PASS-AND-PLAY STATE ---
  const [p1Name, setP1Name] = useState(studentName || '1. Öğrenci');
  const [p2Name, setP2Name] = useState('2. Öğrenci');
  const [localQuestions, setLocalQuestions] = useState<MaarifTestQuestion[]>([]);
  const [localPhase, setLocalPhase] = useState<'SETUP' | 'PLAYING' | 'FINISHED'>('SETUP');
  const [localIdx, setLocalIdx] = useState(0);
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localScores, setLocalScores] = useState({ p1: 0, p2: 0, p1Correct: 0, p2Correct: 0 });
  const [localPicked, setLocalPicked] = useState<number | null>(null);

  const startLocalDuel = () => {
    const qs = buildQuestionsSlice(questionCount * 2 > gradePool.length ? gradePool.length : questionCount);
    setLocalQuestions(qs);
    setLocalIdx(0);
    setLocalTurn(1);
    setLocalScores({ p1: 0, p2: 0, p1Correct: 0, p2Correct: 0 });
    setLocalPicked(null);
    setLocalPhase('PLAYING');
    playGameSound('click', false);
  };

  const handleLocalPick = (idx: number) => {
    if (localPicked !== null || !localQuestions[localIdx]) return;
    setLocalPicked(idx);
    const q = localQuestions[localIdx];
    const ok = idx === q.correctIndex;
    playGameSound(ok ? 'correct' : 'wrong', false);
    if (ok) {
      setLocalScores((prev) => ({
        ...prev,
        p1: localTurn === 1 ? prev.p1 + 100 : prev.p1,
        p2: localTurn === 2 ? prev.p2 + 100 : prev.p2,
        p1Correct: localTurn === 1 ? prev.p1Correct + 1 : prev.p1Correct,
        p2Correct: localTurn === 2 ? prev.p2Correct + 1 : prev.p2Correct,
      }));
    }
  };

  const handleLocalNext = () => {
    if (localIdx + 1 >= localQuestions.length) {
      setLocalPhase('FINISHED');
      playGameSound('win', false);
      onStreakTouch?.();
      return;
    }
    setLocalIdx((i) => i + 1);
    setLocalTurn((t) => (t === 1 ? 2 : 1));
    setLocalPicked(null);
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="rounded-[28px] soft-glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <Swords className="w-4 h-4" />
            <span>{gradeLabel} · Arkadaşla Bilgi Düellosu</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Anlık 5–10 Soruluk Maarif Düellosu
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            İster oda koduyla arkadaşını canlı davet et, ister aynı ekranda 2 kişilik yarış! Düello sonunda PDF rapor al.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 rounded-full soft-glass-sub shrink-0">
          <button
            type="button"
            onClick={() => setDuelMode('online')}
            className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              duelMode === 'online'
                ? 'bg-[#0D84FF] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Canlı Oda Kodu</span>
          </button>
          <button
            type="button"
            onClick={() => setDuelMode('local')}
            className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              duelMode === 'local'
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Aynı Ekranda 2 Kişi</span>
          </button>
        </div>
      </div>

      {/* Shared Subject & Count Selector when in lobby/setup */}
      {((duelMode === 'online' && !roomState) || (duelMode === 'local' && localPhase === 'SETUP')) && (
        <div className="rounded-[28px] soft-glass-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">
                Maarif Ders / Konu Seçimi
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value as any)}
                className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
              >
                <option value="Karma">Tüm Dersler (Karma Maarif)</option>
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1.5">
                Soru Sayısı
              </label>
              <div className="grid grid-cols-2 gap-2">
                {([5, 10] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`py-2.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                      questionCount === cnt
                        ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-sm'
                        : 'soft-glass-sub text-slate-600 dark:text-slate-300 hover:border-sky-300'
                    }`}
                  >
                    {cnt} Soruluk Düello
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ONLINE WEBSOCKET DUEL ==================== */}
      {duelMode === 'online' && (
        <div className="space-y-5">
          {wsError && (
            <div className="rounded-3xl bg-rose-100 dark:bg-[#3A1624] border border-rose-300 dark:border-rose-700 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
              {wsError}
            </div>
          )}

          {!roomState && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Create Room Card */}
              <div className="rounded-[28px] soft-glass-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Yeni Düello Odası Kur
                  </h3>
                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                      wsConnected
                        ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                        : 'bg-amber-100 dark:bg-[#2B2010] border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {wsConnected ? 'Sunucuya Bağlı' : 'Bağlanıyor...'}
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Yarışmacı Adın
                  </label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCreateWsRoom}
                  className="w-full py-3 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
                >
                  <Swords className="w-4 h-4" />
                  <span>Oda Oluştur ve Kod Al ({questionCount} Soru)</span>
                </button>
              </div>

              {/* Join Room by Code + Open Lobby */}
              <div className="rounded-[28px] soft-glass-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Oda Koduyla Katıl
                  </h3>
                  <button
                    type="button"
                    onClick={fetchOpenRooms}
                    className="text-xs font-bold text-[#0D84FF] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Yenile</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="6 Haneli Kod (ör. A7K9M2)"
                    maxLength={8}
                    className="flex-1 rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinWsRoom(joinCodeInput)}
                    className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0 shadow-sm transition-colors"
                  >
                    Katıl
                  </button>
                </div>

                {openRooms.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#26354E]">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                      {gradeLabel} Açık Odalar:
                    </span>
                    {openRooms.map((r) => (
                      <div
                        key={r.code}
                        className="rounded-2xl soft-glass-sub px-3.5 py-2.5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {r.hostName}
                          </span>{' '}
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            · {r.subject} ({r.questionCount} Soru)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJoinWsRoom(r.code)}
                          className="px-3.5 py-1.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white font-bold cursor-pointer shadow-sm transition-colors"
                        >
                          {r.code} Katıl
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Waiting Room */}
          {roomState && roomState.status === 'WAITING' && (
            <div className="rounded-[30px] soft-glass-card p-7 text-center space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D84FF] dark:text-sky-400">
                Oda Hazır · Arkadaşının Katılmasını Bekliyor
              </span>

              <div className="inline-flex items-center gap-3 px-6 py-3 rounded-3xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] shadow-sm">
                <span className="text-2xl sm:text-3xl font-bold tracking-widest text-[#0D84FF] dark:text-sky-400 tabular-nums">
                  {roomState.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(roomState.code);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="p-2 rounded-full soft-glass-sub text-[#0D84FF] dark:text-sky-400 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                {[0, 1].map((slot) => {
                  const p = roomState.players[slot];
                  return (
                    <div
                      key={slot}
                      className={`rounded-3xl p-4 border text-xs font-bold ${
                        p
                          ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                          : 'soft-glass-sub border-dashed text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {p ? `${p.name} (Hazır)` : '2. Oyuncu Bekleniyor...'}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={roomState.players.length < 2}
                  onClick={() => sendWs({ type: 'duel:start' })}
                  className="px-6 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {roomState.players.length < 2
                      ? 'Arkadaşın Katılınca Başlat'
                      : 'Düelloyu Başlat!'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoomState(null)}
                  className="px-5 py-2.5 rounded-full soft-glass-sub text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26354E] text-xs font-bold cursor-pointer transition-colors"
                >
                  Odadan Çık
                </button>
              </div>
            </div>
          )}

          {/* Active WS Round */}
          {roomState && roomState.status === 'PLAYING' && roomState.currentQuestion && (
            <div className="rounded-[30px] soft-glass-card p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {roomState.players.map((p) => (
                  <div
                    key={p.playerId}
                    className={`rounded-3xl p-3.5 border flex items-center justify-between text-xs ${
                      p.playerId === myPlayerId
                        ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                        : 'soft-glass-sub'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {p.name} {p.playerId === myPlayerId ? '(Sen)' : ''}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {p.answeredCurrent ? 'Yanıtladı' : 'Düşünüyor...'}
                      </span>
                    </div>
                    <span className="text-base font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">
                      {p.score} Puan
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>
                  {roomState.currentQuestion.subject} · {roomState.currentQuestion.topicName}
                </span>
                <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  Soru {roomState.currentQuestion.index + 1} / {roomState.currentQuestion.total}
                </span>
              </div>

              <h3 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                {roomState.currentQuestion.prompt}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roomState.currentQuestion.options.map((opt, idx) => {
                  const isPicked = pickedWsOption === idx;
                  const isCorrectReveal = roundReveal && roundReveal.correctIndex === idx;
                  const isWrongReveal = roundReveal && isPicked && roundReveal.correctIndex !== idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={pickedWsOption !== null}
                      onClick={() => handlePickWsOption(idx)}
                      className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        isCorrectReveal
                          ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-500 text-emerald-700 dark:text-emerald-400'
                          : isWrongReveal
                          ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-500 text-rose-600 dark:text-rose-400'
                          : isPicked
                          ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-400'
                          : 'soft-glass-sub text-slate-800 dark:text-slate-100 hover:border-[#0D84FF]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {roundReveal && (
                <div className="rounded-2xl bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] p-3.5 text-xs font-bold text-[#0D84FF] dark:text-sky-300">
                  {roundReveal.explanation}
                </div>
              )}
            </div>
          )}

          {/* Finished WS Screen + PDF */}
          {roomState && roomState.status === 'FINISHED' && (
            <div className="rounded-[30px] soft-glass-card p-7 text-center space-y-5">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                Bilgi Düellosu Tamamlandı!
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                {[...roomState.players]
                  .sort((a, b) => b.score - a.score)
                  .map((p, i) => (
                    <div
                      key={p.playerId}
                      className={`rounded-3xl p-4 border ${
                        i === 0
                          ? 'bg-amber-100 dark:bg-[#2B2010] border-amber-300 dark:border-amber-700'
                          : 'soft-glass-sub'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {i === 0 ? '1. Kazanan' : `${i + 1}. Sıra`} · {p.name}
                      </span>
                      <span className="text-2xl font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums block mt-1">
                        {p.score} Puan
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {p.correctCount}/{roomState.totalQuestions} Doğru
                      </span>
                    </div>
                  ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={async () => {
                    setExportingPdf(true);
                    try {
                      await exportDuelReportToPDF({
                        grade: roomState.grade,
                        subject: roomState.subject,
                        topicName: roomState.topicName,
                        modeLabel: `Canlı Oda (${roomState.code})`,
                        players: roomState.players,
                        totalQuestions: roomState.totalQuestions,
                        questionsSummary: finishedSummary,
                      });
                    } finally {
                      setExportingPdf(false);
                    }
                  }}
                  className="px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>{exportingPdf ? 'Hazırlanıyor...' : 'Düello Raporu İndir (PDF)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoomState(null)}
                  className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md transition-colors"
                >
                  Yeni Düello
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== LOCAL 2-PLAYER PASS-AND-PLAY ==================== */}
      {duelMode === 'local' && (
        <div className="space-y-5">
          {localPhase === 'SETUP' && (
            <div className="rounded-[28px] soft-glass-card p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Aynı Ekranda 2 Kişilik Yarışma
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    1. Oyuncu Adı
                  </label>
                  <input
                    type="text"
                    value={p1Name}
                    onChange={(e) => setP1Name(e.target.value)}
                    className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0D84FF]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    2. Oyuncu Adı
                  </label>
                  <input
                    type="text"
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value)}
                    className="w-full rounded-full soft-glass-sub px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={startLocalDuel}
                className="px-6 py-3 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
              >
                <Swords className="w-4 h-4" />
                <span>2 Kişilik Düelloyu Başlat</span>
              </button>
            </div>
          )}

          {localPhase === 'PLAYING' && localQuestions[localIdx] && (
            <div className="rounded-[30px] soft-glass-card p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div
                  className={`rounded-3xl p-3.5 border flex items-center justify-between text-xs ${
                    localTurn === 1
                      ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                      : 'soft-glass-sub'
                  }`}
                >
                  <span className="font-bold text-slate-900 dark:text-white">
                    {p1Name} {localTurn === 1 ? '(Sıra Sende)' : ''}
                  </span>
                  <span className="font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">{localScores.p1} Puan</span>
                </div>
                <div
                  className={`rounded-3xl p-3.5 border flex items-center justify-between text-xs ${
                    localTurn === 2
                      ? 'bg-orange-100 dark:bg-[#2E1E12] border-orange-500'
                      : 'soft-glass-sub'
                  }`}
                >
                  <span className="font-bold text-slate-900 dark:text-white">
                    {p2Name} {localTurn === 2 ? '(Sıra Sende)' : ''}
                  </span>
                  <span className="font-bold text-orange-600 dark:text-orange-400 tabular-nums">{localScores.p2} Puan</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>
                  {localQuestions[localIdx].subject} · {localQuestions[localIdx].topicName}
                </span>
                <span className="tabular-nums">
                  Soru {localIdx + 1} / {localQuestions.length}
                </span>
              </div>

              <h3 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                {localQuestions[localIdx].prompt}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {localQuestions[localIdx].options.map((opt, idx) => {
                  const answered = localPicked !== null;
                  const isCorrect = idx === localQuestions[localIdx].correctIndex;
                  const isPicked = idx === localPicked;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleLocalPick(idx)}
                      className={`p-4 rounded-2xl border text-left text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                        answered
                          ? isCorrect
                            ? 'bg-emerald-100 dark:bg-[#133227] border-emerald-500 text-emerald-700 dark:text-emerald-400'
                            : isPicked
                            ? 'bg-rose-100 dark:bg-[#3A1624] border-rose-500 text-rose-600 dark:text-rose-400'
                            : 'soft-glass-sub text-slate-400 dark:text-slate-500'
                          : 'soft-glass-sub text-slate-800 dark:text-slate-100 hover:border-[#0D84FF]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {localPicked !== null && (
                <div className="rounded-3xl soft-glass-sub p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    {localPicked === localQuestions[localIdx].correctIndex ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span>{localQuestions[localIdx].explanation}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLocalNext}
                    className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm transition-colors"
                  >
                    <span>{localIdx + 1 >= localQuestions.length ? 'Sonucu Gör' : 'DEVAM ET'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {localPhase === 'FINISHED' && (
            <div className="rounded-[30px] soft-glass-card p-7 text-center space-y-5">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                {localScores.p1 === localScores.p2
                  ? 'Berabere! İki Şampiyon!'
                  : localScores.p1 > localScores.p2
                  ? `${p1Name} Kazandı!`
                  : `${p2Name} Kazandı!`}
              </h3>

              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                <div className="rounded-3xl bg-sky-100 dark:bg-[#1D2A42] p-4 border border-sky-200 dark:border-[#2D4060]">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">{p1Name}</span>
                  <span className="text-2xl font-bold text-[#0D84FF] dark:text-sky-400 tabular-nums">{localScores.p1}</span>
                  <span className="text-[11px] font-medium block text-slate-500 dark:text-slate-400">{localScores.p1Correct} Doğru</span>
                </div>
                <div className="rounded-3xl bg-orange-100 dark:bg-[#2E1E12] p-4 border border-orange-200 dark:border-orange-700">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">{p2Name}</span>
                  <span className="text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">{localScores.p2}</span>
                  <span className="text-[11px] font-medium block text-slate-500 dark:text-slate-400">{localScores.p2Correct} Doğru</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={async () => {
                    setExportingPdf(true);
                    try {
                      await exportDuelReportToPDF({
                        grade: gradeLabel,
                        subject: selectedSubject,
                        topicName: 'Aynı Ekranda 2 Kişilik Maarif Düellosu',
                        modeLabel: 'Yerel 2 Kişilik',
                        players: [
                          { name: p1Name, score: localScores.p1, correctCount: localScores.p1Correct },
                          { name: p2Name, score: localScores.p2, correctCount: localScores.p2Correct },
                        ],
                        totalQuestions: localQuestions.length,
                        questionsSummary: localQuestions.map((q) => ({
                          prompt: q.prompt,
                          correctAnswer: q.options[q.correctIndex] || '-',
                        })),
                      });
                    } finally {
                      setExportingPdf(false);
                    }
                  }}
                  className="px-6 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>{exportingPdf ? 'Hazırlanıyor...' : 'Düello Raporu İndir (PDF)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLocalPhase('SETUP')}
                  className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tekrar Yarış</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
