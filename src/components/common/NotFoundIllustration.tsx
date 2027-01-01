import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, fadeUp, pop, slide, useLoop } from '../illustration/illustrationKit';
import { Bar, IllustrationFrame, Shadow } from '../illustration/IllustrationParts';

// "Halaman tidak ditemukan" art for NotFoundState: a browser window rises in
// front of a dimmed page, its content is an empty dashed slot holding the
// label ("404", or "?" for a missing item) in Sky Blue, then a signpost badge
// pops onto the corner: the way is somewhere else. Idle: the badge bobs.
// House style: docs/ILLUSTRATION.md.

const NotFoundIllustration: React.FC<{ label?: string; className?: string }> = ({
  label = '404',
  className = 'w-full max-w-[240px] mx-auto',
}) => {
  const loop = useLoop();
  const shadowId = `nf-sh-${useId().replace(/:/g, '')}`;
  const fontSize = label.length > 2 ? 30 : 36;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* page behind, dimmed */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <rect x="68" y="38" width="100" height="92" rx="10" fill={C.frost} stroke={C.ash} />
      </motion.g>

      {/* browser window */}
      <motion.g variants={slide(0, 14, 0.3)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="50" y="28" width="112" height="100" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <circle cx="61" cy="37" r="2.5" fill={C.ash} />
        <circle cx="69" cy="37" r="2.5" fill={C.ash} />
        <circle cx="77" cy="37" r="2.5" fill={C.ash} />
        <Bar delay={0.5} x="88" y="33" width="62" height="8" rx="4" fill={C.frost} />
        <path d="M50.5 46 H161.5" stroke={C.frost} />

        {/* empty content slot with the label */}
        <motion.g variants={fadeUp(0.6)}>
          <rect x="62" y="54" width="88" height="48" rx="8" fill={C.white} stroke={C.ash} strokeDasharray="4 3" />
        </motion.g>
        <motion.text
          variants={pop(0.8)}
          style={{ originX: 0.5, originY: 0.5 }}
          x="106"
          y={78 + fontSize * 0.36}
          textAnchor="middle"
          fontFamily="Inter, sans-serif"
          fontWeight="700"
          fontSize={fontSize}
          letterSpacing="-0.5"
          fill={C.blue}
        >
          {label}
        </motion.text>

        <Bar delay={0.9} x="62" y="110" width="56" height="4" rx="2" fill={C.ash} />
        <Bar delay={0.96} x="62" y="118" width="38" height="4" rx="2" fill={C.frost} />
      </motion.g>

      {/* signpost badge: the page lives elsewhere */}
      <motion.g variants={pop(1.1)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...loop({ y: [0, -3, 0] }, 2.8, 1.8)}>
          <circle cx="156" cy="114" r="17" fill={C.white} stroke={C.wash} strokeWidth="2" />
          <path d="M156 103 V126" stroke={C.graphite} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M147 104.5 h13 l4 3.5 -4 3.5 h-13 z" fill={C.graphite} />
          <path d="M165 114.5 h-12 l-3.5 3 3.5 3 h12 z" fill={C.wash} stroke={C.graphite} strokeWidth="1.5" strokeLinejoin="round" />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default NotFoundIllustration;
