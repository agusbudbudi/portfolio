import { create } from 'zustand';
import type { AnnouncementBannerDocument } from '../../types/announcementBanner';

// Data for the site-wide top banner (AnnouncementBanner.tsx): one fetch per
// page load, last response cached in localStorage for the first paint, and
// the dismissed version (the document's updatedAt).

const CACHE_KEY = 'announcement-banner-cache';
const DISMISS_KEY = 'announcement-banner-dismissed';

function readCache(): AnnouncementBannerDocument | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as AnnouncementBannerDocument) : null;
  } catch {
    return null;
  }
}

function readDismissed(): string | null {
  try { return localStorage.getItem(DISMISS_KEY); } catch { return null; }
}

interface BannerStore {
  doc: AnnouncementBannerDocument | null;
  dismissed: string | null;
  loaded: boolean;
  /** Rendered strip height in px (0 when not shown), for headers that react to scroll. */
  height: number;
  setHeight: (height: number) => void;
  load: () => void;
  dismiss: (version: string) => void;
  /** Admin save: show the new version right away on this tab. */
  replace: (doc: AnnouncementBannerDocument) => void;
}

export const useAnnouncementBannerStore = create<BannerStore>((set, get) => ({
  doc: readCache(),
  dismissed: readDismissed(),
  loaded: false,
  height: 0,
  setHeight: (height) => { if (get().height !== height) set({ height }); },
  load: () => {
    if (get().loaded) return;
    set({ loaded: true });
    fetch('/api/admin-config/announcement-banner')
      .then((res) => (res.ok ? (res.json() as Promise<AnnouncementBannerDocument>) : null))
      .then((doc) => {
        if (!doc?.banner) return;
        set({ doc });
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(doc)); } catch { /* render from the network next time */ }
      })
      .catch(() => { /* plain `npm run dev` has no /api: keep the cached copy, if any */ });
  },
  dismiss: (version) => {
    set({ dismissed: version });
    try { localStorage.setItem(DISMISS_KEY, version); } catch { /* shows again next visit */ }
  },
  replace: (doc) => {
    set({ doc });
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(doc)); } catch { /* ignore */ }
  },
}));

export const bannerVersion = (doc: AnnouncementBannerDocument) => doc.updatedAt ?? 'initial';
