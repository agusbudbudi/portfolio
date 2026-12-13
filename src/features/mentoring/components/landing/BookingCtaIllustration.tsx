import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';
import { MENTORING_PLANS } from '../../data/pricingPlans';
import { BookedArt } from '../booking/BookingSuccessModal';

// Closing-CTA art for /mentoring: a mini copy of the real booking form
// (DateField calendar + TimeField slots) that rises from the band's bottom
// edge and plays one booking: date picked → slot picked → cursor clicks
// "Booking sekarang" → the card turns into the real success view
// (BookingSuccessModal's BookedArt + copy). Plays once when scrolled into
// view; reduced motion shows the success view straight away.

const EASE = [0.4, 0, 0.2, 1] as const;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';
const CLICK = 2.2; // moment the cursor presses the button
const SWAP = CLICK + 0.45; // picker fades out, success view mounts
const HOLD = 3.5; // seconds the success view stays before the loop restarts

const rise: Variants = {
  hidden: { opacity: 0, y: 48 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
const fadeUp = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay } },
});
// Turns a neutral cell into the selected (blue) one, like the real form.
const pick = (delay: number, from: { bg: string; fg: string; border: string }): Variants => ({
  hidden: { backgroundColor: from.bg, color: from.fg, borderColor: from.border },
  show: { backgroundColor: '#3b9eff', color: '#ffffff', borderColor: '#3b9eff', transition: { duration: 0.3, delay } },
});
const pickerOut: Variants = {
  hidden: { opacity: 1, scale: 1 },
  show: { opacity: 0, scale: 0.97, transition: { duration: 0.35, ease: EASE, delay: SWAP } },
};
// The success view fades in over the fading form (no white flash).
const successIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: EASE } },
};
const cursorMove: Variants = {
  hidden: { opacity: 0, x: -150, y: -95 },
  show: { opacity: 1, x: 0, y: 0, transition: { delay: 1.5, duration: 0.65, ease: EASE } },
};
const tap: Variants = {
  hidden: { scale: 1 },
  show: { scale: [1, 0.85, 1], transition: { delay: CLICK, duration: 0.25, times: [0, 0.4, 1] } },
};
const press: Variants = {
  hidden: { scale: 1 },
  show: { scale: [1, 0.93, 1], transition: { delay: CLICK, duration: 0.25, times: [0, 0.4, 1] } },
};
const ripple: Variants = {
  hidden: { opacity: 0, scale: 0 },
  show: { opacity: [0, 0.9, 0], scale: [0, 1.6, 2.4], transition: { delay: CLICK + 0.05, duration: 0.5 } },
};

// December 2026, the week of Sun 6 to Sat 12 plus the next one; mentor is
// available on Tue, Thu, Sat and Sun (others render like DateField's disabled days).
const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const OPEN = new Set([0, 2, 4, 6]);
const CELLS = Array.from({ length: 14 }, (_, i) => ({ day: 6 + i, open: OPEN.has(i % 7), picked: 6 + i === 12 }));
const SLOTS = [
  { start: '09.00', end: '10.00' },
  { start: '10.00', end: '11.00', picked: true },
  { start: '15.00', end: '16.00' },
];
const OPEN_DAY = { bg: '#ffffff', fg: '#36394a', border: 'transparent' };
const OPEN_SLOT = { bg: '#ffffff', fg: '#36394a', border: '#cdd2d9' };

const BookingCtaIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const avatar = mentor?.avatar || FALLBACK_PHOTO;
  const name = mentor?.name ?? 'Mentor';
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;

  // Loop while in view: the form plays (keyed by `cycle`, so a new cycle
  // remounts it and replays every delay), the success view mounts at SWAP so
  // BookedArt plays its own entrance, holds, then the next cycle starts.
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
  const showSuccess = reduce || done;

  return (
    <div ref={ref} aria-hidden="true" className={`relative w-full select-none font-ld-sans ${className}`}>
      {/* booking card, flat bottom so it sits on the section edge */}
      <motion.div
        variants={rise}
        initial={reduce ? 'show' : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
        className="relative overflow-hidden rounded-t-2xl bg-white border border-b-0 border-white/10 shadow-[0_-24px_60px_-20px_rgba(0,0,0,0.55)]"
      >
        {/* ── form (DateField + TimeField look); keeps the card's height ── */}
        <motion.div
          key={cycle}
          variants={pickerOut}
          initial="hidden"
          animate={inView && !reduce ? 'show' : 'hidden'}
          className="px-5 pt-5 pb-5 sm:px-6 sm:pt-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-ld-graphite">
              <Calendar size={14} className="text-ld-violet" />
              Pilih Tanggal
            </span>
            <div className="rounded-xl border border-ld-ash p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-ld-fog">
                <ChevronLeft size={14} />
                <span className="text-[11px] font-medium text-ld-graphite">Desember 2026</span>
                <ChevronRight size={14} />
              </div>
              <div className="grid grid-cols-7">
                {WEEKDAYS.map((d) => (
                  <span key={d} className="text-[8px] font-medium text-center text-ld-fog uppercase tracking-wider">{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {CELLS.map((c) => (
                  <motion.span
                    key={c.day}
                    variants={c.picked ? pick(0.7, OPEN_DAY) : undefined}
                    className={`h-8 flex items-center justify-center rounded-lg border border-transparent text-[11px] font-medium ${
                      c.open ? 'text-ld-graphite' : 'bg-ld-cloud text-ld-mist'
                    }`}
                  >
                    {c.day}
                  </motion.span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-ld-graphite">
              <Clock size={14} className="text-ld-violet" />
              Pilih Waktu (1 Jam)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SLOTS.map((s) => (
                <motion.span
                  key={s.start}
                  variants={s.picked ? pick(1.15, OPEN_SLOT) : undefined}
                  className="flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg border border-ld-ash bg-white text-ld-graphite"
                >
                  <span className="text-[11px] font-medium leading-none">{s.start}</span>
                  <span className="text-[8px] leading-none opacity-70">{s.end} WIB</span>
                </motion.span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-ld-frost pt-4">
            <span>
              <span className="block text-[10px] text-ld-steel">Sabtu, 12 Des · 10.00 WIB</span>
              <span className="block text-[15px] font-semibold text-ld-onyx">{MENTORING_PLANS[0].price}</span>
            </span>
            <span className="relative">
              <motion.span
                variants={press}
                className="relative inline-flex items-center rounded-lg bg-ld-violet px-4 py-2 text-[12px] font-semibold text-white overflow-hidden"
              >
                Booking sekarang
                <motion.span variants={ripple} className="absolute left-[62%] top-1/2 w-10 h-10 -ml-5 -mt-5 rounded-full bg-white/40" />
              </motion.span>
              {/* cursor glides in from the picked slot and clicks */}
              <motion.span variants={cursorMove} className="absolute left-[58%] top-[55%] z-10 block">
                <motion.svg variants={tap} width="20" height="22" viewBox="0 0 20 22" className="block drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
                  <path d="M2 1.5 17 11l-6.6 1.4L7.2 19z" fill="#1a1b25" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
                </motion.svg>
              </motion.span>
            </span>
          </div>
        </motion.div>

        {/* ── success view, same art and copy as BookingSuccessModal ── */}
        <AnimatePresence>
        {showSuccess && (
          <motion.div
            key="ok"
            variants={successIn}
            initial={reduce ? 'show' : 'hidden'}
            animate="show"
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            className="absolute inset-0 bg-white px-5 sm:px-7 flex flex-col justify-center text-center"
          >
            <div className="scale-[0.8] -my-2.5">
              <BookedArt avatar={avatar} />
            </div>
            <motion.span variants={fadeUp(0.3)} className="block mt-4 text-[17px] font-semibold text-ld-onyx">
              Booking berhasil dibuat
            </motion.span>
            <motion.span variants={fadeUp(0.4)} className="block mt-1.5 text-[12px] leading-relaxed text-ld-slate">
              Permintaanmu sudah dikirim ke <strong className="text-ld-graphite">{name}</strong>. Mentor akan mengonfirmasi jadwal dan menghubungi kamu lewat WhatsApp.
            </motion.span>
            <motion.span variants={fadeUp(0.55)} className="mt-4 rounded-lg border border-ld-frost bg-ld-cloud px-4 py-3 text-left">
              <span className="block text-[11px] text-ld-steel">Jadwal sesi</span>
              <span className="block mt-0.5 text-[13px] font-medium text-ld-onyx">Sabtu, 12 Desember 2026</span>
              <span className="block text-[12px] text-ld-slate">10.00 - 11.00 WIB · {minutes} menit</span>
            </motion.span>
            <motion.span
              variants={fadeUp(0.7)}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-ld-violet py-2.5 text-[12px] font-semibold text-white"
            >
              Lihat booking di dashboard <ArrowRight size={14} />
            </motion.span>
          </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default BookingCtaIllustration;
