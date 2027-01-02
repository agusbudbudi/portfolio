import { create } from 'zustand';
import type { PopupBannerDocument } from '../../types/popupBanner';

// Data for the first-visit popup (PopupBanner.tsx): one fetch per page load,
// the last response kept in localStorage, and the version this browser has
// already seen (the document's updatedAt). Seen = shown once, so a reload or
// the next page never shows it again; a new admin save shows it once more.

const CACHE_KEY = 'popup-banner-cache';
const SEEN_KEY = 'popup-banner-seen';

function readCache(): PopupBannerDocument | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as PopupBannerDocument) : null;
  } catch {
    return null;
  }
}

function readSeen(): string | null {
  try { return localStorage.getItem(SEEN_KEY); } catch { return null; }
}

interface PopupStore {
  doc: PopupBannerDocument | null;
  /** True once this page load's fetch answered (or failed): only then is `doc` current. */
  fresh: boolean;
  seen: string | null;
  loaded: boolean;
  load: () => void;
  markSeen: (version: string) => void;
}

export const usePopupBannerStore = create<PopupStore>((set, get) => ({
  doc: readCache(),
  fresh: false,
  seen: readSeen(),
  loaded: false,
  load: () => {
    if (get().loaded) return;
    set({ loaded: true });
    fetch('/api/admin-config/popup-banner')
      .then((res) => (res.ok ? (res.json() as Promise<PopupBannerDocument>) : null))
      .then((doc) => {
        if (!doc?.popup) return;
        set({ doc });
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(doc)); } catch { /* fetched again next visit */ }
      })
      .catch(() => { /* plain `npm run dev` has no /api: keep the cached copy, if any */ })
      .finally(() => set({ fresh: true }));
  },
  markSeen: (version) => {
    set({ seen: version });
    try { localStorage.setItem(SEEN_KEY, version); } catch { /* may show again next visit */ }
  },
}));

export const popupVersion = (doc: PopupBannerDocument) => doc.updatedAt ?? 'initial';
