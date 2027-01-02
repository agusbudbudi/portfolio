import { useEffect, useState } from 'react';

// Hide-on-scroll for a fixed header: hidden while the page scrolls down,
// shown again as soon as it scrolls up (or is back near the top).

/** Never hide above this offset, so the header is always there at the top. */
export const HIDE_AFTER_PX = 80;
/** Ignore smaller moves (trackpad jitter, momentum tails). */
export const SCROLL_DELTA_PX = 6;

export interface ScrollState {
  /** Last offset a decision was made at. */
  lastY: number;
  hidden: boolean;
}

/** Pure step: given the previous state and the new offset, the next state. */
export function nextScrollState(prev: ScrollState, y: number): ScrollState {
  if (y <= HIDE_AFTER_PX) return { lastY: y, hidden: false };
  const delta = y - prev.lastY;
  if (Math.abs(delta) < SCROLL_DELTA_PX) return prev;
  return { lastY: y, hidden: delta > 0 };
}

/** `hidden`: header should slide away. `atTop`: page is at the very top. */
export function useHideOnScroll(): { hidden: boolean; atTop: boolean } {
  const [state, setState] = useState<{ hidden: boolean; atTop: boolean }>(() => ({
    hidden: false,
    atTop: typeof window === 'undefined' || window.scrollY < 8,
  }));

  useEffect(() => {
    let scroll: ScrollState = { lastY: window.scrollY, hidden: false };
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      scroll = nextScrollState(scroll, y);
      const atTop = y < 8;
      setState((s) => (s.hidden === scroll.hidden && s.atTop === atTop ? s : { hidden: scroll.hidden, atTop }));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return state;
}
