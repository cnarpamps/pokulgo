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

    // Vibrant Duolingo-inspired warm sunset gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FF7A00');
    bgGrad.addColorStop(0.5, '#FF4D2A');
    bgGrad.addColorStop(1, '#E11D48');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft decorative radial glow circles (zero harsh lines)
    const glow1 = ctx.createRadialGradient(W * 0.2, H * 0.18, 20, W * 0.2, H * 0.18, 420);
    glow1.addColorStop(0, 'rgba(255, 232, 120, 0.45)');
    glow1.addColorStop(1, 'rgba(255, 232, 120, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.85, H * 0.8, 20, W * 0.85, H * 0.8, 440);
    glow2.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    glow2.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Top brand pill
    ctx.save();
    drawRoundedRect(ctx, W / 2 - 210, 96, 420, 74, 37);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥 okulGO Streak', W / 2, 133);
    ctx.restore();

    // Central glossy glass badge
    ctx.save();
    drawRoundedRect(ctx, 84, 230, W - 168, 860, 56);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.restore();

    // Giant flame circle emblem
    ctx.save();
    const emblemGrad = ctx.createLinearGradient(W / 2 - 90, 290, W / 2 + 90, 470);
    emblemGrad.addColorStop(0, '#FFB020');
    emblemGrad.addColorStop(1, '#FF4D00');
    ctx.fillStyle = emblemGrad;
    ctx.beginPath();
    ctx.arc(W / 2, 380, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '90px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔥', W / 2, 385);
    ctx.restore();

    // Giant streak number
    ctx.fillStyle = '#EA580C';
    ctx.font = '900 184px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(params.streakCount), W / 2, 578);

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 44px system-ui, -apple-system, sans-serif';
    ctx.fillText('GÜNLÜK OKULGO STREAK', W / 2, 682);

    // Headline + subline
    ctx.fillStyle = '#EA580C';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(params.headline, W / 2, 748);

    ctx.fillStyle = '#475569';
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${params.displayName} · ${params.gradeLabel} · En Uzun: ${params.longestStreak} Gün`, W / 2, 804);

    // 7-day strip inside card
    const stripY = 885;
    const itemW = 104;
    const gap = 16;
    const totalStripW = params.weekDays.length * itemW + (params.weekDays.length - 1) * gap;
    const startX = (W - totalStripW) / 2;

    params.weekDays.forEach((day, idx) => {
      const dx = startX + idx * (itemW + gap);
      drawRoundedRect(ctx, dx, stripY, itemW, 138, 28);
      if (day.completed) {
        ctx.fillStyle = '#FFEDD5';
        ctx.fill();
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (day.frozen) {
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
      }

      ctx.fillStyle = day.completed ? '#C2410C' : day.frozen ? '#0369A1' : '#64748B';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(day.shortDay, dx + itemW / 2, stripY + 38);

      ctx.beginPath();
      ctx.arc(dx + itemW / 2, stripY + 90, 28, 0, Math.PI * 2);
      ctx.fillStyle = day.completed ? '#EA580C' : day.frozen ? '#0D84FF' : '#CBD5E1';
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText(day.completed ? '✓' : day.frozen ? '❄' : '·', dx + itemW / 2, stripY + 92);
    });

    // Bottom footer message & domain
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sen de her gün çalış, okulGO Streak’ini yakala!', W / 2, 1175);

    drawRoundedRect(ctx, W / 2 - 185, 1218, 370, 62, 31);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('okulgoai.com.tr', W / 2, 1250);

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
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="okulGO Streak Paylaşım Kartı"
      onClick={closeModal}
    >
      <div
        className="relative w-full max-w-md rounded-[32px] ultra-solid-panel border border-white/40 dark:border-white/15 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={closeModal}
          aria-label="Kapat"
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Duolingo-style celebratory hero card */}
        <div className="bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 text-white px-6 pt-7 pb-6 text-center space-y-3.5 relative overflow-hidden">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 border border-white/35 text-[11px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNewCheckIn ? 'Seri Uzadı · okulGO Streak' : 'okulGO Streak'}</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-white/25 border-2 border-white/50 flex items-center justify-center shadow-lg mb-1">
              <Flame className="w-11 h-11 text-white fill-amber-200" />
            </div>
            <div className="text-6xl font-black leading-none tracking-tight tabular-nums drop-shadow-sm">
              {streakCount}
            </div>
            <div className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-100 mt-1">
              Günlük okulGO Streak
            </div>
          </div>

          <div className="space-y-0.5">
            <h3 className="text-lg font-extrabold">
              {milestone.emoji} {milestone.headline}
            </h3>
            <p className="text-xs font-semibold text-orange-50/95 max-w-xs mx-auto">
              {milestone.subline}
            </p>
          </div>

          {/* 7-day flame strip */}
          <div className="grid grid-cols-7 gap-1.5 pt-2">
            {weekDays.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1"
              >
                <span className="text-[10px] font-bold text-white/90">{day.shortDay}</span>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                    day.completed
                      ? 'bg-white text-orange-600 shadow-sm'
                      : day.frozen
                      ? 'bg-sky-200 text-sky-800'
                      : 'bg-white/20 text-white/75'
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
        <div className="p-5 space-y-3">
          {feedback && (
            <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300 text-center">
              {feedback}
            </div>
          )}

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={sharingImage}
            className="w-full py-3 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60 transition-colors"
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
              className="py-2.5 px-2 rounded-2xl soft-glass-sub hover:border-emerald-500 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={sharingImage}
              className="py-2.5 px-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-slate-100 text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 text-[#0D84FF]" />
              <span>PNG İndir</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="py-2.5 px-2 rounded-2xl soft-glass-sub hover:border-[#0D84FF] text-slate-800 dark:text-slate-100 text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4 text-[#0D84FF]" />
              )}
              <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
          </div>

          {user && (
            <button
              type="button"
              onClick={handleShareToTunnel}
              disabled={postingTunnel || postedTunnel}
              className={`w-full py-2.5 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                postedTunnel
                  ? 'bg-emerald-100 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'soft-glass-sub hover:border-[#0D84FF] text-[#0D84FF] dark:text-sky-300'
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
