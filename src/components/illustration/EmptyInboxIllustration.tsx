import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, pop, slide, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// Empty-state art for "nothing here yet" lists (incoming bookings, orders,
// kits): an empty inbox tray settles in, then an open Sky Blue envelope drops
// into it, tucked behind the front lip, and a letter slides up out of it: something is on its way.
// Idle: the envelope bobs. House style: docs/ILLUSTRATION.md.

const TRAY = 'l14.6-21a8 8 0 0 1 6.6-3.5h73.6a8 8 0 0 1 6.6 3.5L168 110v20a10 10 0 0 1-10 10H62a10 10 0 0 1-10-10z';

const EmptyInboxIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const uid = useId().replace(/:/g, '');
  const shadowId = `ei-sh-${uid}`;
  const clipId = `ei-env-${uid}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
        {/* the letter shows only above the envelope's front pocket */}
        <clipPath id={clipId}><rect x="70" y="0" width="80" height="60" /></clipPath>
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* tray + envelope, nudged up to sit centred on the circle */}
      <g transform="translate(0 -10)">
        {/* inbox tray: back and floor (the envelope sits in front of this) */}
        <motion.g variants={slide(0, 14, 0.15)}>
          <g filter={`url(#${shadowId})`}>
            <path d={`M52 110${TRAY}`} fill={C.white} stroke={C.ash} />
          </g>
        </motion.g>

        {/* open envelope: drops into the tray, a letter slides up, then it bobs */}
        <motion.g
          variants={{
            hidden: { opacity: 0, y: -24 },
            show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 14, delay: 0.45 } },
          }}
        >
          <motion.g {...loop({ y: [0, -3, 0] }, 3, 1.8)}>
            <g transform="translate(0 32)">
              {/* back of the envelope */}
              <g filter={`url(#${shadowId})`}>
                <rect x="80" y="40" width="60" height="40" rx="7" fill={C.blueDeep} />
              </g>
              {/* letter */}
              <g clipPath={`url(#${clipId})`}>
                <motion.g variants={slide(0, 22, 0.85)}>
                  <rect x="88" y="24" width="44" height="44" rx="5" fill={C.white} stroke={C.ash} />
                  <Bar delay={1.05} x="95" y="32" width="22" height="5" rx="2.5" fill={C.blue} />
                  <Bar delay={1.1} x="95" y="42" width="30" height="3.5" rx="1.75" fill={C.ash} />
                  <Bar delay={1.15} x="95" y="50" width="24" height="3.5" rx="1.75" fill={C.frost} />
                </motion.g>
              </g>
              {/* front pocket */}
              <path d="M80 47l30 19 30-19v26a7 7 0 0 1-7 7H87a7 7 0 0 1-7-7z" fill={C.blue} />
              <path d="M82 48.5l28 17.5 28-17.5" stroke={C.white} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </motion.g>
        </motion.g>
        {/* tray front lip, drawn over the envelope so it sits inside */}
        <motion.g variants={slide(0, 14, 0.15)}>
          <path d="M52.5 110.5h33l6 10h37l6-10h33V130a9.5 9.5 0 0 1-9.5 9.5H62a9.5 9.5 0 0 1-9.5-9.5z" fill={C.frost} stroke={C.ash} strokeLinejoin="round" />
          <path d="M52.5 110.5h33l6 10h37l6-10h33" stroke={C.ash} strokeLinejoin="round" />
          <Bar delay={0.5} x="96" y="127" width="28" height="5" rx="2.5" fill={C.graphite} />
        </motion.g>
      </g>
    </IllustrationFrame>
  );
};

export default EmptyInboxIllustration;
