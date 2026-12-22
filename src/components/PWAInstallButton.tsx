import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'drawer';
  isUltraActive?: boolean;
  onActionTaken?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  isUltraActive = false,
  onActionTaken,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      onActionTaken?.();
      return;
    }
    setShowGuideModal(true);
  };

  if (variant === 'header' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full p-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isIOS ? 'Ana Ekrana Ekle (iOS)' : 'Uygulamayı Cihaza Yükle'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          title={isIOS ? 'Ana Ekrana Ekle' : 'okulGO AI Uygulamasını Yükle'}
          className={`h-8 sm:h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
            isUltraActive
              ? 'bg-sky-900 hover:bg-sky-800 text-sky-100 border-sky-700'
              : 'bg-sky-100 dark:bg-[#1D2A42] hover:bg-[#0D84FF] text-[#0D84FF] dark:text-sky-300 hover:text-white border-sky-200 dark:border-[#2D4060]'
          }`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">
            {isIOS ? 'Ana Ekrana Ekle' : 'Uygulamayı Yükle'}
          </span>
        </button>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#070B14] p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-[30px] bg-white dark:bg-[#151F32] border border-slate-200 dark:border-[#26354E] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 text-[#0D84FF] dark:bg-[#1D2A42] dark:text-sky-400 flex items-center justify-center shrink-0">
                  {isIOS ? <Share className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {isIOS ? 'iPhone / iPad’e Yükle' : 'okulGO AI’yı Yükle'}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Uygulama gibi tam ekran kullan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Kapat"
                className="p-1.5 rounded-full soft-glass-sub hover:bg-slate-200 dark:hover:bg-[#26354E] text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>
                  Safari alt araç çubuğundaki <strong>Paylaş</strong> simgesine dokun.
                </li>
                <li>
                  Aşağı kaydır ve <strong>Ana Ekrana Ekle</strong> seçeneğine dokun.
                </li>
                <li>
                  Sağ üstten <strong>Ekle</strong> butonuna bas.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>
                  Tarayıcının sağ üst köşesindeki <strong>⋮ (Üç Nokta)</strong> menüsüne dokun.
                </li>
                <li>
                  <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğini seç.
                </li>
                <li>
                  Açılan pencerede <strong>Yükle</strong> butonuna basarak ana ekrana ekle.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-full bg-[#0D84FF] hover:bg-[#006EE6] text-white text-xs font-bold cursor-pointer transition-colors shadow-md"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
};
