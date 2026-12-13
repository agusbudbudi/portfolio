import React, { useEffect } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { useSheetMotion } from '../../../../hooks/useSheetMotion';
import { useFocusTrap } from '../../../../hooks/useFocusTrap';

// Shown after the booking wizard creates a booking: what was booked and a
// way to the dashboard, where its status is tracked. Bottom sheet below sm.

const EASE = [0.4, 0, 0.2, 1] as const;
const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 18, delay } },
});
const rise = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay } },
});

const DEFAULT_AVATAR = '/admin/img/default-avatar-mentor.webp';
const DAYS = Array.from({ length: 14 }, (_, i) => i);

/** Mini calendar with the booked day marked, a check and the mentor landing on it.
 *  Also used by the /mentoring closing CTA (BookingCtaIllustration). Plays on mount. */
export const BookedArt: React.FC<{ avatar: string }> = ({ avatar }) => {
  const reduce = !!useReducedMotion();
  return (
    <motion.div aria-hidden="true" className="relative w-[132px] h-[104px] mx-auto" initial={reduce ? 'show' : 'hidden'} animate="show">
      <motion.div
        variants={rise(0.05)}
        className="absolute left-2 top-3 w-[100px] h-[84px] rounded-lg bg-white border border-ld-frost shadow-[0_10px_24px_-12px_rgba(39,40,53,0.4)] overflow-hidden flex flex-col"
      >
        <span className="h-4 bg-ld-violet flex items-center gap-1 px-2">
          <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
          <span className="h-1 w-8 rounded-full bg-white/70" />
        </span>
        <span className="grid grid-cols-7 gap-[3px] p-2">
          {DAYS.map((d) => (
            <span key={d} className={`h-[9px] rounded-[2px] ${d === 9 ? 'bg-ld-violet' : 'bg-ld-frost'}`} />
          ))}
        </span>
        <span className="mx-2 mt-auto mb-2 h-1.5 w-12 rounded-full bg-ld-lavender" />
      </motion.div>
      <motion.span
        variants={pop(0.4)}
        className="absolute right-1 top-0 w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-[0_8px_16px_-6px_rgba(16,120,80,0.55)]"
      >
        <Check size={18} strokeWidth={3} />
      </motion.span>
      <motion.img
        variants={pop(0.6)}
        src={avatar}
        alt=""
        onError={(e) => { if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR)) e.currentTarget.src = DEFAULT_AVATAR; }}
        className="absolute right-3 bottom-0 w-9 h-9 rounded-full object-cover bg-ld-cloud ring-2 ring-white shadow-[0_8px_16px_-8px_rgba(39,40,53,0.5)]"
      />
    </motion.div>
  );
};

interface Props {
  mentorName: string;
  mentorAvatar: string;
  dateLabel: string;
  timeLabel: string;
  onOpenDashboard: () => void;
  onClose: () => void;
}

const BookingSuccessModal: React.FC<Props> = ({ mentorName, mentorAvatar, dateLabel, timeLabel, onOpenDashboard, onClose }) => {
  const { close, closeWith, overlay, panel } = useSheetMotion(onClose);
  const trapRef = useFocusTrap<HTMLDivElement>();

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
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-success-title"
        className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl pb-[env(safe-area-inset-bottom)] outline-none"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Tutup"
          className="absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg bg-transparent hover:bg-ld-cloud text-ld-slate hover:text-ld-onyx border-none cursor-pointer transition-colors"
        >
          <X size={18} />
        </button>
        <div className="px-6 pt-8 pb-5 text-center">
          <BookedArt avatar={mentorAvatar} />
          <h2 id="booking-success-title" className="m-0 mt-4 text-xl font-semibold text-ld-onyx">Booking berhasil dibuat</h2>
          <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
            Permintaanmu sudah dikirim ke <strong className="text-ld-graphite">{mentorName}</strong>. Mentor akan mengonfirmasi jadwal dan menghubungi kamu lewat WhatsApp.
          </p>
          <div className="mt-4 rounded-lg border border-ld-frost bg-ld-cloud px-4 py-3 text-left">
            <p className="m-0 text-[11px] text-ld-steel">Jadwal sesi</p>
            <p className="m-0 mt-0.5 text-sm font-medium text-ld-onyx">{dateLabel}</p>
            <p className="m-0 text-[13px] text-ld-slate">{timeLabel}</p>
          </div>
        </div>
        <div className="px-6 pb-6 flex flex-col gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => closeWith(onOpenDashboard)}
            className="inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium font-ld-sans border-none cursor-pointer transition-colors"
          >
            Lihat booking di dashboard <ArrowRight size={16} />
          </button>
          <button
            type="button"
            onClick={close}
            className="inline-flex items-center justify-center min-h-11 max-sm:min-h-12 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium font-ld-sans cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BookingSuccessModal;
