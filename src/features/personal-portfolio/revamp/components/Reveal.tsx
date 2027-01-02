import React, { useEffect, useRef } from 'react';

/**
 * Fades its content up once, the first time it scrolls into view (styles:
 * `.pp-reveal` in ../theme.css; off with reduced motion). `delay` (ms)
 * staggers siblings. Keep transforms off the same element as hover lifts:
 * wrap the card instead.
 */
const Reveal: React.FC<{
  as?: React.ElementType;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ as: Tag = 'div', delay = 0, className = '', children }) => {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Set on the node (not in state): React never renders this attribute, so it stays.
    const show = () => el.setAttribute('data-shown', '');
    if (typeof IntersectionObserver === 'undefined') {
      show();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          show();
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`pp-reveal ${className}`}
      style={delay ? ({ '--pp-delay': `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
};

export default Reveal;
