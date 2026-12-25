import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, pop, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Gagal memuat" art: a page window rises with its content missing, a cloud
// with a broken link drops onto it and a refresh badge pops onto the corner
// (try again). Idle: the badge turns now and then, the link halves pulse,
// pixels twinkle. Same flat-vector kit as the other illustrations
// (docs/DESIGN.md → Mentor.QA Adaptations).

const PIXELS: [number, number, number, string, number][] = [
  [26, 44, 6, C.wash, 0.4],
  [36, 32, 4, C.blue, 1.4],
  [188, 112, 6, C.wash, 0.9],
  [196, 100, 4, C.blue, 1.9],
];

const LoadErrorIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const uid = useId().replace(/:/g, '');
  const shadowId = `le-sh-${uid}`;
  return (
    <IllustrationFrame className={className}>
      <defs><Shadow id={shadowId} /></defs>
      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />
      {PIXELS.map(([x, y, s, fill, delay]) => (
        <motion.rect key={`${x}-${y}`} variants={pop(0.2 + delay / 4)} x={x} y={y} width={s} height={s} rx="1" fill={fill}
          {...loop({ opacity: [1, 0.35, 1] }, 2.4, delay)} />
      ))}

      {/* page window: title bar dots, empty content */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: 22 },
          show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.1 } },
        }}
      >
        <g filter={`url(#${shadowId})`}>
          <rect x="44" y="40" width="132" height="92" rx="8" fill={C.white} stroke={C.ash} />
        </g>
        <path d="M44 56 h132" stroke={C.frost} strokeWidth="1.5" />
        <circle cx="54" cy="48" r="2.5" fill={C.ash} />
        <circle cx="62" cy="48" r="2.5" fill={C.ash} />
        <circle cx="70" cy="48" r="2.5" fill={C.ash} />
        <Bar delay={0.45} x="56" y="112" width="60" height="4" rx="2" fill={C.frost} />
        <Bar delay={0.52} x="56" y="120" width="40" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* cloud with a broken link */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: -14 },
          show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 200, damping: 15, delay: 0.55 } },
        }}
      >
        <path d="M86 98 a14 14 0 0 1 2 -27.8 a18 18 0 0 1 34.6 -4.6 a13 13 0 0 1 11.4 23 a10 10 0 0 1 -6 9.4 z" fill={C.wash} />
        <motion.g {...loop({ x: [0, -1.5, 0] }, 1.8, 2)}>
          <rect x="94" y="78" width="16" height="8" rx="4" stroke={C.blue} strokeWidth="3" fill="none" />
        </motion.g>
        <motion.g {...loop({ x: [0, 1.5, 0] }, 1.8, 2)}>
          <rect x="114" y="78" width="16" height="8" rx="4" stroke={C.blue} strokeWidth="3" fill="none" />
        </motion.g>
        <path d="M110 72 l2 -4 M114 72 l-2 -4 M110 92 l2 4 M114 92 l-2 4" stroke={C.graphite} strokeWidth="1.8" strokeLinecap="round" />
      </motion.g>

      {/* refresh badge */}
      <motion.g
        variants={{
          hidden: { scale: 0, rotate: -30, opacity: 0 },
          show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 320, damping: 14, delay: 1.05 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <circle cx="176" cy="40" r="14" fill={C.white} />
        <circle cx="176" cy="40" r="11.5" fill={C.blue} />
        <motion.g style={{ originX: '176px', originY: '40px' }} {...loop({ rotate: [0, 0, 360] }, 3.2, 2.2)}>
          <path d="M181 37 a5.5 5.5 0 1 0 0.6 4.6" stroke={C.white} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M181.6 32.8 v4.6 h-4.6" stroke={C.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default LoadErrorIllustration;
