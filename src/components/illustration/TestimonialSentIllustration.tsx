import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, STAR_BODY, fadeUp, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Testimonimu terkirim" art: the rating star hops in, its speech bubble fills
// with five stars and the text, then Mentor.QA answers with a heart. Confetti
// bursts around them. Idle: the star sways, the heart beats, confetti twinkles.

// [x, y, burst-from dx, dy, shape, color]
const CONFETTI: [number, number, number, number, 'dot' | 'bar', string][] = [
  [20, 60, 22, 12, 'bar', C.honey],
  [28, 26, 18, 16, 'dot', C.wash],
  [104, 8, 0, 18, 'bar', C.blue],
  [168, 20, -14, 18, 'dot', C.honey],
  [196, 44, -20, 12, 'bar', C.blue],
  [206, 84, -24, 0, 'dot', C.butter],
  [200, 122, -18, -12, 'bar', C.honey],
  [22, 138, 20, -14, 'dot', C.blue],
];

const TestimonialSentIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `ts-sh-${useId().replace(/:/g, '')}`;
  return (
    <IllustrationFrame className={className}>
      <defs><Shadow id={shadowId} /></defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="112" cy="84" r="68" fill={C.cream} />

      {/* the testimonial, said by the star */}
      <motion.g variants={pop(0.5)} style={{ originX: 0.9, originY: 1 }}>
        <g filter={`url(#${shadowId})`}>
          <path
            d="M42 20h84a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12h-1.500l5 11.5-15.5-11.500H42a12 12 0 0 1-12-12V32a12 12 0 0 1 12-12z"
            fill={C.white} stroke={C.graphite} strokeWidth="2" strokeLinejoin="round"
          />
        </g>
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.g key={i} variants={pop(0.8 + i * 0.09)} style={{ originX: 0.5, originY: 0.5 }}>
            <path d={STAR_BODY} transform={`translate(${41 + i * 17.5} 27) scale(0.34)`} fill={C.honey} />
          </motion.g>
        ))}
        <Bar delay={1.3} x="43" y="51" width="80" height="4" rx="2" fill={C.ash} />
        <Bar delay={1.4} x="43" y="60" width="54" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* the star */}
      <motion.ellipse variants={fadeUp(0.25)} cx="153" cy="151" rx="26" ry="3.5" fill={C.butter} />
      <motion.g
        variants={{
          hidden: { y: 34, opacity: 0 },
          show: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 240, damping: 11, delay: 0.15 } },
        }}
      >
        <path d="M144 134v14.500h-4.500M162 134v14.500h4.5" stroke={C.graphite} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <motion.g style={{ originX: 0.5, originY: 1 }} {...loop({ rotate: [0, -4, 0, 4, 0] }, 3.6, 1.8)}>
          <g transform="translate(103 54) scale(2.08)">
            <path d={STAR_BODY} fill={C.honey} stroke={C.graphite} strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M11.6 21.600l5.2-.8q1.6-.3 2.4-1.800l1.6-3.2" stroke={C.butter} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M17 25.200q2-2.8 4 0M27 25.200q2-2.8 4 0" stroke={C.graphite} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="15.8" cy="28.6" r="1.7" fill={C.butter} />
            <circle cx="32.2" cy="28.6" r="1.7" fill={C.butter} />
            <path d="M20 28h8q-.5 4.8-4 4.800t-4-4.800z" fill={C.graphite} stroke={C.graphite} strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        </motion.g>
      </motion.g>

      {/* our answer: a heart */}
      <motion.g variants={slide(-14, 8, 1.75)}>
        <path d="M50 98h34a9 9 0 0 1 9 9v17a9 9 0 0 1-9 9H60.500L50 142v-9a9 9 0 0 1-9-9v-17a9 9 0 0 1 9-9z" fill={C.blue} stroke={C.graphite} strokeWidth="2" strokeLinejoin="round" />
        <motion.path
          style={{ originX: 0.5, originY: 0.5 }} {...loop({ scale: [1, 1.16, 1] }, 1.4, 2.4)}
          d="M67 125.500c-6-4.2-9-7.4-9-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 3.6-3 6.8-9 11z" fill={C.white}
        />
      </motion.g>

      {CONFETTI.map(([x, y, dx, dy, shape, color], i) => (
        <motion.g
          key={i}
          variants={{
            hidden: { x: dx, y: dy, scale: 0, opacity: 0 },
            show: { x: 0, y: 0, scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 170, damping: 13, delay: 1.3 + (i % 3) * 0.06 } },
          }}
        >
          <motion.g {...loop({ opacity: [1, 0.4, 1] }, 1.8, 2.4 + i * 0.2)}>
            {shape === 'dot'
              ? <circle cx={x} cy={y} r="3" fill={color} />
              : <rect x={x - 4.5} y={y - 1.8} width="9" height="3.6" rx="1.8" fill={color} transform={`rotate(${i * 35 + 20} ${x} ${y})`} />}
          </motion.g>
        </motion.g>
      ))}
    </IllustrationFrame>
  );
};

export default TestimonialSentIllustration;
