import { useCallback, useState } from 'react';

// What the reader ticked off in a kit (questions studied, assignments read,
// guide steps done, sections opened), kept on this browser only: a per-viewer
// convenience, never sent to the server. Keys: `qa:<id>`, `wp:<assignmentId>`,
// `guide:<stepId>`, `sec:<sectionId>`.

const storageKey = (kitId: string, viewer: string) => `kit-progress:${kitId}:${viewer}`;

function read(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

export interface KitProgress {
  has: (key: string) => boolean;
  set: (key: string, done: boolean) => void;
  count: (keys: string[]) => number;
}

export function useKitProgress(kitId: string, viewer: string): KitProgress {
  const key = storageKey(kitId, viewer);
  const [done, setDone] = useState<Set<string>>(() => read(key));
  const set = useCallback((item: string, value: boolean) => {
    setDone((prev) => {
      if (prev.has(item) === value) return prev;
      const next = new Set(prev);
      if (value) next.add(item); else next.delete(item);
      try { localStorage.setItem(key, JSON.stringify([...next])); } catch { /* storage blocked: keep in memory */ }
      return next;
    });
  }, [key]);
  return {
    has: (item) => done.has(item),
    set,
    count: (keys) => keys.reduce((n, k) => n + (done.has(k) ? 1 : 0), 0),
  };
}
