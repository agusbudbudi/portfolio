import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { Link2, Linkedin } from 'lucide-react';

const EASE = [0.4, 0, 0.2, 1] as const;
const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 18, delay } },
});
const rise = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay } },
});

// Compact share art (88×64): a mini portfolio card, a link bubble (blue when
// `active`, i.e. the public link is on) and a LinkedIn badge landing on it.
// Plays once on mount; static under reduced motion. Used by the simulator
// portfolio ShareBanner.
const ShareLinkArt: React.FC<{ active: boolean }> = ({ active }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className="relative w-[88px] h-[64px] shrink-0"
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      <motion.div variants={rise(0.05)} className="absolute left-0 top-1 w-[64px] h-[50px] rounded-lg bg-white border border-ld-frost shadow-[0_8px_18px_-10px_rgba(39,40,53,0.35)] p-2 flex flex-col gap-1.5">
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-ld-violet" />
          <span className="h-1.5 w-7 rounded-full bg-ld-graphite/70" />
        </span>
        <span className="h-1 w-11 rounded-full bg-ld-frost" />
        <span className="h-1 w-8 rounded-full bg-ld-frost" />
        <span className="h-1 w-10 rounded-full bg-ld-lavender" />
      </motion.div>
      <motion.span
        variants={pop(0.35)}
        className={`absolute right-1 top-0 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-[0_6px_14px_-6px_rgba(16,60,120,0.6)] ${active ? 'bg-ld-violet' : 'bg-ld-steel'}`}
      >
        <Link2 size={14} />
      </motion.span>
      <motion.span
        variants={pop(0.55)}
        className="absolute right-3 bottom-0 w-6 h-6 rounded-md bg-[#0a66c2] flex items-center justify-center text-white shadow-[0_6px_14px_-6px_rgba(10,102,194,0.6)]"
      >
        <Linkedin size={13} />
      </motion.span>
    </motion.div>
  );
};

export default ShareLinkArt;
