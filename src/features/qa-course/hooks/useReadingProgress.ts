import { useEffect, useState } from 'react';

/**
 * How far the reader is through an element, 0-100: 0 while its top is still
 * below the fold, 100 once its bottom has scrolled into view. Scroll and
 * resize are read once per animation frame.
 */
export function useReadingProgress(el: HTMLElement | null): number {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const read = total <= 0 ? (rect.bottom <= window.innerHeight ? 1 : 0) : -rect.top / total;
      setPercent(Math.round(Math.min(1, Math.max(0, read)) * 100));
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [el]);
  return percent;
}
