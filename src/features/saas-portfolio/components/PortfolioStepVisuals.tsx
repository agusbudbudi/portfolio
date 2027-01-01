import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, Link2, MousePointer2 } from 'lucide-react';
import GoogleLogo from '../../../components/illustration/GoogleLogo';

// Looping step visuals for the /portfolio "Cara kerja" steps, drawn as live UI
// (not SVG): Google sign-in, typing the profile form, publishing the link.
// Each loops only while on screen; reduced motion parks on the finished state.

/**
 * Steps through `durations` (ms per phase) on a loop while `ref` is on screen.
 * Reduced motion: parks on the last phase, the "done" state.
 */
function useLoopPhase(durations: readonly number[], ref: React.RefObject<Element | null>) {
  const reduce = useReducedMotion();
  const inView = useInView(ref, { amount: 0.5 });
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setPhase(p => (p + 1) % durations.length), durations[phase]);
    return () => window.clearTimeout(t);
  }, [phase, inView, reduce, durations]);
  return reduce ? durations.length - 1 : phase;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// idle → cursor moves in → press → signed in
const LOGIN_TIMING = [700, 650, 220, 2000] as const;

export const GoogleLoginVisual: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useLoopPhase(LOGIN_TIMING, ref);
  const signedIn = phase === 3;
  const cursor =
    phase === 0 ? { x: 80, y: 40, opacity: 0 } : phase === 3 ? { x: 34, y: 26, opacity: 0 } : { x: 26, y: 8, opacity: 1 };
  return (
    <div ref={ref} className="relative flex items-center justify-center">
      <motion.span
        animate={{ scale: phase === 2 ? 0.94 : 1 }}
        transition={{ duration: 0.15 }}
        className={`inline-flex min-w-[200px] items-center justify-center gap-2.5 rounded-[10px] border bg-white px-[18px] py-3 text-sm font-semibold text-ld-onyx transition-colors duration-300 ${
          signedIn ? 'border-emerald-300' : 'border-ld-ash'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {signedIn ? (
            <motion.span
              key="in"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="inline-flex items-center gap-2"
            >
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500">
                <Check size={11} strokeWidth={3.5} className="text-white" />
              </span>
              Akun terhubung
            </motion.span>
          ) : (
            <motion.span
              key="google"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="inline-flex items-center gap-2.5"
            >
              <GoogleLogo size={18} />
              Masuk dengan Google
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      <motion.span
        className="pointer-events-none absolute left-1/2 top-1/2"
        initial={false}
        animate={cursor}
        transition={{ duration: phase === 1 ? 0.6 : 0.3, ease: EASE_OUT }}
      >
        <MousePointer2 size={22} className="fill-ld-graphite text-white" strokeWidth={1.5} />
      </motion.span>
    </div>
  );
};

const FIELD_TITLE = 'Automation Checkout';
const FIELD_TOOLS = 'Cypress, Postman';
const TYPED_TOTAL = FIELD_TITLE.length + FIELD_TOOLS.length;
// empty → one phase per typed character → hold the filled form
const TYPE_TIMING = [600, ...Array<number>(TYPED_TOTAL).fill(55), 2000] as const;

const MockField: React.FC<{ label: string; value: string; active: boolean }> = ({ label, value, active }) => (
  <div
    className={`flex h-[30px] items-center whitespace-nowrap rounded-lg border bg-white px-3 text-xs text-ld-graphite transition-shadow duration-200 ${
      active ? 'border-ld-violet ring-1 ring-ld-violet' : 'border-ld-frost'
    }`}
  >
    <span className="mr-1 shrink-0 text-ld-slate">{label}:</span>
    <span className="min-w-0 truncate">{value}</span>
    {active && <span className="ml-0.5 h-3.5 w-px animate-pulse bg-ld-violet" />}
  </div>
);

export const ProfileFormVisual: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const typed = Math.min(useLoopPhase(TYPE_TIMING, ref), TYPED_TOTAL);
  const onTitle = typed < FIELD_TITLE.length;
  return (
    <div ref={ref} className="flex w-full flex-col gap-2.5 px-5">
      <MockField label="Judul proyek" value={FIELD_TITLE.slice(0, typed)} active={onTitle} />
      <MockField label="Tools" value={FIELD_TOOLS.slice(0, Math.max(0, typed - FIELD_TITLE.length))} active={!onTitle} />
    </div>
  );
};

// draft → published → link copied
const PUBLISH_TIMING = [1100, 900, 1900] as const;

export const PublishVisual: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useLoopPhase(PUBLISH_TIMING, ref);
  const live = phase >= 1;
  const copied = phase === 2;
  return (
    <div ref={ref} className="flex w-full flex-col items-center gap-3">
      <span className="inline-flex items-center gap-2 text-xs font-semibold text-ld-graphite">
        <span className={`relative h-5 w-9 rounded-full transition-colors duration-300 ${live ? 'bg-emerald-500' : 'bg-ld-ash'}`}>
          <motion.span
            className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm"
            initial={false}
            animate={{ x: live ? 16 : 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </span>
        <span className="w-9">{live ? 'Live' : 'Draft'}</span>
      </span>
      <span className="inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-[10px] border border-ld-frost bg-white px-3 py-2.5 font-ld-mono text-[11px] text-ld-graphite sm:gap-2.5 sm:px-3.5 sm:text-xs md:text-[11px] xl:text-xs">
        <span className="relative flex h-2 w-2 shrink-0">
          {live && <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />}
          <span className={`relative h-2 w-2 rounded-full transition-colors duration-300 ${live ? 'bg-emerald-500' : 'bg-ld-ash'}`} />
        </span>
        <span className="min-w-0 truncate">
          mentorqa.com/portfolio/<span className="hidden xl:inline">nama-</span>kamu
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? 'copied' : 'link'}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex shrink-0"
          >
            {copied ? <Check size={14} strokeWidth={3} className="text-emerald-600" /> : <Link2 size={14} className="text-ld-violet" />}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
};
