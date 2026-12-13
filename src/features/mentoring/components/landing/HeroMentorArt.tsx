import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { CalendarCheck, Check } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';
import CartoonAvatar from '../../../../components/illustration/CartoonAvatar';

// /mentoring hero art (alternative to MentoringShowcase): the mentor's portrait
// as a tall card in the middle of soft orbit rings, with glass chips floating
// around it: the confirmed session (top left), topics from the config (right),
// the mentor's note (bottom left) and you on the call (bottom right).
// Mentor photo, name, bio, topics and duration come from the live config.
// Entrance plays once; the chips then drift slowly (off with reduced motion).

const EASE = [0.4, 0, 0.2, 1] as const;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';
const GLASS = 'bg-white/[0.08] backdrop-blur-md ring-1 ring-inset ring-white/15';
const FLOAT_SHADOW = 'shadow-[0_24px_48px_-20px_rgba(0,0,0,0.55)]';

const rise = (delay: number, y = 20): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay } },
});
const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.7 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 20, delay } },
});

/** Slow vertical drift for a floating chip, offset per chip so they never move in step. */
const drift = (reduce: boolean, amount: number, duration: number) =>
  reduce
    ? {}
    : {
        animate: { y: [0, -amount, 0] },
        transition: { duration, repeat: Infinity, ease: 'easeInOut' as const },
      };

const HeroMentorArt: React.FC = () => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const name = mentor?.name ?? 'Mentor QA';
  const firstName = name.split(' ')[0];
  const role = mentor?.bio || 'QA Engineer';
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;
  const topics = (config?.topics ?? []).filter((t) => t.popular).slice(0, 3).map((t) => t.label);
  const shownTopics = topics.length > 0 ? topics : ['Fundamental QA', 'API Testing', 'Cypress'];

  return (
    <motion.div
      aria-hidden="true"
      className="relative w-full max-w-[480px] mx-auto aspect-[1/1.08] select-none font-ld-sans"
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      {/* Orbit rings + glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="absolute w-[96%] aspect-square rounded-full border border-white/[0.06]" />
        <div className="absolute w-[72%] aspect-square rounded-full border border-white/[0.09]" />
        <div className="absolute w-[60%] aspect-square rounded-full bg-[radial-gradient(circle,rgba(59,158,255,0.35),rgba(59,158,255,0)_70%)]" />
        {!reduce && (
          <motion.div
            className="absolute w-[72%] aspect-square"
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          >
            <span className="absolute left-1/2 -top-1 w-2 h-2 -translate-x-1/2 rounded-full bg-ld-violet shadow-[0_0_12px_3px_rgba(59,158,255,0.6)]" />
          </motion.div>
        )}
      </div>

      {/* Mentor portrait */}
      <motion.div
        variants={rise(0.1, 30)}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[56%] aspect-[3/4] rounded-[28px] overflow-hidden bg-ld-onyx ring-1 ring-white/15 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]"
      >
        <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-t from-ld-onyx via-ld-onyx/10 to-transparent" />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-ld-onyx/60 backdrop-blur-md ring-1 ring-inset ring-white/15 text-[10px] font-semibold text-white">
          <motion.span
            className="w-1.5 h-1.5 rounded-full bg-red-500"
            animate={reduce ? undefined : { opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          Live 1-on-1
        </span>
        <div className="absolute left-4 right-4 bottom-4">
          <p className="m-0 text-[15px] sm:text-base font-semibold text-white leading-tight">{name}</p>
          <p className="m-0 mt-1 text-[11px] text-white/70 leading-snug line-clamp-2">{role}</p>
        </div>
      </motion.div>

      {/* Session confirmed: top left */}
      <motion.div variants={pop(0.5)} className="absolute left-0 top-[8%] origin-bottom-left">
        <motion.div
          {...drift(reduce, 6, 5)}
          className={`flex items-center gap-2.5 rounded-2xl bg-white pl-2.5 pr-3.5 py-2.5 ${FLOAT_SHADOW}`}
        >
          <span className="relative w-8 h-8 rounded-xl bg-ld-lilac text-ld-violet flex items-center justify-center shrink-0">
            <CalendarCheck size={16} />
            <span className="absolute -right-1 -bottom-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white text-white flex items-center justify-center">
              <Check size={8} strokeWidth={4} />
            </span>
          </span>
          <span>
            <span className="block text-[11px] font-semibold text-ld-onyx leading-tight">Sesi dikonfirmasi</span>
            <span className="block mt-0.5 text-[10px] text-ld-slate leading-tight">Sabtu, 10.00 WIB · {minutes} menit</span>
          </span>
        </motion.div>
      </motion.div>

      {/* Topics: right */}
      <motion.div variants={pop(0.8)} className="absolute right-0 top-[30%] origin-left">
        <motion.div {...drift(reduce, 8, 6.5)} className={`w-[168px] rounded-2xl p-3 ${GLASS} ${FLOAT_SHADOW}`}>
          <p className="m-0 mb-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/60">Topik sesi</p>
          <ul className="m-0 p-0 list-none space-y-1.5">
            {shownTopics.map((label) => (
              <li key={label} className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-ld-violet text-white flex items-center justify-center shrink-0">
                  <Check size={9} strokeWidth={3.5} />
                </span>
                <span className="text-[10.5px] text-white leading-tight truncate">{label}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </motion.div>

      {/* Mentor note: bottom left */}
      <motion.div variants={pop(1.2)} className="absolute left-0 bottom-[9%] max-w-[58%] origin-bottom-left">
        <motion.div {...drift(reduce, 5, 5.8)} className="flex items-end gap-2">
          <img src={photo} alt="" className="w-7 h-7 rounded-full object-cover object-top shrink-0 ring-2 ring-white/20" />
          <span>
            <span className="block mb-1 text-[9px] text-white/70">
              <span className="font-semibold text-white">{firstName}</span> · Catatan mentor
            </span>
            <span className={`block rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[11px] leading-snug text-ld-graphite ${FLOAT_SHADOW}`}>
              Test case-mu sudah rapi. Tambah negative case &amp; boundary, ya!
            </span>
          </span>
        </motion.div>
      </motion.div>

      {/* You on the call: bottom right */}
      <motion.div variants={pop(1.5)} className="absolute right-[4%] bottom-[4%] origin-bottom-right">
        <motion.div
          {...drift(reduce, 6, 6)}
          className={`flex items-center gap-2.5 rounded-full pl-1.5 pr-3.5 py-1.5 ${GLASS} ${FLOAT_SHADOW}`}
        >
          <CartoonAvatar size={30} className="rounded-full ring-2 ring-white/30" />
          <span className="text-[10.5px] font-medium text-white">Kamu</span>
          <span className="flex items-end gap-[2px] h-3">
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
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default HeroMentorArt;
