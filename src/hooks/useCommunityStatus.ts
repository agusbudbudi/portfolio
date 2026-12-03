import { useEffect } from 'react';
import { useCommunityStore } from '../store/useCommunityStore';

const REFRESH_MS = 60_000;

/**
 * Loads community status and refreshes it each minute. A hidden tab keeps
 * refreshing only for members, so the unread count in its title stays current.
 */
export function useCommunityStatus() {
  const load = useCommunityStore((s) => s.load);
  useEffect(() => {
    load();
    const tick = () => {
      const { info } = useCommunityStore.getState();
      if (!document.hidden || (info?.visible && info.status === 'approved')) load();
    };
    const timer = window.setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [load]);
  return useCommunityStore((s) => s.info);
}
