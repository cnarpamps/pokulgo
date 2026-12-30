import React, { useEffect, useState } from 'react';
import type { RobiAvatarAccessoryId, RobiAvatarAuraId, RobiAvatarConfig, User } from '../types';
import {
  DEFAULT_ROBI_AVATAR_CONFIG,
  ROBI_AVATAR_CHANGED_EVENT,
  getRobiColorPreset,
  getRobiFrameOption,
  loadSavedRobiAvatarConfig,
  sanitizeRobiAvatarConfig,
} from '../utils/robiAvatar';

interface RobiMascotIconProps {
  className?: string;
  avatarConfig?: RobiAvatarConfig;
  useUserAvatar?: boolean;
  polyBackdrop?: boolean;
}

function useIsNewYearClassActive(): boolean {
  const [active, setActive] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('newyear')
  );

  useEffect(() => {
    const sync = () => {
      setActive(document.documentElement.classList.contains('newyear'));
    };
    sync();
    window.addEventListener('okulgo:newyear-changed', sync);
    return () => window.removeEventListener('okulgo:newyear-changed', sync);
  }, []);

  return active;
}

function useActiveRobiConfig(explicit?: RobiAvatarConfig, useUserAvatar = true): RobiAvatarConfig {
  const [stored, setStored] = useState<RobiAvatarConfig>(() =>
    explicit ? sanitizeRobiAvatarConfig(explicit) : useUserAvatar ? loadSavedRobiAvatarConfig() : DEFAULT_ROBI_AVATAR_CONFIG
  );

  useEffect(() => {
    if (explicit) {
      setStored(sanitizeRobiAvatarConfig(explicit));
      return;
    }
    if (!useUserAvatar) {
      setStored(DEFAULT_ROBI_AVATAR_CONFIG);
      return;
    }
    setStored(loadSavedRobiAvatarConfig());
    const handler = (e: Event) => {
      const custom = e as CustomEvent<RobiAvatarConfig>;
      if (custom?.detail) {
        setStored(sanitizeRobiAvatarConfig(custom.detail));
      } else {
        setStored(loadSavedRobiAvatarConfig());
      }
    };
    window.addEventListener(ROBI_AVATAR_CHANGED_EVENT, handler);
    return () => window.removeEventListener(ROBI_AVATAR_CHANGED_EVENT, handler);
  }, [explicit, useUserAvatar]);

  return explicit ? sanitizeRobiAvatarConfig(explicit) : stored;
}

