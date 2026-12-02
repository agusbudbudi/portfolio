import { useEffect } from 'react';
import { useCommunityStore } from '../store/useCommunityStore';

const REFRESH_MS = 60_000;

/** Loads community status and refreshes it each minute while the tab is visible. */
export function useCommunityStatus() {
  const load = useCommunityStore((s) => s.load);
  useEffect(() => {
    load();
    const tick = () => { if (!document.hidden) load(); };
    const timer = window.setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [load]);
  return useCommunityStore((s) => s.info);
}
