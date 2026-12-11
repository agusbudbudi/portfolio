import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { Check, MessageSquareText, Plus } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';

// /mentoring hero art, option "review": product-UI bento that tells the session
// story in three pieces. Top: your test case sheet with the mentor's comment
// pinned on one row (honey = feedback, docs/DESIGN.md) and the case it leads to
// appearing below. Bottom: the slot you booked and the live call.
// Mentor photo/name and duration come from the live config. Plays once.

const EASE = [0.4, 0, 0.2, 1] as const;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';
const CARD = 'rounded-2xl bg-white ring-1 ring-black/5 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.6)]';

const rise = (delay: number, y = 22): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay } },
});
const grow = (delay: number): Variants => ({
  hidden: { opacity: 0, height: 0 },
  show: { opacity: 1, height: 'auto', transition: { duration: 0.45, ease: EASE, delay } },
});

const CASES = [
  { id: 'TC-01', title: 'Login dengan email & password valid', status: 'pass' },
  { id: 'TC-02', title: 'Password salah 3x, akun terkunci', status: 'pass' },
  { id: 'TC-03', title: 'Login dengan password kosong', status: 'review' },
] as const;

const DAYS = [
  { d: 'Kam', n: '11' },
  { d: 'Jum', n: '12' },
  { d: 'Sab', n: '13' },
  { d: 'Min', n: '14' },
];
const TIMES = ['09.00', '10.00', '13.00'];

/** `bare` drops the outer vertical padding and lets the art fill its parent's
 *  height (extra height goes to the bottom row: schedule + live call), so its
 *  edges line up with a neighbour (WhyDifferentSection's table). */
