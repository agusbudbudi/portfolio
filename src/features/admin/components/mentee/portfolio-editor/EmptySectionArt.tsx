import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, fadeUp, pop, slide, useLoop } from '../../../../../components/illustration/illustrationKit';
import { Bar, IllustrationFrame, Shadow } from '../../../../../components/illustration/IllustrationParts';
import type { IconProps } from '../../../../../components/illustration/ProductIcons';

// Empty-state art for a portfolio section list: a blank entry card rises with
// the section's own brand icon sitting in a dashed slot (the first entry goes
// here) and placeholder lines, then a solid Sky Blue "+" button pops onto the
// corner. Idle: the button bobs. House style: docs/ILLUSTRATION.md.

const EmptySectionArt: React.FC<{ icon: React.FC<IconProps>; className?: string }> = ({
  icon: Icon,
  className = 'w-[176px] h-auto',
}) => {
  const loop = useLoop();
  const shadowId = `es-sh-${useId().replace(/:/g, '')}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* blank entry card */}
      <motion.g variants={slide(0, 14, 0.15)}>
        <g filter={`url(#${shadowId})`}>
          <rect x="52" y="34" width="116" height="92" rx="10" fill={C.white} stroke={C.ash} />
        </g>

        {/* the section's icon in a dashed slot */}
        <rect x="62.75" y="44.75" width="54.5" height="54.5" rx="12" stroke={C.ash} strokeWidth="1.5" strokeDasharray="4 3" />
        <motion.g variants={pop(0.5)} style={{ originX: 0.5, originY: 0.5 }}>
          <g transform="translate(66 48)">
            <Icon size={48} />
          </g>
        </motion.g>

        <Bar delay={0.6} x="126" y="54" width="30" height="6" rx="3" fill={C.ash} />
        <Bar delay={0.66} x="126" y="66" width="22" height="4" rx="2" fill={C.frost} />
        <Bar delay={0.72} x="126" y="76" width="26" height="4" rx="2" fill={C.frost} />
        <motion.g variants={fadeUp(0.8)}>
          <rect x="64" y="110" width="78" height="4" rx="2" fill={C.frost} />
        </motion.g>
      </motion.g>

      {/* add button */}
      <motion.g variants={pop(1.05)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...loop({ y: [0, -3, 0] }, 2.8, 1.8)}>
          <g filter={`url(#${shadowId})`}>
            <rect x="152" y="106" width="30" height="30" rx="9" fill={C.blue} />
          </g>
          <path d="M167 114v14M160 121h14" stroke={C.white} strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </IllustrationFrame>
  );
};

export default EmptySectionArt;
