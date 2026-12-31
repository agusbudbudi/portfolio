import { useEffect, useRef, useState } from 'react';
import { track, type AnalyticsProps } from '../lib/analytics';

// Funnel step "offer viewed" (PRD 1): an offer counts as seen once at least half
// of it has been on screen for one second, once per mount. Offer ids are shared
// across placements so one funnel covers every place an offer shows:
// 'portfolio_review' | 'mentoring' | 'kit' | 'bundle'.

export const OFFER_VIEW_MS = 1000;

/** Half of the offer is visible, or it fills half the screen (an offer taller than two screens never reaches 50%). */
export function isHalfVisible(ratio: number, visibleHeight: number, viewportHeight: number): boolean {
  return ratio >= 0.5 || (viewportHeight > 0 && visibleHeight >= viewportHeight / 2);
}

/** Returns a callback ref for the offer's root element (works for elements that mount later). */
export function useOfferViewed<T extends Element = HTMLElement>(offer: string, placement: string, props?: AnalyticsProps) {
  const [el, setEl] = useState<T | null>(null);
  const sent = useRef(false);
  const propsRef = useRef(props);
  useEffect(() => { propsRef.current = props; });

  useEffect(() => {
    if (!el || sent.current || typeof IntersectionObserver === 'undefined') return;
    let timer: number | undefined;
    const stop = () => { if (timer !== undefined) window.clearTimeout(timer); timer = undefined; };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && isHalfVisible(entry.intersectionRatio, entry.intersectionRect.height, window.innerHeight)) {
        if (timer !== undefined) return;
        timer = window.setTimeout(() => {
          sent.current = true;
          io.disconnect();
          track('offer_viewed', { offer, placement, ...propsRef.current });
        }, OFFER_VIEW_MS);
      } else {
        stop();
      }
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    io.observe(el);
    return () => { io.disconnect(); stop(); };
  }, [el, offer, placement]);

  return setEl;
}
