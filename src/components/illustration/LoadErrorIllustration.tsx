import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Gagal memuat" art: a browser window rises with its content missing, a
// cloud with a broken link drops into it, then a solid Sky Blue refresh button
// pops onto the corner (try again). Idle: the link halves pulse apart and the
// refresh arrow turns now and then. House style: docs/ILLUSTRATION.md.

const LoadErrorIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `le-sh-${useId().replace(/:/g, '')}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* browser window */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="50" y="28" width="120" height="104" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <circle cx="61" cy="37" r="2.5" fill={C.ash} />
        <circle cx="69" cy="37" r="2.5" fill={C.ash} />
        <circle cx="77" cy="37" r="2.5" fill={C.ash} />
        <Bar delay={0.4} x="88" y="33" width="70" height="8" rx="4" fill={C.frost} />
        <path d="M50.5 46H169.5" stroke={C.frost} />
        <Bar delay={0.9} x="64" y="112" width="56" height="4" rx="2" fill={C.ash} />
        <Bar delay={0.96} x="64" y="120" width="36" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* cloud with a broken link */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: -14 },
          show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 200, damping: 15, delay: 0.55 } },
        }}
      >
        <path d="M88 102a14 14 0 0 1 2-27.8 18 18 0 0 1 34.6-4.6 13 13 0 0 1 11.4 23 10 10 0 0 1-6 9.4z" fill={C.wash} />
        <motion.g {...loop({ x: [0, -1.5, 0] }, 1.8, 2)}>
          <rect x="95" y="82" width="16" height="9" rx="4.5" fill={C.white} stroke={C.graphite} strokeWidth="2.5" />
        </motion.g>
        <motion.g {...loop({ x: [0, 1.5, 0] }, 1.8, 2)}>
          <rect x="115" y="82" width="16" height="9" rx="4.5" fill={C.white} stroke={C.graphite} strokeWidth="2.5" />
        </motion.g>
        <path d="M113 77v-5M108.5 78.5l-3-3M117.5 78.5l3-3M113 96v5M108.5 94.5l-3 3M117.5 94.5l3 3" stroke={C.graphite} strokeWidth="2" strokeLinecap="round" />
      </motion.g>

      {/* refresh button */}
      <motion.g variants={pop(1.05)} style={{ originX: 0.5, originY: 0.5 }}>
        <g filter={`url(#${shadowId})`}>
          <rect x="152" y="104" width="30" height="30" rx="9" fill={C.blue} />
        </g>
        <motion.g style={{ originX: '167px', originY: '119px' }} {...loop({ rotate: [0, 0, 360] }, 3.2, 2.2)}>
          <path d="M172.5 115.5a6.5 6.5 0 1 0 .8 5.4" stroke={C.white} strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M173.3 110.6v5.4h-5.4" stroke={C.white} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default LoadErrorIllustration;
