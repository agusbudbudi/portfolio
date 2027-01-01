import { useEffect, useState } from 'react';

// Sticky sidebar that never gets cut off. Plain `sticky top-24` hides the
// bottom of a sidebar taller than the viewport; a min-height media guard
// turns stickiness off on laptop screens instead. This returns the `top` to
// use: the preferred offset when the element fits, else a negative offset so
// it scrolls with the page until its bottom is in view and then sticks there.
//
//   const [stickyRef, stickyStyle] = useStickyTop();
//   <aside ref={stickyRef} style={stickyStyle} className="lg:sticky ..." />

export function stickyTop(viewport: number, height: number, preferred: number, bottomGap: number): number {
  return Math.min(preferred, viewport - height - bottomGap);
}

export function useStickyTop<T extends HTMLElement = HTMLElement>(preferred = 96, bottomGap = 16) {
  // element kept in state (callback ref), so re-measuring follows it
  const [el, setEl] = useState<T | null>(null);
  const [top, setTop] = useState(preferred);

  useEffect(() => {
    if (!el) return undefined;
    const measure = () => setTop(stickyTop(window.innerHeight, el.offsetHeight, preferred, bottomGap));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [el, preferred, bottomGap]);

  return [setEl, { top }] as const;
}
