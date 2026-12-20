import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { MentoringIcon, ReviewMentorIcon } from '../../components/illustration/ProductIcons';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../hooks/useMediaQuery';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { LOWEST_MENTORING_PRICE } from '../../lib/pageSeo';
import { formatRupiah } from '../../lib/portfolioReview';
import { track } from '../../lib/analytics';
import { fetchReviewOffer, type ReviewOfferResponse } from '../portfolio-review/lib/portfolioReviewApi';
import type { PortfolioReviewSource } from '../../types/portfolioReview';

// "Booking review" on the results page opens this: two ways to get a mentor's
// eyes on the finished work. 1-on-1 = a live mentoring session (booking wizard,
// review topic prefilled); async = Portfolio Review of one simulator project
// (written notes, no schedule). The async card reads the learner's offer for
// that project, so it shows the real price, an already active review, or that
// reviews aren't open yet. Bottom sheet on phones.

interface Props {
  bookingUrl: string;
  projectId: string;
  reviewSource: PortfolioReviewSource;
  onClose: () => void;
}

type OfferState = { status: 'loading' } | { status: 'ready'; offer: ReviewOfferResponse } | { status: 'error' };

// Open/close motion: backdrop fades; the panel springs up a little and scales
// in (dialog) or slides up from the bottom edge (sheet). Exit is a quick
// ease-out so closing never feels sluggish. The parent renders this inside
// <AnimatePresence>, which keeps it mounted until the exit finishes.
const BACKDROP = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }, exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } } } as const;
const SPRING = { type: 'spring', damping: 30, stiffness: 340, mass: 0.8 } as const;
const EXIT = { duration: 0.16, ease: [0.4, 0, 1, 1] } as const;

const OPTION = 'group flex items-start gap-3.5 rounded-xl border border-ld-frost bg-white p-4 no-underline text-left transition-colors hover:border-ld-violet focus-visible:outline-2 focus-visible:outline-ld-violet';

const ReviewChoiceModal: React.FC<Props> = ({ bookingUrl, projectId, reviewSource, onClose }) => {
  const ref = useFocusTrap<HTMLDivElement>();
  const sheet = useIsMobileSheet();
  const reduce = useReducedMotion();
  const token = useAdminAuthStore((s) => s.token);
  const [offerState, setOfferState] = useState<OfferState>(() => (token ? { status: 'loading' } : { status: 'error' }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchReviewOffer(projectId, token)
      .then((offer) => { if (!cancelled) setOfferState({ status: 'ready', offer }); })
      .catch(() => { if (!cancelled) setOfferState({ status: 'error' }); });
    return () => { cancelled = true; };
  }, [projectId, token]);

  const offer = offerState.status === 'ready' ? offerState.offer : null;
  const activeReviewId = offer?.activeReviewId ?? null;
  const asyncOpen = offer ? offer.open && offer.eligible && offer.price !== null : false;
  // Unknown (still loading / failed): keep the link usable, the request page has its own checks.
  const asyncAvailable = offerState.status !== 'ready' || asyncOpen || !!activeReviewId;
  const asyncUrl = activeReviewId
    ? `/dashboard/reviews/${activeReviewId}`
    : `/dashboard/reviews/new?project=${projectId}&source=${encodeURIComponent(reviewSource)}`;

  const asyncMeta = activeReviewId
    ? 'Kamu sudah punya review aktif untuk project ini.'
    : offer?.price != null && asyncOpen
      ? `${formatRupiah(offer.price)} · termasuk 1x revisi`
      : offerState.status === 'loading'
        ? 'Memuat harga…'
        : offerState.status === 'error'
          ? 'Termasuk 1x revisi'
          : 'Belum dibuka untuk project ini.';

  const asyncBody = (
    <>
      <ReviewMentorIcon size={44} className="shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-ld-onyx">Review async</span>
        <span className="block mt-0.5 text-[13px] text-ld-slate leading-relaxed">
          Mentor menulis catatan per assignment, skor rubric, dan daftar perbaikan dalam 3 hari kerja. Tanpa jadwal sesi.
        </span>
        <span className="block mt-2 text-xs font-semibold text-ld-graphite">{asyncMeta}</span>
      </span>
      {asyncAvailable && <ArrowRight size={16} className="mt-1 shrink-0 text-ld-fog group-hover:text-ld-violet" aria-hidden="true" />}
    </>
  );

  return (
    <motion.div
      className={`fixed inset-0 z-[1000] flex font-ld-sans ${sheet ? 'items-end' : 'items-center justify-center p-4'}`}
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
        aria-labelledby="review-choice-title"
        className={`relative w-full bg-white shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] ${sheet ? 'rounded-t-2xl max-h-[85vh] overflow-y-auto pb-[env(safe-area-inset-bottom)]' : 'max-w-lg rounded-2xl'}`}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-1">
          <div className="min-w-0">
            <h2 id="review-choice-title" className="m-0 text-base font-semibold text-ld-onyx">Pilih cara review</h2>
            <p className="m-0 mt-1 text-[13px] text-ld-slate">Ngobrol langsung dengan mentor, atau terima catatan tertulis tanpa jadwal.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-mr-2 -mt-1 w-9 h-9 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-steel cursor-pointer hover:bg-ld-cloud shrink-0">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 pt-4 flex flex-col gap-3">
          <Link
            to={bookingUrl}
            onClick={() => track('mentoring_promo_clicked', { placement: 'completion', option: 'one_on_one' })}
            className={OPTION}
          >
            <MentoringIcon size={44} className="shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-ld-onyx">Sesi 1-on-1</span>
              <span className="block mt-0.5 text-[13px] text-ld-slate leading-relaxed">
                Video call 60 menit. Mentor praktisi membedah test case dan bug report kamu, kamu bisa tanya langsung.
              </span>
              <span className="block mt-2 text-xs font-semibold text-ld-graphite">Mulai {LOWEST_MENTORING_PRICE} · pilih jadwal</span>
            </span>
            <ArrowRight size={16} className="mt-1 shrink-0 text-ld-fog group-hover:text-ld-violet" aria-hidden="true" />
          </Link>

          {asyncAvailable ? (
            <Link
              to={asyncUrl}
              onClick={() => {
                track('mentoring_promo_clicked', { placement: 'completion', option: 'async' });
                if (!activeReviewId) track('portfolio_review_cta_clicked', { placement: reviewSource === 'simulator' ? 'completion' : 'course_graduation', project_id: projectId });
              }}
              className={OPTION}
            >
              {asyncBody}
            </Link>
          ) : (
            <div className={`${OPTION.replace('hover:border-ld-violet', '')} opacity-60`} aria-disabled="true">{asyncBody}</div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ReviewChoiceModal;
