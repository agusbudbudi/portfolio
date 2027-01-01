import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, fadeUp, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// Empty-state art for "no portfolio yet": a blank profile card rises with a
// dashed Sky Blue avatar slot, name lines and two empty project tiles, then a
// solid Sky Blue "+" button pops onto the corner: start filling it in.
// Idle: the button bobs. House style: docs/ILLUSTRATION.md.

const EmptyPortfolioIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `ep-sh-${useId().replace(/:/g, '')}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* profile card */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="52" y="28" width="116" height="108" rx="10" fill={C.white} stroke={C.ash} />
        </g>

        {/* dashed avatar slot */}
        <motion.g variants={pop(0.5)} style={{ originX: 0.5, originY: 0.5 }}>
          <circle cx="80" cy="57" r="15" fill={C.whisper} stroke={C.blue} strokeWidth="2" strokeDasharray="3 2.5" />
          <circle cx="80" cy="53" r="4.5" fill={C.wash} />
          <path d="M72 65a8 6.5 0 0 1 16 0z" fill={C.wash} />
        </motion.g>
        <Bar delay={0.6} x="104" y="49" width="48" height="6" rx="3" fill={C.graphite} />
        <Bar delay={0.66} x="104" y="61" width="32" height="4" rx="2" fill={C.frost} />

        {/* empty project tiles */}
        <motion.g variants={fadeUp(0.75)}>
          <rect x="64" y="84" width="42" height="28" rx="6" fill={C.frost} />
          <rect x="114" y="84" width="42" height="28" rx="6" fill={C.frost} />
          <rect x="64" y="118" width="30" height="4" rx="2" fill={C.ash} />
          <rect x="114" y="118" width="24" height="4" rx="2" fill={C.ash} />
        </motion.g>
      </motion.g>

      {/* add button */}
      <motion.g variants={pop(1.05)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...loop({ y: [0, -3, 0] }, 2.8, 1.8)}>
          <g filter={`url(#${shadowId})`}>
            <rect x="150" y="112" width="30" height="30" rx="9" fill={C.blue} />
          </g>
          <path d="M165 120v14M158 127h14" stroke={C.white} strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default EmptyPortfolioIllustration;
