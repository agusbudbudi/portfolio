import React from 'react';
import { motion } from 'framer-motion';
import { C, draw, fadeUp, pop, slide, useLoop } from '../../../components/illustration/illustrationKit';
import { Bar, IllustrationFrame, Shadow } from '../../../components/illustration/IllustrationParts';

// Animated art for the /kerjasama "Mulai dari Satu Pesan" steps, same
// flat-vector kit and Whisper-circle treatment as the mentoring booking steps
// (BookingStepIllustration): send the prefilled partnership message →
// discuss needs on a call → proposal signed and a start date on the calendar.

export type PartnershipStepArt = 'message' | 'discuss' | 'proposal';

const Blob: React.FC = () => (
  <motion.circle variants={pop(0)} style={{ originX: 0.5, originY: 0.5 }} cx="110" cy="84" r="60" fill={C.whisper} />
);

const Tick: React.FC<{ cx: number; cy: number; r?: number; delay: number }> = ({ cx, cy, r = 6, delay }) => (
  <motion.g variants={pop(delay)} style={{ originX: 0.5, originY: 0.5 }}>
    <circle cx={cx} cy={cy} r={r} fill={C.blue} />
    <motion.path
      variants={draw(delay + 0.15, 0.25)}
      d={`M${cx - r * 0.45} ${cy} l${r * 0.32} ${r * 0.32} l${r * 0.6} -${r * 0.65}`}
      stroke={C.white}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </motion.g>
);

