import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import GoogleSignInButton from '../../../components/common/GoogleSignInButton';
import LockIllustration from '../../qa-simulator/components/LockIllustration';
import { useSheetMotion } from '../../../hooks/useSheetMotion';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { COURSE_LOGIN_BENEFITS } from '../lib/loginBenefits';


interface CourseLoginModalProps {
  courseTitle: string;
  /** e.g. the lesson the guest tried to open. */
  lessonTitle?: string;
  onLoggedIn: () => void;
  onClose: () => void;
}

// Guests can read the first lesson of a course; anything after asks them to
// log in so their progress can be saved.
const CourseLoginModal: React.FC<CourseLoginModalProps> = ({ courseTitle, lessonTitle, onLoggedIn, onClose }) => {
  const [error, setError] = useState<string | null>(null);
  const { close, overlay, panel } = useSheetMotion(onClose);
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
      <motion.div {...panel} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="course-login-title" className="relative w-full sm:max-w-md h-dvh sm:h-auto flex flex-col justify-center sm:block overflow-y-auto sm:overflow-hidden bg-white sm:rounded-lg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:pt-0 sm:pb-0">
        <button
          type="button"
          onClick={close}
          aria-label="Tutup"
          className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg bg-transparent hover:bg-ld-cloud text-ld-slate hover:text-ld-onyx border-none cursor-pointer transition-colors"
        >
          <X size={18} />
        </button>
        <div className="px-6 pt-8 pb-6 text-center">
          <LockIllustration className="mx-auto w-28 h-auto" />
          <p className="m-0 mt-4 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{courseTitle}</p>
          <h3 id="course-login-title" className="m-0 mt-1 text-xl font-semibold text-ld-onyx">Login untuk lanjut belajar</h3>
          {lessonTitle && <p className="m-0 mt-2 text-sm text-ld-slate">Berikutnya: {lessonTitle}</p>}
          <ul className="m-0 mt-5 p-0 list-none space-y-2 text-left">
            {COURSE_LOGIN_BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-ld-graphite">
                <span className="mt-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 shrink-0">
                  <Check size={11} strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
        <div className="px-6 pb-6 flex flex-col gap-2">
          <GoogleSignInButton onSuccess={onLoggedIn} onError={setError} />
          {error && <p className="m-0 text-xs text-center text-red-600">{error}</p>}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CourseLoginModal;
