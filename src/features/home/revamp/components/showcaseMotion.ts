import type { Variants } from 'framer-motion';

// Stage size + motion presets shared by the landing product-slider art
// (ShowcaseStage in showcaseKit.tsx). Simple on purpose: a 360 × 320 stage with
// few, large elements, readable on phones (~85% at 390px). Spacing rule: 12px
// stage margin, 12px between cards.

export const STAGE_W = 360;
export const STAGE_H = 320;
export const EASE = [0.4, 0, 0.2, 1] as const;

export const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 18, delay } },
});
export const rise = (delay: number, y = 12): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay } },
});
