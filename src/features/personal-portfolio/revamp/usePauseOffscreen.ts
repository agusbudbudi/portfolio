import { useEffect, useRef } from 'react';

/**
 * Pauses the CSS animations inside an element while it is off screen: the hero
 * ribbon, aurora panels, tool marquee and rocket keep moving only when someone can
 * see them (less GPU and battery on phones). Sets `data-paused` on the element;
 * theme.css pauses every animation under it. Attach the returned ref.
 */
export function usePauseOffscreen<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.removeAttribute('data-paused');
        else el.setAttribute('data-paused', '');
      },
      { rootMargin: '120px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
