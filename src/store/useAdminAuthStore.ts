import { create } from 'zustand';
import { apiLogin, type AdminUser } from '../lib/adminApi';
import type { OnboardingStatus } from '../types/onboarding';
import { identifyUser, resetUser } from '../lib/analytics';

const STORAGE_KEY = 'mentoring-admin-session';

interface StoredSession {
  token: string;
  expiresAt: number;
  user: AdminUser;
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session: StoredSession = JSON.parse(raw);
    if (typeof session.token !== 'string' || typeof session.expiresAt !== 'number' || !session.user) return null;
    if (Date.now() >= session.expiresAt) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

interface AdminAuthState {
  token: string | null;
  expiresAt: number | null;
  user: AdminUser | null;
  loggingIn: boolean;
  login: (credential: string) => Promise<void>;
  logout: () => void;
  /** For a 401 from background work: signs out only if `failedToken` is still
   *  the stored one, otherwise adopts the newer session from another tab. */
  expire: (failedToken: string) => void;
  /** Keeps the stored session in sync after onboarding is completed/skipped,
   *  so OnboardingGate stops redirecting without a re-login. */
  setOnboardingStatus: (status: OnboardingStatus) => void;
}

export const useAdminAuthStore = create<AdminAuthState>((set, get) => {
  const stored = readStoredSession();
  if (stored) identifyUser(stored.user);
  return {
    token: stored?.token ?? null,
    expiresAt: stored?.expiresAt ?? null,
    user: stored?.user ?? null,
    loggingIn: false,

    login: async (credential) => {
      set({ loggingIn: true });
      try {
        const session = await apiLogin(credential);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        set({ token: session.token, expiresAt: session.expiresAt, user: session.user });
        identifyUser(session.user);
      } finally {
        set({ loggingIn: false });
      }
    },

    expire: (failedToken) => {
      const current = readStoredSession();
      if (current && current.token !== failedToken) {
        set({ token: current.token, expiresAt: current.expiresAt, user: current.user });
        return;
      }
      get().logout();
    },

    logout: () => {
      localStorage.removeItem(STORAGE_KEY);
      set({ token: null, expiresAt: null, user: null });
      resetUser();
    },

    setOnboardingStatus: (status) => {
      const { token, expiresAt, user } = get();
      if (!token || !expiresAt || !user) return;
      const nextUser = { ...user, onboardingStatus: status };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt, user: nextUser }));
      set({ user: nextUser });
    },
  };
});