const HeroReviewArt: React.FC<{ bare?: boolean }> = ({ bare = false }) => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const firstName = mentor?.name.split(' ')[0] ?? 'Mentor';
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;

  return (
    <motion.div
      aria-hidden="true"
      className={`relative w-full max-w-[500px] mx-auto select-none font-ld-sans ${bare ? 'flex flex-col' : 'py-4'}`}
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      <div
        className="absolute -inset-10 pointer-events-none"
        style={{ background: 'radial-gradient(50% 50% at 50% 45%, rgba(59,158,255,0.28), rgba(59,158,255,0) 70%)' }}
      />

      {/* Test case sheet under review */}
      <motion.div variants={rise(0.05, 28)} className={`relative ${CARD} overflow-hidden`}>
        <div className="flex items-center gap-2 px-4 py-3 border-b border-ld-frost">
          <span className="w-6 h-6 rounded-lg bg-ld-lilac text-ld-violet flex items-center justify-center">
            <Check size={13} strokeWidth={3} />
          </span>
          <span className="text-[12px] font-semibold text-ld-onyx">Test case · Login</span>
          <span className="ml-auto inline-flex items-center gap-1 h-5 px-2 rounded-full bg-ld-cream text-ld-honey-deep text-[9.5px] font-semibold">
            <MessageSquareText size={10} />
            1 catatan
          </span>
        </div>

        <ul className="m-0 p-2 list-none">
          {CASES.map((c, i) => {
            const review = c.status === 'review';
            return (
              <motion.li
                key={c.id}
                variants={rise(0.3 + i * 0.12, 8)}
                className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg ${review ? 'bg-ld-cream ring-1 ring-inset ring-ld-butter' : ''}`}
              >
                <span className="w-11 text-[9.5px] font-semibold text-ld-steel font-ld-mono">{c.id}</span>
                <span className="flex-1 min-w-0 truncate text-[11px] text-ld-graphite">{c.title}</span>
                {review ? (
                  <span className="shrink-0 h-5 px-2 rounded-full bg-ld-butter text-ld-honey-deep text-[9px] font-semibold inline-flex items-center">
                    Perlu revisi
                  </span>
                ) : (
                  <span className="shrink-0 h-5 px-2 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-semibold inline-flex items-center">
                    Pass
                  </span>
                )}
              </motion.li>
            );
          })}

          {/* Mentor comment threaded under TC-03 */}
          <motion.li variants={grow(1.1)} className="overflow-hidden">
            <div className="flex items-start gap-2 pl-[3.4rem] pr-2 pt-1.5 pb-1">
              <img src={photo} alt="" className="w-5 h-5 mt-0.5 rounded-full object-cover object-top shrink-0" />
              <div className="min-w-0 rounded-xl rounded-tl-sm bg-ld-onyx px-3 py-2">
                <p className="m-0 mb-0.5 text-[9px] text-white/55">
                  <span className="font-semibold text-white">{firstName}</span> · Catatan mentor
                </p>
                <p className="m-0 text-[10.5px] leading-snug text-white/90">
                  Bagus. Tambah boundary case: password 7 dan 8 karakter.
                </p>
              </div>
            </div>
          </motion.li>

          {/* The case the comment leads to */}
          <motion.li variants={grow(1.9)} className="overflow-hidden">
            <div className="mt-1 flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-dashed border-ld-violet/50 bg-ld-lilac/50">
              <span className="w-11 text-[9.5px] font-semibold text-ld-violet font-ld-mono">TC-04</span>
              <span className="flex-1 min-w-0 truncate text-[11px] text-ld-onyx font-medium">Boundary: password 7 dan 8 karakter</span>
              <span className="shrink-0 w-5 h-5 rounded-full bg-ld-violet text-white flex items-center justify-center">
                <Plus size={11} strokeWidth={3} />
              </span>
            </div>
          </motion.li>
        </ul>

      </motion.div>

      {/* Bottom row: slot booked + live call */}
      <div className={`relative mt-4 grid grid-cols-[1.15fr_1fr] gap-4 ${bare ? 'flex-1' : ''}`}>
        <motion.div variants={rise(0.45)} className={`${CARD} p-3.5 flex flex-col justify-center`}>
          <p className="m-0 mb-2.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ld-steel">Jadwal kamu</p>
          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            {DAYS.map((day) => {
              const on = day.n === '13';
              return (
                <span
                  key={day.n}
                  className={`flex flex-col items-center rounded-lg py-1.5 ${on ? 'bg-ld-violet text-white' : 'bg-ld-cloud text-ld-graphite'}`}
                >
                  <span className={`text-[8.5px] ${on ? 'text-white/80' : 'text-ld-steel'}`}>{day.d}</span>
                  <span className="text-[12px] font-semibold leading-tight">{day.n}</span>
                </span>
              );
            })}
          </div>
          <div className="flex gap-1.5">
            {TIMES.map((t) => {
              const on = t === '10.00';
              return (
                <span
                  key={t}
                  className={`flex-1 text-center rounded-md py-1 text-[9.5px] font-medium ${on ? 'bg-ld-onyx text-white' : 'ring-1 ring-inset ring-ld-frost text-ld-slate'}`}
                >
                  {t}
                </span>
              );
            })}
          </div>
        </motion.div>

        <motion.div variants={rise(0.6)} className="relative rounded-2xl overflow-hidden bg-[#fdfdfd] ring-1 ring-white/10 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.7)]">
          {/* Whole (square) mentor photo, full card height, centred: head to chest
              shows instead of a tight face crop. The
              card uses the photo's own background colour (#fdfdfd), so the sides blend. */}
          <img
            src={photo}
            alt=""
            className="absolute bottom-0 left-1/2 -translate-x-1/2 h-full w-auto max-w-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ld-onyx/85 via-ld-onyx/10 to-transparent" />
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 h-5 px-2 rounded-full bg-ld-onyx/60 backdrop-blur-md text-[9px] font-semibold text-white">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-red-500"
              animate={reduce ? undefined : { opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            Live
          </span>
          <div className="absolute left-3 right-3 bottom-2.5 flex items-end justify-between gap-2">
            <span>
              <span className="block text-[11px] font-semibold text-white leading-tight">{firstName}</span>
              <span className="block text-[9px] text-white/70">1-on-1 · {minutes} menit</span>
            </span>
            <span className="flex items-end gap-[2px] h-3 mb-0.5">
              {[0, 1, 2, 3].map((i) => (
                <motion.span
                  key={i}
                  className="w-[2px] h-full rounded-full bg-ld-lavender origin-bottom"
                  style={{ scaleY: 0.5 }}
                  {...(reduce
                    ? {}
                    : { animate: { scaleY: [0.3, 1, 0.5, 0.85, 0.3] }, transition: { duration: 1, delay: i * 0.15, repeat: Infinity } })}
                />
              ))}
            </span>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default HeroReviewArt;
