import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, draw, fadeUp, pop, slide, useLoop } from './illustrationKit';
import { Bar, ConfettiBurst, IllustrationFrame, Shadow, type ConfettiPiece } from './IllustrationParts';

// "Portfolio kamu sudah live!" art: a mini browser window rises, the URL
// types into the address bar, then the portfolio page builds itself section
// by section (profile, experience, project cards). A green "Live" badge
// springs onto the window corner and a burst of confetti flies out of it and
// fades away. Idle afterwards: the live dot pulses.
// Success art (green focal, one-off confetti): docs/ILLUSTRATION.md.

// "Live" badge centre: confetti bursts out from here.
const OX = 180;
const OY = 22;

const CONFETTI: ConfettiPiece[] = [
  [138, 12, 'bar', 0, 30],
  [156, 6, 'dot', 1, 0],
  [198, 6, 'bar', 2, -40],
  [208, 30, 'dot', 3, 0],
  [204, 52, 'bar', 4, 60],
  [190, 64, 'dot', 0, 0],
  [152, 42, 'bar', 1, -20],
  [124, 22, 'dot', 3, 0],
  [172, 50, 'bar', 4, 15],
  [210, 74, 'dot', 2, 0],
];

interface Props {
  className?: string;
  /** The learner's photo for the avatar; falls back to a drawn avatar. */
  photoUrl?: string;
}

const PortfolioLiveIllustration: React.FC<Props> = ({ className, photoUrl }) => {
  const loop = useLoop();
  const uid = useId().replace(/:/g, '');
  const avatarClip = `pl-avatar-${uid}`;
  const shadowId = `pl-sh-${uid}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
        <clipPath id={avatarClip}><circle cx="62" cy="64" r="11" /></clipPath>
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* browser window */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: 26 },
          show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.05 } },
        }}
      >
        <g>
          <g filter={`url(#${shadowId})`}>
            <rect x="34" y="24" width="152" height="118" rx="12" fill={C.white} stroke={C.ash} />
          </g>

          {/* chrome: dots + address bar with the URL typing in */}
          <path d="M34 36 a12 12 0 0 1 12 -12 h128 a12 12 0 0 1 12 12 v4 h-152 z" fill={C.frost} />
          <circle cx="45" cy="32" r="2.2" fill={C.ash} />
          <circle cx="52" cy="32" r="2.2" fill={C.ash} />
          <circle cx="59" cy="32" r="2.2" fill={C.ash} />
          <rect x="70" y="27.5" width="82" height="9" rx="4.5" fill={C.white} />
          <motion.path
            variants={draw(0.4, 0.25)}
            d="M75.5 31 v-1 a1.8 1.8 0 0 1 3.6 0 v1 M74.8 31 h5 v3.3 h-5 z"
            stroke={C.graphite} strokeWidth="1" strokeLinejoin="round"
          />
          <Bar delay={0.5} x="83" y="30.5" width="48" height="3" rx="1.5" fill={C.steel} />

          {/* profile header */}
          <motion.circle variants={pop(0.75)} style={{ originX: 0.5, originY: 0.5 }} cx="62" cy="64" r="13" fill={C.wash} />
          <motion.g variants={pop(0.8)} style={{ originX: 0.5, originY: 0.5 }}>
            {photoUrl ? (
              <image href={photoUrl} x="51" y="53" width="22" height="22" clipPath={`url(#${avatarClip})`} preserveAspectRatio="xMidYMid slice" />
            ) : (
              <g clipPath={`url(#${avatarClip})`}>
                <circle cx="62" cy="61" r="4.6" fill={C.blue} />
                <path d="M53 76 a9 7.5 0 0 1 18 0 z" fill={C.blue} />
              </g>
            )}
          </motion.g>
          <Bar delay={0.9} x="82" y="57" width="58" height="5" rx="2.5" fill={C.graphite} />
          <Bar delay={0.97} x="82" y="66" width="40" height="3.5" rx="1.75" fill={C.ash} />
          <motion.g variants={pop(1.05)} style={{ originX: 0, originY: 0.5 }}>
            <rect x="126" y="64.5" width="30" height="7" rx="3.5" fill={C.whisper} />
            <rect x="130" y="67.2" width="22" height="1.8" rx="0.9" fill={C.blue} />
          </motion.g>

          {/* experience rows */}
          <Bar delay={1.15} x="50" y="86" width="26" height="3.5" rx="1.75" fill={C.blue} />
          <motion.g variants={fadeUp(1.2)}>
            <rect x="50" y="93" width="7" height="7" rx="2" fill={C.frost} />
            <rect x="61" y="94" width="44" height="2.6" rx="1.3" fill={C.graphite} opacity="0.55" />
            <rect x="61" y="98.2" width="30" height="2" rx="1" fill={C.frost} />
          </motion.g>
          <motion.g variants={fadeUp(1.28)}>
            <rect x="114" y="93" width="7" height="7" rx="2" fill={C.frost} />
            <rect x="125" y="94" width="40" height="2.6" rx="1.3" fill={C.graphite} opacity="0.55" />
            <rect x="125" y="98.2" width="26" height="2" rx="1" fill={C.frost} />
          </motion.g>

          {/* project cards */}
          {[50, 90, 130].map((x, i) => (
            <motion.g key={x} variants={slide(0, 10, 1.38 + i * 0.09)}>
              <rect x={x} y="108" width="36" height="26" rx="5" fill={C.white} stroke={C.frost} />
              <path d={`M${x} 113 a5 5 0 0 1 5 -5 h26 a5 5 0 0 1 5 5 v4 h-36 z`} fill={i === 1 ? C.wash : C.whisper} />
              <rect x={x + 4} y="122" width="22" height="2.4" rx="1.2" fill={C.graphite} opacity="0.5" />
              <rect x={x + 4} y="127" width="15" height="2" rx="1" fill={C.frost} />
            </motion.g>
          ))}
        </g>
      </motion.g>

      {/* "Live" badge on the window corner */}
      <motion.g
        variants={{
          hidden: { scale: 0, rotate: -12, opacity: 0 },
          show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 320, damping: 14, delay: 1.7 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <rect x="158" y="13" width="44" height="18" rx="9" fill={C.white} />
        <rect x="160" y="15" width="40" height="14" rx="7" fill={C.success} />
        <motion.circle
          cx="168" cy="22" r="2.4" fill={C.white}
          style={{ originX: 0.5, originY: 0.5 }}
          {...loop({ scale: [1, 1.35, 1], opacity: [1, 0.65, 1] }, 1.3, 2.2)}
        />
        <text x="174" y="25.2" fontSize="8.5" fontWeight="700" fill={C.white} fontFamily="Inter, ui-sans-serif, system-ui, sans-serif" letterSpacing="0.3">
          Live
        </text>
        <rect x="160" y="15" width="40" height="14" rx="7" fill="none" stroke={C.graphite} strokeOpacity="0.15" />
      </motion.g>

      {/* confetti: bursts out of the Live badge once, then fades away */}
      <ConfettiBurst ox={OX} oy={OY} pieces={CONFETTI} delay={1.85} />
    </IllustrationFrame>
  );
};

export default PortfolioLiveIllustration;
