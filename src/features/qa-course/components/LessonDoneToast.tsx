import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Trophy } from 'lucide-react';
import { useLessonCelebrationStore } from '../store/useLessonCelebrationStore';

const DURATION_MS = { lesson: 3500, module: 5000 } as const;

// Confetti bits around the module badge: [x, y, color, rotate]
const BITS: [number, number, string, number][] = [
  [-22, -18, 'bg-ld-violet', 20], [20, -22, 'bg-emerald-400', -30], [26, 6, 'bg-ld-lavender', 45],
  [-26, 8, 'bg-emerald-400', -15], [-6, -28, 'bg-ld-lavender', 60], [10, 26, 'bg-ld-violet', -45],
];

/**
 * Small toast after "Selesai & lanjut": the lesson is saved, where the course
 * stands now, and a bigger moment when the lesson closed its module. Sits
 * above the lesson's sticky bottom bar; auto-dismisses; tap to close.
 */
const LessonDoneToast: React.FC = () => {
  const current = useLessonCelebrationStore((s) => s.current);
  const clear = useLessonCelebrationStore((s) => s.clear);
  const reduce = !!useReducedMotion();

  useEffect(() => {
    if (!current) return;
    const t = window.setTimeout(clear, DURATION_MS[current.kind]);
    return () => window.clearTimeout(t);
  }, [current, clear]);

  const percent = current && current.total > 0 ? Math.round((current.done / current.total) * 100) : 0;

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[1150] flex justify-center px-4">
      <AnimatePresence>
        {current && (
          <motion.button
            key={current.id}
            type="button"
            onClick={clear}
            aria-label="Tutup notifikasi"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={reduce ? { duration: 0.15 } : { type: 'spring', stiffness: 380, damping: 28 }}
            className="pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border border-ld-frost bg-white p-3.5 pr-4 text-left font-ld-sans shadow-[0_12px_32px_-8px_rgba(39,40,53,0.25)] cursor-pointer"
          >
            <span className="flex items-center gap-3">
              {current.kind === 'module' ? (
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                  {!reduce && BITS.map(([x, y, color, rotate], i) => (
                    <motion.span
                      key={i}
                      aria-hidden="true"
                      className={`absolute h-1.5 w-1.5 rounded-[1px] ${color}`}
                      initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                      animate={{ x, y, opacity: [0, 1, 0], rotate }}
                      transition={{ duration: 0.9, delay: 0.15 + i * 0.03, ease: 'easeOut' }}
                    />
                  ))}
                  <motion.span
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-ld-violet text-white"
                    initial={reduce ? false : { scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 14, delay: 0.05 }}
                  >
                    <Trophy size={20} aria-hidden="true" />
                  </motion.span>
                </span>
              ) : (
                <motion.span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
                  initial={reduce ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.05 }}
                >
                  <Check size={20} strokeWidth={3} aria-hidden="true" />
                </motion.span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ld-onyx">
                  {current.kind === 'module' ? `Modul ${current.moduleIndex + 1} selesai!` : 'Lesson selesai, progress tersimpan'}
                </span>
                <span className="mt-0.5 block truncate text-xs text-ld-slate">
                  {current.kind === 'module' ? current.moduleTitle : current.lessonTitle}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums text-ld-onyx">{current.done}/{current.total}</span>
                <span className="block text-[11px] text-ld-steel">lesson</span>
              </span>
            </span>
            {/* course progress, growing from the old value to the new one */}
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-ld-frost">
              <motion.span
                className={`block h-full ${current.kind === 'module' ? 'bg-ld-violet' : 'bg-emerald-500'}`}
                initial={reduce ? false : { width: `${current.total > 0 ? Math.round(((current.done - 1) / current.total) * 100) : 0}%` }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1], delay: 0.25 }}
              />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LessonDoneToast;
