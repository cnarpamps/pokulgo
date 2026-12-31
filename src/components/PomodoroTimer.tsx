import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Award,
  Clock,
  Sparkles,
  FileText,
  BookOpen,
  Music,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Minus,
  Plus,
  Trees,
  Disc3,
  Users,
  ExternalLink,
  Link2,
  Headphones,
  Trash2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { addStudyMinutesToDay, getTodayTurkishDayName } from '../utils/studyProgress';
import { recordDailyPomodoroCompleted } from '../utils/dailyQuests';
import { HyperClockRing } from './HyperWidgets';
import { M3WavyLinearProgress } from './M3Expressive';
import { SharedPomodoroRoom } from './SharedPomodoroRoom';
import { User } from '../types';
import { refreshStoredAuth } from '../utils/authStorage';
import { syncUserProfileToFirestore } from '../firebase';
import { exportPomodoroReportToPDF } from '../utils/pdfExport';
import { publishFriendStudyActivityInFirestore } from '../services/firestoreSocial';
import { addWeeklyLeaguePointsToUser } from '../utils/weeklyLeague';
import {
  LOFI_TRACKS,
  NATURAL_TRACKS,
  RHYTHMIC_TRACKS,
  LofiTrackId,
  lofiAudioEngine,
} from '../utils/lofiAudioEngine';
import {
  POMODORO_LIVE_EVENT,
  PomodoroLiveState,
  computeRemainingSeconds,
  loadPomodoroLiveState,
  publishPomodoroLiveState,
} from '../utils/pomodoroLiveState';

interface PomodoroTimerProps {
  user?: User | null;
  onUserUpdated?: (user: User) => void;
}