function renderAccessoryOverlay(accessory: RobiAvatarAccessoryId) {
  switch (accessory) {
    case 'grad_cap':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          {/* Graduation Cap */}
          <polygon points="50,2 86,16 50,29 14,16" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M29,21 L29,31 Q50,37 71,31 L71,21 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
          <line x1="80" y1="18" x2="83" y2="36" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="83" cy="38" r="3.4" fill="#FBBF24" />
        </svg>
      );
    case 'crown':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          <path
            d="M24,26 L21,8 L37,18 L50,4 L63,18 L79,8 L76,26 Z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="18" r="2.8" fill="#0D84FF" />
          <circle cx="33" cy="20" r="2.1" fill="#F43F5E" />
          <circle cx="67" cy="20" r="2.1" fill="#10B981" />
        </svg>
      );
    case 'headphones':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible drop-shadow-sm"
          aria-hidden="true"
        >
          {/* Outer headband arching cleanly above Robi's head */}
          <path
            d="M2,42 C0,9 18,0 50,0 C82,0 100,9 98,42"
            fill="none"
            stroke="#0F172A"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M2.5,42 C0.5,10 19,1.2 50,1.2 C81,1.2 99.5,10 97.5,42"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.0"
            strokeLinecap="round"
          />
          {/* Top cushioned arch */}
          <path
            d="M34,2.2 Q50,-0.6 66,2.2"
            fill="none"
            stroke="#1E293B"
            strokeWidth="5.8"
            strokeLinecap="round"
          />
          {/* Left earcup hugging outer cheek edge (away from face) */}
          <rect x="3.2" y="41" width="3.8" height="18" rx="1.9" fill="#38BDF8" />
          <rect x="-4.5" y="39" width="9.5" height="22" rx="4.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="-2.2" y="44.5" width="2.8" height="11" rx="1.4" fill="#38BDF8" />
          {/* Right earcup hugging outer cheek edge (away from face) */}
          <rect x="93.0" y="41" width="3.8" height="18" rx="1.9" fill="#38BDF8" />
          <rect x="95.0" y="39" width="9.5" height="22" rx="4.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="99.4" y="44.5" width="2.8" height="11" rx="1.4" fill="#38BDF8" />
        </svg>
      );
    case 'sunglasses':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          <rect x="24" y="34" width="22" height="14" rx="4.5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.8" />
          <rect x="54" y="34" width="22" height="14" rx="4.5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.8" />
          <line x1="46" y1="39" x2="54" y2="39" stroke="#F8FAFC" strokeWidth="2.2" />
          <line x1="27" y1="37" x2="34" y2="44" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <line x1="57" y1="37" x2="64" y2="44" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    case 'star_glasses':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          <polygon
            points="35,28 38,36 47,36 40,41 43,49 35,44 27,49 30,41 23,36 32,36"
            fill="#FBBF24"
            stroke="#92400E"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon
            points="65,28 68,36 77,36 70,41 73,49 65,44 57,49 60,41 53,36 62,36"
            fill="#FBBF24"
            stroke="#92400E"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line x1="43" y1="39" x2="57" y2="39" stroke="#92400E" strokeWidth="2" />
        </svg>
      );
    case 'beanie':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          <circle cx="50" cy="8" r="6" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.8" />
          <path d="M23,28 C23,12 77,12 77,28 Z" fill="#FB7185" stroke="#9F1239" strokeWidth="2" />
          <rect x="20" y="24" width="60" height="8" rx="4" fill="#F43F5E" stroke="#9F1239" strokeWidth="2" />
        </svg>
      );
    case 'newyear_beanie':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible drop-shadow-sm"
          aria-hidden="true"
        >
          {/* Pompom */}
          <circle cx="50" cy="-6.2" r="5.8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.9" />
          <circle cx="47.8" cy="-7.6" r="1.2" fill="#DCEBFF" />
          <circle cx="52.2" cy="-4.8" r="1.0" fill="#DCEBFF" />
          {/* Red crown */}
          <path d="M13.5,16 C13.5,1 30,-3.5 50,-3.5 C70,-3.5 86.5,1 86.5,16 Z" fill="#E5383B" />
          {/* Soft cream/white band */}
          <path d="M13.7,15.2 C14.1,13.6 14.7,12.3 15.4,11.2 L84.6,11.2 C85.3,12.3 85.9,13.6 86.3,15.2 Z" fill="#FFF5F5" />
          {/* Bright green band */}
          <path d="M15.4,11.2 C16.4,9.2 17.8,7.6 19.6,6.5 L80.4,6.5 C82.2,7.6 83.6,9.2 84.6,11.2 Z" fill="#2ED47A" />
          {/* Ribbed green cuff */}
          <rect x="8.5" y="14.5" width="83" height="10" rx="4.6" fill="#2ED47A" />
          <path
            d="M15,16.2 V22.8 M22,16.2 V22.8 M29,16.2 V22.8 M36,16.2 V22.8 M43,16.2 V22.8 M50,16.2 V22.8 M57,16.2 V22.8 M64,16.2 V22.8 M71,16.2 V22.8 M78,16.2 V22.8 M85,16.2 V22.8"
            stroke="#1E9E5A"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      );
    case 'bowtie':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-sm"
          aria-hidden="true"
        >
          <polygon points="33,66 49,73 33,80" fill="#E11D48" stroke="#881337" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="67,66 51,73 67,80" fill="#E11D48" stroke="#881337" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="50" cy="73" r="4" fill="#FB7185" stroke="#881337" strokeWidth="1.8" />
        </svg>
      );
    default:
      return null;
  }
}

