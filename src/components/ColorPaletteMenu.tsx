import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import {
  SITE_COLOR_PALETTES,
  SiteColorPaletteId,
  getSiteColorPalette,
} from '../utils/colorPalette';

interface ColorPaletteMenuProps {
  paletteId: SiteColorPaletteId;
  onSelectPalette: (id: SiteColorPaletteId) => void;
  buttonSizeClass?: string;
}

export const ColorPaletteMenu: React.FC<ColorPaletteMenuProps> = ({
  paletteId,
  onSelectPalette,
  buttonSizeClass = 'w-8 h-8 sm:w-9 sm:h-9',
}) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const activePalette = getSiteColorPalette(paletteId);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Renk Paleti: ${activePalette.label}`}
        aria-expanded={open}
        title={`Tema Rengi (${activePalette.label})`}
        className={`relative ${buttonSizeClass} rounded-full inline-flex items-center justify-center cursor-pointer transition-colors shrink-0 border ${
          open
            ? 'bg-[#0D84FF] text-white border-[#0D84FF] shadow-md'
            : 'soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-700 dark:text-slate-200'
        }`}
      >
        <Palette className="w-4 h-4 shrink-0" />
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#151F32]"
          style={{ backgroundColor: activePalette.swatchHex }}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Site Renk Paleti Seçimi"
          className="absolute right-0 mt-2.5 w-[256px] sm:w-[272px] rounded-3xl border ultra-solid-panel shadow-2xl p-3.5 z-50"
        >
          <div className="flex items-center justify-between mb-2.5 px-1">
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Renk Paleti
              </div>
              <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                Sitenin görünümünü 6 renkten seç
              </div>
            </div>
            <span className="text-[10.5px] font-bold text-[#0D84FF] dark:text-sky-400">
              {activePalette.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {SITE_COLOR_PALETTES.map((item) => {
              const isSelected = item.id === paletteId;
              const isMono = item.id === 'mono';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPalette(item.id)}
                  title={`${item.label} · ${item.hint}`}
                  className={`group flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/95 dark:bg-white/15 border-[#0D84FF] shadow-sm ring-1 ring-[#0D84FF]/35'
                      : 'soft-glass-sub border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 ${
                      isMono ? 'border-2 border-white ring-1 ring-zinc-400' : 'border border-white/70'
                    }`}
                    style={
                      isMono
                        ? {
                            background:
                              'linear-gradient(135deg, #18181B 52%, #E4E4E7 52%)',
                          }
                        : { backgroundColor: item.swatchHex }
                    }
                  >
                    {isSelected && (
                      <Check
                        className={`w-3.5 h-3.5 stroke-[3] ${
                          isMono ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]' : 'text-white'
                        }`}
                      />
                    )}
                  </span>
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {paletteId === 'mono' && (
            <div className="mt-2.5 pt-2 border-t border-slate-200/80 text-[10.5px] font-medium text-slate-600 text-center">
              Açık siyah-beyaz tonlama aktif (koyu mod değil)
            </div>
          )}
        </div>
      )}
    </div>
  );
};
