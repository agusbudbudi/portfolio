import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { C } from '../../../components/illustration/illustrationKit';

// A waving hand (thumb on the right) for the chat's welcome note. The outline
// follows the Lucide "hand" icon, mirrored and filled. Waves, rests, repeats;
// still under prefers-reduced-motion.
const SILHOUETTE = 'M18 11V6a2 2 0 0 0-4 0V4a2 2 0 0 0-4 0v2a2 2 0 0 0-4 0v8l-.99-1.01a2 2 0 0 0-2.83 2.82l3.6 3.6C7.5 21.14 9.2 22 12 22h2a8 8 0 0 0 8-8V8a2 2 0 0 0-4 0z';
const LINES = [
  'M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2',
  'M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2',
  'M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8',
  'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',
];

const WavingHandIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const reduce = useReducedMotion();
  const timing = { duration: 1.5, ease: 'easeInOut' as const, repeat: Infinity, repeatDelay: 1.2 };
  const wave = reduce ? {} : { animate: { rotate: [0, -16, 10, -12, 6, 0] }, transition: timing };
  const flick = reduce ? {} : { animate: { opacity: [0.35, 1, 0.5, 1, 0.35] }, transition: timing };

  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="19.5" fill={C.white} stroke={C.wash} />
      {/* tilted like the 👋 emoji; the wave turns around the wrist */}
      <g transform="translate(8.5 8.5) rotate(-16 12 13) scale(0.96)">
        <motion.g {...wave} style={{ originX: 0.5, originY: 0.95 }}>
          {/* mirrored so the thumb sits on the right */}
          <g transform="translate(24 0) scale(-1 1)" stroke={C.graphite} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={SILHOUETTE} fill={C.wash} stroke="none" />
            {LINES.map((d) => <path key={d} d={d} />)}
          </g>
        </motion.g>
      </g>
      <motion.g {...flick} stroke={C.blue} strokeWidth="1.5" strokeLinecap="round">
        <path d="M5.5 15.5c.3-3 1.8-5.7 4.2-7.5" />
        <path d="M34.5 25c-.4 2.8-1.9 5.3-4.1 7" />
      </motion.g>
    </svg>
  );
};

export default WavingHandIllustration;
