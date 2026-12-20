import { useCallback, useEffect, useSyncExternalStore } from 'react';

// Tiny stale-while-revalidate cache for data several screens share (e.g. the
// member dashboard home, QA Course tab and QA Simulator tab all read the same
// course/simulator progress). Cached data renders instantly; it is refetched in
// the background once older than `ttlMs`; concurrent loads of one key share a
// single request. In memory only, so a full page reload starts fresh.

export interface CacheEntry<T> {
  value?: T;
  error?: string;
  /** When `value` was fetched (ms). 0 = never. */
  at: number;
}

const EMPTY: CacheEntry<never> = { at: 0 };
/** Coming back to the tab refetches data older than this. */
const FOCUS_REFRESH_MS = 15_000;

export function createSwrCache<T>(ttlMs: number) {
  const entries = new Map<string, CacheEntry<T>>();
  const inFlight = new Map<string, Promise<void>>();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const get = (key: string): CacheEntry<T> => entries.get(key) ?? EMPTY;

  function load(key: string, fetcher: () => Promise<T>, errorLabel: string): Promise<void> {
    const pending = inFlight.get(key);
    if (pending) return pending;
    const p = fetcher()
      .then((value) => { entries.set(key, { value, at: Date.now() }); })
      .catch((err: unknown) => {
        // Keep showing older data if we have it; only surface the error otherwise.
        const prev = entries.get(key);
        entries.set(key, { ...prev, at: prev?.at ?? 0, error: err instanceof Error ? err.message : errorLabel });
      })
      .finally(() => { inFlight.delete(key); emit(); });
    inFlight.set(key, p);
    return p;
  }

  /** Read `key`, loading it on mount when missing or stale. */
  function useEntry(key: string, fetcher: () => Promise<T>, errorLabel: string): CacheEntry<T> {
    const subscribe = useCallback((l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; }, []);
    const entry = useSyncExternalStore(subscribe, () => get(key));
    useEffect(() => {
      const current = get(key);
      if (current.value !== undefined && Date.now() - current.at < ttlMs) return;
      void load(key, fetcher, errorLabel);
      // fetcher is recreated every render; the key fully identifies what it loads.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    // Progress can change in another tab (dashboard links open lessons in a new
    // tab), which this tab's cache never hears about: refresh on return.
    useEffect(() => {
      const onVisible = () => {
        if (document.visibilityState !== 'visible') return;
        if (Date.now() - get(key).at < FOCUS_REFRESH_MS) return;
        void load(key, fetcher, errorLabel);
      };
      document.addEventListener('visibilitychange', onVisible);
      return () => document.removeEventListener('visibilitychange', onVisible);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return entry;
  }

  /** Mark every entry stale (kept on screen, refetched on next mount). */
  function invalidate() {
    for (const [k, e] of entries) entries.set(k, { ...e, at: 0 });
  }

  /** Load `key` now (e.g. after a write on the screen showing it); screens reading it update.
   *  A request already in flight may have started before the write, so it is
   *  not reused: a new one starts once it settles. */
  function refresh(key: string, fetcher: () => Promise<T>, errorLabel: string): Promise<void> {
    const pending = inFlight.get(key);
    if (pending) return pending.then(() => load(key, fetcher, errorLabel));
    return load(key, fetcher, errorLabel);
  }

  /** Warm `key` ahead of the screen that needs it, unless it is fresh already. */
  function prefetch(key: string, fetcher: () => Promise<T>, errorLabel: string): void {
    const current = get(key);
    if (current.value !== undefined && Date.now() - current.at < ttlMs) return;
    void load(key, fetcher, errorLabel);
  }

  return { useEntry, get, invalidate, refresh, prefetch };
}
