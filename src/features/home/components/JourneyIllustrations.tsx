import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Looping mini illustrations for the home "Alur belajar" steps. 80×80 viewBox,
// lilac disc, motion off under prefers-reduced-motion. Transform origins use
// fractions (0–1) because framer resolves SVG origins against each
// element's own box.

const VIOLET = '#3b9eff';
const LAVENDER = '#c9e4ff';
const LILAC = '#e3f2ff';
const ONYX = '#1a1b25';

const Svg: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <circle cx="40" cy="40" r="36" fill={LILAC} />
    {children}
  </svg>
);

/** 03 Praktik — a magnifier scans an app screen and a bug pops up on a row. */
export const PracticeIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const still = useReducedMotion();
  return (
    <Svg className={className}>
      <rect x="24" y="14" width="32" height="52" rx="6" fill={ONYX} />
      <rect x="27" y="19" width="26" height="42" rx="3" fill="#fff" />
      {[24, 33, 42, 51].map((y, i) => (
        <g key={y}>
          <rect x="30" y={y} width="20" height="6" rx="1.5" fill={i === 2 ? '#fee2e2' : LILAC} />
          <rect x="32" y={y + 2} width={i % 2 ? 9 : 12} height="2" rx="1" fill={i === 2 ? '#f87171' : LAVENDER} />
        </g>
      ))}
      <motion.g
        animate={still ? undefined : { x: [0, 0, -2, 0], y: [-16, 2, 2, -16] }}
        transition={{ duration: 4, times: [0, 0.35, 0.8, 1], repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="54" cy="44" r="7.5" fill="#fff" fillOpacity="0.6" stroke={VIOLET} strokeWidth="3" />
        <path d="M59.5 49.5l6 6" stroke={VIOLET} strokeWidth="3.5" strokeLinecap="round" />
      </motion.g>
      <motion.g
        style={{ originX: 0.5, originY: 0.5 }}
        initial={{ scale: still ? 1 : 0 }}
        animate={still ? undefined : { scale: [0, 0, 1.3, 1, 1, 0] }}
        transition={{ duration: 4, times: [0, 0.38, 0.46, 0.52, 0.8, 0.9], repeat: Infinity }}
      >
        <circle cx="20" cy="45" r="7" fill="#ef4444" stroke="#fff" strokeWidth="2" />
        <path d="M17 45h6M20 42v6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" transform="rotate(45 20 45)" />
      </motion.g>
    </Svg>
  );
};

/** 05 Dibimbing — mentee and mentor trading chat bubbles. */
export const GuidedIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const still = useReducedMotion();
  const pop = (delay: number, originX: number) =>
    still
      ? {}
      : {
          style: { originX, originY: 1 },
          initial: { scale: 0, opacity: 0 },
          animate: { scale: [0, 1, 1, 0], opacity: [0, 1, 1, 0] },
          transition: { duration: 3.2, times: [0, 0.12, 0.85, 1], repeat: Infinity, delay, repeatDelay: 0.4 },
        };
  return (
    <Svg className={className}>
      <circle cx="24" cy="50" r="7" fill={VIOLET} />
      <path d="M12 68a12 10 0 0 1 24 0z" fill={VIOLET} />
      <circle cx="56" cy="50" r="7" fill={ONYX} />
      <path d="M44 68a12 10 0 0 1 24 0z" fill={ONYX} />
      <motion.g {...pop(0, 0.25)}>
        <rect x="10" y="18" width="26" height="15" rx="7" fill="#fff" stroke={LAVENDER} />
        <circle cx="17" cy="25.5" r="1.6" fill={VIOLET} /><circle cx="23" cy="25.5" r="1.6" fill={VIOLET} /><circle cx="29" cy="25.5" r="1.6" fill={VIOLET} />
      </motion.g>
      <motion.g {...pop(1.6, 0.75)}>
        <rect x="44" y="18" width="26" height="15" rx="7" fill={VIOLET} />
        <rect x="49" y="23" width="16" height="2" rx="1" fill="#fff" />
        <rect x="49" y="27" width="10" height="2" rx="1" fill="#fff" opacity="0.7" />
      </motion.g>
    </Svg>
  );
};

/** Career growth: bars rise one by one, then a flag pops on the tallest. */
export const CareerIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const still = useReducedMotion();
  const bars = [{ x: 18, h: 14, fill: LAVENDER }, { x: 34, h: 24, fill: VIOLET }, { x: 50, h: 34, fill: ONYX }];
  return (
    <Svg className={className}>
      {bars.map((b, i) => (
        <motion.rect
          key={b.x} x={b.x} y={62 - b.h} width="12" height={b.h} rx="3" fill={b.fill}
          style={{ originX: 0.5, originY: 1 }}
          initial={{ scaleY: still ? 1 : 0 }}
          animate={still ? undefined : { scaleY: [0, 1, 1, 0] }}
          transition={{ duration: 4, times: [0, 0.2, 0.88, 1], repeat: Infinity, delay: i * 0.25 }}
        />
      ))}
      <motion.g
        style={{ originX: 0, originY: 1 }}
        initial={{ scale: still ? 1 : 0 }}
        animate={still ? undefined : { scale: [0, 0, 1.25, 1, 1, 0] }}
        transition={{ duration: 4, times: [0, 0.3, 0.4, 0.47, 0.85, 0.95], repeat: Infinity }}
      >
        <path d="M56 28V12" stroke={ONYX} strokeWidth="2" strokeLinecap="round" />
        <path d="M57 13h12l-3.5 4.5L69 22H57z" fill={VIOLET} />
      </motion.g>
    </Svg>
  );
};

/** Community: three people bob in turn while a heart beats above them. */
export const CommunityIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const still = useReducedMotion();
  const people = [
    { cx: 22, cy: 44, r: 6, fill: ONYX },
    { cx: 58, cy: 44, r: 6, fill: ONYX },
    { cx: 40, cy: 42, r: 8, fill: VIOLET },
  ];
  return (
    <Svg className={className}>
      {people.map((p, i) => (
        <motion.g
          key={p.cx}
          animate={still ? undefined : { y: [0, -3, 0, 0] }}
          transition={{ duration: 2.4, times: [0, 0.15, 0.3, 1], repeat: Infinity, delay: i * 0.3 }}
        >
          <circle cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} />
          <path d={`M${p.cx - p.r * 1.7} 64a${p.r * 1.7} ${p.r * 1.5} 0 0 1 ${p.r * 3.4} 0z`} fill={p.fill} />
        </motion.g>
      ))}
      <motion.path
        d="M40 27c-9-5.5-10-13-5-14.500 2.500-.7 4.300.8 5 2.300.7-1.500 2.500-3 5-2.300 5 1.500 4 9-5 14.500z" fill="#ef4444"
        style={{ originX: 0.5, originY: 0.5 }}
        animate={still ? undefined : { scale: [1, 1.2, 1, 1.15, 1, 1] }}
        transition={{ duration: 1.8, times: [0, 0.12, 0.24, 0.36, 0.48, 1], repeat: Infinity }}
      />
    </Svg>
  );
};