// ── 1. Kirim pesan: the prefilled partnership template goes out on WhatsApp, email as the alternative ──
const Message: React.FC = () => {
  const loop = useLoop();
  return (
    <>
      <defs><Shadow id="sh-k1" /></defs>
      <Blob />
      {/* phone */}
      <motion.g variants={fadeUp(0.1)}>
        <g filter="url(#sh-k1)">
          <rect x="50" y="16" width="86" height="134" rx="16" fill={C.graphite} />
        </g>
        <rect x="55" y="21" width="76" height="124" rx="12" fill="#f6f8fa" />
        <rect x="55" y="21" width="76" height="20" rx="12" fill={C.white} />
        <rect x="55" y="33" width="76" height="8" fill={C.white} />
        <circle cx="66" cy="31" r="5" fill={C.blue} />
        <path d="M63.6 31.2 66 28.6l2.4 2.6-1 .1v2h-2.8v-2z" fill={C.white} />
        <rect x="75" y="28" width="32" height="3.5" rx="1.75" fill={C.graphite} opacity="0.8" />
        <rect x="75" y="34" width="20" height="2.5" rx="1.25" fill={C.steel} />
        <rect x="83" y="18" width="20" height="3" rx="1.5" fill="#1a1b25" />
      </motion.g>
      {/* outgoing template: greeting + Nama / Instansi / Kebutuhan */}
      <motion.g variants={slide(16, 0, 0.45)}>
        <rect x="68" y="50" width="58" height="56" rx="8" fill={C.blue} />
        <rect x="74" y="56" width="44" height="3" rx="1.5" fill={C.white} />
        <rect x="74" y="62" width="30" height="3" rx="1.5" fill={C.wash} />
        {[71, 79, 87].map((y, i) => (
          <g key={y}>
            <rect x="74" y={y} width={[12, 16, 20][i]} height="3" rx="1.5" fill={C.wash} />
            <Bar delay={0.9 + i * 0.25} x={78 + [12, 16, 20][i]} y={y} width={[24, 20, 16][i]} height="3" rx="1.5" fill={C.white} />
          </g>
        ))}
        <motion.path
          variants={{ hidden: { stroke: C.wash }, show: { stroke: C.white, transition: { delay: 1.8, duration: 0.3 } } }}
          d="M108 99 l1.6 1.6 l3 -3.2 M111.5 99 l1.6 1.6 l3 -3.2"
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
      {/* reply typing */}
      <motion.g variants={fadeUp(2.0)}>
        <rect x="60" y="114" width="30" height="14" rx="7" fill={C.white} />
        {[68, 75, 82].map((cx, i) => (
          <motion.circle key={cx} cx={cx} cy="121" r="2" fill={C.steel} {...loop({ y: [0, -2, 0] }, 0.6, i * 0.12)} />
        ))}
      </motion.g>
      {/* email alternative */}
      <motion.g variants={slide(14, 8, 1.2)}>
        <motion.g {...loop({ y: [0, -3, 0] }, 3.2, 2)}>
          <g filter="url(#sh-k1)">
            <rect x="132" y="86" width="56" height="40" rx="8" fill={C.white} stroke={C.ash} />
          </g>
          <path d="M138 93 160 108 182 93" stroke={C.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="140" y="114" width="22" height="3" rx="1.5" fill={C.ash} />
        </motion.g>
      </motion.g>
    </>
  );
};

// ── 2. Diskusi kebutuhan: a two-person call, the needs checklist ticks off ──
const Discuss: React.FC = () => {
  const loop = useLoop();
  const needs = [0, 1, 2, 3];
  return (
    <>
      <defs><Shadow id="sh-k2" /></defs>
      <Blob />
      {/* call window */}
      <motion.g variants={fadeUp(0.1)}>
        <g filter="url(#sh-k2)">
          <rect x="22" y="28" width="118" height="98" rx="12" fill={C.white} stroke={C.ash} />
        </g>
        {[30, 84].map((x, i) => (
          <g key={x}>
            <rect x={x} y="38" width="48" height="58" rx="8" fill={i === 0 ? C.wash : C.whisper} />
            <circle cx={x + 24} cy="58" r="9" fill={i === 0 ? C.blue : C.steel} />
            <path d={`M${x + 8} 96a16 14 0 0 1 32 0z`} fill={i === 0 ? C.blue : C.steel} />
          </g>
        ))}
        {/* speaking ring on the left speaker */}
        <motion.rect
          x="30" y="38" width="48" height="58" rx="8" fill="none" stroke={C.blue} strokeWidth="2"
          {...loop({ opacity: [1, 0.3, 1] }, 1.6, 1)}
        />
        {/* controls */}
        <circle cx="66" cy="112" r="6" fill={C.frost} />
        <rect x="64.5" y="108.5" width="3" height="5" rx="1.5" fill={C.graphite} />
        <circle cx="82" cy="112" r="6" fill="#ef4444" />
        <rect x="78.5" y="111" width="7" height="2.4" rx="1.2" fill={C.white} />
        <circle cx="98" cy="112" r="6" fill={C.frost} />
        <rect x="95" y="109.5" width="6" height="5" rx="1" fill={C.graphite} />
      </motion.g>
      {/* needs checklist: tujuan, format, peserta, timeline */}
      <motion.g variants={slide(16, 0, 0.5)}>
        <g filter="url(#sh-k2)">
          <rect x="120" y="52" width="80" height="88" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <rect x="130" y="62" width="34" height="4" rx="2" fill={C.graphite} opacity="0.8" />
        {needs.map((_, i) => (
          <g key={i}>
            <rect x="130" y={76 + i * 15} width="10" height="10" rx="3" fill={C.white} stroke={C.ash} />
            <Bar delay={0.8 + i * 0.15} x="146" y={79 + i * 15} width={[40, 30, 36, 26][i]} height="4" rx="2" fill={C.steel} />
          </g>
        ))}
      </motion.g>
      {needs.map((_, i) => (
        <Tick key={i} cx={135} cy={81 + i * 15} r={5} delay={1.3 + i * 0.35} />
      ))}
    </>
  );
};

// ── 3. Proposal & mulai: the proposal gets signed and approved, a start date lands on the calendar ──
const Proposal: React.FC = () => {
  const loop = useLoop();
  return (
    <>
      <defs><Shadow id="sh-k3" /></defs>
      <Blob />
      {/* proposal document */}
      <motion.g variants={fadeUp(0.1)}>
        <g filter="url(#sh-k3)">
          <rect x="40" y="18" width="96" height="128" rx="10" fill={C.white} stroke={C.ash} />
        </g>
        <rect x="40" y="18" width="96" height="26" rx="10" fill={C.blue} />
        <rect x="40" y="34" width="96" height="10" fill={C.blue} />
        <rect x="50" y="26" width="44" height="4" rx="2" fill={C.white} />
        <rect x="50" y="34" width="28" height="3" rx="1.5" fill={C.wash} />
      </motion.g>
      {[54, 62, 70].map((y, i) => (
        <Bar key={y} delay={0.35 + i * 0.12} x="50" y={y} width={[72, 64, 52][i]} height="3.5" rx="1.75" fill={C.steel} opacity="0.7" />
      ))}
      {/* scope rows */}
      {[84, 96].map((y, i) => (
        <motion.g key={y} variants={fadeUp(0.7 + i * 0.12)}>
          <rect x="50" y={y} width="76" height="8" rx="3" fill={C.whisper} />
          <rect x="54" y={y + 2.5} width="28" height="3" rx="1.5" fill={C.graphite} opacity="0.6" />
          <rect x="106" y={y + 2.5} width="16" height="3" rx="1.5" fill={C.blue} />
        </motion.g>
      ))}
      {/* signature */}
      <rect x="50" y="132" width="44" height="1.5" rx="0.75" fill={C.ash} />
      <motion.path
        variants={draw(1.1, 0.8)}
        d="M52 128c4-9 7-9 8-2s4 6 7-3 5-4 6 2 5 3 9-2"
        stroke={C.graphite}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* approved seal */}
      <Tick cx={118} cy={126} r={9} delay={1.9} />
      {/* calendar with the start date */}
      <motion.g variants={slide(16, 8, 1.4)}>
        <motion.g {...loop({ y: [0, -3, 0] }, 3.4, 2.4)}>
          <g filter="url(#sh-k3)">
            <rect x="126" y="70" width="70" height="66" rx="10" fill={C.white} stroke={C.ash} />
          </g>
          <rect x="126" y="70" width="70" height="16" rx="10" fill={C.graphite} />
          <rect x="126" y="80" width="70" height="6" fill={C.graphite} />
          <rect x="138" y="66" width="3" height="8" rx="1.5" fill={C.steel} />
          <rect x="181" y="66" width="3" height="8" rx="1.5" fill={C.steel} />
          {Array.from({ length: 12 }, (_, i) => {
            const x = 134 + (i % 4) * 15;
            const y = 93 + Math.floor(i / 4) * 13;
            const start = i === 6;
            return start ? null : <rect key={i} x={x} y={y} width="9" height="8" rx="2.5" fill={C.frost} />;
          })}
        </motion.g>
      </motion.g>
      <motion.g variants={pop(2.2)} style={{ originX: 0.5, originY: 0.5 }}>
        <motion.g {...loop({ y: [0, -3, 0] }, 3.4, 2.4)}>
          <rect x="162" y="104.5" width="11" height="10" rx="3" fill={C.blue} />
          <rect x="165" y="108.5" width="5" height="2" rx="1" fill={C.white} />
        </motion.g>
      </motion.g>
    </>
  );
};

const ART: Record<PartnershipStepArt, React.FC> = { message: Message, discuss: Discuss, proposal: Proposal };

const PartnershipStepIllustration: React.FC<{ name: PartnershipStepArt; className?: string }> = ({ name, className }) => {
  const Art = ART[name];
  return <IllustrationFrame className={className}><Art /></IllustrationFrame>;
};

export default PartnershipStepIllustration;
