import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CONFETTI_COLORS, grow } from './illustrationKit';

export const Shadow: React.FC<{ id: string }> = ({ id }) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="150%">
    <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#272835" floodOpacity="0.08" />
  </filter>
);

/** Text-line placeholder that grows in from the left. */
export const Bar: React.FC<React.SVGProps<SVGRectElement> & { delay: number }> = ({ delay, ...rest }) => (
  <motion.rect variants={grow(delay)} style={{ originX: 0 }} {...(rest as object)} />
);

/** 220×160 svg that plays its children's entrance once when scrolled into view. */
export const IllustrationFrame: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 220 160"
      className={className}
      fill="none"
      aria-hidden="true"
      initial={reduce ? 'show' : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
    >
      {children}
    </motion.svg>
  );
};

/** Confetti piece: [x, y, shape, CONFETTI_COLORS index, rotation]. */
export type ConfettiPiece = [number, number, 'bar' | 'dot', number, number];

/**
 * One-off confetti burst for success art (docs/ILLUSTRATION.md → Success art):
 * every piece flies out of (ox, oy) to its spot, drifts down a little and fades
 * out. Hidden in the final state, so reduced motion shows none. Must sit inside
 * an IllustrationFrame (it reads the frame's `hidden` → `show` variants).
 */
export const ConfettiBurst: React.FC<{ ox: number; oy: number; pieces: ConfettiPiece[]; delay: number }> = ({ ox, oy, pieces, delay }) => (
  <>
    {pieces.map(([x, y, shape, color, rot], i) => (
      <motion.g
        key={i}
        opacity={0}
        variants={{
          hidden: { x: ox - x, y: oy - y, scale: 0, opacity: 0 },
          show: {
            x: [ox - x, 0, 0],
            y: [oy - y, 0, 10],
            scale: [0, 1, 0.8],
            opacity: [0, 1, 0],
            transition: { duration: 1.6, delay: delay + (i % 4) * 0.03, times: [0, 0.35, 1], ease: 'easeOut' },
          },
        }}
      >
        {shape === 'dot' ? (
          <circle cx={x} cy={y} r="3" fill={CONFETTI_COLORS[color % CONFETTI_COLORS.length]} />
        ) : (
          <rect
            x={x - 4.5} y={y - 1.8} width="9" height="3.6" rx="1.8"
            fill={CONFETTI_COLORS[color % CONFETTI_COLORS.length]}
            transform={`rotate(${rot} ${x} ${y})`}
          />
        )}
      </motion.g>
    ))}
  </>
);
