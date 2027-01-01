import { useLocation } from 'react-router-dom';
import { create } from 'zustand';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { readParkedClaim } from './claimStore';

// Who sees the guest onboarding strip (OnboardingBanner), kept out of the
// component file so pages can read it too (e.g. a hero that pads itself for
// the strip, see SELF_PADDED_HERO_PATHS in LightdashNavbar).

const DISMISS_KEY = 'onboarding-banner-dismissed';

const BANNER_HIDDEN_PATHS = new Set(['/', '/career-path', '/kerjasama', '/testimoni']);

function readDismissed(): boolean {
  try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
}

// Shared so the banner (inside the fixed header) and its in-flow spacer react
// to the same dismiss.
export const useDismissStore = create<{ dismissed: boolean; dismiss: () => void }>((set) => ({
  dismissed: readDismissed(),
  dismiss: () => {
    set({ dismissed: true });
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* shows again next visit */ }
  },
}));

/** True when the strip applies to this visitor and page (ignores scroll/panels). */
export function useBannerEligible(): boolean {
  const signedIn = useAdminAuthStore((s) => !!s.token);
  const { pathname } = useLocation();
  const dismissed = useDismissStore((s) => s.dismissed);
  // Read per render, not once: the navbar stays mounted across routes, so a
  // guest coming back from the onboarding result must see it gone.
  const answered = readParkedClaim() !== null;
  // /career-path embeds the same questionnaire and the home page has its own
  // invite card (RevampPersonalizeCard), so no strip there. /kerjasama talks to
  // partners, not learners. /testimoni is a form for people who already know us.
  // Product pages open on a full-bleed gallery right under the header.
  const path = pathname.replace(/\/+$/, '') || '/';
  return !signedIn && !dismissed && !answered && !BANNER_HIDDEN_PATHS.has(path) && path !== '/produk' && !path.startsWith('/produk/');
}
