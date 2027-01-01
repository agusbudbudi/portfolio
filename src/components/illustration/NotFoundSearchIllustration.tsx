import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, draw, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Tidak ditemukan" art (missing course, lesson or project): an empty course
// card with a dashed outline rises (the one that isn't there), a magnifying
// glass slides over to look for it and a solid Sky Blue "?" button pops onto
// the corner. Idle: the glass searches back and forth.
// House style: docs/ILLUSTRATION.md.

const NotFoundSearchIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `nfs-sh-${useId().replace(/:/g, '')}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* the missing course: an empty card with a dashed outline */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="56" y="28" width="108" height="106" rx="10" fill={C.white} />
        </g>
        <rect x="56.75" y="28.75" width="106.5" height="104.5" rx="9.5" stroke={C.ash} strokeWidth="1.5" strokeDasharray="5 4" />
        <rect x="66" y="38" width="88" height="42" rx="6" fill={C.frost} />
        <Bar delay={0.45} x="66" y="90" width="28" height="5" rx="2.5" fill={C.frost} />
        <Bar delay={0.52} x="66" y="102" width="64" height="4" rx="2" fill={C.ash} />
        <Bar delay={0.58} x="66" y="112" width="48" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* magnifying glass: slides in, then searches across the card */}
      <motion.g
        variants={{
          hidden: { opacity: 0, x: 26, y: 18 },
          show: { opacity: 1, x: 0, y: 0, transition: { type: 'spring', stiffness: 160, damping: 16, delay: 0.7 } },
        }}
      >
        <motion.g {...loop({ x: [0, -12, -4, 0], y: [0, 3, -2, 0] }, 6, 2.4)}>
          <line x1="134" y1="112" x2="149" y2="127" stroke={C.graphite} strokeWidth="7" strokeLinecap="round" />
          <circle cx="120" cy="98" r="19" fill={C.white} fillOpacity="0.6" stroke={C.graphite} strokeWidth="4.5" />
          <path d="M109.5 91a12 12 0 0 1 8.5-5" stroke={C.wash} strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      </motion.g>

      {/* "?" button on the card's corner */}
      <motion.g variants={pop(1.1)} style={{ originX: 0.5, originY: 0.5 }}>
        <g filter={`url(#${shadowId})`}>
          <rect x="146" y="18" width="30" height="30" rx="9" fill={C.blue} />
        </g>
        <motion.path
          variants={draw(1.3, 0.35)}
          d="M156.5 29.5a4.6 4.6 0 1 1 6.6 4.1c-1.4.7-2.1 1.5-2.1 3.1"
          stroke={C.white}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <motion.circle variants={pop(1.55)} style={{ originX: 0.5, originY: 0.5 }} cx="161" cy="41.5" r="1.8" fill={C.white} />
      </motion.g>
    </IllustrationFrame>
  );
};

export default NotFoundSearchIllustration;
