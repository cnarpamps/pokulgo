import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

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

createRoot(document.getElementById('root')!).render(<App />);
