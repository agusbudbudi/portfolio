import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, draw, pop, slide, useLoop } from '../../../components/illustration/illustrationKit';
import { Bar, ConfettiBurst, IllustrationFrame, Shadow, type ConfettiPiece } from '../../../components/illustration/IllustrationParts';

// "Tugas terkirim!" art for the self-assessment and feedback popups: the
// assignment sheet rises and its lines fill in, then a green check button
// springs onto the corner, its tick draws and a burst of confetti flies out
// and fades away. Plays once when the popup opens. Idle: the check button
// bobs. Success art (green focal, one-off confetti): docs/ILLUSTRATION.md.

// Check button centre: confetti bursts out from here.
const OX = 157;
const OY = 121;

const CONFETTI: ConfettiPiece[] = [
  [126, 98, 'bar', 0, 30],
  [134, 78, 'dot', 1, 0],
  [152, 70, 'bar', 2, -40],
  [172, 76, 'dot', 3, 0],
  [188, 94, 'bar', 4, 60],
  [194, 116, 'dot', 0, 0],
  [190, 138, 'bar', 1, -20],
  [124, 124, 'dot', 3, 0],
  [178, 60, 'bar', 4, 15],
  [142, 90, 'dot', 2, 0],
];

const SubmittedIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const shadowId = `sub-sh-${useId().replace(/:/g, '')}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* assignment sheet */}
      <motion.g variants={slide(0, 14, 0.1)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="62" y="24" width="96" height="112" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <Bar delay={0.3} x="74" y="37" width="40" height="6" rx="3" fill={C.graphite} />
        <Bar delay={0.38} x="74" y="52" width="66" height="4" rx="2" fill={C.ash} />
        <Bar delay={0.44} x="74" y="62" width="54" height="4" rx="2" fill={C.frost} />
        <Bar delay={0.5} x="74" y="72" width="60" height="4" rx="2" fill={C.frost} />
        <Bar delay={0.56} x="74" y="88" width="48" height="4" rx="2" fill={C.ash} />
        <Bar delay={0.62} x="74" y="98" width="58" height="4" rx="2" fill={C.frost} />
        <Bar delay={0.68} x="74" y="108" width="40" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* confetti: bursts out of the check once, then fades away */}
      <ConfettiBurst ox={OX} oy={OY} pieces={CONFETTI} delay={1.05} />

      {/* check button: springs in, tick draws */}
      <motion.g
        variants={{
          hidden: { scale: 0, rotate: -20, opacity: 0 },
          show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 13, delay: 0.85 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <motion.g {...loop({ y: [0, -3, 0] }, 2.8, 2.8)}>
          <g filter={`url(#${shadowId})`}>
            <rect x="140" y="104" width="34" height="34" rx="10" fill={C.success} />
          </g>
          <motion.path
            variants={draw(1.1, 0.35)}
            d="M148.5 121.5l6 6 11-12"
            stroke={C.white}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default SubmittedIllustration;
