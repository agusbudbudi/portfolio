import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { Bug, Check, Link2 } from 'lucide-react';

// Closing-CTA art for the landing (same idea as the /mentoring BookingCtaIllustration):
// a mini SplitBill bill on staging that rises from the band's bottom edge and
// plays one bug hunt: the cursor moves to the service-charge row and clicks,
// the row is flagged with the expected value, then the card turns into the
// filed bug report (BUG-014, the bug used across the page). Loops while in
// view; reduced motion shows the bug report straight away.

const EASE = [0.4, 0, 0.2, 1] as const;
const CLICK = 1.9; // the cursor presses the wrong value
const SWAP = CLICK + 1.5; // bill fades out, bug report mounts
const HOLD = 3.6; // seconds the bug report stays before the loop restarts

const rise: Variants = {
  hidden: { opacity: 0, y: 48 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const fadeUp = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay } },
});
const billOut: Variants = {
  hidden: { opacity: 1, scale: 1 },
  show: { opacity: 0, scale: 0.97, transition: { duration: 0.35, ease: EASE, delay: SWAP } },
};
const reportIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: EASE } },
};
const cursorMove: Variants = {
  hidden: { opacity: 0, x: -140, y: 90 },
  show: { opacity: 1, x: 0, y: 0, transition: { delay: 1.1, duration: 0.7, ease: EASE } },
};
const tap: Variants = {
  hidden: { scale: 1 },
  show: { scale: [1, 0.85, 1], transition: { delay: CLICK, duration: 0.25, times: [0, 0.4, 1] } },
};
// the wrong row lights up red when clicked
const flag: Variants = {
  hidden: { backgroundColor: 'rgba(255,241,242,0)', boxShadow: 'inset 0 0 0 1px rgba(225,29,72,0)' },
  show: {
    backgroundColor: 'rgba(255,241,242,1)',
    boxShadow: 'inset 0 0 0 1px rgba(225,29,72,0.45)',
    transition: { delay: CLICK + 0.1, duration: 0.3 },
  },
};
const expectedTip: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { delay: CLICK + 0.45, duration: 0.35, ease: EASE } },
};

const PEOPLE = [
  { name: 'Andi', tone: 'bg-teal-500' },
  { name: 'Sari', tone: 'bg-rose-400' },
  { name: 'Budi', tone: 'bg-amber-400' },
  { name: 'Kamu', tone: 'bg-ld-violet' },
];

const ROWS = [
  { label: 'Subtotal', value: 'Rp375.000' },
  { label: 'Diskon 10%', value: '-Rp37.500' },
  { label: 'Service charge 5%', value: 'Rp16.875', wrong: true },
  { label: 'Pajak 11%', value: 'Rp39.188' },
];

const BugHuntCtaIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [cycle, setCycle] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (reduce || !inView) return;
    const timers = [
      window.setTimeout(() => setDone(false), 0),
      window.setTimeout(() => setDone(true), SWAP * 1000),
      window.setTimeout(() => setCycle((c) => c + 1), (SWAP + HOLD) * 1000),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [cycle, inView, reduce]);
  const showReport = reduce || done;

  return (
    <div ref={ref} aria-hidden="true" className={`relative w-full select-none font-ld-sans ${className}`}>
      {/* app card, flat bottom so it sits on the section edge */}
      <motion.div
        variants={rise}
        initial={reduce ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
        className="relative overflow-hidden rounded-t-2xl bg-white border border-b-0 border-white/10"
      >
        {/* browser bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-ld-onyx">
          <span className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-[#ff5f57]" />
            <span className="w-2 h-2 rounded-full bg-[#febc2e]" />
            <span className="w-2 h-2 rounded-full bg-[#28c840]" />
          </span>
          <span className="flex-1 truncate rounded bg-white/10 px-2 py-0.5 font-ld-mono text-[10px] text-white/70">staging.splitbill.app/bill/2241</span>
          <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-950">STAGING</span>
        </div>

        <div className="relative">
          {/* ── the bill (keeps the card's height) ── */}
          <motion.div
            key={cycle}
            variants={billOut}
            initial="hidden"
            animate={inView && !reduce ? 'show' : 'hidden'}
            className="px-5 pt-6 pb-8 sm:px-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="flex flex-col">
                <span className="text-[13px] font-semibold text-ld-onyx">Makan malam tim</span>
                <span className="text-[10px] text-ld-steel">4 orang · dibagi rata</span>
              </span>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">Split Bill v2</span>
            </div>
            {/* who the bill is split between */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-ld-steel">Dibagi ke</span>
              <span className="flex items-center gap-1.5">
                {PEOPLE.map((p) => (
                  <span key={p.name} className={`w-7 h-7 rounded-full ${p.tone} text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white`}>
                    {p.name[0]}
                  </span>
                ))}
              </span>
            </div>
            <div className="rounded-xl border border-ld-frost p-1.5 flex flex-col">
              {ROWS.map((r) => (
                <motion.div
                  key={r.label}
                  variants={r.wrong ? flag : undefined}
                  className="relative flex items-center justify-between rounded-lg px-2.5 py-2 text-[12px]"
                >
                  <span className="text-ld-slate">{r.label}</span>
                  <span className={`font-medium tabular-nums ${r.wrong ? 'text-ld-onyx' : 'text-ld-graphite'}`}>{r.value}</span>
                  {r.wrong && (
                    <>
                      {/* expected value, shown after the click */}
                      <motion.span
                        variants={expectedTip}
                        className="absolute -top-7 right-2 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white whitespace-nowrap"
                      >
                        Seharusnya Rp18.750
                      </motion.span>
                      {/* cursor glides in and clicks the value */}
                      <motion.span variants={cursorMove} className="absolute right-6 top-[55%] z-10 block">
                        <motion.svg variants={tap} width="20" height="22" viewBox="0 0 20 22" className="block">
                          <path d="M2 1.5 17 11l-6.6 1.4L7.2 19z" fill="#1a1b25" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
                        </motion.svg>
                      </motion.span>
                    </>
                  )}
                </motion.div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-dashed border-ld-ash pt-3">
              <span className="text-[11px] text-ld-steel">Total per orang</span>
              <span className="text-[15px] font-semibold text-ld-onyx tabular-nums">Rp98.391</span>
            </div>
            <span className="rounded-lg bg-[#25d366] py-2.5 text-center text-[12px] font-semibold text-white">Bagikan ke WhatsApp</span>
          </motion.div>

          {/* ── the filed bug report ── */}
          <AnimatePresence>
            {showReport && (
              <motion.div
                key="report"
                variants={reportIn}
                initial={reduce ? 'show' : 'hidden'}
                animate="show"
                exit={{ opacity: 0, transition: { duration: 0.35 } }}
                className="absolute inset-0 bg-white px-5 py-6 sm:px-6 flex flex-col justify-center gap-3"
              >
                <motion.div variants={fadeUp(0.05)} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-ld-steel">
                    <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center"><Bug size={15} /></span>
                    BUG-014 · staging
                  </span>
                  <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">High</span>
                </motion.div>
                <motion.span variants={fadeUp(0.15)} className="text-[14px] font-semibold leading-snug text-ld-onyx">
                  Service charge dihitung setelah diskon
                </motion.span>
                <motion.div variants={fadeUp(0.2)} className="rounded-xl border border-ld-frost px-3.5 py-3">
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-ld-steel">Langkah reproduksi</span>
                  <ol className="m-0 mt-1.5 pl-4 list-decimal text-[12px] leading-relaxed text-ld-slate marker:text-ld-fog">
                    <li>Buat tagihan Rp375.000 untuk 4 orang</li>
                    <li>Aktifkan diskon 10% dan service charge 5%</li>
                    <li>Buka rincian biaya</li>
                  </ol>
                </motion.div>
                <motion.div variants={fadeUp(0.3)} className="grid grid-cols-2 gap-2">
                  <span className="rounded-xl bg-emerald-50 p-3">
                    <span className="block text-[10px] font-semibold text-emerald-700">Expected</span>
                    <span className="block text-[15px] font-semibold text-ld-onyx tabular-nums">Rp18.750</span>
                  </span>
                  <span className="rounded-xl bg-rose-50 p-3">
                    <span className="block text-[10px] font-semibold text-rose-600">Actual</span>
                    <span className="block text-[15px] font-semibold text-ld-onyx tabular-nums">Rp16.875</span>
                  </span>
                </motion.div>
                <motion.div variants={fadeUp(0.4)} className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                    <Check size={12} strokeWidth={3} /> Bug report terkirim
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-ld-lilac px-2.5 py-1 text-[10px] font-semibold text-ld-violet">
                    <Link2 size={12} /> Masuk ke portfolio
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default BugHuntCtaIllustration;
