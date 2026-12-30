import React from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir yükleme hatası oluştu.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[okulGO Runtime Error]', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearCacheAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore cleanup failures
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="min-h-screen flex items-center justify-center p-6 soft-glass-viewport text-[#0F1E36] dark:text-[#EAF2FF]">
        <div className="max-w-md w-full rounded-[28px] soft-glass-card border p-6 text-center space-y-4">
          <h1 className="text-lg font-extrabold tracking-tight">
            Sayfa yüklenirken bir sorun oluştu
          </h1>
          <p className="text-sm text-[#415572] dark:text-[#B4C8E6]">
            Tarayıcı önbelleği eski sürümden kalmış olabilir. Sayfayı yenileyip tekrar deneyebilirsin.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-full bg-[#0B69E3] hover:bg-[#0854BA] text-white text-sm font-bold cursor-pointer"
            >
              Sayfayı Yenile
            </button>
            <button
              type="button"
              onClick={this.handleClearCacheAndReload}
              className="px-5 py-2.5 rounded-full hyper-capsule-glass text-sm font-bold cursor-pointer"
            >
              Önbelleği Temizle
            </button>
          </div>
        </div>
      </div>
    );
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const lastReload = Number(sessionStorage.getItem('okulgo_preload_reload_ts') || '0');
      if (Date.now() - lastReload < 15000) return;
      sessionStorage.setItem('okulgo_preload_reload_ts', String(Date.now()));
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }
    window.location.reload();
  });
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let hasReloadedForSW = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || hasReloadedForSW) return;
    try {
      const lastReload = Number(sessionStorage.getItem('okulgo_sw_reload_ts') || '0');
      if (Date.now() - lastReload < 15000) return;
      sessionStorage.setItem('okulgo_sw_reload_ts', String(Date.now()));
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }
    hasReloadedForSW = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check for a fresh deployment immediately and whenever the user returns to the tab.
      registration.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {});
        }
      });
      window.setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
