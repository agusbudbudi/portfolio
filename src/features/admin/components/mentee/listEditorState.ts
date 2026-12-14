import { useState } from 'react';

/** Which list entry is open (one at a time). Call `open(id)` right after adding an entry. */
export function useOpenEntry() {
  const [openId, setOpenId] = useState<string | null>(null);
  return {
    openId,
    toggle: (id: string) => setOpenId((cur) => (cur === id ? null : id)),
    open: (id: string) => setOpenId(id),
    close: () => setOpenId(null),
  };
}

/** Moves the item at `index` by `delta` (no-op at the ends). */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(to, 0, item);
  return next;
}
