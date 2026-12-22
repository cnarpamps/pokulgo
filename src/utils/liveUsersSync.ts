import { ActiveSessionInfo, User } from '../types';

type LiveUpdateListener = () => void;

export interface AdminUsersLiveSnapshot {
  reason?: string;
  users: User[];
  activeSessions: ActiveSessionInfo[];
  onlineCount: number;
  verifiedCount?: number;
  unverifiedCount?: number;
  ts?: number;
}

export type StreamConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

const SYNC_STORAGE_KEY = 'okulgo_users_sync_ts';
const LOCAL_EVENT_NAME = 'okulgo:users-updated';
const BROADCAST_CHANNEL_NAME = 'okulgo_users_live_v1';

const listeners = new Set<LiveUpdateListener>();
let broadcastChannel: BroadcastChannel | null = null;
let globalListenersAttached = false;

function triggerAllListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber callback error
    }
  });
}

function handleStorageSync(e: StorageEvent) {
  if (e.key === SYNC_STORAGE_KEY) {
    triggerAllListeners();
  }
}

function handleLocalEvent() {
  triggerAllListeners();
}

function handleVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    triggerAllListeners();
  }
}

function ensureBroadcastChannel() {
  if (broadcastChannel || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return;
  }
  try {
    broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    broadcastChannel.onmessage = () => {
      triggerAllListeners();
    };
  } catch {
    broadcastChannel = null;
  }
}

function attachGlobalWindowListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;
  ensureBroadcastChannel();
  window.addEventListener(LOCAL_EVENT_NAME, handleLocalEvent);
  window.addEventListener('storage', handleStorageSync);
  window.addEventListener('focus', handleLocalEvent);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
}

function detachGlobalWindowListenersIfEmpty() {
  if (listeners.size > 0 || !globalListenersAttached || typeof window === 'undefined') {
    return;
  }
  globalListenersAttached = false;
  window.removeEventListener(LOCAL_EVENT_NAME, handleLocalEvent);
  window.removeEventListener('storage', handleStorageSync);
  window.removeEventListener('focus', handleLocalEvent);
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
  if (broadcastChannel) {
    try {
      broadcastChannel.close();
    } catch {
      // ignore
    }
    broadcastChannel = null;
  }
}

export function notifyLocalUsersUpdated(reason = 'local'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, `${Date.now()}:${reason}`);
  } catch {
    // ignore storage errors
  }
  try {
    ensureBroadcastChannel();
    broadcastChannel?.postMessage({ reason, ts: Date.now() });
  } catch {
    // ignore channel errors
  }
  try {
    window.dispatchEvent(new CustomEvent(LOCAL_EVENT_NAME, { detail: { reason, ts: Date.now() } }));
  } catch {
    // ignore
  }
}

export function subscribeToLiveUsersUpdates(onUpdate: LiveUpdateListener): () => void {
  listeners.add(onUpdate);
  attachGlobalWindowListeners();

  return () => {
    listeners.delete(onUpdate);
    detachGlobalWindowListenersIfEmpty();
  };
}

/**
 * Static-hosting-safe stream stub: cross-tab sync works via BroadcastChannel & localStorage,
 * without opening broken /ws/live or /api/admin/users/stream connections on Netlify.
 */
export function subscribeToAdminUsersStream(
  _token: string,
  _onSnapshot: (snapshot: AdminUsersLiveSnapshot) => void,
  onStatusChange?: (status: StreamConnectionStatus) => void
): () => void {
  onStatusChange?.('live');
  return () => {
    onStatusChange?.('offline');
  };
}
