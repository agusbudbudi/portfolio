import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FileSpreadsheet } from 'lucide-react';
import { useConfig } from '../../../../hooks/useConfig';
import CartoonAvatar from '../../../../components/illustration/CartoonAvatar';

// /mentoring hero art, option "chat": a 1-on-1 session as a message thread that
// plays in turn (typing dots before each mentor reply), then stays on the last
// message. Reduced motion shows the whole thread at once.
// Mentor photo/name and duration come from the live config.

const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

type Msg =
  | { from: 'you'; text: string }
  | { from: 'you'; file: string }
  | { from: 'mentor'; text: string };

const THREAD: Msg[] = [
  { from: 'you', text: 'Halo, test case login saya sudah cukup buat portfolio belum?' },
  { from: 'mentor', text: 'Sudah rapi. Tambah negative case dan boundary, misal password 7 dan 8 karakter.' },
  { from: 'you', file: 'test-case-login-v2.xlsx' },
  { from: 'mentor', text: 'Nah, ini siap masuk portfolio. Sesi berikutnya kita latihan mock interview ya.' },
];

const STEP_MS = 1500;
const TYPING_MS = 900;

const HeroChatArt: React.FC = () => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const name = mentor?.name ?? 'Mentor QA';
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;

  // How many messages are visible; `typing` = mentor dots before the next reply.
  const [shown, setShown] = useState(reduce ? THREAD.length : 0);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (reduce || shown >= THREAD.length) return;
    const next = THREAD[shown];
    const wait = shown === 0 ? 500 : STEP_MS;
    if (next.from === 'mentor') {
      const t1 = setTimeout(() => setTyping(true), wait - TYPING_MS / 2);
      const t2 = setTimeout(() => {
        setTyping(false);
        setShown((n) => n + 1);
      }, wait + TYPING_MS);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    const t = setTimeout(() => setShown((n) => n + 1), wait);
    return () => clearTimeout(t);
  }, [shown, reduce]);

  return (
    <div aria-hidden="true" className="relative w-full max-w-[460px] mx-auto select-none font-ld-sans">
      <div className="absolute -inset-8 rounded-[40px] bg-[radial-gradient(closest-side,rgba(59,158,255,0.28),transparent)] pointer-events-none" />

      <div className="relative rounded-[28px] bg-white/[0.06] backdrop-blur-xl ring-1 ring-inset ring-white/15 shadow-[0_50px_90px_-40px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <span className="relative shrink-0">
            <img src={photo} alt="" className="w-10 h-10 rounded-full object-cover object-top" />
            <span className="absolute right-0 bottom-0 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-ld-midnight" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-white truncate">{name}</span>
            <span className="block text-[11px] text-white/60">Sesi 1-on-1 · {minutes} menit</span>
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-red-500/15 text-[10px] font-semibold text-red-300">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-red-400"
              animate={reduce ? undefined : { opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            Live
          </span>
        </div>

        {/* Thread: fixed height so the hero never jumps while it plays */}
        <div className="h-[340px] sm:h-[360px] flex flex-col justify-end gap-3 px-4 sm:px-5 py-5 overflow-hidden">
          <AnimatePresence initial={false}>
            {THREAD.slice(0, shown).map((m, i) => (
              <motion.div
                key={i}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className={`flex items-end gap-2 ${m.from === 'you' ? 'justify-end' : ''}`}
              >
                {m.from === 'mentor' && (
                  <img src={photo} alt="" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
                )}
                {'file' in m ? (
                  <span className="inline-flex items-center gap-2.5 rounded-2xl rounded-br-md bg-ld-violet px-3 py-2.5">
                    <span className="w-8 h-8 rounded-lg bg-white/20 text-white flex items-center justify-center">
                      <FileSpreadsheet size={16} />
                    </span>
                    <span>
                      <span className="block text-[12px] font-medium text-white leading-tight">{m.file}</span>
                      <span className="block text-[10px] text-white/70">12 test case</span>
                    </span>
                  </span>
                ) : (
                  <span
                    className={`max-w-[80%] px-3.5 py-2.5 text-[13px] leading-snug ${
                      m.from === 'you'
                        ? 'rounded-2xl rounded-br-md bg-ld-violet text-white'
                        : 'rounded-2xl rounded-bl-md bg-white text-ld-graphite'
                    }`}
                  >
                    {m.text}
                  </span>
                )}
                {m.from === 'you' && <CartoonAvatar size={24} className="rounded-full shrink-0" />}
              </motion.div>
            ))}
            {typing && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-end gap-2"
              >
                <img src={photo} alt="" className="w-6 h-6 rounded-full object-cover object-top shrink-0" />
                <span className="inline-flex gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3">
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="w-1.5 h-1.5 rounded-full bg-ld-steel"
                      animate={{ y: [0, -3, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: d * 0.12 }}
                    />
                  ))}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Composer (decorative) */}
        <div className="flex items-center gap-2 px-4 sm:px-5 py-3.5 border-t border-white/10">
          <span className="flex-1 h-9 rounded-full bg-white/[0.07] px-4 flex items-center text-[12px] text-white/40">
            Tulis pertanyaanmu…
          </span>
          <span className="w-9 h-9 rounded-full bg-ld-violet flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
};

export default HeroChatArt;
