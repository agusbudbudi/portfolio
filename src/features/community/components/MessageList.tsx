import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { CommunityMessage } from '../../../types/community';
import type { OutboxItem } from '../hooks/useCommunityChat';
import { MessageBody } from './MessageItem';

const NEAR_BOTTOM_PX = 80;

/** Scroll area that follows new messages only while the reader is at the bottom. */
export const MessageScroller: React.FC<{ messages: CommunityMessage[]; outboxSize: number; children: React.ReactNode }> = ({ messages, outboxSize, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const previous = useRef({ first: 0, last: 0, height: 0, outbox: 0 });
  const [unseen, setUnseen] = useState(false);

  const toBottom = () => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
    atBottom.current = true;
    setUnseen(false);
  };

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = previous.current;
    const first = messages[0]?.id ?? 0;
    const lastMessage = messages[messages.length - 1];
    const last = lastMessage?.id ?? 0;
    const grewAtEnd = last > before.last;
    const sending = outboxSize > before.outbox;
    // Opening a room with unread messages starts at the divider, not the bottom.
    const divider = before.last === 0 && last > 0 ? el.querySelector<HTMLElement>('[data-unread-divider]') : null;
    let missed = false;
    if (divider) {
      el.scrollTop += divider.getBoundingClientRect().top - el.getBoundingClientRect().top - 8;
      atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
      missed = !atBottom.current;
    } else if (atBottom.current || sending || (grewAtEnd && lastMessage?.mine)) {
      el.scrollTop = el.scrollHeight;
      atBottom.current = true;
    } else if (first && before.first && first < before.first) {
      el.scrollTop += el.scrollHeight - before.height; // older page prepended: stay in place
    } else {
      missed = grewAtEnd;
    }
    previous.current = { first, last, height: el.scrollHeight, outbox: outboxSize };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacts to a DOM scroll position
    if (missed) setUnseen(true);
  }, [messages, outboxSize]);

  // The keyboard or a resize shrinks the area: keep the newest message visible.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => { if (atBottom.current) el.scrollTop = el.scrollHeight; });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
          if (atBottom.current && unseen) setUnseen(false);
        }}
        className="h-full overflow-y-auto overscroll-contain pt-4 pb-2 flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {unseen && (
        <button type="button" onClick={toBottom} className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full border-none bg-ld-violet text-white text-xs font-semibold shadow-[0_6px_16px_rgba(39,40,53,0.2)] cursor-pointer">
          <ArrowDown size={14} aria-hidden="true" />Pesan baru
        </button>
      )}
    </div>
  );
};

/** Messages still on their way, or that failed. */
export const Outbox: React.FC<{ items: OutboxItem[]; onRetry: (item: OutboxItem) => void; onDiscard: (clientId: string) => void }> = ({ items, onRetry, onDiscard }) => (
  <>
    {items.map((item) => (
      <div key={item.clientId} className="pl-[60px] pr-5 py-1 flex flex-col gap-1">
        <div className={item.failed ? '' : 'opacity-60'}><MessageBody body={item.body} /></div>
        {item.failed ? (
          <div className="flex items-center gap-3 text-xs text-red-600">
            Gagal terkirim
            <button type="button" onClick={() => onRetry(item)} className="min-h-8 border-none bg-transparent p-0 text-xs font-semibold text-ld-violet cursor-pointer">Coba lagi</button>
            <button type="button" onClick={() => onDiscard(item.clientId)} className="min-h-8 border-none bg-transparent p-0 text-xs text-ld-slate cursor-pointer">Hapus</button>
          </div>
        ) : (
          <span className="text-[11px] text-ld-slate">Mengirim…</span>
        )}
      </div>
    ))}
  </>
);
