import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Send } from 'lucide-react';

// Join screen art for the community: a miniature of the chatroom itself, with
// the QA Simulator team playing the members. Messages and a reaction arrive one
// by one, and the loop starts over. Decorative (the parent hides it from
// screen readers); under prefers-reduced-motion it shows the finished chat.

const photo = (file: string) => `/qa-simulator/team/${file}.webp`;
const SARI = photo('sari-wulandari');
const DIMAS = photo('dimas-arya');
const RANI = photo('rani-prameswari');
const NADIA = photo('nadia-kusuma');

// 1-4 = messages, 5 = the reaction on the last one.
const LAST_STEP = 5;
const STEP_MS = [500, 900, 1300, 1300, 1900, 3200];

function useChatLoop() {
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = window.setTimeout(() => setStep((s) => (s >= LAST_STEP ? 0 : s + 1)), STEP_MS[step]);
    return () => window.clearTimeout(timer);
  }, [step, reduce]);
  return reduce ? LAST_STEP : step;
}

const Avatar: React.FC<{ src: string; size?: string }> = ({ src, size = 'w-7 h-7' }) => (
  <img src={src} alt="" width={28} height={28} className={`${size} shrink-0 rounded-lg object-cover bg-ld-lilac`} />
);

/** Keeps its space while hidden, so the card never changes height. */
const Appear: React.FC<{ show: boolean; className?: string; children: React.ReactNode }> = ({ show, className = '', children }) => (
  <motion.div
    initial={false}
    animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
    transition={{ duration: 0.3, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.div>
);

const Message: React.FC<{ avatar: string; name: string; admin?: boolean; time: string; children: React.ReactNode }> = ({ avatar, name, admin, time, children }) => (
  <div className="flex gap-2">
    <Avatar src={avatar} />
    <div className="min-w-0 flex flex-col items-start gap-0.5">
      <span className="flex items-center gap-1.5">
        <strong className="text-[11px] font-semibold text-ld-onyx">{name}</strong>
        {admin && <span className="px-1 py-px rounded bg-ld-lilac text-ld-violet text-[9px] font-semibold leading-tight">Admin</span>}
        <span className="text-[9px] text-ld-slate">{time}</span>
      </span>
      {children}
    </div>
  </div>
);

const TEXT = 'm-0 text-[11px] leading-snug text-ld-graphite';
const REACTION = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border border-ld-violet bg-ld-lilac text-[10px] font-semibold leading-none text-ld-violet';

const CommunityIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  const step = useChatLoop();

  return (
    <div className={`relative w-full max-w-[360px] select-none text-left ${className}`}>
      <div className="overflow-hidden rounded-xl bg-white shadow-[0_18px_40px_-12px_rgba(26,79,156,0.35)]">
        {/* group header */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-0 border-b border-solid border-ld-frost">
          <img src="/shared/img/mentor-logo-96.webp" alt="" width={24} height={24} className="w-6 h-6 rounded-md object-contain" />
          <span className="flex-1 min-w-0 truncate text-xs font-semibold text-ld-onyx">Mentor.QA Community</span>
          <span className="flex -space-x-1.5">
            {[SARI, DIMAS, RANI, NADIA].map((src) => (
              <img key={src} src={src} alt="" width={20} height={20} className="w-5 h-5 rounded-md object-cover bg-ld-lilac ring-2 ring-white" />
            ))}
          </span>
        </div>

        <div className="flex flex-col gap-2.5 px-3 py-3">
          <Appear show={step >= 1}>
            <Message avatar={SARI} name="Sari" admin time="09.02">
              <p className={TEXT}>Selamat datang! Yuk kenalan dulu 👋</p>
              <span className={REACTION}>👋 8</span>
            </Message>
          </Appear>
          <Appear show={step >= 2}>
            <Message avatar={DIMAS} name="Dimas" time="09.15">
              <p className={TEXT}>Belajar API testing mulai dari mana ya?</p>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-ld-violet">
                <Avatar src={RANI} size="w-4 h-4" />
                Lihat 3 balasan
              </span>
            </Message>
          </Appear>
          {/* Dropped on phones to keep the band short. */}
          <Appear show={step >= 3} className="hidden sm:block">
            <Message avatar={RANI} name="Rani" time="09.21">
              <p className={TEXT}>Aku pernah bikin catatan test case, cek ya.</p>
              <span className="flex items-center gap-2 rounded-lg border border-ld-frost p-1.5 pr-2.5">
                <span className="w-8 h-8 shrink-0 rounded-md bg-ld-lilac flex items-center justify-center text-sm">📋</span>
                <span className="flex flex-col gap-1">
                  <span className="text-[10px] font-semibold leading-none text-ld-onyx">Checklist API testing</span>
                  <span className="text-[9px] leading-none text-ld-slate">mentorqa.com</span>
                </span>
              </span>
            </Message>
          </Appear>

          <Appear show={step >= 4}>
            <Message avatar={NADIA} name="Nadia" time="09.24">
              <p className={TEXT}>Makasih, sangat membantu!</p>
              <Appear show={step >= 5}><span className={REACTION}>🙏 5</span></Appear>
            </Message>
          </Appear>
        </div>

        {/* composer */}
        <div className="flex items-center gap-2 px-3 pb-3">
          <span className="flex-1 rounded-lg border border-ld-ash px-2.5 py-1.5 text-[11px] text-ld-slate">Tulis pesan ke community</span>
          <span className="w-7 h-7 shrink-0 rounded-lg bg-ld-violet text-white flex items-center justify-center">
            <Send size={12} />
          </span>
        </div>
      </div>
    </div>
  );
};

export default CommunityIllustration;
