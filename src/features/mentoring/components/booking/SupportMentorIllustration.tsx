import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { Heart } from 'lucide-react';

// Fee banner art on the booking confirmation, in the same language as the
// portfolio ShareBanner art: a mini session bill card (mentor avatar, a line
// for the session, the amount in brand blue), a honey "Rp" coin and a heart
// landing on it (warm accents to match the cream fee banner): paying the mentor directly is support for their time and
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
      className={`relative w-[88px] h-[64px] shrink-0 ${className}`}
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      {/* session bill */}
      <motion.div
        variants={rise(0.05)}
        className="absolute left-0 top-1 w-[64px] h-[50px] rounded-lg bg-white border border-ld-frost shadow-[0_8px_18px_-10px_rgba(39,40,53,0.35)] p-2 flex flex-col gap-1.5"
      >
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-ld-butter" />
          <span className="h-1.5 w-7 rounded-full bg-ld-graphite/70" />
        </span>
        <span className="h-1 w-10 rounded-full bg-ld-frost" />
        <span className="mt-auto flex items-center justify-between">
          <span className="h-1 w-5 rounded-full bg-ld-frost" />
          <span className="h-2 w-6 rounded-full bg-ld-violet" />
        </span>
      </motion.div>
      {/* coin */}
      <motion.span
        variants={pop(0.35)}
        className="absolute right-1 top-0 w-7 h-7 rounded-full bg-ld-honey ring-2 ring-ld-butter flex items-center justify-center text-white shadow-[0_6px_14px_-6px_rgba(183,127,0,0.7)]"
      >
        <span className="text-[10px] font-bold tracking-tight leading-none [text-shadow:0_1px_0_rgba(183,127,0,0.6)]">Rp</span>
      </motion.span>
      {/* heart */}
      <motion.span
        variants={pop(0.55)}
        className="absolute right-3 bottom-0 w-6 h-6 rounded-md bg-white border border-ld-butter flex items-center justify-center text-ld-violet shadow-[0_6px_14px_-6px_rgba(183,127,0,0.45)]"
      >
        <Heart size={13} fill="currentColor" />
      </motion.span>
    </motion.div>
  );
};

export default SupportMentorIllustration;
