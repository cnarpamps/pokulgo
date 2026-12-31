import React, { useEffect, useRef, useState } from 'react';
import {
  Users,
  Play,
  Pause,
  RotateCcw,
  Send,
  Plus,
  DoorOpen,
  BookOpen,
  Clock,
  Coffee,
  CheckCircle2,
  RefreshCw,
  Wifi,
  WifiOff,
  ArrowRightLeft,
} from 'lucide-react';
import { User } from '../types';

interface SharedPomodoroRoomProps {
  user?: User | null;
  onUserUpdated?: (user: User) => void;
}

interface RoomParticipant {
  clientId: string;
  name: string;
  grade: string;
  studyTopic: string;
}

interface RoomChatMessage {
  id: string;
  senderName: string;
  text: string;
  sentAt: string;
}

interface RoomState {
  code: string;
  title: string;
  phase: 'work' | 'break';
  workMinutes: number;
  breakMinutes: number;
  timeLeft: number;
  isRunning: boolean;
  participants: RoomParticipant[];
  messages: RoomChatMessage[];
}

interface OpenRoomSummary {
  code: string;
  title: string;
  phase: 'work' | 'break';
  workMinutes: number;
  breakMinutes: number;
  timeLeft: number;
  isRunning: boolean;
  participantCount: number;
}

function playRoomChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // ignore audio autoplay restriction
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

