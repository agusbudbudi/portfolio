import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../../../hooks/useMediaQuery';
import SolidCheckIcon from '../../../../components/common/SolidCheckIcon';
import CtaLink from '../../../home/revamp/components/CtaLink';
import { formatRupiah } from '../../../../lib/portfolioReview';
import type { SimFeature } from './simFeatures';
import { trackSimFeatureCtaClicked } from './landingAnalytics';

// Detail of one "Setelah simulasi" tile: what it is, what's included, one CTA.
// Same motion and sheet behaviour as SimTaskModal / ReviewChoiceModal; the
// parent renders it inside <AnimatePresence>.

const BACKDROP = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }, exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } } } as const;
const SPRING = { type: 'spring', damping: 30, stiffness: 340, mass: 0.8 } as const;
const EXIT = { duration: 0.16, ease: [0.4, 0, 1, 1] } as const;

interface Props {
  feature: SimFeature;
  /** cheapest Portfolio Review price, shown on the review feature */
  reviewPrice: number | null;
  onClose: () => void;
}

const SimFeatureModal: React.FC<Props> = ({ feature, reviewPrice, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const sheet = useIsMobileSheet();
  const reduce = useReducedMotion();
  const { id, title, body, Icon, hue, points, cta } = feature;
  const price = id === 'review' && reviewPrice != null ? `Mulai ${formatRupiah(reviewPrice)} per project` : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <motion.div
      className={`fixed inset-0 z-[1100] flex font-ld-sans ${sheet ? 'items-end' : 'items-center justify-center p-4'}`}
      exit={{ pointerEvents: 'none' }}
    >
      <motion.div {...BACKDROP} className="absolute inset-0 bg-ld-midnight/40" onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={ref}
        initial={reduce ? { opacity: 0 } : sheet ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.96 }}
        animate={reduce ? { opacity: 1, transition: { duration: 0.15 } } : sheet ? { y: 0, transition: SPRING } : { opacity: 1, y: 0, scale: 1, transition: SPRING }}
        exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : sheet ? { y: '100%', transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } } : { opacity: 0, y: 8, scale: 0.97, transition: EXIT }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-feature-title"
        className={`relative w-full bg-white shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] ${sheet ? 'rounded-t-2xl max-h-[85vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]' : 'max-w-md rounded-2xl max-h-[90vh] overflow-y-auto'}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-ld-cloud"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="px-6 pt-6 pb-6 flex flex-col gap-5">
          <div className="flex items-center gap-4 pr-8">
            <Icon size={56} hue={hue} className="shrink-0" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">Setelah simulasi</p>
              <h2 id="sim-feature-title" className="m-0 mt-1 text-xl font-semibold leading-snug tracking-[-0.01em] text-ld-onyx">{title}</h2>
            </div>
          </div>
          <p className="m-0 -mt-1 text-sm leading-relaxed text-ld-slate">{body}</p>

          <ul className="m-0 p-4 list-none flex flex-col gap-2.5 rounded-2xl border border-ld-frost bg-[linear-gradient(180deg,#f7faff,#ffffff)]">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-sm leading-snug text-ld-graphite">
                <SolidCheckIcon className="mt-px shrink-0" />
                <span>{p}</span>
              </li>
            ))}
          </ul>

          {price && <p className="m-0 -mt-1 text-sm font-semibold text-ld-graphite">{price}</p>}

          <CtaLink to={cta.to} tone="blue" className="w-full" onClick={() => trackSimFeatureCtaClicked(id, cta.to)}>{cta.label}</CtaLink>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default SimFeatureModal;