function renderAuraOverlay(aura: RobiAvatarAuraId) {
  switch (aura) {
    case 'sparkle':
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <path d="M14,22 L16,14 L18,22 L26,24 L18,26 L16,34 L14,26 L6,24 Z" fill="#FBBF24" />
          <path d="M84,18 L85.5,12 L87,18 L93,19.5 L87,21 L85.5,27 L84,21 L78,19.5 Z" fill="#38BDF8" />
          <path d="M85,78 L86.5,73 L88,78 L93,79.5 L88,81 L86.5,86 L85,81 L80,79.5 Z" fill="#FBBF24" />
        </svg>
      );
    case 'flame':
      return (
        <span
          className="absolute -inset-1 rounded-full border-2 border-orange-400/75 shadow-[0_0_16px_rgba(249,115,22,0.55)] pointer-events-none animate-pulse"
          aria-hidden="true"
        />
      );
    case 'star':
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <circle cx="12" cy="24" r="3" fill="#FBBF24" />
          <circle cx="88" cy="24" r="3.5" fill="#FBBF24" />
          <circle cx="15" cy="78" r="2.5" fill="#38BDF8" />
          <circle cx="86" cy="76" r="2.8" fill="#A78BFA" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <path
            d="M84,26 C81,22 75,24 75,29 C75,34 84,39 84,39 C84,39 93,34 93,29 C93,24 87,22 84,26 Z"
            fill="#F43F5E"
          />
          <path
            d="M15,72 C13,69 9,70 9,74 C9,77 15,81 15,81 C15,81 21,77 21,74 C21,70 17,69 15,72 Z"
            fill="#FB7185"
          />
        </svg>
      );
    case 'rainbow':
      return (
        <span
          className="absolute -inset-0.5 rounded-full bg-gradient-to-tr from-sky-400/25 via-fuchsia-400/20 to-amber-300/25 border border-white/60 pointer-events-none"
          aria-hidden="true"
        />
      );
    default:
      return null;
  }
}

export const RobiMascotIcon: React.FC<RobiMascotIconProps> = ({
  className = 'w-8 h-9',
  avatarConfig,
  useUserAvatar = true,
  polyBackdrop = false,
}) => {
  const cfg = useActiveRobiConfig(avatarConfig, useUserAvatar);
  const isNewYearActive = useIsNewYearClassActive();
  const effectiveAccessory: RobiAvatarAccessoryId =
    cfg.accessory === 'none' && isNewYearActive ? 'newyear_beanie' : cfg.accessory;
  const colorPreset = getRobiColorPreset(cfg.colorPreset);
  const polyBg =
    cfg.colorPreset === 'azure'
      ? isNewYearActive
        ? 'bg-[#C4EED0] dark:bg-[#0F5223]'
        : 'bg-[#D3E7FF] dark:bg-[#0C4388]'
      : colorPreset.badgeBgClass;

  return (
    <span className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {polyBackdrop && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full transition-colors duration-200 ${polyBg}`}
        />
      )}
      <span
        className={`relative z-10 inline-flex items-center justify-center ${
          polyBackdrop ? 'w-[78%] h-[78%]' : 'w-full h-full'
        }`}
      >
        {renderAuraOverlay(cfg.aura)}
        <img
          src="/assets/robi-mascot.png"
          alt="Robi"
          decoding="async"
          style={colorPreset.cssFilter !== 'none' ? { filter: colorPreset.cssFilter } : undefined}
          className="w-full h-full object-contain transition-all duration-200"
        />
        {renderAccessoryOverlay(effectiveAccessory)}
      </span>
    </span>
  );
};

interface RobiUserAvatarProps {
  user?: Pick<User, 'name' | 'avatarConfig' | 'role'> | null;
  avatarConfig?: RobiAvatarConfig;
  sizeClass?: string;
  showFrame?: boolean;
  className?: string;
}

export const RobiUserAvatar: React.FC<RobiUserAvatarProps> = ({
  user,
  avatarConfig,
  sizeClass = 'w-9 h-9',
  showFrame = true,
  className = '',
}) => {
  const cfg = sanitizeRobiAvatarConfig(avatarConfig || user?.avatarConfig);
  const frameOpt = getRobiFrameOption(cfg.frame);
  const colorPreset = getRobiColorPreset(cfg.colorPreset);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl overflow-visible shrink-0 ${sizeClass} ${
        showFrame ? `${frameOpt.frameClass} ${colorPreset.glowClass}` : ''
      } ${className}`}
    >
      <RobiMascotIcon
        avatarConfig={cfg}
        useUserAvatar={false}
        className="w-[82%] h-[82%]"
      />
    </div>
  );
};
