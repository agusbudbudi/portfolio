import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { Check, MessageSquareText } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';
import CartoonAvatar from '../../../../components/illustration/CartoonAvatar';

// Wide three-panel strip under the centered /mentoring hero copy:
// topics you can pick (left) · the live 1-on-1 call (center, raised) ·
// the mentor's note on your test case (right, honey = feedback per DESIGN.md).
// Phones show the call only. Mentor, topics and duration come from the config.

const EASE = [0.4, 0, 0.2, 1] as const;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';
const SIDE = 'rounded-[22px] bg-white ring-1 ring-black/5 shadow-[0_40px_70px_-36px_rgba(0,0,0,0.7)]';

const rise = (delay: number, y = 36, rotate = 0): Variants => ({
  hidden: { opacity: 0, y, rotate: 0 },
  show: { opacity: 1, y: 0, rotate, transition: { duration: 0.7, ease: EASE, delay } },
});

const Bars: React.FC<{ reduce: boolean }> = ({ reduce }) => (
  <span className="flex items-end gap-[3px] h-3.5">
    {[0, 1, 2, 3].map((i) => (
      <motion.span
        key={i}
        className="w-[3px] h-full rounded-full bg-ld-lavender origin-bottom"
        style={{ scaleY: 0.5 }}
        {...(reduce
          ? {}
          : { animate: { scaleY: [0.3, 1, 0.5, 0.85, 0.3] }, transition: { duration: 1, delay: i * 0.15, repeat: Infinity } })}
      />
    ))}
  </span>
);

const HeroBento: React.FC = () => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const name = mentor?.name ?? 'Mentor QA';
  const firstName = name.split(' ')[0];
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;
  const allTopics = config?.topics ?? [];
  const popular = allTopics.filter((t) => t.popular).slice(0, 3);
  const shown = popular.length > 0 ? popular.map((t) => t.label) : ['Fundamental QA', 'API Testing', 'Cypress'];
  const more = Math.max(0, allTopics.length - shown.length);

  return (
    <motion.div
      aria-hidden="true"
      className="relative grid grid-cols-1 md:grid-cols-[1fr_1.35fr_1fr] items-end gap-5 lg:gap-7 select-none font-ld-sans"
      initial={reduce ? 'show' : 'hidden'}
      animate="show"
    >
      {/* Left: topics */}
      <motion.div variants={rise(0.35, 40, -2)} className={`hidden md:block ${SIDE} p-5 mb-6 origin-bottom-right`}>
        <p className="m-0 mb-3.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ld-steel">Pilih topik</p>
        <ul className="m-0 p-0 list-none space-y-2">
          {shown.map((label, i) => (
            <li
              key={label}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 ${i === 0 ? 'bg-ld-lilac' : 'bg-ld-cloud'}`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  i === 0 ? 'bg-ld-violet text-white' : 'ring-1 ring-inset ring-ld-ash'
                }`}
              >
                {i === 0 && <Check size={11} strokeWidth={3} />}
              </span>
              <span className={`text-[12.5px] leading-tight truncate ${i === 0 ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>
                {label}
              </span>
            </li>
          ))}
        </ul>
        {more > 0 && <p className="m-0 mt-3 text-[11px] text-ld-slate">+{more} topik lainnya</p>}
      </motion.div>

      {/* Center: live call */}
      <motion.div
        variants={rise(0.15, 50)}
        className="relative rounded-[28px] overflow-hidden bg-ld-onyx ring-1 ring-white/15 shadow-[0_50px_90px_-40px_rgba(0,0,0,0.85)]"
      >
        <div className="relative aspect-[4/3] sm:aspect-[16/11]">
          <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-t from-ld-onyx via-ld-onyx/10 to-transparent" />
          <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-ld-onyx/60 backdrop-blur-md ring-1 ring-inset ring-white/15 text-[11px] font-semibold text-white">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-red-500"
              animate={reduce ? undefined : { opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            Live 1-on-1
          </span>
          <span className="absolute top-4 right-4 h-7 px-3 inline-flex items-center rounded-full bg-white/10 backdrop-blur-md ring-1 ring-inset ring-white/15 text-[11px] font-medium text-white">
            {minutes} menit
          </span>

          {/* You, picture-in-picture */}
          <span className="absolute right-4 bottom-4 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-ld-lilac ring-2 ring-white/70 flex items-center justify-center shadow-lg">
            <CartoonAvatar size={48} className="rounded-full" />
            <span className="absolute left-1.5 bottom-1.5 rounded-md bg-white/85 px-1.5 py-0.5 text-[9px] font-medium text-ld-graphite">
              Kamu
            </span>
          </span>

          <div className="absolute left-5 bottom-5 right-32 flex items-center gap-3">
            <span className="min-w-0">
              <span className="block text-base sm:text-lg font-semibold text-white leading-tight truncate">{name}</span>
              <span className="block text-[11px] sm:text-xs text-white/70">Mentor kamu hari ini</span>
            </span>
            <Bars reduce={reduce} />
          </div>
        </div>
      </motion.div>

      {/* Right: mentor note on your test case */}
      <motion.div variants={rise(0.5, 40, 2)} className={`hidden md:block ${SIDE} p-5 mb-10 origin-bottom-left`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ld-steel">Review test case</span>
          <span className="ml-auto inline-flex items-center gap-1 h-5 px-2 rounded-full bg-ld-cream text-ld-honey-deep text-[9.5px] font-semibold">
            <MessageSquareText size={10} />1
          </span>
        </div>
        <div className="rounded-xl bg-ld-cream ring-1 ring-inset ring-ld-butter px-3 py-2.5 mb-3">
          <p className="m-0 text-[10px] font-semibold text-ld-honey-deep font-ld-mono">TC-03</p>
          <p className="m-0 mt-0.5 text-[12px] text-ld-graphite leading-snug">Login dengan password kosong</p>
        </div>
        <div className="flex items-start gap-2">
          <img src={photo} alt="" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
          <p className="m-0 rounded-xl rounded-tl-sm bg-ld-onyx px-3 py-2 text-[11.5px] leading-snug text-white/90">
            <span className="block text-[9.5px] text-white/55 mb-0.5">
              <span className="font-semibold text-white">{firstName}</span> · Catatan mentor
            </span>
            Tambah boundary case: password 7 dan 8 karakter.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default HeroBento;
