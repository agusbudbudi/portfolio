import React from 'react';
import { motion, useReducedMotion, type Transition } from 'framer-motion';
import { C, pop } from '../../../components/illustration/illustrationKit';
import { Bar } from '../../../components/illustration/IllustrationParts';
import PixelMosaic from '../../../components/illustration/PixelMosaic';

// Compact hero art for /faq, built like the /qa-library hero: a white FAQ
// card on a Whisper disc, the open question lit Sky Blue over its answer
// lines, a Sky Blue "?" bubble asking and a Graphite "Terjawab" tag. The open
// row moves through the list on a loop. Entrance plays once in view; static
// (first row open) under reduced motion. Brand tokens only; decorative.

const LOOP = 9;
const ENTRANCE = 1.2;

const CARD = { x: 118, y: 36, w: 224, h: 236 };
const ROW_X = CARD.x + 16;
const ROW_W = CARD.w - 32;
const ROW_H = 30;
const OPEN_H = 78;
const GAP = 8;
/** Question bar width per row. */
const ROWS = [118, 96, 132];
/** Which row is open in each third of the loop. */
const PHASES = [0, 1, 2];
// Each phase holds, then eases into the next; the last eases back to the first.
const TIMES = [0, 0.28, 0.333, 0.613, 0.666, 0.946, 1];

/** Row tops while row `open` is the open one. */
const rowTops = (open: number) => {
  let y = CARD.y + 66;
  return ROWS.map((_, i) => {
    const top = y;
    y += (i === open ? OPEN_H : ROW_H) + GAP;
    return top;
  });
};
const LAYOUTS = PHASES.map(rowTops);
/** Seven keyframes from a per-phase value. */
const frames = <T,>(pick: (phase: number) => T): T[] => [pick(0), pick(0), pick(1), pick(1), pick(2), pick(2), pick(0)];

const Chevron: React.FC<{ x: number; y: number; up: boolean; color: string }> = ({ x, y, up, color }) => (
  <path
    d={up ? `M${x - 5} ${y + 2} l5 -5 l5 5` : `M${x - 5} ${y - 2} l5 5 l5 -5`}
    stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
  />
);

