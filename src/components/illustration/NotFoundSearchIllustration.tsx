import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, draw, pop, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Tidak ditemukan" art (missing course, lesson or project): two course cards settle in, the front one is
// an empty dashed slot (the course that isn't there), a magnifying glass
// slides over to look for it and a question badge pops onto the slot. Idle:
// the glass searches back and forth, the badge bobs, pixels twinkle. Same
// flat-vector kit as the other illustrations (docs/DESIGN.md → Mentor.QA
// Adaptations).

// Pixel squares around the scene: [x, y, size, color, twinkle delay]
const PIXELS: [number, number, number, string, number][] = [
  [24, 40, 6, C.wash, 0.3],
  [34, 28, 4, C.blue, 1.2],
  [190, 116, 6, C.wash, 0.8],
  [198, 104, 4, C.blue, 1.8],
  [28, 122, 5, C.wash, 2.1],
];

const NotFoundSearchIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const uid = useId().replace(/:/g, '');
  const shadowId = `nfs-sh-${uid}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {PIXELS.map(([x, y, s, fill, delay]) => (
        <motion.rect key={`${x}-${y}`} variants={pop(0.2 + delay / 4)} x={x} y={y} width={s} height={s} rx="1" fill={fill}
          {...loop({ opacity: [1, 0.35, 1] }, 2.4, delay)} />
      ))}

      {/* back card: a real course (thumbnail band + lines), tilted left */}
      <motion.g
        variants={{
          hidden: { opacity: 0, x: -18, rotate: 0 },
          show: { opacity: 1, x: 0, rotate: -8, transition: { type: 'spring', stiffness: 170, damping: 18, delay: 0.1 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <g filter={`url(#${shadowId})`}>
          <rect x="38" y="44" width="80" height="90" rx="8" fill={C.white} stroke={C.ash} />
        </g>
        <rect x="44" y="50" width="68" height="36" rx="5" fill={C.wash} />
        <rect x="50" y="56" width="24" height="4" rx="2" fill={C.white} />
        <rect x="50" y="64" width="34" height="6" rx="3" fill={C.blue} />
        <rect x="44" y="94" width="20" height="5" rx="2.5" fill={C.whisper} />
        <rect x="44" y="104" width="56" height="4" rx="2" fill={C.graphite} />
        <rect x="44" y="113" width="44" height="3" rx="1.5" fill={C.frost} />
        <rect x="44" y="120" width="50" height="3" rx="1.5" fill={C.frost} />
      </motion.g>

      {/* front card: the missing course, an empty dashed slot */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: 22 },
          show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.25 } },
        }}
      >
        <motion.g {...loop({ y: [0, -2, 0] }, 4, 2.2)}>
          <g filter={`url(#${shadowId})`}>
            <rect x="92" y="34" width="86" height="98" rx="8" fill={C.white} />
          </g>
          <rect x="92" y="34" width="86" height="98" rx="8" stroke={C.ash} strokeWidth="1.5" strokeDasharray="5 4" />
          <rect x="99" y="41" width="72" height="40" rx="5" fill={C.frost} />
          <Bar delay={0.6} x="99" y="90" width="22" height="5" rx="2.5" fill={C.frost} />
          <Bar delay={0.68} x="99" y="101" width="58" height="4" rx="2" fill={C.ash} />
          <Bar delay={0.74} x="99" y="110" width="44" height="3" rx="1.5" fill={C.frost} />
          <Bar delay={0.8} x="99" y="117" width="52" height="3" rx="1.5" fill={C.frost} />
        </motion.g>
      </motion.g>

      {/* magnifying glass: slides in, then searches across the slot */}
      <motion.g
        variants={{
          hidden: { opacity: 0, x: 26, y: 18 },
          show: { opacity: 1, x: 0, y: 0, transition: { type: 'spring', stiffness: 160, damping: 16, delay: 0.9 } },
        }}
      >
        <motion.g {...loop({ x: [0, -14, -4, 0], y: [0, 4, -2, 0] }, 6, 2.6)}>
          <line x1="148" y1="88" x2="164" y2="104" stroke={C.graphite} strokeWidth="7" strokeLinecap="round" />
          <circle cx="135" cy="75" r="18" fill={C.white} fillOpacity="0.55" stroke={C.graphite} strokeWidth="4.5" />
          <path d="M125 68 a11 11 0 0 1 8 -4.5" stroke={C.white} strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
      </motion.g>

      {/* question badge on the slot's corner */}
      <motion.g
        variants={{
          hidden: { scale: 0, rotate: -15, opacity: 0 },
          show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 320, damping: 14, delay: 1.3 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <motion.g {...loop({ y: [0, -3, 0] }, 2.2, 2.4)}>
          <circle cx="178" cy="34" r="14" fill={C.white} />
          <circle cx="178" cy="34" r="11.5" fill={C.blue} />
          <motion.path
            variants={draw(1.5, 0.35)}
            d="M174.2 31 a3.9 3.9 0 1 1 5.6 3.5 c-1.2 0.6 -1.8 1.3 -1.8 2.6"
            stroke={C.white} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
          />
          <motion.circle variants={pop(1.75)} cx="178" cy="41" r="1.5" fill={C.white} />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default NotFoundSearchIllustration;
