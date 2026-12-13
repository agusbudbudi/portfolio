import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { Heart } from 'lucide-react';

// Fee banner art on the booking confirmation, in the same language as the
// portfolio ShareBanner art: a mini session bill card (mentor avatar, a line
// for the session, the amount in brand blue), a honey "Rp" coin and a heart
// pinned to its opposite corners (warm accents for the yellow fee banner): paying the mentor directly is support for their time and
// knowledge. Plays once on mount; static under reduced motion. Decorative.

const EASE = [0.4, 0, 0.2, 1] as const;
const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 18, delay } },
});
const rise = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay } },
});

const SupportMentorIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className={`relative w-[88px] h-[72px] shrink-0 ${className}`}
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      {/* session bill: 64x48, centered; the badges sit on its corners */}
      <motion.div
        variants={rise(0.05)}
        className="absolute left-3 top-3 w-16 h-12 rounded-lg bg-white border border-ld-butter shadow-[0_8px_18px_-10px_rgba(183,127,0,0.45)] px-2 py-2 flex flex-col justify-between"
      >
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-ld-butter" />
          <span className="h-1.5 w-6 rounded-full bg-ld-graphite/70" />
        </span>
        <span className="h-1 w-9 rounded-full bg-ld-frost" />
        <span className="flex justify-end">
          <span className="h-2 w-6 rounded-full bg-ld-violet" />
        </span>
      </motion.div>
      {/* coin on the top-right corner */}
      <motion.span
        variants={pop(0.35)}
        className="absolute left-16 top-0 w-6 h-6 rounded-full bg-ld-honey ring-2 ring-white flex items-center justify-center text-white shadow-[0_6px_12px_-6px_rgba(183,127,0,0.8)]"
      >
        <span className="text-[9px] font-bold tracking-tight leading-none">Rp</span>
      </motion.span>
      {/* heart on the bottom-left corner */}
      <motion.span
        variants={pop(0.55)}
        className="absolute left-0.5 top-[50px] w-5 h-5 rounded-full bg-white ring-1 ring-ld-butter flex items-center justify-center text-ld-violet shadow-[0_6px_12px_-6px_rgba(183,127,0,0.6)]"
      >
        <Heart size={11} fill="currentColor" />
      </motion.span>
    </motion.div>
  );
};

export default SupportMentorIllustration;
