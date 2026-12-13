import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { C, draw, pop, useLoop } from './illustrationKit';
import { Bar, IllustrationFrame, Shadow } from './IllustrationParts';

// "Verifikasi sertifikat" art (/c): a certificate rises, its lines and seal
// fill in, a magnifying glass slides over to inspect it and a check badge
// springs onto the corner. Idle afterwards: the glass drifts across the
// certificate, the badge breathes. Same flat-vector kit as
// the other illustrations (docs/DESIGN.md → Mentor.QA Adaptations); emerald is
// the allowed success-status exception.

const EMERALD = '#10b981';


const CertificateSearchIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const loop = useLoop();
  const uid = useId().replace(/:/g, '');
  const shadowId = `cs-sh-${uid}`;

  return (
    <IllustrationFrame className={className}>
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="82" r="66" fill={C.whisper} />

      {/* certificate: rises in, then floats */}
      <motion.g
        variants={{
          hidden: { opacity: 0, y: 24 },
          show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.05 } },
        }}
      >
        <motion.g {...loop({ y: [0, -2, 0] }, 4, 2.2)}>
          <g filter={`url(#${shadowId})`}>
            <rect x="34" y="36" width="132" height="92" rx="8" fill={C.white} stroke={C.ash} />
          </g>
          <rect x="40" y="42" width="120" height="80" rx="5" stroke={C.frost} strokeWidth="1.5" />

          {/* heading, recipient name, details */}
          <Bar delay={0.4} x="52" y="54" width="46" height="4" rx="2" fill={C.steel} />
          <Bar delay={0.48} x="52" y="64" width="72" height="7" rx="3.5" fill={C.graphite} />
          <Bar delay={0.56} x="52" y="78" width="64" height="3" rx="1.5" fill={C.ash} />
          <Bar delay={0.62} x="52" y="85" width="48" height="3" rx="1.5" fill={C.ash} />
          <Bar delay={0.7} x="80" y="106" width="30" height="3.5" rx="1.75" fill={C.blue} />

          {/* seal with ribbons: bottom left, clear of the magnifying glass */}
          <motion.g variants={pop(0.8)} style={{ originX: 0.5, originY: 0.5 }}>
            <g transform="translate(-76 2)">
            <path d="M132 108 l-5 14 l5 -3 l3 4 l3 -12 z" fill={C.blue} />
            <path d="M144 108 l5 14 l-5 -3 l-3 4 l-3 -12 z" fill={C.blue} />
            <circle cx="138" cy="102" r="11" fill={C.wash} />
            <circle cx="138" cy="102" r="7" fill={C.blue} />
            <circle cx="138" cy="102" r="4.2" fill="none" stroke={C.white} strokeWidth="1.2" strokeDasharray="1.6 1.4" />
            </g>
          </motion.g>
        </motion.g>
      </motion.g>

      {/* magnifying glass: slides in, then drifts over the certificate */}
      <motion.g
        variants={{
          hidden: { opacity: 0, x: 26, y: 18 },
          show: { opacity: 1, x: 0, y: 0, transition: { type: 'spring', stiffness: 160, damping: 16, delay: 0.95 } },
        }}
      >
        <motion.g {...loop({ x: [0, -12, -4, 0], y: [0, 3, -2, 0] }, 6, 2.6)}>
          <line x1="129" y1="83" x2="145" y2="99" stroke={C.graphite} strokeWidth="7" strokeLinecap="round" />
          <circle cx="116" cy="70" r="18" fill={C.white} fillOpacity="0.55" stroke={C.graphite} strokeWidth="4.5" />
          <path d="M106 63 a11 11 0 0 1 8 -4.5" stroke={C.white} strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
      </motion.g>

      {/* check badge */}
      <motion.g
        variants={{
          hidden: { scale: 0, rotate: -15, opacity: 0 },
          show: { scale: 1, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 320, damping: 14, delay: 1.35 } },
        }}
        style={{ originX: 0.5, originY: 0.5 }}
      >
        <motion.g style={{ originX: 0.5, originY: 0.5 }} {...loop({ scale: [1, 1.08, 1] }, 1.6, 2.4)}>
          <circle cx="166" cy="36" r="14" fill={C.white} />
          <circle cx="166" cy="36" r="11.5" fill={EMERALD} />
          <motion.path
            variants={draw(1.55, 0.3)}
            d="M160.5 36.2 l3.8 3.8 l7.2 -7.6"
            stroke={C.white} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
          />
        </motion.g>
      </motion.g>

    </IllustrationFrame>
  );
};

export default CertificateSearchIllustration;
