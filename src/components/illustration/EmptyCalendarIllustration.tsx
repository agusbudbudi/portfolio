import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, fadeUp, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// Empty-state art for "no bookings yet": a calendar rises, its day grid fills
// in, then one open slot pops out as a dashed Sky Blue cell with a "+" (pick a
// time) and a solid Sky Blue chat bubble lands on the right edge (the 1:1
// session). Idle: the bubble bobs. House style: docs/ILLUSTRATION.md.

const COLS = [64, 88, 112, 136];
const ROWS = [62, 87, 112];
const CELL = 20;
const OPEN = { col: 2, row: 1 };

const EmptyCalendarIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `ec-sh-${useId().replace(/:/g, '')}`;
  const ox = COLS[OPEN.col];
  const oy = ROWS[OPEN.row];
  const mid = CELL / 2;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* calendar */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="52" y="28" width="116" height="114" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <path d="M52.5 38a9.5 9.5 0 0 1 9.5-9.5h96a9.5 9.5 0 0 1 9.5 9.5v14h-115z" fill={C.frost} />
        <path d="M52.5 52H167.5" stroke={C.ash} />
        <Bar delay={0.4} x="64" y="37" width="44" height="6" rx="3" fill={C.ash} />
        {/* binder rings */}
        <rect x="76" y="20" width="7" height="16" rx="3.5" fill={C.graphite} />
        <rect x="137" y="20" width="7" height="16" rx="3.5" fill={C.graphite} />

        {/* day grid */}
        <motion.g variants={fadeUp(0.5)}>
          {ROWS.map((y, r) =>
            COLS.map((x, c) =>
              r === OPEN.row && c === OPEN.col ? null : (
                <rect key={`${r}-${c}`} x={x} y={y} width={CELL} height={CELL} rx="5" fill={C.frost} />
              ),
            ),
          )}
        </motion.g>

        {/* the open slot */}
        <motion.g variants={pop(0.8)} style={{ originX: 0.5, originY: 0.5 }}>
          <rect x={ox} y={oy} width={CELL} height={CELL} rx="5" fill={C.whisper} stroke={C.blue} strokeWidth="2" strokeDasharray="3 2.5" />
          <path d={`M${ox + mid} ${oy + 5}v10M${ox + 5} ${oy + mid}h10`} stroke={C.blue} strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
      </motion.g>

      {/* chat bubble: the 1:1 session */}
      <motion.g variants={pop(1.05)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...loop({ y: [0, -3, 0] }, 2.8, 1.8)}>
          <g filter={`url(#${shadowId})`}>
            <path
              d="M162 42h26a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5h-13l-6.5 6v-6H162a5 5 0 0 1-5-5V47a5 5 0 0 1 5-5z"
              fill={C.blue}
            />
          </g>
          <circle cx="168" cy="53.5" r="2.4" fill={C.white} />
          <circle cx="175" cy="53.5" r="2.4" fill={C.white} />
          <circle cx="182" cy="53.5" r="2.4" fill={C.white} />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default EmptyCalendarIllustration;
