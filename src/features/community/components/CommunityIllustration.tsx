import React from 'react';
import { motion } from 'framer-motion';
import { C, draw, fadeUp, pop, slide, useLoop } from '../../../components/illustration/illustrationKit';
import { Bar, IllustrationFrame } from '../../../components/illustration/IllustrationParts';

// Join screen art for the community: a group chat window (three members with
// rounded-square avatars, one still typing) with floating chips for the
// admin-curated shield and a newly approved member. Same flat-vector kit as
// the dashboard banner art.

/** Rounded-square avatar, like the ones in the chat itself. */
const Member: React.FC<{ x: number; y: number; tile: string; figure: string }> = ({ x, y, tile, figure }) => (
  <g>
    <rect x={x} y={y} width="18" height="18" rx="5" fill={tile} />
    <circle cx={x + 9} cy={y + 7} r="3.4" fill={figure} />
    <path d={`M${x + 3} ${y + 18}a6 5.5 0 0 1 12 0z`} fill={figure} />
  </g>
);

const CommunityIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const float = (delay: number) => loop({ y: [0, -2.5, 0] }, 2.6, delay);

  return (
    <IllustrationFrame className={className}>
      {/* chat window */}
      <motion.g variants={fadeUp(0)}>
        <rect x="24" y="23" width="172" height="120" rx="12" fill="#1a4f9c" opacity="0.18" />
        <rect x="24" y="20" width="172" height="120" rx="12" fill={C.white} />
        <rect x="34" y="28" width="12" height="12" rx="3.5" fill={C.blue} />
        <rect x="51" y="30" width="52" height="4" rx="2" fill={C.graphite} />
        <rect x="51" y="36.5" width="30" height="3" rx="1.5" fill={C.ash} />
        <path d="M24 47h172" stroke={C.frost} strokeWidth="1.5" />
      </motion.g>

      {/* first message */}
      <motion.g variants={slide(-10, 0, 0.25)}>
        <Member x={34} y={55} tile={C.blue} figure={C.white} />
        <rect x="58" y="55" width="86" height="21" rx="7" fill={C.frost} />
        <Bar delay={0.45} x="65" y="60.5" width="68" height="3.6" rx="1.8" fill={C.graphite} opacity="0.75" />
        <Bar delay={0.55} x="65" y="67.5" width="44" height="3.6" rx="1.8" fill={C.ash} />
      </motion.g>

      {/* reply */}
      <motion.g variants={slide(10, 0, 0.55)}>
        <Member x={168} y={82} tile={C.wash} figure={C.blue} />
        <rect x="88" y="82" width="74" height="21" rx="7" fill={C.blue} />
        <Bar delay={0.75} x="95" y="87.5" width="56" height="3.6" rx="1.8" fill={C.white} />
        <Bar delay={0.85} x="95" y="94.5" width="36" height="3.6" rx="1.8" fill={C.white} opacity="0.7" />
      </motion.g>

      {/* someone typing */}
      <motion.g variants={slide(-10, 0, 0.9)}>
        <Member x={34} y={110} tile={C.whisper} figure={C.blue} />
        <rect x="58" y="110" width="40" height="18" rx="7" fill={C.frost} />
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} cx={70 + i * 8} cy="119" r="2.4" fill={C.steel} {...loop({ y: [0, -3, 0], opacity: [0.5, 1, 0.5] }, 1, i * 0.18)} />
        ))}
      </motion.g>

      {/* curated by admin: shield with a tick */}
      <motion.g variants={pop(1.1)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...float(1.2)}>
          <rect x="178" y="6" width="36" height="36" rx="11" fill={C.white} />
          <path d="M196 13l10 3.8v7.4c0 6.4-4.2 10.2-10 12.3-5.8-2.1-10-5.9-10-12.3v-7.4z" fill={C.blue} />
          <motion.path variants={draw(1.35)} d="M191.5 23.8l3.4 3.4 6-6.4" stroke={C.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </motion.g>

      {/* newly approved member */}
      <motion.g variants={pop(1.4)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...float(2)}>
          <rect x="136" y="124" width="70" height="28" rx="9" fill={C.white} />
          <Member x={141} y={129} tile={C.whisper} figure={C.blue} />
          <Bar delay={1.6} x="165" y="132.5" width="24" height="3.5" rx="1.75" fill={C.graphite} opacity="0.7" />
          <Bar delay={1.65} x="165" y="139.5" width="16" height="3" rx="1.5" fill={C.ash} />
          <circle cx="197" cy="131" r="6" fill={C.blue} stroke={C.white} strokeWidth="1.6" />
          <path d="M197 128.2v5.6M194.2 131h5.6" stroke={C.white} strokeWidth="1.5" strokeLinecap="round" />
        </motion.g>
      </motion.g>

      {/* reaction bubble */}
      <motion.g variants={pop(1.65)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...float(0.6)}>
          <path d="M8 42h22a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H17l-6 5v-5H8a7 7 0 0 1-7-7V49a7 7 0 0 1 7-7z" fill={C.white} />
          <path d="M19 60.5s-7-3.9-7-8.3a3.6 3.6 0 0 1 7-1.3 3.6 3.6 0 0 1 7 1.3c0 4.4-7 8.3-7 8.3z" fill={C.blue} />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default CommunityIllustration;
