import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  X,
  Share2,
  Download,
  Copy,
  Check,
  MessageCircle,
  Snowflake,
  Sparkles,
  Users,
  Loader2,
} from 'lucide-react';
import { User } from '../types';
import {
  buildCurrentWeekStreakDays,
  getEffectiveStreakState,
  getLocalDateKey,
  loadLocalStreak,
} from '../utils/streakStorage';
import { publishFriendStudyActivityInFirestore } from '../services/firestoreSocial';
import { M3ScallopedIcon } from './M3Expressive';

export const OKULGO_STREAK_SHARE_EVENT = 'okulgo:open-streak-share';

export interface StreakShareEventDetail {
  streakCount?: number;
  isNewCheckIn?: boolean;
}

export function triggerOkulGoStreakShareModal(detail: StreakShareEventDetail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<StreakShareEventDetail>(OKULGO_STREAK_SHARE_EVENT, { detail }));
}

interface OkulGoStreakShareModalProps {
  user: User | null;
  streakRefreshTick: number;
}

function getMilestoneCopy(count: number): { headline: string; subline: string; emoji: string } {
  if (count >= 100) {
    return {
      headline: 'Efsanevi Disiplin!',
      subline: 'Tam bir şampiyon gibi her gün okulGO Streak’ini koruyorsun!',
      emoji: '👑',
    };
  }
  if (count >= 30) {
    return {
      headline: 'Aylık Seri Ustası!',
      subline: 'Bir ayı aşkın süredir durmadan ilerliyorsun. Harikasın!',
      emoji: '🏆',
    };
  }
  if (count >= 14) {
    return {
      headline: 'Durdurulamıyorsun!',
      subline: 'İki haftadır her gün hedefine sadık kaldın. Böyle devam!',
      emoji: '🚀',
    };
  }
  if (count >= 7) {
    return {
      headline: 'Tam 1 Haftalık Seri!',
      subline: 'Her 7 günlük okulGO Streak’te +1 Buz Hakkı kazandın!',
      emoji: '🔥',
    };
  }
  if (count >= 3) {
    return {
      headline: 'Harika Ritim Yakaladın!',
      subline: 'Üst üste devam ederek büyük hedeflerine koşuyorsun!',
      emoji: '⚡',
    };
  }
  return {
    headline: 'okulGO Streak Başladı!',
    subline: 'Bugünkü hedefini tamamladın. Yarın gelip alevi canlı tut!',
    emoji: '✨',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRoundedPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  lobes: number,
  amplitude: number,
  rotation = 0
) {
  const steps = Math.max(48, lobes * 12);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2 + rotation;
    const r = outerR * (1 - amplitude + amplitude * Math.cos(lobes * (theta - rotation)));
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawVectorFlame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  outerColor = '#3B2A00',
  innerColor = '#FFF2B8'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer flame silhouette
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.bezierCurveTo(18, -28, 36, -6, 36, 16);
  ctx.bezierCurveTo(36, 38, 20, 50, 0, 50);
  ctx.bezierCurveTo(-20, 50, -36, 38, -36, 16);
  ctx.bezierCurveTo(-36, -2, -24, -14, -16, -24);
  ctx.bezierCurveTo(-14, -12, -8, -8, -6, -8);
  ctx.bezierCurveTo(-10, -24, -4, -36, 0, -46);
  ctx.closePath();
  ctx.fillStyle = outerColor;
  ctx.fill();

  // Inner warm highlight
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.bezierCurveTo(10, 4, 18, 14, 18, 24);
  ctx.bezierCurveTo(18, 36, 10, 42, 0, 42);
  ctx.bezierCurveTo(-10, 42, -18, 36, -18, 24);
  ctx.bezierCurveTo(-18, 14, -10, 4, 0, -8);
  ctx.closePath();
  ctx.fillStyle = innerColor;
  ctx.fill();

  ctx.restore();
}

function renderStreakCardBlob(params: {
  streakCount: number;
  longestStreak: number;
  displayName: string;
  gradeLabel: string;
  weekDays: Array<{ shortDay: string; completed: boolean; frozen: boolean; isToday: boolean }>;
  headline: string;
  subline: string;
}): Promise<Blob | null> {
  return new Promise((resolve) => {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    const fontStack = `'MiSans VF', 'MiSans', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`;

    // Material 3 Expressive okulGO Blue hero canvas
    ctx.fillStyle = '#0D84FF';
    ctx.fillRect(0, 0, W, H);

    // Subtle tonal deep cobalt & warm sun-yellow geometric motifs
    drawRoundedPoly(ctx, W - 70, 120, 260, 12, 0.08, 0.15);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fill();

    drawRoundedPoly(ctx, 80, H - 110, 290, 8, 0.09, 0.35);
    ctx.fillStyle = 'rgba(0, 56, 130, 0.28)';
    ctx.fill();

    drawRoundedPoly(ctx, 115, 200, 110, 10, 0.1, 0.2);
    ctx.fillStyle = 'rgba(255, 212, 59, 0.28)';
    ctx.fill();

    // Top brand pill (Warm Yellow contrast)
    ctx.save();
    drawRoundedRect(ctx, W / 2 - 215, 86, 430, 74, 37);
    ctx.fillStyle = '#FFD43B';
    ctx.fill();
    ctx.fillStyle = '#3B2A00';
    ctx.font = `800 30px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OKULGO STREAK', W / 2, 124);
    ctx.restore();

    // Central crisp white Material 3 surface card
    ctx.save();
    drawRoundedRect(ctx, 76, 206, W - 152, 910, 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBE3FF';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Giant Sun-Yellow 12-lobe polygon badge with crisp vector flame
    ctx.save();
    drawRoundedPoly(ctx, W / 2, 368, 106, 12, 0.07, 0.08);
    ctx.fillStyle = '#FFD43B';
    ctx.fill();
    drawVectorFlame(ctx, W / 2, 366, 1.08, '#3B2A00', '#FFF2B8');
    ctx.restore();

    // Giant okulGO Blue streak number
    ctx.fillStyle = '#0D84FF';
    ctx.font = `800 198px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(params.streakCount), W / 2, 578);

    ctx.fillStyle = '#0D1B30';
    ctx.font = `800 40px ${fontStack}`;
    ctx.fillText('GÜNLÜK OKULGO STREAK', W / 2, 690);

    // Warm yellow tonal milestone pill
    ctx.save();
    ctx.font = `800 32px ${fontStack}`;
    const headlineWidth = Math.min(800, Math.max(360, ctx.measureText(params.headline).width + 88));
    drawRoundedRect(ctx, W / 2 - headlineWidth / 2, 738, headlineWidth, 66, 33);
    ctx.fillStyle = '#FFF2B8';
    ctx.fill();
    ctx.fillStyle = '#5C4300';
    ctx.fillText(params.headline, W / 2, 772);
    ctx.restore();

    // Student meta line
    ctx.fillStyle = '#3D5270';
    ctx.font = `700 26px ${fontStack}`;
    ctx.fillText(
      `${params.displayName} · ${params.gradeLabel} · Rekor: ${params.longestStreak} Gün`,
      W / 2,
      844
    );

    // 7-day strip inside card with Material 3 rounded-polygon badges
    const stripY = 905;
    const itemW = 108;
    const gap = 14;
    const totalStripW = params.weekDays.length * itemW + (params.weekDays.length - 1) * gap;
    const startX = (W - totalStripW) / 2;

    params.weekDays.forEach((day, idx) => {
      const dx = startX + idx * (itemW + gap);
      drawRoundedRect(ctx, dx, stripY, itemW, 146, 30);
      if (day.completed) {
        ctx.fillStyle = '#FFF2B8';
        ctx.fill();
        ctx.strokeStyle = '#FFD43B';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (day.frozen) {
        ctx.fillStyle = '#CBE3FF';
        ctx.fill();
        ctx.strokeStyle = '#60B5FF';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#EDF4FF';
        ctx.fill();
      }

      ctx.fillStyle = day.completed ? '#5C4300' : day.frozen ? '#003575' : '#3D5270';
      ctx.font = `800 24px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.fillText(day.shortDay, dx + itemW / 2, stripY + 38);

      // Rounded polygon indicator
      drawRoundedPoly(ctx, dx + itemW / 2, stripY + 95, 30, 8, 0.08, 0.2);
      ctx.fillStyle = day.completed ? '#FFD43B' : day.frozen ? '#0D84FF' : '#C2D5EE';
      ctx.fill();

      if (day.completed) {
        // Vector checkmark
        ctx.save();
        ctx.strokeStyle = '#3B2A00';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(dx + itemW / 2 - 11, stripY + 96);
        ctx.lineTo(dx + itemW / 2 - 3, stripY + 104);
        ctx.lineTo(dx + itemW / 2 + 12, stripY + 86);
        ctx.stroke();
        ctx.restore();
      } else if (day.frozen) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 24px ${fontStack}`;
        ctx.fillText('*', dx + itemW / 2, stripY + 98);
      } else {
        ctx.beginPath();
        ctx.arc(dx + itemW / 2, stripY + 95, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
    });

    // Bottom footer message & domain pill
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 32px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('Sen de her gün çalış, okulGO Streak’ini yakala!', W / 2, 1184);

    drawRoundedRect(ctx, W / 2 - 190, 1226, 380, 62, 31);
    ctx.fillStyle = '#003B80';
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.font = `800 28px ${fontStack}`;
    ctx.fillText('okulgoai.com.tr', W / 2, 1258);

    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}

export const OkulGoStreakShareModal: React.FC<OkulGoStreakShareModalProps> = ({
  user,
  streakRefreshTick,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isNewCheckIn, setIsNewCheckIn] = useState(false);
  const [overrideCount, setOverrideCount] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const [postingTunnel, setPostingTunnel] = useState(false);
  const [postedTunnel, setPostedTunnel] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<StreakShareEventDetail>;
      setOverrideCount(
        typeof custom.detail?.streakCount === 'number' ? custom.detail.streakCount : null
      );
      setIsNewCheckIn(Boolean(custom.detail?.isNewCheckIn));
      setCopied(false);
      setPostedTunnel(false);
      setFeedback(null);
      setIsOpen(true);
    };
    window.addEventListener(OKULGO_STREAK_SHARE_EVENT, handler);
    return () => window.removeEventListener(OKULGO_STREAK_SHARE_EVENT, handler);
  }, []);

  const todayKey = getLocalDateKey();
  const localStreak = useMemo(() => loadLocalStreak(), [streakRefreshTick, isOpen]);
  const effective = getEffectiveStreakState(user, localStreak, todayKey);
  const streakCount = Math.max(1, overrideCount ?? effective.currentStreak);
  const longestStreak = Math.max(streakCount, effective.longestStreak);
  const weekDays = useMemo(
    () => buildCurrentWeekStreakDays(effective.streakDates, effective.frozenDates, todayKey),
    [effective.streakDates, effective.frozenDates, todayKey]
  );

  const milestone = getMilestoneCopy(streakCount);
  const displayName = user?.name || 'okulGO Öğrencisi';
  const gradeLabel = user?.grade || 'Ortaokul';
  const shareText = `🔥 ${streakCount} günlük okulGO Streak’e ulaştım! ${milestone.headline} Sen de katıl: https://okulgoai.com.tr`;

  const closeModal = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setIsOpen(false);
    window.setTimeout(() => {
      closingRef.current = false;
    }, 150);
  };

  if (!isOpen) return null;

  const generatePngBlob = () =>
    renderStreakCardBlob({
      streakCount,
      longestStreak,
      displayName,
      gradeLabel,
      weekDays,
      headline: milestone.headline,
      subline: milestone.subline,
    });

  const handleDownloadPng = async () => {
    setSharingImage(true);
    setFeedback(null);
    try {
      const blob = await generatePngBlob();
      if (!blob) {
        setFeedback('Kart görseli oluşturulamadı.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `okulgo-streak-${streakCount}-gun.png`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback('okulGO Streak kartı indirildi!');
    } finally {
      setSharingImage(false);
    }
  };

  const handleNativeShare = async () => {
    setSharingImage(true);
    setFeedback(null);
    try {
      const blob = await generatePngBlob();
      if (blob && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([blob], `okulgo-streak-${streakCount}-gun.png`, {
          type: 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${streakCount} Günlük okulGO Streak`,
            text: shareText,
            files: [file],
          });
          setFeedback('okulGO Streak paylaşıldı!');
          return;
        }
        await navigator.share({
          title: `${streakCount} Günlük okulGO Streak`,
          text: shareText,
          url: 'https://okulgoai.com.tr',
        });
        setFeedback('okulGO Streak paylaşıldı!');
        return;
      }
      // Fallback: download PNG + copy message
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `okulgo-streak-${streakCount}-gun.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
      await navigator.clipboard?.writeText(shareText).catch(() => {});
      setFeedback('Görsel indirildi ve paylaşım metni kopyalandı!');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setFeedback('Paylaşım iptal edildi veya desteklenmiyor. Kartı indirerek paylaşabilirsin.');
      }
    } finally {
      setSharingImage(false);
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    const a = document.createElement('a');
    a.href = waUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setFeedback('Paylaşım metni kopyalandı!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback('Metin kopyalanamadı.');
    }
  };

  const handleShareToTunnel = async () => {
    if (!user || postingTunnel || postedTunnel) return;
    setPostingTunnel(true);
    setFeedback(null);
    try {
      await publishFriendStudyActivityInFirestore({
        user,
        activityType: 'streak',
        title: `${streakCount} Günlük okulGO Streak`,
        detail: `${milestone.headline} Bugünkü serisini paylaştı!`,
        statBadge: `${streakCount} Gün`,
      });
      setPostedTunnel(true);
      setFeedback('okulGO Streak’in Sosyal Tünel’de arkadaşlarınla paylaşıldı!');
    } catch {
      setFeedback('Sosyal Tünel’e paylaşılırken bir hata oluştu.');
    } finally {
      setPostingTunnel(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#07101F]/70"
      role="dialog"
      aria-modal="true"
      aria-label="okulGO Streak Paylaşım Kartı"
      onClick={closeModal}
    >
      <div
        className="relative w-full max-w-md rounded-[34px] ultra-solid-panel border overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={closeModal}
          aria-label="Kapat"
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 m3-poly bg-[#003B80]/60 hover:bg-[#003B80] text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Official Material Design 3 Expressive Hero Card */}
        <div className="bg-[#0B57D0] dark:bg-[#0842A0] text-white px-6 pt-7 pb-6 text-center space-y-3.5 relative overflow-hidden">
          {/* Decorative rounded polygon silhouettes */}
          <svg
            viewBox="0 0 240 240"
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 w-48 h-48 text-[#5E5699]/[0.45]"
            fill="currentColor"
          >
            <path d="M120 12C139 12 146 31 163 39C180 47 200 39 211 55C222 71 209 88 214 107C219 126 234 139 228 158C222 177 201 178 189 192C177 206 177 226 158 231C139 236 125 220 107 220C89 220 75 236 56 230C37 224 41 203 29 189C17 175 -2 172 -4 152C-6 132 13 121 15 102C17 83 3 66 15 50C27 34 48 42 66 34C84 26 92 12 120 12Z" />
          </svg>
          <div className="pointer-events-none absolute -left-8 -bottom-10 w-28 h-28 m3-poly bg-[#A8C7FA]/[0.26]" />

          <div className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFDEAA] text-[#281800] text-[11px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNewCheckIn ? 'Seri Uzadı · okulGO Streak' : 'okulGO Streak'}</span>
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-2">
              <M3ScallopedIcon
                sizeClass="w-24 h-24"
                polyClass="m3-poly-12"
                outerClass="bg-white/20"
                innerClass="bg-[#FFDEAA] text-[#281800]"
              >
                <Flame className="w-11 h-11 text-[#7D5700] fill-[#F4BF50]" />
              </M3ScallopedIcon>
            </div>
            <div className="text-6xl font-extrabold leading-none tracking-tight tabular-nums">
              {streakCount}
            </div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#D3E3FD] mt-1">
              Günlük okulGO Streak
            </div>
          </div>

          <div className="relative z-10 space-y-1">
            <h3 className="text-lg font-extrabold text-white">
              {milestone.headline}
            </h3>
            <p className="text-xs font-semibold text-[#E8F0FE] max-w-xs mx-auto leading-snug">
              {milestone.subline}
            </p>
          </div>

          {/* 7-day Material 3 polygon strip */}
          <div className="relative z-10 grid grid-cols-7 gap-1.5 pt-1">
            {weekDays.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1"
              >
                <span className="text-[10px] font-bold text-[#D3E3FD]">{day.shortDay}</span>
                <div
                  className={`w-8 h-8 m3-poly flex items-center justify-center text-[11px] font-extrabold ${
                    day.completed
                      ? 'bg-[#FFDEAA] text-[#281800]'
                      : day.frozen
                      ? 'bg-[#D3E3FD] text-[#041E49]'
                      : 'bg-white/18 text-white/85'
                  }`}
                >
                  {day.completed ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : day.frozen ? (
                    <Snowflake className="w-3.5 h-3.5" />
                  ) : (
                    day.dayNumber
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Share actions body */}
        <div className="p-5 space-y-3 bg-white dark:bg-[#1C2028]">
          {feedback && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#FFDEAA] dark:bg-[#5E4200] text-[11.5px] font-bold text-[#281800] dark:text-[#FFDEAA] text-center">
              {feedback}
            </div>
          )}

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={sharingImage}
            className="w-full py-3 m3e-fab-square bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#C2D9FF] text-white dark:text-[#062E6F] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
          >
            {sharingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            <span>Streak Kartını Paylaş</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="py-2.5 px-2 rounded-[22px] bg-[#D3E3FD] hover:bg-[#C2D7FA] dark:bg-[#0842A0] dark:hover:bg-[#0E51BD] text-[#041E49] dark:text-[#D3E3FD] text-[11px] font-extrabold flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="w-8 h-8 m3-poly-12 bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F] flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={sharingImage}
              className="py-2.5 px-2 rounded-[22px] bg-[#E5DEFF] hover:bg-[#D5CBFF] dark:bg-[#463E7F] dark:hover:bg-[#554C96] text-[#1A124F] dark:text-[#E5DEFF] text-[11px] font-extrabold flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="w-8 h-8 m3-poly bg-[#5E5699] dark:bg-[#C9BFFF] text-white dark:text-[#2F2767] flex items-center justify-center">
                <Download className="w-4 h-4" />
              </span>
              <span>PNG İndir</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="py-2.5 px-2 rounded-[22px] bg-[#FFDEAA] hover:bg-[#F5CE8D] dark:bg-[#5E4200] dark:hover:bg-[#735104] text-[#281800] dark:text-[#FFDEAA] text-[11px] font-extrabold flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span
                className={`w-8 h-8 m3-poly-7 flex items-center justify-center ${
                  copied
                    ? 'bg-[#0B57D0] dark:bg-[#A8C7FA] text-white dark:text-[#062E6F]'
                    : 'bg-[#7D5700] dark:bg-[#F4BF50] text-white dark:text-[#281800]'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </span>
              <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
          </div>

          {user && (
            <button
              type="button"
              onClick={handleShareToTunnel}
              disabled={postingTunnel || postedTunnel}
              className={`w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                postedTunnel
                  ? 'bg-[#FFF2B8] dark:bg-[#3A2E07] text-[#5C4300] dark:text-[#FFE88A]'
                  : 'bg-[#EDF4FF] dark:bg-[#1A2F52] hover:bg-[#DCEBFF] dark:hover:bg-[#223B66] text-[#0D84FF] dark:text-[#7CC8FF]'
              }`}
            >
              {postingTunnel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : postedTunnel ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Users className="w-3.5 h-3.5" />
              )}
              <span>
                {postedTunnel ? 'Sosyal Tünel’de Paylaşıldı' : 'Arkadaşlarınla Sosyal Tünel’de Paylaş'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
