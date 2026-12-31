import React, { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, Volume2, VolumeX, RotateCcw, ArrowRight } from 'lucide-react';

interface IntroModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const INTRO_VIDEO_PATH = '/assets/aistudio/okulgo-tum-ozellikler-60sn_f477c1ff.mp4';

export const IntroModal: React.FC<IntroModalProps> = ({ isOpen, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [soundBlockedByBrowser, setSoundBlockedByBrowser] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!isOpen || !vid) return;

    setHasEnded(false);
    vid.currentTime = 0;

    const startPlayback = async () => {
      try {
        vid.muted = false;
        setIsMuted(false);
        setSoundBlockedByBrowser(false);
        await vid.play();
        setIsPlaying(true);
      } catch {
        // Fallback to muted autoplay if browser blocks sound prior to user gesture
        vid.muted = true;
        setIsMuted(true);
        setSoundBlockedByBrowser(true);
        try {
          await vid.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    };

    startPlayback();

    return () => {
      vid.pause();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTogglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (hasEnded) {
      setHasEnded(false);
      vid.currentTime = 0;
    }
    if (vid.paused) {
      try {
        await vid.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setSoundBlockedByBrowser(false);
    }
  };

  const handleReplay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    setHasEnded(false);
    vid.currentTime = 0;
    try {
      await vid.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="okulGO Tüm Özellikler Tanıtım Videosu"
      className="fixed inset-0 z-[100] bg-[#070B14] flex items-center justify-center p-4 sm:p-6 print:hidden"
    >
      <div
        className="relative rounded-[32px] bg-white dark:bg-[#151F32] shadow-none border border-[#C4D1E6] dark:border-[#26354E] overflow-visible flex flex-col"
        style={{
          width: 'min(92vw, 900px)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tanıtımı kapat"
          title="Tanıtımı kapat (Esc)"
          className="absolute -top-3.5 -right-3.5 sm:-top-4 sm:-right-4 z-[110] w-10 h-10 sm:w-11 sm:h-11 rounded-full soft-glass-card hover:bg-[#DCE7FA] dark:hover:bg-[#1D2A42] text-[#283B54] dark:text-white shadow-none flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
        </button>

        <div className="rounded-[32px] overflow-hidden">
          <div className="relative aspect-video w-full bg-slate-950">
            <video
              ref={videoRef}
              src={INTRO_VIDEO_PATH}
              autoPlay
              playsInline
              preload="metadata"
              onPlay={() => {
                setIsPlaying(true);
                setHasEnded(false);
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                setHasEnded(true);
              }}
              className="w-full h-full object-cover block"
            />

            {soundBlockedByBrowser && isMuted && (
              <button
                type="button"
                onClick={() => {
                  const vid = videoRef.current;
                  if (vid) {
                    vid.muted = false;
                    setIsMuted(false);
                    setSoundBlockedByBrowser(false);
                    if (vid.paused) vid.play().catch(() => {});
                  }
                }}
                className="absolute top-4 left-4 px-4 py-2 rounded-full soft-glass-card text-[#0D1B2A] dark:text-white text-xs font-bold inline-flex items-center gap-2 shadow-none transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#0D84FF]" />
                <span>Sesi Aç</span>
              </button>
            )}
          </div>

          <div className="px-4 sm:px-6 py-3.5 bg-[#EFF4FF] dark:bg-[#111827] border-t border-[#C4D1E6] dark:border-[#1F2A3E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-4 py-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#0D84FF]" /> : <Play className="w-3.5 h-3.5 text-[#0D84FF]" />}
                <span>{isPlaying ? 'Duraklat' : 'Oynat'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="px-4 py-2 rounded-full soft-glass-sub hover:bg-[#D0DFF7] dark:hover:bg-[#26354E] text-[#16263D] dark:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0D84FF]" />
                )}
                <span>{isMuted ? 'Sesi Aç' : 'Sesi Kıs'}</span>
              </button>

              {hasEnded && (
                <button
                  type="button"
                  onClick={handleReplay}
                  className="px-4 py-2 rounded-full bg-sky-100 dark:bg-[#1D2A42] border border-sky-200 dark:border-[#2D4060] text-[#0D84FF] dark:text-sky-400 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tekrar İzle</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-none"
            >
              <span>{hasEnded ? "okulGO'ya Başla" : 'Tanıtımı Geç'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
