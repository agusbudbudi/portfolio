import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { C, fadeUp, pop, slide, useLoop } from '../../../components/illustration/illustrationKit';

// Small spot illustrations for the home "Kenapa Mentor.QA?" benefits, drawn
// to read at 80px: one bold object each on a Whisper disc, in the same
// language as TrophyIllustration (Sky Blue focal, Graphite parts, white
// highlights, grey details). Entrance plays once when scrolled into view,
// then at most one quiet idle loop. House style: docs/ILLUSTRATION.md.

const Spot: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      aria-hidden="true"
      initial={reduce ? 'show' : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
    >
      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="40" cy="40" r="34" fill={C.whisper} />
      {children}
    </motion.svg>
  );
};

/** Bars grow up from the baseline (scaleY), staggered. */
const rise = (delay: number): Variants => ({
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { type: 'spring', stiffness: 220, damping: 18, delay } },
});

/** Praktik: a magnifier settles on one row of an app screen and a "!" badge pops: bug found. */
export const PracticeIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const rows = [22, 31, 40, 49];
  return (
    <Spot className={className}>
      <motion.g variants={slide(0, 10, 0.1)}>
        <rect x="24" y="12" width="30" height="56" rx="7" fill={C.graphite} />
        <rect x="27" y="17" width="24" height="46" rx="3.5" fill={C.white} />
        <rect x="35" y="14" width="8" height="1.6" rx="0.8" fill={C.steel} />
      </motion.g>
      <motion.g variants={fadeUp(0.3)}>
        {rows.map((y, i) => (
          <g key={y}>
            <rect x="29.5" y={y} width="19" height="6.5" rx="2" fill={i === 2 ? C.whisper : C.frost} />
            <rect x="31.5" y={y + 2.25} width={i % 2 ? 9 : 12} height="2" rx="1" fill={i === 2 ? C.blue : C.ash} />
          </g>
        ))}
      </motion.g>
      <motion.g variants={slide(14, -14, 0.55)}>
        <motion.g {...loop({ x: [0, -2, 0], y: [0, 1, 0] }, 3, 1.6)}>
          <path d="M58 50l6 6" stroke={C.graphite} strokeWidth="4" strokeLinecap="round" />
          <circle cx="52.5" cy="44.5" r="8" fill={C.white} fillOpacity="0.7" stroke={C.graphite} strokeWidth="3" />
          <path d="M48.5 41.5a5 5 0 0 1 3.5-2" stroke={C.wash} strokeWidth="2" strokeLinecap="round" />
        </motion.g>
      </motion.g>
      <motion.g variants={pop(0.85)} style={{ originX: 0.5, originY: 0.5 }}>
        <rect x="12" y="36" width="15" height="15" rx="4.5" fill={C.blue} />
        <path d="M19.5 40v4" stroke={C.white} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="19.5" cy="47.3" r="1.3" fill={C.white} />
      </motion.g>
    </Spot>
  );
};

/** Dibimbing: mentee (blue) asks in a white bubble, mentor (Graphite) answers in a blue one. */
export const GuidedIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  return (
    <Spot className={className}>
      <motion.g variants={slide(0, 10, 0.1)}>
        <circle cx="24" cy="50" r="7" fill={C.blue} />
        <path d="M12 68a12 10 0 0 1 24 0z" fill={C.blue} />
        <circle cx="56" cy="50" r="7" fill={C.graphite} />
        <path d="M44 68a12 10 0 0 1 24 0z" fill={C.graphite} />
      </motion.g>
      <motion.g variants={pop(0.4)} style={{ originX: 0.2, originY: 1 }}>
        <path d="M17 18h14a7 7 0 0 1 0 14h-9l-5 4v-4a7 7 0 0 1 0-14z" fill={C.white} stroke={C.ash} strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="18.5" cy="25" r="1.7" fill={C.blue} />
        <circle cx="24" cy="25" r="1.7" fill={C.blue} />
        <circle cx="29.5" cy="25" r="1.7" fill={C.blue} />
      </motion.g>
      <motion.g variants={pop(0.8)} style={{ originX: 0.8, originY: 1 }}>
        <motion.g {...loop({ y: [0, -2, 0] }, 2.8, 1.8)}>
          <path d="M49 16h14a7 7 0 0 1 0 14h-1v4l-5-4h-8a7 7 0 0 1 0-14z" fill={C.blue} />
          <rect x="47" y="20.5" width="16" height="2.2" rx="1.1" fill={C.white} />
          <rect x="47" y="25" width="10" height="2.2" rx="1.1" fill={C.white} opacity="0.7" />
        </motion.g>
      </motion.g>
    </Spot>
  );
};

/** Karier: bars climb from grey to Sky Blue and a flag lands on the tallest. */
export const CareerIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const bars = [
    { x: 17, h: 14, fill: C.ash },
    { x: 33, h: 24, fill: C.wash },
    { x: 49, h: 34, fill: C.blue },
  ];
  return (
    <Spot className={className}>
      {bars.map((b, i) => (
        <motion.g key={b.x} variants={rise(0.15 + i * 0.15)} style={{ originX: 0.5, originY: 1 }}>
          <rect x={b.x} y={62 - b.h} width="13" height={b.h} rx="3.5" fill={b.fill} />
          {i === 2 && <rect x={b.x + 3} y={62 - b.h + 4} width="2.4" height="12" rx="1.2" fill={C.white} opacity="0.6" />}
        </motion.g>
      ))}
      <path d="M13 63h54" stroke={C.graphite} strokeWidth="2.5" strokeLinecap="round" />
      <motion.g variants={pop(0.75)} style={{ originX: 0, originY: 1 }}>
        <path d="M55.5 28V11" stroke={C.graphite} strokeWidth="2.5" strokeLinecap="round" />
        <motion.g style={{ originX: 0, originY: 0.5 }} {...loop({ skewY: [0, -6, 0] }, 2.4, 1.6)}>
          <path d="M57 11.5h12l-3.5 4.5 3.5 4.5H57z" fill={C.blue} />
        </motion.g>
      </motion.g>
    </Spot>
  );
};

/** Komunitas: three people gather and a Sky Blue heart pops above them. */
export const CommunityIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const people = [
    { cx: 22, cy: 46, r: 6, fill: C.ash, delay: 0.1 },
    { cx: 58, cy: 46, r: 6, fill: C.ash, delay: 0.2 },
    { cx: 40, cy: 43, r: 8, fill: C.graphite, delay: 0.3 },
  ];
  return (
    <Spot className={className}>
      {people.map((p) => (
        <motion.g key={p.cx} variants={slide(0, 10, p.delay)}>
          <circle cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} />
          <path d={`M${p.cx - p.r * 1.7} 66a${p.r * 1.7} ${p.r * 1.5} 0 0 1 ${p.r * 3.4} 0z`} fill={p.fill} />
        </motion.g>
      ))}
      <motion.g variants={pop(0.65)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g style={{ originX: 0.5, originY: 0.5 }} {...loop({ scale: [1, 1.08, 1] }, 1.8, 1.6)}>
          <path d="M40 31c-8.5-5.2-11.5-10-9-13.6 2.1-3 6.3-2.6 9 .8 2.7-3.4 6.9-3.8 9-.8 2.5 3.6-.5 8.4-9 13.6z" fill={C.blue} />
          <ellipse cx="35.5" cy="19.5" rx="2" ry="1.3" fill={C.white} opacity="0.7" transform="rotate(-30 35.5 19.5)" />
        </motion.g>
      </motion.g>
    </Spot>
  );
};
