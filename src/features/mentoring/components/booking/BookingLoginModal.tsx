import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import GoogleSignInButton from '../../../../components/common/GoogleSignInButton';
import { MentoringIcon } from '../../../../components/illustration/ProductIcons';
import { useSheetMotion } from '../../../../hooks/useSheetMotion';
import { useFocusTrap } from '../../../../hooks/useFocusTrap';

const BENEFITS = [
  'Booking tersimpan di dashboard, status dan jadwalnya bisa kamu pantau.',
  'Nama dan email terisi otomatis dari akun Google.',
  'Pilihan topik, mentor, dan jadwalmu tidak hilang.',
];

// Asked when a guest submits the booking wizard: booking needs an account.
// Signing in keeps them on the confirmation step (the draft lives in
// localStorage), so they only add their WhatsApp number and submit.
const BookingLoginModal: React.FC<{ onLoggedIn: () => void; onClose: () => void }> = ({ onLoggedIn, onClose }) => {
  const [error, setError] = useState<string | null>(null);
  const { close, overlay, panel } = useSheetMotion(onClose);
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
        aria-labelledby="booking-login-title"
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
          <MentoringIcon size={56} className="mx-auto" />
          <h2 id="booking-login-title" className="m-0 mt-4 text-xl font-semibold text-ld-onyx">Login untuk menyelesaikan booking</h2>
          <p className="m-0 mt-2 text-sm text-ld-slate">Sebentar lagi selesai. Setelah login kamu kembali ke halaman konfirmasi ini.</p>
          <ul className="m-0 mt-5 p-0 list-none space-y-2 text-left">
            {BENEFITS.map((b) => (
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
          {error && <p className="m-0 text-xs text-center text-red-600" role="alert">{error}</p>}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BookingLoginModal;
