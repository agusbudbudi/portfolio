import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { create } from 'zustand';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { track } from '../../../lib/analytics';
import { readParkedClaim } from '../claimStore';

const DISMISS_KEY = 'onboarding-banner-dismissed';

const BANNER_HIDDEN_PATHS = new Set(['/', '/career-path', '/kerjasama']);

function readDismissed(): boolean {
  try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
}

// Shared so the banner (inside the fixed header) and its in-flow spacer react
// to the same dismiss.
const useDismissStore = create<{ dismissed: boolean; dismiss: () => void }>((set) => ({
  dismissed: readDismissed(),
  dismiss: () => {
    set({ dismissed: true });
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* shows again next visit */ }
  },
}));

/** True when the strip applies to this visitor and page (ignores scroll/panels). */
function useBannerEligible(): boolean {
  const signedIn = useAdminAuthStore((s) => !!s.token);
  const { pathname } = useLocation();
  const dismissed = useDismissStore((s) => s.dismissed);
  // Read per render, not once: the navbar stays mounted across routes, so a
  // guest coming back from the onboarding result must see it gone.
  const answered = readParkedClaim() !== null;
  // /career-path embeds the same questionnaire and the home page has its own
  // invite card (RevampPersonalizeCard), so no strip there. /kerjasama talks to
  // partners, not learners.
  const path = pathname.replace(/\/+$/, '') || '/';
  return !signedIn && !dismissed && !answered && !BANNER_HIDDEN_PATHS.has(path);
}

/**
 * In-flow placeholder the height of the strip, rendered right after the fixed
 * header: while the strip applies, page content starts 36px lower so the strip
 * never covers the hero; on dismiss it collapses and the page slides back up.
 * It keeps its height when the strip fades on scroll, so nothing jumps then.
 * `color` paints it for pages whose hero runs under a transparent header.
 */
export const OnboardingBannerSpacer: React.FC<{ color?: string }> = ({ color }) => {
  const eligible = useBannerEligible();
  return (
    <AnimatePresence initial={false}>
      {eligible && (
        <motion.div
          key="onboarding-banner-spacer"
          aria-hidden="true"
          initial={{ height: 0 }}
          animate={{ height: 36 }}
          exit={{ height: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          className="shrink-0"
          // The 1px shadow in the same colour bridges the seam to the hero below:
          // on fractional pixel ratios (e.g. 2.625 on Android) the 36px edge
          // falls mid-pixel and the white page showed through as a thin line.
          style={color ? { backgroundColor: color, boxShadow: `0 1px 0 0 ${color}` } : undefined}
        />
      )}
    </AnimatePresence>
  );
};

// Guest invite to the onboarding questionnaire (PRD Onboarding Guest B1-B5):
// a thin strip hanging under the fixed public header. The header renders an
// OnboardingBannerSpacer in the page flow, so the strip pushes the hero down
// instead of covering it. Only for signed-out visitors who haven't dismissed it
// or already answered (parked claim); hidden once the page scrolls or a header
// panel (product tray, mobile menu) is open.
// `dark`: the page's hero is a dark band under a transparent header (/mentoring),
// so the strip turns into a frosted white-on-dark bar instead of the lilac one.
const OnboardingBanner: React.FC<{ suppressed?: boolean; dark?: boolean }> = ({ suppressed = false, dark = false }) => {
  const { pathname, search } = useLocation();
  const eligible = useBannerEligible();
  const dismiss = useDismissStore((s) => s.dismiss);
  const [atTop, setAtTop] = useState(() => typeof window === 'undefined' || window.scrollY < 8);

  useEffect(() => {
    if (!eligible) return;
    const onScroll = () => setAtTop(window.scrollY < 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [eligible]);

  const href = `/onboarding?next=${encodeURIComponent(pathname + search)}`;

  return (
    <AnimatePresence>
      {eligible && atTop && !suppressed && (
        <motion.div
          key="onboarding-banner"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className={`absolute left-0 right-0 top-full backdrop-blur-md border-b font-ld-sans ${dark ? 'bg-white/[0.06] border-white/10' : 'bg-ld-lilac/95 border-ld-lavender/60'}`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-9 flex items-center gap-2">
            <Link
              to={href}
              onClick={() => track('onboarding_banner_clicked', { path: pathname })}
              className={`group flex-1 min-w-0 flex items-center justify-center gap-2 h-full text-[13px] no-underline ${dark ? 'text-white/75' : 'text-ld-graphite'}`}
            >
              <span aria-hidden="true" className="grid grid-cols-2 gap-[2px] shrink-0">
                <span className="w-[5px] h-[5px] rounded-[1px] bg-ld-violet" />
                <span className={`w-[5px] h-[5px] rounded-[1px] ${dark ? 'bg-white/40' : 'bg-ld-lavender'}`} />
                <span className={`w-[5px] h-[5px] rounded-[1px] ${dark ? 'bg-white/40' : 'bg-ld-lavender'}`} />
                <span className="w-[5px] h-[5px] rounded-[1px] bg-ld-violet" />
              </span>
              <span className="truncate">
                <span className={`font-semibold ${dark ? 'text-white' : 'text-ld-onyx'}`}>Bingung mulai<span className="hidden sm:inline"> dari mana</span>?</span>{' '}
                <span className="hidden sm:inline">Temukan program QA yang cocok, cuma 1 menit.</span>
                <span className="sm:hidden">Cek program yang cocok</span>
              </span>
              <ArrowRight size={14} className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${dark ? 'text-ld-lavender' : 'text-ld-violet'}`} />
            </Link>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup ajakan"
              className={`shrink-0 w-7 h-7 -mr-1.5 flex items-center justify-center rounded-md bg-transparent border-none cursor-pointer transition-colors ${dark ? 'text-white/60 hover:text-white hover:bg-white/10' : 'text-ld-slate hover:text-ld-onyx hover:bg-white/60'}`}
            >
              <X size={14} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingBanner;
