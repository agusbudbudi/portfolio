import React, { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Info, Loader2, X } from 'lucide-react';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../../hooks/useMediaQuery';
import { ACCOUNT_NAME_MAX, normalizeAccountName, validateAccountName } from '../../../lib/accountName';

// Profile → "Ubah nama". Dialog on desktop, bottom sheet below 640px. The
// parent renders it inside <AnimatePresence> and owns the save calls.

interface Props {
  currentName: string;
  /** Latest Google name; null when not known yet (no login since Profile shipped). */
  googleName: string | null;
  nameEdited: boolean;
  onSave: (name: string) => Promise<string | null>;
  onReset: () => Promise<string | null>;
  onClose: () => void;
}

const BACKDROP = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }, exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } } } as const;
const SPRING = { type: 'spring', damping: 30, stiffness: 340, mass: 0.8 } as const;

const BTN = 'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg text-sm font-medium font-ld-sans cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70';

const EditNameModal: React.FC<Props> = ({ currentName, googleName, nameEdited, onSave, onReset, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const sheet = useIsMobileSheet();
  const reduce = useReducedMotion();
  const inputId = useId();
  const hintId = useId();
  const [value, setValue] = useState(currentName);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'reset' | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose, busy]);

  const length = [...normalizeAccountName(value)].length;
  const unchanged = normalizeAccountName(value) === currentName;
  // Switching back only means something once the name was edited.
  const canReset = nameEdited;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validateAccountName(value);
    if (!checked.ok) { setError(checked.error); return; }
    if (checked.name === currentName) { onClose(); return; }
    setBusy('save');
    const failure = await onSave(checked.name);
    setBusy(null);
    if (failure) setError(failure);
  };

  const reset = async () => {
    setBusy('reset');
    const failure = await onReset();
    setBusy(null);
    if (failure) setError(failure);
  };

  return (
    <motion.div className={`fixed inset-0 z-[1000] flex font-ld-sans ${sheet ? 'items-end' : 'items-center justify-center p-4'}`} exit={{ pointerEvents: 'none' }}>
      <motion.div {...BACKDROP} className="absolute inset-0 bg-ld-midnight/40" onClick={() => { if (!busy) onClose(); }} aria-hidden="true" />
      <motion.div
        ref={ref}
        initial={reduce ? { opacity: 0 } : sheet ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.96 }}
        animate={reduce ? { opacity: 1, transition: { duration: 0.15 } } : sheet ? { y: 0, transition: SPRING } : { opacity: 1, y: 0, scale: 1, transition: SPRING }}
        exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : sheet ? { y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } } : { opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.16 } }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-name-title"
        className={`relative w-full bg-white shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] ${sheet ? 'rounded-t-2xl max-h-[90vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]' : 'max-w-[460px] rounded-2xl overflow-hidden'}`}
      >
        <form onSubmit={submit} noValidate>
          <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5">
            <div className="min-w-0">
              <h2 id="edit-name-title" className="m-0 text-lg font-semibold text-ld-onyx">Ubah nama</h2>
              <p className="m-0 mt-1 text-[13px] leading-relaxed text-ld-slate">Nama ini tampil di dashboard, email, dan sertifikat berikutnya.</p>
            </div>
            <button type="button" onClick={onClose} disabled={!!busy} aria-label="Tutup" className="-mr-2 -mt-1 w-10 h-10 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-ld-cloud shrink-0">
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="px-5 sm:px-6 py-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={inputId} className="text-[13px] font-semibold text-ld-onyx">Nama lengkap</label>
              <input
                id={inputId}
                type="text"
                value={value}
                autoFocus
                autoComplete="name"
                maxLength={ACCOUNT_NAME_MAX + 20}
                onChange={(e) => { setValue(e.target.value); setError(null); }}
                aria-invalid={!!error}
                aria-describedby={hintId}
                className={`h-11 px-3 rounded-lg border bg-white text-[15px] text-ld-onyx font-ld-sans outline-none transition-shadow focus:shadow-[0_0_0_3px_rgba(59,158,255,0.18)] ${error ? 'border-red-400 focus:border-red-500' : 'border-ld-ash focus:border-ld-violet'}`}
              />
              <p id={hintId} className={`m-0 flex justify-between gap-3 text-xs ${error ? 'text-red-600' : 'text-ld-fog'}`}>
                <span role={error ? 'alert' : undefined}>{error ?? '2 sampai 60 karakter'}</span>
                <span className={`tabular-nums ${length > ACCOUNT_NAME_MAX ? 'text-red-600' : ''}`}>{length}/{ACCOUNT_NAME_MAX}</span>
              </p>
            </div>

            <div className="flex gap-2.5 p-3 rounded-xl bg-ld-cloud border border-ld-frost">
              <Info size={16} className="shrink-0 mt-0.5 text-ld-slate" aria-hidden="true" />
              <p className="m-0 text-xs leading-relaxed text-ld-graphite">
                Sertifikat yang sudah terbit tidak ikut berubah. Ganti namanya dari halaman sertifikat (maksimal 3 kali per sertifikat).
              </p>
            </div>

            {canReset && (
              <div className="flex items-center justify-between gap-3 flex-wrap pt-3 border-t border-ld-frost/70">
                <p className="m-0 text-xs text-ld-slate">
                  {googleName ? <>Nama di Google: <strong className="font-semibold text-ld-onyx">{googleName}</strong></> : 'Ikuti lagi nama dari akun Google.'}
                </p>
                <button
                  type="button"
                  onClick={reset}
                  disabled={!!busy}
                  className="min-h-9 px-1 border-none bg-transparent text-[13px] font-medium text-ld-violet hover:text-[#1f87e6] cursor-pointer disabled:cursor-wait disabled:opacity-70 inline-flex items-center gap-1.5"
                >
                  {busy === 'reset' && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                  Pakai nama dari Google
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 px-5 sm:px-6 py-4 bg-ld-cloud/60 border-t border-ld-frost">
            <button type="button" onClick={onClose} disabled={!!busy} className={`${BTN} border border-ld-ash bg-white text-ld-graphite hover:bg-ld-cloud`}>Batal</button>
            <button type="submit" disabled={!!busy || unchanged} aria-busy={busy === 'save'} className={`${BTN} border-none bg-ld-violet hover:bg-[#1f87e6] text-white font-semibold disabled:cursor-not-allowed`}>
              {busy === 'save' ? <><Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> Menyimpan…</> : 'Simpan'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default EditNameModal;
