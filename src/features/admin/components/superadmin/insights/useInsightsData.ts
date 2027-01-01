import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { UnauthorizedError } from '../../../../../lib/adminApi';
import { apiGetAdminActions, apiGetAdminStats } from '../../../../../lib/adminStatsApi';
import type { AdminActions, AdminStats, AdminStatsRange } from '../../../../../types/adminStats';

// Data for the Insights page, painted fast:
// - the last answers are kept in localStorage, so a return visit shows
//   numbers at once and refreshes them in the background;
// - "Perlu tindakan" (cheap) and the heavy stats load in parallel, each card
//   shows as soon as its own answer arrives;
// - answers stay in this store per range for the session, so switching the
//   period back (or leaving and returning to the tab) is instant.

// Bump with the server's SNAPSHOT_VERSION (api/_lib/adminStatsStore.ts) when AdminStats changes shape.
const STORAGE_KEY = 'admin-insights-v2';
/** Answers older than this are not painted from storage. */
const STORAGE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type ByRange = Partial<Record<AdminStatsRange, AdminStats>>;
interface Stored { actions?: AdminActions; stats?: ByRange }

const recent = (at: string | undefined) => !!at && Date.now() - Date.parse(at) < STORAGE_MAX_AGE_MS;

function readStored(): Stored {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Stored;
    return {
      actions: recent(parsed.actions?.generatedAt) ? parsed.actions : undefined,
      stats: Object.fromEntries(Object.entries(parsed.stats ?? {}).filter(([, s]) => recent(s?.generatedAt))),
    };
  } catch {
    return {};
  }
}

function writeStored(value: Stored): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the page still works, it just paints later next time.
  }
}

interface InsightsState {
  actions: AdminActions | null;
  byRange: ByRange;
  loading: Partial<Record<AdminStatsRange, boolean>>;
  error: string | null;
  loadActions: (token: string) => Promise<void>;
  loadStats: (range: AdminStatsRange, token: string, opts?: { fresh?: boolean }) => Promise<void>;
}

const stored = readStored();
// One actions request at a time (StrictMode runs mount effects twice in dev).
let actionsInFlight: Promise<void> | null = null;

const useInsightsStore = create<InsightsState>((set, get) => {
  const persist = () => writeStored({ actions: get().actions ?? undefined, stats: get().byRange });
  const fail = (err: unknown) => {
    if (err instanceof UnauthorizedError) {
      useAdminAuthStore.getState().logout();
      return;
    }
    set({ error: err instanceof Error ? err.message : 'Gagal memuat statistik.' });
  };
  return {
    actions: stored.actions ?? null,
    byRange: stored.stats ?? {},
    loading: {},
    error: null,

    loadActions: (token) => {
      actionsInFlight ??= (async () => {
        try {
          set({ actions: await apiGetAdminActions(token) });
          persist();
        } catch (err) {
          fail(err);
        } finally {
          actionsInFlight = null;
        }
      })();
      return actionsInFlight;
    },

    loadStats: async (range, token, opts = {}) => {
      if (get().loading[range] && !opts.fresh) return;
      set((s) => ({ loading: { ...s.loading, [range]: true }, error: null }));
      try {
        const stats = await apiGetAdminStats(range, token, opts);
        set((s) => ({ byRange: { ...s.byRange, [range]: stats } }));
        persist();
      } catch (err) {
        fail(err);
      } finally {
        set((s) => ({ loading: { ...s.loading, [range]: false } }));
      }
    },
  };
});

export function useInsightsData(range: AdminStatsRange) {
  const token = useAdminAuthStore((s) => s.token);
  const actions = useInsightsStore((s) => s.actions);
  const stats = useInsightsStore((s) => s.byRange[range] ?? null);
  const loadingStats = useInsightsStore((s) => !!s.loading[range]);
  const error = useInsightsStore((s) => s.error);
  const loadActions = useInsightsStore((s) => s.loadActions);
  const loadStats = useInsightsStore((s) => s.loadStats);

  useEffect(() => { if (token) loadActions(token); }, [token, loadActions]);
  useEffect(() => { if (token) loadStats(range, token); }, [token, range, loadStats]);

  const refresh = useCallback(() => {
    if (!token) return;
    loadActions(token);
    loadStats(range, token, { fresh: true });
  }, [token, range, loadActions, loadStats]);

  return { actions, stats, loadingStats, error, refresh };
}
