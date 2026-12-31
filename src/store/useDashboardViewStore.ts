import { create } from 'zustand';

/**
 * Which dashboard an account is looking at. Admins can pick admin / user
 * (and mentor when they are one); verified mentors pick mentor / user;
 * everyone else is always 'user'. AdminPage resolves the pick against what
 * the account may see (`resolveDashboardView`).
 */
export type DashboardView = 'admin' | 'mentor' | 'user';

const STORAGE_KEY = 'dashboard-view';

function readStoredView(): DashboardView | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'admin' || v === 'mentor' || v === 'user' ? v : null;
  } catch {
    return null;
  }
}

interface DashboardViewState {
  /** The explicit choice from the profile menu; persisted. null = never picked. */
  chosen: DashboardView | null;
  /** Temporary view after following a link that belongs to one view (e.g.
   *  /dashboard/courses → user, a mentor review link → mentor). Memory only,
   *  so it never outlives the tab or overrides what was actually picked. */
  override: DashboardView | null;
  setView: (view: DashboardView) => void;
  forceView: (view: DashboardView) => void;
  /** Kept for existing callers: same as forceView('user'). */
  forceUserView: () => void;
  reset: () => void;
}

export const useDashboardViewStore = create<DashboardViewState>((set) => ({
  chosen: readStoredView(),
  override: null,
  setView: (view) => {
    try {
      localStorage.setItem(STORAGE_KEY, view);
    } catch {
      // Storage blocked: the choice still holds for this tab.
    }
    set({ chosen: view, override: null });
  },
  forceView: (view) => set({ override: view }),
  forceUserView: () => set({ override: 'user' }),
  reset: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ chosen: null, override: null });
  },
}));

/** The view picked (or forced by a link), before checking what the account may see. */
export const selectDashboardView = (s: DashboardViewState): DashboardView | null => s.override ?? s.chosen;

/**
 * The view to show: the pick when the account may see it, else the first
 * allowed one (admin, then mentor, then user).
 */
export function resolveDashboardView(picked: DashboardView | null, allowed: readonly DashboardView[]): DashboardView {
  if (picked && allowed.includes(picked)) return picked;
  return allowed[0] ?? 'user';
}

/**
 * A dashboard path that belongs to one view, so a link to it opens that view:
 * the mentor review workspace → mentor; learning, portfolio and a learner's
 * own review pages → user. null = the path exists in several views.
 */
export function viewForPath(pathname: string): DashboardView | null {
  const parts = pathname.replace(/^\/dashboard\/?/, '').split('/').filter(Boolean);
  const [section, sub] = parts;
  if (section === 'reviews') {
    if (sub === 'mentor') return 'mentor';
    if (sub) return 'user'; // a learner's request (or the request wizard)
    return null;
  }
  if (section === 'courses' || section === 'simulator' || section === 'pesanan' || section === 'kit') return 'user';
  return null;
}
