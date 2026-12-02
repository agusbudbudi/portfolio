import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCommunityStore } from '../../../store/useCommunityStore';

/** "(3) " in front of the tab title while community messages are unread, else "". */
export function useUnreadTitle(): string {
  const unread = useCommunityStore((s) => (s.info?.visible ? s.info.unreadCount : 0));
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(() => document.hidden);

  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  // With the chat on screen the messages are being read right now.
  const reading = !hidden && pathname === '/dashboard/community';
  if (reading || unread <= 0) return '';
  return `(${unread > 99 ? '99+' : unread}) `;
}
