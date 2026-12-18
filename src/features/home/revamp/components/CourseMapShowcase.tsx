import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { GlassBugIcon, GlassChecklistIcon, GlassDocIcon, GlassTrophyIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useShowcaseCard } from '../../components/showcaseStyle';

// QA Course art for the landing product slider, "course map" concept: a winding
// road like a game level map, bottom-left to top-right, through the modules of
// Junior QA Ready (Requirement, Test Design, Bug Hunting) to graduation. A
// marker rides the curve (CSS offset-path), each node lights up the moment the
// marker reaches it (times measured from the real segment lengths) and its
// module card pops in; a graduation card closes the loop. Drawn on a fixed
// 480 × 420 stage scaled to the panel width. Loops while in view; reduced
// motion shows the end state.

const LOOP = 8; // seconds per cycle
const TRAVEL = 5.6; // seconds from the first node to the last

const W = 480;
const H = 420;
// one segment per leg, so the time each node is reached can be measured
const SEGMENTS = [
  'M70 360 C150 360 120 265 190 265',
  'M190 265 C260 265 310 235 330 200',
  'M330 200 C350 160 390 100 430 80',
];
const PATH = SEGMENTS.map((s, i) => (i === 0 ? s : s.replace(/^M[\d.]+ [\d.]+ /, ''))).join(' ');
const NODES = [
  { x: 70, y: 360, Icon: GlassDocIcon },
  { x: 190, y: 265, Icon: GlassChecklistIcon },
  { x: 330, y: 200, Icon: GlassBugIcon },
  { x: 430, y: 80, Icon: GlassTrophyIcon, last: true },
];
// module cards (stage px), placed clear of the road and the nodes
const CARDS = [
  { node: 0, left: 110, top: 376, title: 'Modul 1 · Requirement', meta: '3 lesson + misi PRD SplitBill', tone: 'text-emerald-700' },
  { node: 1, left: 24, top: 196, title: 'Modul 2 · Test Design', meta: 'Boundary, EP, test case', tone: 'text-ld-violet' },
  { node: 2, left: 150, top: 132, title: 'Modul 3 · Bug Hunting', meta: 'Bug report, Go / No-Go', tone: 'text-rose-600' },
];

/** Share of the whole road at which each node sits (0, …, 1). */
function nodeShares(): number[] {
  if (typeof document === 'undefined') return [0, 1 / 3, 2 / 3, 1];
  const ns = 'http://www.w3.org/2000/svg';
  const lengths = SEGMENTS.map((d) => {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    return p.getTotalLength();
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  let acc = 0;
  return [0, ...lengths.map((l) => (acc += l) / total)];
}

const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.7, y: 6 },
  show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 20, delay } },
});

const CourseMapShowcase: React.FC = () => {
  const reduce = !!useReducedMotion();
  const CARD = useShowcaseCard();
  const shares = useMemo(() => nodeShares(), []);
  const reach = shares.map((s) => s * TRAVEL); // seconds at which each node is reached

  // scale the fixed stage to the panel width
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(Math.min(1, e.contentRect.width / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const inView = useInView(box, { amount: 0.4 });
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setCycle((c) => c + 1), LOOP * 1000);
    return () => window.clearTimeout(t);
  }, [cycle, inView, reduce]);
  const state = reduce || inView ? 'show' : 'hidden';
  const d = (s: number) => (reduce ? 0 : s); // no delays with reduced motion

  return (
    <div ref={box} aria-hidden="true" className="relative w-full max-w-[480px] mx-auto select-none font-ld-sans" style={{ height: H * k }}>
      <motion.div
        key={cycle}
        initial={reduce ? 'show' : 'hidden'}
        animate={state}
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: W, height: H, transform: `scale(${k})` }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="absolute inset-0 overflow-visible">
          {/* the road: soft base, dashed centre line, travelled part */}
          <path d={PATH} fill="none" stroke="#c9e4ff" strokeWidth="18" strokeLinecap="round" />
          <path d={PATH} fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
          <motion.path
            d={PATH}
            fill="none"
            stroke="#3b9eff"
            strokeWidth="6"
            strokeLinecap="round"
            variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: d(TRAVEL), ease: 'linear' } } }}
          />
          {/* node halos */}
          {NODES.map((n) => (
            <circle key={`${n.x}-${n.y}`} cx={n.x} cy={n.y} r={n.last ? 28 : 23} fill="#3b9eff" opacity="0.12" />
          ))}
        </svg>

        {/* nodes: white with a duotone icon and a faint rim; reached, the rim
            turns solid (green for graduation) and the node scales up a touch */}
        {NODES.map((n, i) => {
          const done = n.last ? '#10b981' : '#3b9eff';
          const size = n.last ? 50 : 40;
          return (
            <motion.span
              key={`${n.x}-${n.y}`}
              className="absolute -ml-[var(--h)] -mt-[var(--h)] rounded-full border-[3px] flex items-center justify-center"
              style={{ left: n.x, top: n.y, width: size, height: size, '--h': `${size / 2}px` } as React.CSSProperties}
              variants={{
                hidden: { backgroundColor: '#ffffff', borderColor: '#c9e4ff', scale: 1 },
                show: { backgroundColor: '#ffffff', borderColor: done, scale: [1, 1.15, 1], transition: { duration: 0.35, delay: d(reach[i]) } },
              }}
            >
              <n.Icon size={n.last ? 32 : 26} />
            </motion.span>
          );
        })}

        {/* the marker riding the curve */}
        {!reduce && (
          <motion.span
            className="absolute left-0 top-0 w-6 h-6 rounded-full bg-ld-onyx ring-[3px] ring-white flex items-center justify-center"
            style={{ offsetPath: `path("${PATH}")`, offsetRotate: '0deg' }}
            variants={{
              hidden: { offsetDistance: '0%' },
              show: { offsetDistance: '100%', transition: { duration: TRAVEL, ease: 'linear' } },
            }}
          >
            <span className="w-2 h-2 rounded-full bg-white" />
          </motion.span>
        )}

        {/* module cards */}
        {CARDS.map((c) => (
          <motion.div
            key={c.title}
            variants={pop(d(reach[c.node] + 0.15))}
            className={`absolute rounded-xl ${CARD} px-3 py-2 w-[190px]`}
            style={{ left: c.left, top: c.top }}
          >
            <span className={`block text-[11px] font-semibold leading-tight ${c.tone}`}>{c.title}</span>
            <span className="block mt-0.5 text-[10px] text-ld-slate leading-tight">{c.meta}</span>
          </motion.div>
        ))}

        {/* graduation card at the end of the road */}
        <motion.div
          variants={pop(d(TRAVEL + 0.3))}
          className="absolute rounded-xl bg-ld-onyx px-3.5 py-2.5 w-[196px] overflow-hidden"
          style={{ left: 190, top: 22 }}
        >
          <span className="absolute -right-5 -top-5 w-16 h-16 rounded-full bg-ld-violet/30 blur-2xl" />
          <span className="relative block text-[9px] font-semibold uppercase tracking-widest text-ld-lavender">Lulus</span>
          <span className="relative block text-[12.5px] font-semibold text-white leading-tight">Junior QA Ready</span>
          <span className="relative block mt-0.5 text-[10px] text-white/60">Sertifikat + portfolio studi kasus</span>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default CourseMapShowcase;
