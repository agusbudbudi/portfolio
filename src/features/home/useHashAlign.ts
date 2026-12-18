import { useEffect, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

// App's ScrollToTop skips hashed URLs, so in-page anchors on "/" (/#program,
// /#harga, /#faq) scroll here. The old "#produk" anchor (before the Produk →
// Program rename) still resolves. Sections above the target load data late and
// push it down, so keep re-aligning while the page grows, until the visitor
// takes over (or 5s).
export function useHashAlign(pageRef: RefObject<HTMLElement | null>) {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1) === 'produk' ? 'program' : hash.slice(1);
    const align = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    const observer = new ResizeObserver(align);
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    let start = 0;
    let lastY = window.scrollY;
    const stop = () => {
      window.clearTimeout(start);
      observer.disconnect();
      inputs.forEach((type) => window.removeEventListener(type, stop));
      window.removeEventListener('scroll', onScroll);
    };
    // Dragging the scrollbar fires no input event: scrolling away from the
    // target (never done by our own smooth scroll) means the visitor did it.
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      const el = document.getElementById(id);
      if (!el) return;
      const offset = el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
      if ((dy < -2 && offset > 2) || (dy > 2 && offset < -2)) stop();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    start = window.setTimeout(() => {
      if (pageRef.current) observer.observe(pageRef.current); // fires once right away
    }, 100);
    const end = window.setTimeout(stop, 5000);
    inputs.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    return () => {
      window.clearTimeout(end);
      stop();
    };
  }, [hash, pageRef]);
}
