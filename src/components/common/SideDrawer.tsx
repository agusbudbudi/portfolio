import React, { useEffect, useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

// Right-side drawer: fading backdrop + spring slide-in panel (the QA Simulator
// "Pilih project" drawer). Esc and the backdrop close it, page scroll is
// locked, Tab stays inside and focus returns on close. Full width on phones.
//
//   <SideDrawer open={open} onClose={close} title="Pilih project" footer={…}>…</SideDrawer>

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Small uppercase line above the title. */
  eyebrow?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Max width of the panel. */
  widthClassName?: string;
  /** Position + stacking of the backdrop (e.g. start under a 56px header). */
  overlayClassName?: string;
  panelClassName?: string;
  bodyClassName?: string;
}

const Panel: React.FC<Omit<SideDrawerProps, 'open' | 'overlayClassName'>> = ({
  onClose, title, eyebrow, children, footer, widthClassName = 'max-w-[500px]', panelClassName = 'bg-ld-canvas', bodyClassName = 'px-5 py-4 space-y-3',
}) => {
  const ref = useFocusTrap<HTMLElement>();
  const titleId = useId();
  return (
    <motion.aside
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={`absolute top-0 right-0 h-full w-full ${widthClassName} ${panelClassName} shadow-[-1px_0_2px_rgba(39,40,53,0.03),-6px_0_20px_rgba(39,40,53,0.035),-24px_0_64px_rgba(39,40,53,0.05)] flex flex-col`}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 320 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className={`flex items-center justify-between gap-3 px-5 border-b border-ld-frost shrink-0 ${eyebrow ? 'py-3 min-h-14' : 'h-14'}`}>
        <div className="min-w-0">
          {eyebrow && <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">{eyebrow}</p>}
          <h2 id={titleId} className="m-0 text-base font-semibold text-ld-onyx">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg bg-transparent hover:bg-ld-cloud text-ld-slate hover:text-ld-onyx border-none cursor-pointer transition-colors"
        >
          <X size={18} />
        </button>
      </div>
      <div className={`flex-1 min-h-0 overflow-y-auto ${bodyClassName}`}>{children}</div>
      {footer && <div className="px-5 py-3.5 border-t border-ld-frost shrink-0">{footer}</div>}
    </motion.aside>
  );
};

const SideDrawer: React.FC<SideDrawerProps> = ({ open, onClose, overlayClassName = 'fixed inset-0 z-[1050]', ...panel }) => {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`print:hidden ${overlayClassName} bg-ld-onyx/40 font-ld-sans`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <Panel onClose={onClose} {...panel} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SideDrawer;