export const SharedPomodoroRoom: React.FC<SharedPomodoroRoomProps> = ({ user, onUserUpdated }) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [myClientId, setMyClientId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState<string>(() => user?.name || 'Öğrenci');
  const [studyTopic, setStudyTopic] = useState<string>('Genel Ders Odaklanması');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newRoomTitle, setNewRoomTitle] = useState<string>('');
  const [newRoomWorkMin, setNewRoomWorkMin] = useState<number>(25);
  const [newRoomBreakMin, setNewRoomBreakMin] = useState<number>(5);
  const [chatInput, setChatInput] = useState<string>('');
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const userRef = useRef(user);
  userRef.current = user;
  const onUserUpdatedRef = useRef(onUserUpdated);
  onUserUpdatedRef.current = onUserUpdated;

  useEffect(() => {
    if (user?.name) {
      setDisplayName(user.name);
    }
  }, [user?.name]);

  const fetchOpenRooms = async () => {
    setOpenRooms([]);
  };

  useEffect(() => {
    setConnected(false);
    setErrorMsg(
      'Canlı ortak oda sunucusu statik Netlify sürümünde kapalıdır. Kişisel Sayaç sekmesini ve odak müziklerini kesintisiz kullanabilirsin.'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [room?.messages?.length]);

  const sendWs = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const handleJoinRoom = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    sendWs({
      type: 'pomo:join',
      roomCode: clean,
      name: displayName.trim() || user?.name || 'Öğrenci',
      grade: user?.grade || 'Öğrenci',
      studyTopic: studyTopic.trim() || 'Genel Ders Odaklanması',
    });
    setJoinCodeInput('');
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    sendWs({
      type: 'pomo:create',
      title: newRoomTitle.trim() || `${displayName.trim() || 'Öğrenci'} Çalışma Odası`,
      workMinutes: newRoomWorkMin,
      breakMinutes: newRoomBreakMin,
      name: displayName.trim() || user?.name || 'Öğrenci',
      grade: user?.grade || 'Öğrenci',
      studyTopic: studyTopic.trim() || 'Genel Ders Odaklanması',
    });
    setNewRoomTitle('');
    setShowCreateForm(false);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    sendWs({ type: 'pomo:chat', text: clean });
    setChatInput('');
  };

  const totalSec = room ? Math.max(1, (room.phase === 'work' ? room.workMinutes : room.breakMinutes) * 60) : 1500;
  const currentLeft = room ? room.timeLeft : 1500;
  const progressPct = Math.min(100, Math.max(4, Math.round(((totalSec - currentLeft) / totalSec) * 100)));

  return (
    <div className="space-y-5">
      {/* Top Room Directory & Controls */}
      <div className="soft-glass-card rounded-[28px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#0D84FF] text-white flex items-center justify-center shrink-0 shadow-none">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-[#0D1B2A] dark:text-white">
                  Ortak Pomodoro Odası
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    connected
                      ? 'bg-emerald-50 dark:bg-[#133227] text-emerald-700 dark:text-emerald-400'
                      : 'bg-rose-50 dark:bg-[#3A1624] text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {connected ? 'Canlı Senkron' : 'Bağlanıyor'}
                </span>
              </div>
              <p className="text-xs font-medium text-[#445369] dark:text-[#B4C8E6]">
                Arkadaşlarınla aynı saniyede çalış, oda kur veya mevcut çalışma odalarına katıl.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchOpenRooms}
              className="p-2.5 rounded-full soft-glass-sub text-[#283B54] dark:text-[#E2EBFA] hover:border-[#0D84FF] hover:text-[#0D84FF] cursor-pointer transition-colors"
              title="Odaları Yenile"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="px-4 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-none"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Oda Kur</span>
            </button>
          </div>
        </div>

        {/* Join by Code + Room List */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
            {openRooms.map((item) => {
              const active = room?.code === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleJoinRoom(item.code)}
                  className={`px-4 py-2 rounded-3xl border text-left shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF] text-[#0D84FF] dark:text-sky-400'
                      : 'soft-glass-sub text-[#0D1B2A] dark:text-white hover:border-[#0D84FF]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span>{item.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#151F32] text-[10px] tabular-nums border border-[#C4D1E6] dark:border-[#26354E]">
                      {item.participantCount} Kişi
                    </span>
                  </div>
                  <div className="text-[10px] font-medium text-[#445369] dark:text-[#9FB0CC] tabular-nums mt-0.5">
                    Kod: {item.code} · {item.workMinutes}+{item.breakMinutes} dk
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Oda Kodu..."
              maxLength={10}
              className="w-32 px-4 py-2 rounded-full soft-glass-sub text-xs font-bold uppercase text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
            />
            <button
              type="button"
              onClick={() => handleJoinRoom(joinCodeInput)}
              className="px-4 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-none transition-colors"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Katıl</span>
            </button>
          </div>
        </div>

        {/* Create New Room Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateRoom}
            className="p-4 rounded-3xl soft-glass-sub grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-[#445369] dark:text-[#B4C8E6] mb-1">
                Oda Adı
              </label>
              <input
                type="text"
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                placeholder="Örn: 7-A LGS Hazırlık Masası"
                className="w-full px-4 py-2 rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-semibold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#445369] dark:text-[#B4C8E6] mb-1">
                Çalışma / Mola (dk)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={newRoomWorkMin}
                  onChange={(e) => setNewRoomWorkMin(Number(e.target.value) || 25)}
                  className="w-full px-2.5 py-2 rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-bold text-center text-[#0D1B2A] dark:text-white"
                />
                <span className="text-xs font-bold text-[#5A6D88]">/</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={newRoomBreakMin}
                  onChange={(e) => setNewRoomBreakMin(Number(e.target.value) || 5)}
                  className="w-full px-2.5 py-2 rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-xs font-bold text-center text-[#0D1B2A] dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="py-2.5 px-4 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer shadow-none transition-colors"
            >
              Odayı Oluştur
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-[#3A1624] border border-rose-200 dark:border-rose-700 text-xs font-bold text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}

        {phaseBanner && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-[#133227] border border-emerald-200 dark:border-emerald-700 text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{phaseBanner}</span>
          </div>
        )}
      </div>

      {/* Main Shared Clock + Participants & Chat Grid */}
      {room && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Synchronized Room Timer */}
          <div className="lg:col-span-7 soft-glass-card rounded-[30px] p-6 space-y-5 text-center">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-3.5 py-1 rounded-full soft-glass-sub text-xs font-bold text-[#0D1B2A] dark:text-white">
                  {room.title}
                </span>
                <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] text-[#0D84FF] dark:text-sky-400 text-[11px] font-bold tabular-nums">
                  Kod: {room.code}
                </span>
              </div>

              <span
                className={`px-3.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-sm ${
                  room.phase === 'work'
                    ? 'bg-[#0D84FF] text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {room.phase === 'work' ? <Clock className="w-3.5 h-3.5" /> : <Coffee className="w-3.5 h-3.5" />}
                <span>
                  {room.phase === 'work'
                    ? `Ortak Odaklanma (${room.workMinutes} dk)`
                    : `Ortak Mola (${room.breakMinutes} dk)`}
                </span>
              </span>
            </div>

            <div className="py-4 space-y-3">
              <div className="text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums text-[#0D1B2A] dark:text-white hyper-num">
                {formatClock(room.timeLeft)}
              </div>
              <div className="w-full max-w-md mx-auto h-3 rounded-full bg-[#DCE7FA] dark:bg-[#1D2A42] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    room.phase === 'work' ? 'bg-[#0D84FF]' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs text-[#445369] dark:text-[#B4C8E6] font-medium">
                {room.isRunning
                  ? 'Tüm oda aynı anda çalışıyor — odadaki herkes aynı sayacı görüyor.'
                  : 'Sayaç duraklatıldı. Odadaki herhangi bir öğrenci sayacı başlatabilir.'}
              </p>
            </div>

            {/* Shared Timer Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => sendWs({ type: room.isRunning ? 'pomo:pause' : 'pomo:start' })}
                className={`px-7 py-3 rounded-full font-bold text-sm text-white inline-flex items-center gap-2 cursor-pointer shadow-none transition-colors ${
                  room.isRunning
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-[#0D84FF] hover:bg-[#006EE6]'
                }`}
              >
                {room.isRunning ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Duraklat</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Ortak Sayacı Başlat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => sendWs({ type: 'pomo:reset' })}
                className="px-4 py-3 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-xs font-bold text-[#283B54] dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Sıfırla</span>
              </button>

              <button
                type="button"
                onClick={() => sendWs({ type: 'pomo:switch_phase' })}
                className="px-4 py-3 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-xs font-bold text-[#283B54] dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>{room.phase === 'work' ? 'Molaya Geç' : 'Çalışmaya Geç'}</span>
              </button>
            </div>

            {/* Shared Preset Buttons */}
            <div className="pt-3 border-t border-[#C4D1E6] dark:border-[#26354E] flex flex-wrap items-center justify-center gap-2">
              {[
                { w: 25, b: 5, label: '25+5 dk' },
                { w: 40, b: 10, label: '40+10 dk' },
                { w: 50, b: 10, label: '50+10 dk' },
              ].map((p) => {
                const active = room.workMinutes === p.w && room.breakMinutes === p.b;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      sendWs({ type: 'pomo:set_preset', workMinutes: p.w, breakMinutes: p.b })
                    }
                    className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0D84FF] text-white shadow-none'
                        : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Study Topic Setter */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-left">
              <div className="flex items-center gap-2 flex-1 soft-glass-sub rounded-full px-4 py-2">
                <BookOpen className="w-4 h-4 text-[#0D84FF] dark:text-sky-400 shrink-0" />
                <input
                  type="text"
                  value={studyTopic}
                  onChange={(e) => setStudyTopic(e.target.value)}
                  placeholder="Şu an ne çalışıyorsun? (ör. Matematik Oran Orantı)"
                  className="w-full bg-transparent text-xs font-semibold text-[#0D1B2A] dark:text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => sendWs({ type: 'pomo:update_topic', studyTopic })}
                className="px-5 py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer shrink-0 shadow-none transition-colors"
              >
                Konumu Güncelle
              </button>
            </div>
          </div>

          {/* Right: Participants + Study Room Chat */}
          <div className="lg:col-span-5 space-y-4">
            {/* Participants */}
            <div className="soft-glass-card rounded-[28px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                  Odadaki Öğrenciler ({room.participants.length})
                </h3>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Canlı</span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {room.participants.map((p) => {
                  const isMe = p.clientId === myClientId;
                  return (
                    <div
                      key={p.clientId}
                      className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 ${
                        isMe
                          ? 'bg-sky-100 dark:bg-[#1D2A42] border-[#0D84FF]'
                          : 'soft-glass-sub'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0D1B2A] dark:text-white truncate">
                            {p.name} {isMe && '(Sen)'}
                          </div>
                          <div className="text-[11px] font-medium text-[#445369] dark:text-[#9FB0CC] truncate">
                            {p.studyTopic || 'Odaklanıyor'}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] text-[10px] font-bold text-[#283B54] dark:text-[#B4C8E6] shrink-0">
                        {p.grade}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Study Room Chat */}
            <div className="soft-glass-card rounded-[28px] p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                Oda Sohbeti
              </h3>

              <div
                ref={chatScrollRef}
                className="h-44 overflow-y-auto space-y-2 p-3 rounded-3xl soft-glass-sub"
              >
                {room.messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-xs font-medium text-[#445369] dark:text-[#B4C8E6] px-4">
                    Henüz mesaj yok. Arkadaşlarına selam verip odaklanma hedefini paylaşabilirsin!
                  </div>
                ) : (
                  room.messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-white dark:bg-[#151F32] border border-[#C4D1E6] dark:border-[#26354E] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-bold text-[#0D84FF] dark:text-sky-400">
                          {m.senderName}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                          {new Date(m.sentAt).toLocaleTimeString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="font-medium text-[#16263D] dark:text-[#E2EBFA] leading-snug">{m.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Kısa bir mesaj yaz..."
                  maxLength={240}
                  className="flex-1 px-4 py-2.5 rounded-full soft-glass-sub text-xs font-semibold text-[#0D1B2A] dark:text-white focus:outline-none focus:border-[#0D84FF]"
                />
                <button
                  type="submit"
                  aria-label="Mesaj Gönder"
                  className="p-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white cursor-pointer shrink-0 shadow-none transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
