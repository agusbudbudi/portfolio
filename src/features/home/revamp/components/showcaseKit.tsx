import React from 'react';
import { motion } from 'framer-motion';
import { STAGE_H, STAGE_W } from './showcaseMotion';
import { useShowcaseStage } from './useShowcaseStage';

// Scaled, looping stage for the landing product-slider art; sizes and motion
// presets live in showcaseMotion.ts.

interface StageApi {
  /** delay helper: 0 with reduced motion */
  d: (s: number) => number;
  reduce: boolean;
  inView: boolean;
  cycle: number;
}

/** Scaled, looping stage; children get the timing helpers. */
export const ShowcaseStage: React.FC<{ loop: number; children: (api: StageApi) => React.ReactNode }> = ({ loop, children }) => {
  const { box, scale, cycle, inView, reduce, state } = useShowcaseStage(STAGE_W, loop);
  const d = (s: number) => (reduce ? 0 : s);
  return (
    <div ref={box} aria-hidden="true" className="relative w-full mx-auto select-none font-ld-sans" style={{ maxWidth: STAGE_W, height: STAGE_H * scale }}>
      <motion.div
        key={cycle}
        initial={reduce ? 'show' : 'hidden'}
        animate={state}
        className="absolute left-0 top-0 origin-top-left flex flex-col gap-3 p-3"
        style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
      >
        {children({ d, reduce, inView, cycle })}
      </motion.div>
    </div>
  );
};
