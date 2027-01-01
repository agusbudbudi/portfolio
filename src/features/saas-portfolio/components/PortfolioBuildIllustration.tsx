import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Looping mini illustration for the sticky claim bar: a profile card fills in
 * (name, role, two skill chips) and gets a blue "published" tick, then resets.
 * Brand icon style: white tile (sits on the bar's blue gradient), Graphite outline,
 * one Sky Blue focal element.
 * Reduced motion shows the finished card, still.
 */
const PortfolioBuildIllustration: React.FC = () => {
  const reduce = useReducedMotion();
  // One 3.2s loop: each part animates in at `start` (fraction of the loop),
  // holds, and everything resets together near the end.
  const loop = (key: 'scaleX' | 'scale' | 'opacity', start: number, overshoot = false) => {
    if (reduce) return { initial: false as const, animate: { [key]: 1 } };
    const times = overshoot ? [0, start, start + 0.08, start + 0.13, 0.88, 1] : [0, start, start + 0.14, 0.88, 1];
    const values = overshoot ? [0, 0, 1.2, 1, 1, 0] : [0, 0, 1, 1, 0];
    // Explicit `initial`, not `initial: false`: false makes framer jump to
    // the last keyframe (0) on mount and skip the loop, leaving the card blank.
    return {
      initial: { [key]: 0 },
      animate: { [key]: values },
      transition: { duration: 3.2, times, repeat: Infinity, ease: 'easeInOut' as const },
    };
  };
  const fromLeft = { transformBox: 'fill-box' as const, transformOrigin: 'left center' };
  const fromCenter = { transformBox: 'fill-box' as const, transformOrigin: 'center' };
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <rect x="0.5" y="0.5" width="47" height="47" rx="12" fill="#fff" stroke="#c9e4ff" />
      {/* profile card */}
      <rect x="8" y="10" width="32" height="28" rx="4.5" fill="#fff" stroke="#36394a" strokeWidth="1.8" />
      <circle cx="15.5" cy="18" r="3.6" fill="#3b9eff" />
      <motion.rect x="22" y="15.2" width="13" height="2.6" rx="1.3" fill="#36394a" style={fromLeft} {...loop('scaleX', 0.08)} />
      <motion.rect x="22" y="20" width="9" height="2.2" rx="1.1" fill="#cdd2d9" style={fromLeft} {...loop('scaleX', 0.22)} />
      <motion.rect x="12" y="26.5" width="9" height="4.5" rx="2.25" fill="#c9e4ff" {...loop('opacity', 0.36)} />
      <motion.rect x="23" y="26.5" width="11" height="4.5" rx="2.25" fill="#c9e4ff" {...loop('opacity', 0.44)} />
      {/* published tick */}
      <motion.g style={fromCenter} {...loop('scale', 0.56, true)}>
        <circle cx="38" cy="36" r="6.5" fill="#3b9eff" stroke="#fff" strokeWidth="2" />
        <path d="M35.3 36.1l1.8 1.8 3.6-3.7" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </svg>
  );
};

export default PortfolioBuildIllustration;
