import { useReducedMotion, type TargetAndTransition, type Variants } from 'framer-motion';

// Shared palette + motion presets for the landing's animated flat-vector
// illustrations (sandbox, banners, empty states, step art). Palette is
// docs/DESIGN.md; motion is an entrance sequence driven by the parent svg's
// `hidden` → `show` variants, plus subtle idle loops.

export const C = {
  blue: '#3b9eff',
  // Shaded side of the focal element only (docs/ILLUSTRATION.md → Palette).
  blueDeep: '#1f87e6',
  wash: '#c9e4ff',
  whisper: '#e3f2ff',
  white: '#ffffff',
  frost: '#eceff3',
  ash: '#cdd2d9',
  steel: '#818898',
  graphite: '#36394a',
  // Honey: feedback & rating only (docs/DESIGN.md → Honey accent).
  honey: '#f5b301',
  butter: '#ffe3a1',
  cream: '#fff6dc',
  // Success art only (docs/ILLUSTRATION.md → Success art): replaces blue as
  // the focal colour of a "done / sent" moment.
  success: '#10b981',
};

/** One-off confetti burst on success art (multicolour, fades out). */
export const CONFETTI_COLORS = ['#3b9eff', '#f5b301', '#10b981', '#f472b6', '#8b5cf6'] as const;

/** The brand rating star (48x48 box): RatingStar and the testimonial mascot. */
export const STAR_BODY =
  'M21.2 6.9a3.1 3.1 0 0 1 5.6 0l3.9 8a3.1 3.1 0 0 0 2.3 1.7l8.8 1.3a3.1 3.1 0 0 1 1.7 5.3l-6.3 6.2a3.1 3.1 0 0 0-.9 2.7l1.5 8.8a3.1 3.1 0 0 1-4.5 3.3l-7.9-4.1a3.1 3.1 0 0 0-2.8 0l-7.9 4.1a3.1 3.1 0 0 1-4.5-3.3l1.5-8.8a3.1 3.1 0 0 0-.9-2.7l-6.3-6.2a3.1 3.1 0 0 1 1.7-5.3l8.8-1.3a3.1 3.1 0 0 0 2.3-1.7z';

const EASE = [0.4, 0, 0.2, 1] as const;

export const fadeUp = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay } },
});
export const grow = (delay: number): Variants => ({
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.45, ease: EASE, delay } },
});
export const pop = (delay: number): Variants => ({
  hidden: { scale: 0, opacity: 0 },
  show: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 16, delay } },
});
export const draw = (delay: number, duration = 0.35): Variants => ({
  hidden: { pathLength: 0, opacity: 0 },
  show: { pathLength: 1, opacity: 1, transition: { duration, ease: 'easeOut', delay } },
});
export const slide = (x: number, y: number, delay: number): Variants => ({
  hidden: { x, y, opacity: 0 },
  show: { x: 0, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 180, damping: 18, delay } },
});

/** Idle loop props; empty under prefers-reduced-motion. */
export const useLoop = () => {
  const reduce = useReducedMotion();
  return (animate: TargetAndTransition, duration: number, delay = 0, ease: 'easeInOut' | 'linear' = 'easeInOut') =>
    reduce ? {} : { animate, transition: { duration, delay, repeat: Infinity, ease } };
};