const FaqHeroArt: React.FC = () => {
  const reduce = !!useReducedMotion();
  const loop: Transition = { duration: LOOP, times: TIMES, repeat: Infinity, ease: 'easeInOut', delay: ENTRANCE };
  const anim = <T,>(prop: string, pick: (phase: number) => T) =>
    reduce ? {} : { animate: { [prop]: frames(pick) }, transition: loop };

  return (
    <div aria-hidden="true" className="relative w-full max-w-[380px] ml-auto select-none">
      <PixelMosaic variant="blue" className="absolute -top-8 -right-6 w-[55%] max-w-[220px] opacity-70" />
      <motion.svg
        viewBox="0 0 460 300"
        className="relative w-full h-auto"
        fill="none"
        initial={reduce ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
      >
        <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="230" cy="150" r="128" fill={C.whisper} />

        {/* the FAQ card: rises in, then floats */}
        <motion.g
          variants={{
            hidden: { opacity: 0, y: 24 },
            show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.1 } },
          }}
        >
          <motion.g {...(reduce ? {} : { animate: { y: [0, -6, 0] }, transition: { duration: 4, repeat: Infinity, ease: 'easeInOut', delay: ENTRANCE } })}>
            <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx="12" fill={C.white} stroke={C.ash} />
            {/* title + "FAQ" pill */}
            <Bar delay={0.35} x={ROW_X} y={CARD.y + 20} width="90" height="10" rx="5" fill={C.blue} />
            <rect x={ROW_X} y={CARD.y + 38} width="40" height="16" rx="8" fill={C.whisper} />
            <text x={ROW_X + 20} y={CARD.y + 50} textAnchor="middle" fontSize="9" fontWeight="700" fill={C.blue} style={{ fontFamily: 'inherit' }}>
              FAQ
            </text>

            {ROWS.map((barW, i) => {
              const top0 = LAYOUTS[0][i];
              const isOpen = (phase: number) => PHASES[phase] === i;
              const startsOpen = isOpen(0);
              return (
                <motion.g key={i} {...anim('y', (p) => LAYOUTS[p][i] - top0)}>
                  <motion.rect
                    x={ROW_X} y={top0} width={ROW_W} rx="10" fill={C.white} strokeWidth="1.5"
                    height={startsOpen ? OPEN_H : ROW_H} stroke={startsOpen ? C.blue : C.frost}
                    initial={false}
                    {...(reduce ? {} : {
                      animate: {
                        height: frames((p) => (isOpen(p) ? OPEN_H : ROW_H)),
                        stroke: frames((p) => (isOpen(p) ? C.blue : C.frost)),
                      },
                      transition: loop,
                    })}
                  />
                  {/* open: blue question, chevron up, answer lines */}
                  <motion.g initial={{ opacity: startsOpen ? 1 : 0 }} {...anim('opacity', (p) => (isOpen(p) ? 1 : 0))}>
                    <rect x={ROW_X + 14} y={top0 + 12} width={barW} height="6" rx="3" fill={C.blue} />
                    <Chevron x={ROW_X + ROW_W - 18} y={top0 + 15} up color={C.blue} />
                    <rect x={ROW_X + 14} y={top0 + 32} width={ROW_W - 40} height="5" rx="2.5" fill={C.ash} />
                    <rect x={ROW_X + 14} y={top0 + 44} width={ROW_W - 64} height="5" rx="2.5" fill={C.ash} />
                    <rect x={ROW_X + 14} y={top0 + 56} width={ROW_W - 100} height="5" rx="2.5" fill={C.ash} />
                  </motion.g>
                  {/* closed: grey question, chevron down */}
                  <motion.g initial={{ opacity: startsOpen ? 0 : 1 }} {...anim('opacity', (p) => (isOpen(p) ? 0 : 1))}>
                    <Bar delay={0.45 + i * 0.08} x={ROW_X + 14} y={top0 + 12} width={barW} height="6" rx="3" fill={C.ash} />
                    <Chevron x={ROW_X + ROW_W - 18} y={top0 + 15} up={false} color={C.steel} />
                  </motion.g>
                </motion.g>
              );
            })}
          </motion.g>
        </motion.g>

        {/* the question: Sky Blue bubble, top left */}
        <motion.g variants={pop(0.8)} style={{ originX: 0.5, originY: 0.5 }}>
          <motion.g {...(reduce ? {} : { animate: { y: [0, -5, 0] }, transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: ENTRANCE } })}>
            <path d="M88 92 L78 114 L104 100 Z" fill={C.blue} />
            <circle cx="106" cy="72" r="30" fill={C.blue} />
            <text x="106" y="83" textAnchor="middle" fontSize="30" fontWeight="700" fill={C.white} style={{ fontFamily: 'inherit' }}>?</text>
          </motion.g>
        </motion.g>

        {/* the answer: Graphite tag, bottom right */}
        <motion.g variants={pop(1)} style={{ originX: 0.5, originY: 0.5 }}>
          <motion.g {...(reduce ? {} : { animate: { y: [0, 4, 0] }, transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: ENTRANCE + 0.6 } })}>
            <rect x="328" y="246" width="116" height="30" rx="15" fill={C.graphite} />
            <circle cx="346" cy="261" r="8" fill={C.blue} />
            <path d="M342 261l3 3 5-6" stroke={C.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <text x="395" y="265" textAnchor="middle" fontSize="12" fontWeight="600" fill={C.white} style={{ fontFamily: 'inherit' }}>Terjawab</text>
          </motion.g>
        </motion.g>
      </motion.svg>
    </div>
  );
};

export default FaqHeroArt;
