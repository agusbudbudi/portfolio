import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import LockIllustration from '../../qa-simulator/components/LockIllustration';
import { useSheetMotion } from '../../../hooks/useSheetMotion';
import { useFocusTrap } from '../../../hooks/useFocusTrap';

interface CourseSequenceLockModalProps {
  courseTitle: string;
  /** The locked lesson the learner clicked. */
  lessonTitle: string;
  /** The next unfinished lesson: finishing it is what unlocks the rest. */
  requiredTitle?: string;
  /** Open the required lesson. */
  onGo: () => void;
  onClose: () => void;
}

// Signed-in learners take a course in order: lessons build on each other, so
// a lesson past the next unfinished one stays locked. This explains why and
// points them at the lesson to finish first.
const CourseSequenceLockModal: React.FC<CourseSequenceLockModalProps> = ({ courseTitle, lessonTitle, requiredTitle, onGo, onClose }) => {
  const { close, closeWith, overlay, panel } = useSheetMotion(onClose);
  // Tab stays in the dialog; focus goes back to the lesson row/button on close.
  const dialogRef = useFocusTrap<HTMLDivElement>();
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [close]);

  return (
    <motion.div
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center bg-ld-onyx/50 backdrop-blur-sm sm:p-4 font-ld-sans"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      {...overlay}
    >
      <motion.div
        {...panel}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-sequence-lock-title"
        aria-describedby="course-sequence-lock-body"
        className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-lg overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Tutup"
          className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg bg-transparent hover:bg-ld-cloud text-ld-slate hover:text-ld-onyx border-none cursor-pointer transition-colors"
        >
          <X size={18} />
        </button>
        <div className="px-6 pt-8 pb-6 text-center">
          <LockIllustration className="mx-auto w-28 h-auto" />
          <p className="m-0 mt-4 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{courseTitle}</p>
          <h3 id="course-sequence-lock-title" className="m-0 mt-1 text-xl font-semibold text-ld-onyx">Yuk, selesaikan materi sebelumnya dulu</h3>
          <p id="course-sequence-lock-body" className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
            Setiap materi dibangun di atas materi sebelumnya. Belajar berurutan bikin konsepnya nyambung dan jauh lebih mudah dipahami.
          </p>
          {requiredTitle && (
            <p className="m-0 mt-4 text-sm text-ld-slate">
              Materimu berikutnya: <span className="font-medium text-ld-graphite">{requiredTitle}</span>
            </p>
          )}
          <p className="m-0 mt-3 text-xs text-ld-steel leading-relaxed">
            “{lessonTitle}” akan terbuka setelah kamu sampai di sana.
          </p>
        </div>
        <div className="px-6 pb-6 flex flex-col gap-2">
          {requiredTitle && (
            <button
              type="button"
              onClick={() => closeWith(onGo)}
              className="flex w-full items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-ld-violet text-white text-sm font-medium border-none cursor-pointer hover:bg-[#1f87e6] transition-colors"
            >
              Lanjut belajar <ArrowRight size={15} className="shrink-0" />
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="w-full px-4 py-2.5 rounded-lg bg-transparent text-ld-slate text-sm font-medium border border-ld-ash cursor-pointer hover:bg-ld-cloud transition-colors"
          >
            Nanti saja
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CourseSequenceLockModal;