interface PomodoroSessionRecord {
  id: string;
  completedAt: string;
  workMinutes: number;
  breakMinutes: number;
  label: string;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  user,
  onUserUpdated,
}) => {
  const initialLiveRef = useRef<PomodoroLiveState | null>(null);
  if (initialLiveRef.current === null) {
    initialLiveRef.current = loadPomodoroLiveState();
  }
  const initialLive = initialLiveRef.current;
  const hydratedRemaining =
    initialLive.updatedAt > 0 ? computeRemainingSeconds(initialLive) : 25 * 60;

  const [workDuration, setWorkDuration] = useState<number>(initialLive.workDuration || 25);
  const [breakDuration, setBreakDuration] = useState<number>(initialLive.breakDuration ?? 5);
  const [workInput, setWorkInput] = useState<string>(String(initialLive.workDuration || 25));
  const [breakInput, setBreakInput] = useState<string>(String(initialLive.breakDuration ?? 5));
  const [showCustomDurations, setShowCustomDurations] = useState<boolean>(false);

  const [mode, setMode] = useState<'work' | 'break'>(initialLive.mode || 'work');
  const [timeLeft, setTimeLeft] = useState<number>(
    initialLive.updatedAt > 0 && hydratedRemaining > 0
      ? hydratedRemaining
      : (initialLive.mode === 'break' ? initialLive.breakDuration : initialLive.workDuration || 25) * 60
  );
  const [isRunning, setIsRunning] = useState<boolean>(
    Boolean(initialLive.isRunning && hydratedRemaining > 0)
  );
  const [completedSessions, setCompletedSessions] = useState<number>(user?.pomodoroCount || 0);
  const [visualStyle, setVisualStyle] = useState<'ring' | 'giant'>('ring');
  const [focusLabel, setFocusLabel] = useState<string>(initialLive.focusLabel || '');
  const [autoPdfOnFinish, setAutoPdfOnFinish] = useState<boolean>(true);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [pomodoroMode, setPomodoroMode] = useState<'solo' | 'shared'>('solo');
  const lastSelfPublishRef = useRef<number>(0);

  // Audio source & Lo-Fi Music state
  const [musicTab, setMusicTab] = useState<'lofi' | 'spotify'>('lofi');
  const [lofiPlaying, setLofiPlaying] = useState<boolean>(false);
  const [lofiTrack, setLofiTrack] = useState<LofiTrackId>('rainy-chords');
  const [lofiVolume, setLofiVolume] = useState<number>(45);
  const [lofiMuted, setLofiMuted] = useState<boolean>(false);
  const [syncLofiWithTimer, setSyncLofiWithTimer] = useState<boolean>(false);

  // Spotify Embed Player state
  type SpotifyEntityType = 'playlist' | 'track' | 'album' | 'episode' | 'show';
  interface SpotifyItem {
    key: string;
    type: SpotifyEntityType;
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    isCustom?: boolean;
  }

  const SPOTIFY_PRESETS: SpotifyItem[] = [
    {
      key: 'playlist:37i9dQZF1DWWQRwvn0yPiB',
      type: 'playlist',
      id: '37i9dQZF1DWWQRwvn0yPiB',
      title: 'Lofi Beats',
      subtitle: 'Sakin hip-hop & ders ritimleri',
      badge: 'Spotify Resmi',
    },
    {
      key: 'playlist:37i9dQZF1DWZeKCadgRdKQ',
      type: 'playlist',
      id: '37i9dQZF1DWZeKCadgRdKQ',
      title: 'Deep Focus',
      subtitle: 'Derin konsantrasyon & ambient',
      badge: 'Derin Odak',
    },
    {
      key: 'playlist:37i9dQZF1DX8Ntri2TTMRl',
      type: 'playlist',
      id: '37i9dQZF1DX8Ntri2TTMRl',
      title: 'Instrumental Study',
      subtitle: 'Sözsüz ders çalışma melodileri',
      badge: 'Sözsüz',
    },
    {
      key: 'playlist:37i9dQZF1DX4sWSpwq3LiO',
      type: 'playlist',
      id: '37i9dQZF1DX4sWSpwq3LiO',
      title: 'Peaceful Piano',
      subtitle: 'Huzurlu piyano besteleri',
      badge: 'Piyano',
    },
    {
      key: 'playlist:37i9dQZF1DX8Uebhn9wzrS',
      type: 'playlist',
      id: '37i9dQZF1DX8Uebhn9wzrS',
      title: 'Chill Lofi Study',
      subtitle: 'Yumuşak akşam çalışma akışı',
      badge: 'Lo-Fi',
    },
  ];

  const spotifyCustomStorageKey = `okulgo_pomodoro_spotify_v1_${user?.id || 'guest'}`;
  const [customSpotifyItems, setCustomSpotifyItems] = useState<SpotifyItem[]>(() => {
    try {
      const raw = localStorage.getItem(spotifyCustomStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [selectedSpotify, setSelectedSpotify] = useState<SpotifyItem>(SPOTIFY_PRESETS[0]);
  const [spotifyLinkInput, setSpotifyLinkInput] = useState<string>('');
  const [spotifyCustomTitle, setSpotifyCustomTitle] = useState<string>('');
  const [spotifyLinkError, setSpotifyLinkError] = useState<string | null>(null);
  const [spotifyCompact, setSpotifyCompact] = useState<boolean>(false);

  const storageKey = `okulgo_pomodoro_sessions_v1_${user?.id || 'guest'}`;
  const [sessionHistory, setSessionHistory] = useState<PomodoroSessionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const sessionHistoryRef = useRef(sessionHistory);
  sessionHistoryRef.current = sessionHistory;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setSessionHistory(raw ? JSON.parse(raw) : []);
    } catch {
      setSessionHistory([]);
    }
    try {
      const raw = localStorage.getItem(spotifyCustomStorageKey);
      setCustomSpotifyItems(raw ? JSON.parse(raw) : []);
    } catch {
      setCustomSpotifyItems([]);
    }
  }, [storageKey, spotifyCustomStorageKey]);

  useEffect(() => {
    if (typeof user?.pomodoroCount === 'number') {
      setCompletedSessions(user.pomodoroCount);
    }
  }, [user?.pomodoroCount]);

  useEffect(() => {
    return () => {
      lofiAudioEngine.stop();
    };
  }, []);

  useEffect(() => {
    lofiAudioEngine.setVolume(lofiMuted ? 0 : lofiVolume / 100);
  }, [lofiVolume, lofiMuted]);

  useEffect(() => {
    const now = Date.now();
    lastSelfPublishRef.current = now;
    const isSessionActive =
      isRunning ||
      mode === 'break' ||
      (timeLeft < workDuration * 60 && timeLeft > 0);
    publishPomodoroLiveState({
      active: isSessionActive,
      isRunning,
      mode,
      workDuration,
      breakDuration,
      pausedTimeLeft: timeLeft,
      endAtMs: isRunning ? now + timeLeft * 1000 : null,
      focusLabel,
      updatedAt: now,
    });
  }, [isRunning, timeLeft, mode, workDuration, breakDuration, focusLabel]);

  useEffect(() => {
    const handleRemoteControl = (e: Event) => {
      const detail = (e as CustomEvent<PomodoroLiveState>).detail;
      if (!detail || detail.updatedAt === lastSelfPublishRef.current) return;
      setWorkDuration(detail.workDuration);
      setBreakDuration(detail.breakDuration);
      setMode(detail.mode);
      setTimeLeft(computeRemainingSeconds(detail));
      setIsRunning(detail.isRunning);
    };
    window.addEventListener(POMODORO_LIVE_EVENT, handleRemoteControl);
    return () => window.removeEventListener(POMODORO_LIVE_EVENT, handleRemoteControl);
  }, []);

  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      console.log('Audio playback not allowed or supported');
    }
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && timeLeft === 0) {
      playChime();
      if (mode === 'work') {
        addStudyMinutesToDay(getTodayTurkishDayName(), workDuration);
        const nextCount = completedSessions + 1;
        setCompletedSessions(nextCount);

        const newRecord: PomodoroSessionRecord = {
          id: 'pom_' + Date.now(),
          completedAt: new Date().toISOString(),
          workMinutes: workDuration,
          breakMinutes: breakDuration,
          label: focusLabel.trim() || 'Genel Ders Odaklanması',
        };
        const updatedHistory = [newRecord, ...sessionHistoryRef.current].slice(0, 60);
        setSessionHistory(updatedHistory);
        try {
          localStorage.setItem(storageKey, JSON.stringify(updatedHistory));
        } catch {
          // ignore
        }

        if (autoPdfOnFinish) {
          const totalMin = updatedHistory.reduce((s, item) => s + item.workMinutes, 0);
          exportPomodoroReportToPDF({
            studentName: user?.name,
            grade: user?.grade,
            sessions: updatedHistory,
            totalSessions: Math.max(nextCount, updatedHistory.length),
            totalMinutes: Math.max(totalMin, nextCount * workDuration),
          }).catch(() => {});
        }

        recordDailyPomodoroCompleted(user?.id, 30);

        if (user) {
          const updatedUser: User = addWeeklyLeaguePointsToUser(
            {
              ...user,
              pomodoroCount: (user.pomodoroCount || 0) + 1,
              totalStudyMinutes: (user.totalStudyMinutes || 0) + workDuration,
            },
            30
          );
          refreshStoredAuth(undefined, updatedUser);
          onUserUpdated?.(updatedUser);
          void syncUserProfileToFirestore(updatedUser);
          void publishFriendStudyActivityInFirestore({
            user: updatedUser,
            activityType: 'pomodoro',
            title: `${workDuration} Dk Pomodoro Tamamlandı`,
            detail: focusLabel.trim() || 'Odaklanma oturumunu başarıyla bitirdi!',
            statBadge: `${workDuration} Dk`,
          }).catch(() => {});
        }

        if (breakDuration > 0) {
          setMode('break');
          setTimeLeft(breakDuration * 60);
        } else {
          setIsRunning(false);
          setMode('work');
          setTimeLeft(workDuration * 60);
          if (syncLofiWithTimer && lofiPlaying) {
            lofiAudioEngine.stop();
            setLofiPlaying(false);
          }
        }
      } else {
        setMode('work');
        setTimeLeft(workDuration * 60);
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [
    isRunning,
    timeLeft,
    mode,
    workDuration,
    breakDuration,
    user,
    onUserUpdated,
    completedSessions,
    focusLabel,
    autoPdfOnFinish,
    storageKey,
    syncLofiWithTimer,
    lofiPlaying,
  ]);

  const applyWorkMinutes = (rawMinutes: number) => {
    const safeMin = Math.max(1, Math.min(1440, Math.round(rawMinutes)));
    setIsRunning(false);
    setWorkDuration(safeMin);
    setWorkInput(String(safeMin));
    setMode('work');
    setTimeLeft(safeMin * 60);
  };

  const applyBreakMinutes = (rawMinutes: number) => {
    const safeMin = Math.max(0, Math.min(480, Math.round(rawMinutes)));
    setIsRunning(false);
    setBreakDuration(safeMin);
    setBreakInput(String(safeMin));
    if (mode === 'break') {
      if (safeMin > 0) {
        setTimeLeft(safeMin * 60);
      } else {
        setMode('work');
        setTimeLeft(workDuration * 60);
      }
    }
  };

  const handleStartPause = async () => {
    const nextRunning = !isRunning;
    setIsRunning(nextRunning);
    if (syncLofiWithTimer) {
      if (nextRunning && !lofiPlaying) {
        const started = await lofiAudioEngine.start(lofiTrack);
        if (started) setLofiPlaying(true);
      } else if (!nextRunning && lofiPlaying) {
        lofiAudioEngine.stop();
        setLofiPlaying(false);
      }
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setMode('work');
    setTimeLeft(workDuration * 60);
    if (syncLofiWithTimer && lofiPlaying) {
      lofiAudioEngine.stop();
      setLofiPlaying(false);
    }
  };

  const handlePresetSelect = (w: number, b: number) => {
    setIsRunning(false);
    setWorkDuration(w);
    setBreakDuration(b);
    setWorkInput(String(w));
    setBreakInput(String(b));
    setMode('work');
    setTimeLeft(w * 60);
  };

  const handleToggleLofi = async () => {
    if (lofiPlaying) {
      lofiAudioEngine.stop();
      setLofiPlaying(false);
    } else {
      lofiAudioEngine.setVolume(lofiMuted ? 0 : lofiVolume / 100);
      const ok = await lofiAudioEngine.start(lofiTrack);
      if (ok) {
        setLofiPlaying(true);
      }
    }
  };

  const handleSelectTrack = async (trackId: LofiTrackId) => {
    setLofiTrack(trackId);
    if (lofiPlaying) {
      lofiAudioEngine.setTrack(trackId);
    } else {
      lofiAudioEngine.setVolume(lofiMuted ? 0 : lofiVolume / 100);
      const ok = await lofiAudioEngine.start(trackId);
      if (ok) setLofiPlaying(true);
    }
  };

  const parseSpotifyInput = (raw: string): { type: SpotifyEntityType; id: string } | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    const uriMatch = trimmed.match(/^spotify:(playlist|track|album|episode|show):([a-zA-Z0-9]{10,40})$/i);
    if (uriMatch) {
      return {
        type: uriMatch[1].toLowerCase() as SpotifyEntityType,
        id: uriMatch[2],
      };
    }

    const urlMatch = trimmed.match(
      /(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|track|album|episode|show)\/([a-zA-Z0-9]{10,40})/i
    );
    if (urlMatch) {
      return {
        type: urlMatch[1].toLowerCase() as SpotifyEntityType,
        id: urlMatch[2],
      };
    }

    return null;
  };

  const stopLofiIfActive = () => {
    if (lofiPlaying) {
      lofiAudioEngine.stop();
      setLofiPlaying(false);
    }
  };

  const handleSwitchMusicTab = (nextTab: 'lofi' | 'spotify') => {
    setMusicTab(nextTab);
    if (nextTab === 'spotify') {
      stopLofiIfActive();
    }
  };

  const handleSelectSpotifyItem = (item: SpotifyItem) => {
    stopLofiIfActive();
    setSelectedSpotify(item);
    setMusicTab('spotify');
  };

  const handleAddCustomSpotifyLink = (e: React.FormEvent) => {
    e.preventDefault();
    setSpotifyLinkError(null);
    const parsed = parseSpotifyInput(spotifyLinkInput);
    if (!parsed) {
      setSpotifyLinkError('Geçerli bir Spotify çalma listesi, şarkı veya albüm linki yapıştır (ör. https://open.spotify.com/playlist/...).');
      return;
    }

    const typeLabels: Record<SpotifyEntityType, string> = {
      playlist: 'Çalma Listesi',
      track: 'Şarkı',
      album: 'Albüm',
      episode: 'Bölüm',
      show: 'Podcast',
    };

    const key = `${parsed.type}:${parsed.id}`;
    const newItem: SpotifyItem = {
      key,
      type: parsed.type,
      id: parsed.id,
      title: spotifyCustomTitle.trim() || `Özel ${typeLabels[parsed.type]}`,
      subtitle: 'Kendi eklediğin Spotify içeriği',
      badge: typeLabels[parsed.type],
      isCustom: true,
    };

    const updated = [newItem, ...customSpotifyItems.filter((i) => i.key !== key)].slice(0, 12);
    setCustomSpotifyItems(updated);
    try {
      localStorage.setItem(spotifyCustomStorageKey, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }

    stopLofiIfActive();
    setSelectedSpotify(newItem);
    setSpotifyLinkInput('');
    setSpotifyCustomTitle('');
  };

  const handleRemoveCustomSpotifyItem = (key: string) => {
    const updated = customSpotifyItems.filter((item) => item.key !== key);
    setCustomSpotifyItems(updated);
    try {
      localStorage.setItem(spotifyCustomStorageKey, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    if (selectedSpotify.key === key) {
      setSelectedSpotify(SPOTIFY_PRESETS[0]);
    }
  };

  const totalMinutes =
    sessionHistory.length > 0
      ? sessionHistory.reduce((acc, s) => acc + s.workMinutes, 0)
      : completedSessions * workDuration;

  const handleExportPomodoroPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportPomodoroReportToPDF({
        studentName: user?.name,
        grade: user?.grade,
        sessions: sessionHistory,
        totalSessions: Math.max(completedSessions, sessionHistory.length),
        totalMinutes,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const hoursStr = Math.floor(timeLeft / 3600).toString().padStart(2, '0');
  const minutesStr = Math.floor((timeLeft % 3600) / 60).toString().padStart(2, '0');
  const secondsStr = (timeLeft % 60).toString().padStart(2, '0');

  const totalDuration = Math.max(1, (mode === 'work' ? workDuration : breakDuration) * 60);
  const progressPercent = Math.round(((totalDuration - timeLeft) / totalDuration) * 100);
  const isPresetMatch =
    (workDuration === 25 && breakDuration === 5) ||
    (workDuration === 40 && breakDuration === 10) ||
    (workDuration === 50 && breakDuration === 10);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Title */}
      <div className="text-center space-y-2.5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-xs font-bold uppercase tracking-wider text-[#0B57D0] dark:text-sky-400 shadow-sm">
          <Clock className="w-3.5 h-3.5" />
          <span>Odaklanma Süresi, Ortak Oda, Lo-Fi &amp; Spotify</span>
        </div>
        <h1 className="hyper-title text-2xl sm:text-4xl text-[#0D1B2A] dark:text-white">
          okulGO Pomodoro &amp; Ortak Odaklanma
        </h1>
        <p className="text-xs sm:text-sm text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
          Kişisel zamanlayıcınla çalış ya da arkadaşlarınla aynı saniyede senkronize Ortak Pomodoro Odası&apos;na katıl.
        </p>

        {/* Solo vs Ortak Pomodoro Odası — Soft Glass Frosted Segmented Track */}
        <div className="pt-2 flex justify-center">
          <div className="hyper-capsule-track">
            <button
              type="button"
              data-active={pomodoroMode === 'solo'}
              onClick={() => setPomodoroMode('solo')}
              className={`hyper-capsule-btn px-5 py-2.5 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                pomodoroMode === 'solo'
                  ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49]'
                  : 'bg-transparent text-[#0F1E36] dark:text-[#D3E3FD] hover:bg-white/55 dark:hover:bg-white/10'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Kişisel Sayaç</span>
            </button>
            <button
              type="button"
              data-active={pomodoroMode === 'shared'}
              onClick={() => setPomodoroMode('shared')}
              className={`hyper-capsule-btn px-5 py-2.5 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                pomodoroMode === 'shared'
                  ? 'bg-[#1A5FD0] dark:bg-[#A8C7FA] text-white dark:text-[#2F2767]'
                  : 'bg-transparent text-[#1A124F] dark:text-[#D8E4F8] hover:bg-white/55 dark:hover:bg-white/10'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Ortak Pomodoro Odası</span>
            </button>
          </div>
        </div>
      </div>

      {pomodoroMode === 'shared' ? (
        <SharedPomodoroRoom user={user} onUserUpdated={onUserUpdated} />
      ) : (
        <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6">
      {/* Focus Label & Auto-PDF Option */}
      <div className="soft-glass-card rounded-[28px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1">
          <BookOpen className="w-4 h-4 text-[#0B57D0] dark:text-sky-400 shrink-0" />
          <input
            type="text"
            value={focusLabel}
            onChange={(e) => setFocusLabel(e.target.value)}
            placeholder="Odak Konusu / Not (ör. Matematik Denklemler, Fen Tekrarı...)"
            className="w-full soft-glass-sub rounded-full px-4 py-2.5 text-xs font-semibold text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0B57D0]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#445369] dark:text-[#B4C8E6] cursor-pointer shrink-0 select-none">
          <input
            type="checkbox"
            checked={autoPdfOnFinish}
            onChange={(e) => setAutoPdfOnFinish(e.target.checked)}
            className="w-4 h-4 rounded accent-[#0B57D0] cursor-pointer"
          />
          <span>Oturum bitince otomatik PDF indir</span>
        </label>
      </div>

      {/* Controls Row — Soft Glass Frosted Segmented Capsules */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="hyper-capsule-track !rounded-[22px] sm:!rounded-full flex-wrap justify-center">
          {[
            { w: 25, b: 5, label: '25+5 dk' },
            { w: 40, b: 10, label: '40+10 dk' },
            { w: 50, b: 10, label: '50+10 dk' },
          ].map((preset) => {
            const active = workDuration === preset.w && breakDuration === preset.b;
            return (
              <button
                key={preset.label}
                type="button"
                data-active={active}
                onClick={() => handlePresetSelect(preset.w, preset.b)}
                className={`hyper-capsule-btn px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] shadow-sm'
                    : 'bg-transparent text-[#0F1E36] dark:text-[#DAE9FC] hover:bg-white/55 dark:hover:bg-white/10'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            data-active={showCustomDurations || !isPresetMatch}
            onClick={() => setShowCustomDurations((prev) => !prev)}
            className={`hyper-capsule-btn px-4 py-2 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              showCustomDurations || !isPresetMatch
                ? 'bg-[#FFDEAA] text-[#281800] shadow-sm'
                : 'bg-transparent text-[#0B57D0] dark:text-[#A8C7FA] hover:bg-white/55 dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {!isPresetMatch ? `Özel (${workDuration}+${breakDuration} dk)` : 'Özel Süre'}
            </span>
          </button>
        </div>

        <div className="hyper-capsule-track">
          <button
            type="button"
            data-active={visualStyle === 'ring'}
            onClick={() => setVisualStyle('ring')}
            className={`hyper-capsule-btn px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
              visualStyle === 'ring'
                ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] shadow-sm'
                : 'bg-transparent text-[#0F1E36] dark:text-[#DAE9FC] hover:bg-white/55 dark:hover:bg-white/10'
            }`}
          >
            Odak Halkası
          </button>
          <button
            type="button"
            data-active={visualStyle === 'giant'}
            onClick={() => setVisualStyle('giant')}
            className={`hyper-capsule-btn px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
              visualStyle === 'giant'
                ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#041E49] shadow-sm'
                : 'bg-transparent text-[#0F1E36] dark:text-[#DAE9FC] hover:bg-white/55 dark:hover:bg-white/10'
            }`}
          >
            Dijital Saat
          </button>
        </div>
      </div>

      {/* Custom Unlimited Work & Break Duration Picker */}
      {showCustomDurations && (
        <div className="soft-glass-card rounded-[28px] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
                İstediğin Çalışma ve Dinlenme Dakikasını Seç
              </h2>
              <p className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                1 dakikadan saatlerce (ör. 90, 120, 180 dk) kadar serbestçe çalışma ve mola süresi belirleyebilirsin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomDurations(false)}
              className="text-xs font-bold text-[#0B57D0] dark:text-sky-400 hover:underline cursor-pointer shrink-0"
            >
              Gizle
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Work Duration */}
            <div className="rounded-3xl soft-glass-sub p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0B57D0] dark:text-sky-400">
                  Çalışma Süresi (dk)
                </span>
                <span className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                  {workDuration} dakika
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Çalışma süresini 5 dk azalt"
                  onClick={() => applyWorkMinutes(workDuration - 5)}
                  className="w-9 h-9 rounded-full soft-glass-sub flex items-center justify-center text-[#16263D] dark:text-white hover:border-[#0B57D0] cursor-pointer shrink-0 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  aria-label="Özel çalışma dakikası"
                  value={workInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWorkInput(val);
                    const parsed = parseInt(val, 10);
                    if (!Number.isNaN(parsed) && parsed >= 1) {
                      setIsRunning(false);
                      const clamped = Math.min(1440, parsed);
                      setWorkDuration(clamped);
                      setMode('work');
                      setTimeLeft(clamped * 60);
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseInt(workInput, 10);
                    applyWorkMinutes(Number.isNaN(parsed) ? 25 : parsed);
                  }}
                  className="w-full text-center font-extrabold text-base py-1.5 rounded-full soft-glass-sub text-[#0D1B2A] dark:text-white tabular-nums focus:outline-none focus:border-[#0B57D0]"
                />
                <button
                  type="button"
                  aria-label="Çalışma süresini 5 dk artır"
                  onClick={() => applyWorkMinutes(workDuration + 5)}
                  className="w-9 h-9 rounded-full soft-glass-sub flex items-center justify-center text-[#16263D] dark:text-white hover:border-[#0B57D0] cursor-pointer shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[15, 30, 45, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => applyWorkMinutes(m)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                      workDuration === m
                        ? 'bg-[#0B57D0] text-white shadow-sm'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:text-[#0B57D0]'
                    }`}
                  >
                    {m} dk
                  </button>
                ))}
              </div>
            </div>

            {/* Break Duration */}
            <div className="rounded-3xl soft-glass-sub p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Dinlenme / Mola Süresi (dk)
                </span>
                <span className="text-[11px] font-semibold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
                  {breakDuration === 0 ? 'Molalı değil (0 dk)' : `${breakDuration} dakika`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Mola süresini 1 dk azalt"
                  onClick={() => applyBreakMinutes(breakDuration - 1)}
                  className="w-9 h-9 rounded-full soft-glass-sub flex items-center justify-center text-[#16263D] dark:text-white hover:border-[#0B57D0] cursor-pointer shrink-0 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={0}
                  max={480}
                  aria-label="Özel dinlenme dakikası"
                  value={breakInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBreakInput(val);
                    const parsed = parseInt(val, 10);
                    if (!Number.isNaN(parsed) && parsed >= 0) {
                      const clamped = Math.min(480, parsed);
                      setIsRunning(false);
                      setBreakDuration(clamped);
                      if (mode === 'break') {
                        if (clamped > 0) {
                          setTimeLeft(clamped * 60);
                        } else {
                          setMode('work');
                          setTimeLeft(workDuration * 60);
                        }
                      }
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseInt(breakInput, 10);
                    applyBreakMinutes(Number.isNaN(parsed) ? 5 : parsed);
                  }}
                  className="w-full text-center font-extrabold text-base py-1.5 rounded-full soft-glass-sub text-[#0D1B2A] dark:text-white tabular-nums focus:outline-none focus:border-[#0B57D0]"
                />
                <button
                  type="button"
                  aria-label="Mola süresini 5 dk artır"
                  onClick={() => applyBreakMinutes(breakDuration + 5)}
                  className="w-9 h-9 rounded-full soft-glass-sub flex items-center justify-center text-[#16263D] dark:text-white hover:border-[#0B57D0] cursor-pointer shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[0, 5, 10, 15, 20, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => applyBreakMinutes(m)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                      breakDuration === m
                        ? 'bg-[#0B57D0] text-white shadow-sm'
                        : 'soft-glass-sub text-[#445369] dark:text-[#B4C8E6] hover:text-[#0B57D0]'
                    }`}
                  >
                    {m === 0 ? 'Molasız' : `${m} dk`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Timer Surface */}
      {visualStyle === 'ring' ? (
        <div className="soft-glass-card rounded-[30px] text-center relative overflow-hidden">
          <div className="p-5 sm:p-10 space-y-5 sm:space-y-6">
          <div className="flex items-center justify-center gap-2 relative z-10 flex-wrap">
            <span
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                mode === 'work'
                  ? 'bg-[#D3E3FD] dark:bg-[#0842A0] text-[#041E49] dark:text-[#D3E3FD] border-[#A8C7FA] dark:border-[#2B5CA8]'
                  : 'bg-[#D8E4F8] dark:bg-[#463E7F] text-[#1A124F] dark:text-[#D8E4F8] border-[#C4BCE8] dark:border-[#5C5499]'
              }`}
            >
              {mode === 'work'
                ? `Odaklanma & Ders Süresi (${workDuration} dk)`
                : `Mola Süresi (${breakDuration} dk)`}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center relative z-10 py-2">
            <HyperClockRing
              progressPercent={Math.max(4, progressPercent)}
              sizeClass="w-56 h-56 sm:w-64 sm:h-64"
              activeColor={mode === 'work' ? '#0B57D0' : '#1A5FD0'}
              strokeWidth={10}
            >
              <button
                type="button"
                onClick={handleStartPause}
                aria-label={isRunning ? 'Duraklat' : 'Başlat'}
                className={`w-24 h-24 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-none ${
                  isRunning
                    ? 'bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#ADC6FF] dark:hover:bg-[#C2D5FF] text-[#001A41] dark:text-[#112F60]'
                    : mode === 'work'
                    ? 'bg-[#0B57D0] hover:bg-[#0854BA] dark:bg-[#A8C7FA] dark:hover:bg-[#A8D2FF] text-white dark:text-[#041E49]'
                    : 'bg-[#1A5FD0] hover:bg-[#4A4280] dark:bg-[#A8C7FA] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767]'
                }`}
              >
                {isRunning ? (
                  <Pause className="w-10 h-10 fill-current" />
                ) : (
                  <Play className="w-10 h-10 fill-current ml-1" />
                )}
              </button>
            </HyperClockRing>
          </div>

          <div className="space-y-2 relative z-10">
            <div className="text-4xl sm:text-6xl font-extrabold tracking-tight tabular-nums text-[#0D1B2A] dark:text-white hyper-num">
              {formatTime(timeLeft)}
            </div>
            <p className="text-sm sm:text-lg text-[#5A6D88] dark:text-[#9FB0CC] font-medium">
              {isRunning
                ? mode === 'work'
                  ? 'Derin odaklan, adım adım ilerle'
                  : 'Şimdi yavaşça nefes al ve dinlen'
                : 'Başlatmak için ortadaki düğmeye dokun'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2 relative z-10">
            <button
              type="button"
              onClick={handleStartPause}
              className={`rounded-full px-7 sm:px-9 py-3.5 font-bold uppercase tracking-wider text-sm flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isRunning
                  ? 'bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#ADC6FF] dark:hover:bg-[#C2D5FF] text-[#001A41] dark:text-[#112F60]'
                  : mode === 'work'
                  ? 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F]'
                  : 'bg-[#1A5FD0] hover:bg-[#4A4280] dark:bg-[#A8C7FA] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767]'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5" />
                  <span>Duraklat</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Başlat</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-full px-5 py-3.5 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#283B54] dark:text-[#E2EBFA] flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="Sıfırla"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Sıfırla</span>
            </button>
          </div>
          </div>
        </div>
      ) : (
        /* Clean Lockscreen Giant Clock */
        <div className="soft-glass-card rounded-[30px] text-center relative overflow-hidden">
          <div className="p-5 sm:p-10 space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2">
            <span
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                mode === 'work'
                  ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]'
                  : 'bg-[#1A5FD0] dark:bg-[#A8C7FA] text-white dark:text-[#2F2767]'
              }`}
            >
              {mode === 'work'
                ? `Odaklanma & Ders Süresi (${workDuration} dk)`
                : `Mola Süresi (${breakDuration} dk)`}
            </span>
          </div>

          <div className="space-y-0 leading-[0.9] text-[#191C22] dark:text-[#E1E2EA] tabular-nums select-none py-2">
            <div className="text-6xl sm:text-8xl font-extrabold tracking-tight flex items-center justify-center gap-3 text-[#0B57D0] dark:text-[#A8C7FA]">
              <Sparkles className="w-7 h-7 sm:w-9 sm:h-9" />
              <span>{hoursStr}</span>
            </div>
            <div className="text-6xl sm:text-8xl font-extrabold tracking-tight">:{minutesStr}</div>
            <div className="text-6xl sm:text-8xl font-extrabold tracking-tight text-[#1A5FD0] dark:text-[#A8C7FA]">
              :{secondsStr}
            </div>
          </div>

          <div className="w-full max-w-md mx-auto py-1">
            <M3WavyLinearProgress
              percent={Math.max(4, progressPercent)}
              activeColor={mode === 'work' ? '#0B57D0' : '#1A5FD0'}
              amplitude={4}
            />
          </div>

          <div className="flex items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={handleStartPause}
              className={`rounded-full px-8 sm:px-10 py-3.5 sm:py-4 font-bold uppercase tracking-wider text-sm flex items-center gap-2.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isRunning
                  ? 'bg-[#D8E2FF] hover:bg-[#C6D5FA] dark:bg-[#ADC6FF] dark:hover:bg-[#C2D5FF] text-[#001A41] dark:text-[#112F60]'
                  : mode === 'work'
                  ? 'bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F]'
                  : 'bg-[#1A5FD0] hover:bg-[#4A4280] dark:bg-[#A8C7FA] dark:hover:bg-[#D8D1FF] text-white dark:text-[#2F2767]'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5 fill-current" />
                  <span>Duraklat</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Başlat</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-full p-4 soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#445369] dark:text-[#B4C8E6] cursor-pointer transition-colors"
              title="Sıfırla"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
          </div>
        </div>
      )}

      {/* Completed Sessions Capsule Strip + PDF Download */}
      <div className="soft-glass-card border rounded-[28px] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[#0B57D0] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-extrabold text-[#006EE6] dark:text-sky-400">
              Tamamlanan Pomodoro Oturumları
            </h4>
            <p className="text-xs font-semibold text-[#283B54] dark:text-[#B4C8E6] tabular-nums">
              {completedSessions} oturum · Toplam {totalMinutes} dakika odaklanma kaydedildi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportPomodoroPdf}
          disabled={exportingPdf}
          className="px-5 py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:text-slate-100 shrink-0 transition-colors shadow-none whitespace-nowrap"
        >
          <FileText className="w-4 h-4" />
          <span>{exportingPdf ? 'Hazırlanıyor...' : 'Pomodoro Raporu (PDF)'}</span>
        </button>
      </div>

      {/* Session History List */}
      {sessionHistory.length > 0 && (
        <div className="soft-glass-card rounded-[28px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0D1B2A] dark:text-white">
              Son Pomodoro Oturumların
            </h3>
            <span className="text-xs font-bold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums">
              {sessionHistory.length} Kayıt
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-[#26354E]">
            {sessionHistory.slice(0, 6).map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-[#0D1B2A] dark:text-white block truncate">
                    {item.label}
                  </span>
                  <span className="text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
                    {new Date(item.completedAt).toLocaleString('tr-TR')}
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0B57D0] dark:text-sky-400 font-bold tabular-nums shrink-0">
                  {item.workMinutes} dk
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
        </div>
      )}

      {/* Unified Focus Audio Hub: Built-in Royalty-Free Lo-Fi & Spotify Embed Player (Available in both Solo & Shared modes) */}
      <div className="max-w-3xl mx-auto soft-glass-card rounded-[28px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm transition-colors ${
                musicTab === 'spotify' ? 'bg-[#1DB954]' : 'bg-[#0B57D0]'
              }`}
            >
              {musicTab === 'spotify' ? <Headphones className="w-5 h-5" /> : <Music className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-[#0D1B2A] dark:text-white">
                  Odak Müziği · Lo-Fi &amp; Spotify
                </h3>
                {musicTab === 'lofi' && lofiPlaying && (
                  <span className="inline-flex items-end gap-0.5 h-3.5 px-1.5" aria-hidden="true">
                    <span className="w-1 bg-[#0B57D0] rounded-full animate-pulse h-2.5" />
                    <span className="w-1 bg-indigo-500 rounded-full animate-pulse h-3.5" />
                    <span className="w-1 bg-[#0B57D0] rounded-full animate-pulse h-2" />
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-[#5A6D88] dark:text-[#9FB0CC] truncate">
                {musicTab === 'spotify'
                  ? `Spotify Çalar · ${selectedSpotify.title}`
                  : LOFI_TRACKS.find((t) => t.id === lofiTrack)?.subtitle}
              </p>
            </div>
          </div>

          {/* Segmented Audio Source Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-full soft-glass-sub border shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleSwitchMusicTab('lofi')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                musicTab === 'lofi'
                  ? 'bg-[#0B57D0] text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Lo-Fi &amp; Doğa</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMusicTab('spotify')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                musicTab === 'spotify'
                  ? 'bg-[#1DB954] text-white shadow-sm'
                  : 'text-[#445369] dark:text-[#B4C8E6] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Spotify Çalar</span>
            </button>
          </div>
        </div>

        {musicTab === 'lofi' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0B57D0] dark:text-sky-400 text-[11px] font-bold">
                5 Doğal · 5 Ritimli · %100 Telifsiz · Sayaçla Senkronize
              </span>

              <button
                type="button"
                onClick={handleToggleLofi}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 text-white ${
                  lofiPlaying
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-[#0B57D0] hover:bg-[#0842A0]'
                }`}
              >
                {lofiPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Müziği Durdur</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Çalmaya Başla</span>
                  </>
                )}
              </button>
            </div>

            {/* 5 Doğal Sesler */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <Trees className="w-3.5 h-3.5" />
                <span>5 Doğal Ses</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {NATURAL_TRACKS.map((track) => {
                  const active = lofiTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => handleSelectTrack(track.id)}
                      className={`px-4 py-2.5 rounded-full text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 dark:bg-emerald-500/25 border border-emerald-500 text-[#0D1B2A] dark:text-white'
                          : 'hyper-capsule-glass text-[#445369] dark:text-[#B4C8E6] hover:border-emerald-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate">{track.title}</span>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-[#184434] text-emerald-700 dark:text-emerald-400 shrink-0">
                          {track.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5A6D88] dark:text-[#9FB0CC] truncate mt-0.5 font-medium">{track.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 Ritimli Müzikler */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B57D0] dark:text-sky-400">
                <Disc3 className="w-3.5 h-3.5" />
                <span>5 Ritimli Müzik</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {RHYTHMIC_TRACKS.map((track) => {
                  const active = lofiTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => handleSelectTrack(track.id)}
                      className={`px-4 py-2.5 rounded-full text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 dark:bg-sky-500/25 border border-[#0B57D0] text-[#0D1B2A] dark:text-white'
                          : 'hyper-capsule-glass text-[#445369] dark:text-[#B4C8E6] hover:border-[#0B57D0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate">{track.title}</span>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-[#26354E] text-[#0B57D0] dark:text-sky-400 shrink-0">
                          {track.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5A6D88] dark:text-[#9FB0CC] truncate mt-1 font-medium">{track.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Volume & Timer Sync Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#C4D1E6] dark:border-[#26354E]">
              <div className="flex items-center gap-2.5 flex-1 max-w-xs">
                <button
                  type="button"
                  onClick={() => setLofiMuted((prev) => !prev)}
                  aria-label={lofiMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  className="p-2 rounded-full soft-glass-sub text-[#283B54] dark:text-white cursor-pointer"
                >
                  {lofiMuted || lofiVolume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#0B57D0] dark:text-sky-400" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={lofiMuted ? 0 : lofiVolume}
                  aria-label="Lo-Fi Ses Seviyesi"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setLofiVolume(v);
                    if (v > 0 && lofiMuted) setLofiMuted(false);
                  }}
                  className="w-full accent-[#0B57D0] cursor-pointer"
                />
                <span className="text-[11px] font-bold text-[#5A6D88] dark:text-[#9FB0CC] tabular-nums w-9 text-right">
                  %{lofiMuted ? 0 : lofiVolume}
                </span>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#445369] dark:text-[#B4C8E6] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={syncLofiWithTimer}
                  onChange={(e) => setSyncLofiWithTimer(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0B57D0] cursor-pointer"
                />
                <span>Sayaçla birlikte otomatik çal / durdur</span>
              </label>
            </div>
          </div>
        ) : (
          /* Spotify Embed Player Section */
          <div className="space-y-4">
            {/* Curated Official Study Playlists */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Hazır Odak &amp; Ders Çalma Listeleri
                </span>
                <button
                  type="button"
                  onClick={() => setSpotifyCompact((prev) => !prev)}
                  className="px-3 py-1 rounded-full soft-glass-sub border text-[11px] font-bold text-[#283B54] dark:text-[#E2EBFA] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {spotifyCompact ? (
                    <>
                      <Maximize2 className="w-3 h-3 text-[#1DB954]" />
                      <span>Tam Liste Görünümü</span>
                    </>
                  ) : (
                    <>
                      <Minimize2 className="w-3 h-3 text-[#1DB954]" />
                      <span>Mini Oynatıcı</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {SPOTIFY_PRESETS.map((item) => {
                  const active = selectedSpotify.key === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectSpotifyItem(item)}
                      className={`px-4 py-2.5 rounded-full text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 dark:bg-emerald-500/25 border border-[#1DB954] text-[#0D1B2A] dark:text-white'
                          : 'hyper-capsule-glass text-[#445369] dark:text-[#B4C8E6] hover:border-[#1DB954]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate">{item.title}</span>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-[#184434] text-emerald-700 dark:text-emerald-400 shrink-0">
                          {item.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5A6D88] dark:text-[#9FB0CC] truncate mt-1 font-medium">
                        {item.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Saved Spotify Items */}
            {customSpotifyItems.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#0B57D0] dark:text-sky-400">
                  Eklediğin Spotify Listeleri &amp; Şarkılar
                </div>
                <div className="flex flex-wrap gap-2">
                  {customSpotifyItems.map((item) => {
                    const active = selectedSpotify.key === item.key;
                    return (
                      <div
                        key={item.key}
                        className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full border text-xs font-bold ${
                          active
                            ? 'bg-emerald-50 dark:bg-[#133227] border-[#1DB954] text-[#0D1B2A] dark:text-white'
                            : 'soft-glass-sub text-[#283B54] dark:text-[#E2EBFA]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSpotifyItem(item)}
                          className="cursor-pointer truncate max-w-[180px]"
                        >
                          {item.title} · {item.badge}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomSpotifyItem(item.key)}
                          aria-label={`${item.title} kaldır`}
                          className="p-1 rounded-full hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add Custom Spotify Link Form */}
            <form onSubmit={handleAddCustomSpotifyLink} className="rounded-3xl soft-glass-sub border p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#16263D] dark:text-white">
                <Link2 className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
                <span>Kendi Spotify Çalma Listeni veya Şarkını Ekle</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={spotifyLinkInput}
                  onChange={(e) => {
                    setSpotifyLinkInput(e.target.value);
                    if (spotifyLinkError) setSpotifyLinkError(null);
                  }}
                  placeholder="https://open.spotify.com/playlist/... veya şarkı linki"
                  className="sm:col-span-6 rounded-full px-3.5 py-2 text-xs font-medium border"
                />
                <input
                  type="text"
                  value={spotifyCustomTitle}
                  onChange={(e) => setSpotifyCustomTitle(e.target.value)}
                  placeholder="İsim (ör. Matematik Akışı)"
                  className="sm:col-span-3 rounded-full px-3.5 py-2 text-xs font-medium border"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#18A34A] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-sm"
                >
                  Ekle &amp; Çal
                </button>
              </div>

              {spotifyLinkError && (
                <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  {spotifyLinkError}
                </p>
              )}
            </form>

            {/* Live Spotify Embed IFrame */}
            <div className="rounded-[24px] overflow-hidden border border-[#C4D1E6]/80 dark:border-white/15 bg-black/5 dark:bg-black/30 shadow-inner">
              <iframe
                key={`${selectedSpotify.key}-${spotifyCompact ? 'mini' : 'full'}`}
                title={`Spotify: ${selectedSpotify.title}`}
                src={`https://open.spotify.com/embed/${selectedSpotify.type}/${selectedSpotify.id}?utm_source=generator`}
                width="100%"
                height={spotifyCompact ? 152 : 352}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="block w-full border-0"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#5A6D88] dark:text-[#9FB0CC]">
              <span>
                Tarayıcında Spotify hesabın açıksa şarkılar tam uzunlukta çalar; giriş yapılmamışsa Spotify 30 sn önizleme sunar.
              </span>
              <a
                href={`https://open.spotify.com/${selectedSpotify.type}/${selectedSpotify.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#1DB954] hover:underline shrink-0"
              >
                <span>Spotify&apos;da Aç</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
