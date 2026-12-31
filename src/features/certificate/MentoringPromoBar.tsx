import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { MentoringIcon } from '../../components/illustration/ProductIcons';
import { LOWEST_MENTORING_PRICE } from '../../lib/pageSeo';
import { track } from '../../lib/analytics';
import { bookingPrefillUrl } from '../mentoring/lib/bookingPrefill';
import type { CertificateKind } from '../../types/certificate';
import type { PortfolioReviewSource } from '../../types/portfolioReview';
import ReviewChoiceModal from './ReviewChoiceModal';
import { useOfferViewed } from '../../hooks/useOfferViewed';

// Mentoring promo on the results page: a bar that slides up from the bottom a
// moment after the page opens (the certificate gets the first look), offering
// a mentor review of the work the learner just finished. The CTA opens
// ReviewChoiceModal: a 1-on-1 session (booking wizard with the review topic
// picked and the description started, bookingPrefillUrl) or an async
// Portfolio Review of the simulator project. Without a project (no portfolio)
// it goes straight to the booking wizard. Dismissing hides it for a week on
// this browser.

const DISMISS_KEY = 'completion-mentoring-promo:dismissed-at';
const DISMISS_FOR_MS = 7 * 24 * 60 * 60 * 1000;
const SHOW_AFTER_MS = 1500;

const CTA = 'w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline whitespace-nowrap transition-colors border-none cursor-pointer font-[inherit]';

function dismissedRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_FOR_MS;
  } catch {
    return false;
  }
}

interface Props {
  kind: CertificateKind;
  /** e.g. "SplitBill" or "Junior QA Ready". */
  programName: string;
  /** Simulator project for the async review option; none = 1-on-1 only. */
  projectId?: string;
  reviewSource: PortfolioReviewSource;
}

const MentoringPromoBar: React.FC<Props> = ({ kind, programName, projectId, reviewSource }) => {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const bookingUrl = bookingPrefillUrl(kind, programName);
  // The bar's main action is the review choice when there is a project, else the 1-on-1 booking.
  const offerRef = useOfferViewed<HTMLDivElement>(projectId ? 'portfolio_review' : 'mentoring', 'completion', { kind });

  useEffect(() => {
    if (dismissedRecently()) return;
    const timer = window.setTimeout(() => {
      setVisible(true);
      track('mentoring_promo_viewed', { placement: 'completion', kind });
    }, SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [kind]);

  const dismiss = () => {
    setVisible(false);
    track('mentoring_promo_dismissed', { placement: 'completion', kind });
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* storage blocked: hides for this visit only */ }
  };

  const title = kind === 'simulator'
    ? `Review hasil simulasi ${programName} bareng mentor`
    : `Review hasil course ${programName} bareng mentor`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Promo mentoring"
          initial={reduce ? { opacity: 0 } : { y: '110%' }}
          animate={reduce ? { opacity: 1 } : { y: 0 }}
          exit={reduce ? { opacity: 0 } : { y: '110%' }}
          transition={reduce ? { duration: 0.15 } : { type: 'spring', damping: 28, stiffness: 260 }}
          className="fixed inset-x-0 bottom-0 z-40 px-3 sm:px-6 pb-[max(12px,env(safe-area-inset-bottom))] pointer-events-none font-ld-sans"
        >
          <div ref={offerRef} className="pointer-events-auto max-w-[1080px] mx-auto rounded-xl bg-white border border-ld-frost text-ld-onyx shadow-[0_-4px_24px_rgba(39,40,53,0.10),0_12px_32px_-8px_rgba(39,40,53,0.18)] p-3.5 sm:p-4 flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4">
            <MentoringIcon size={44} className="shrink-0 hidden sm:block" />
            <div className="flex-1 min-w-0 basis-[calc(100%-48px)] sm:basis-auto">
              <p className="m-0 text-sm sm:text-[15px] font-semibold leading-snug text-ld-onyx sm:truncate">{title}</p>
              <p className="m-0 mt-0.5 text-xs sm:text-[13px] text-ld-slate leading-relaxed sm:truncate">
                <span className="sm:hidden">{projectId ? 'Sesi 1-on-1 atau review async dari mentor praktisi.' : `Masukan 1-on-1 dari mentor praktisi. Mulai ${LOWEST_MENTORING_PRICE}.`}</span>
                <span className="hidden sm:inline">
                  {projectId
                    ? 'Mentor praktisi membedah test case dan bug report kamu, lewat sesi 1-on-1 atau catatan tertulis (async).'
                    : `Mentor praktisi membedah test case dan bug report kamu secara 1-on-1. Mulai ${LOWEST_MENTORING_PRICE}.`}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Tutup promo mentoring"
              className="sm:order-last -mr-1 sm:mr-0 self-start sm:self-center w-9 h-9 flex items-center justify-center rounded-lg bg-transparent hover:bg-ld-cloud text-ld-steel hover:text-ld-onyx border-none cursor-pointer transition-colors shrink-0"
            >
              <X size={17} />
            </button>
            {projectId ? (
              <button
                type="button"
                onClick={() => { setChoosing(true); track('mentoring_promo_clicked', { placement: 'completion', kind, option: 'choose' }); }}
                aria-haspopup="dialog"
                className={CTA}
              >
                Booking review <ArrowRight size={15} />
              </button>
            ) : (
              <Link
                to={bookingUrl}
                onClick={() => track('mentoring_promo_clicked', { placement: 'completion', kind })}
                className={CTA}
              >
                Booking review <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </motion.aside>
      )}
      {choosing && projectId && (
        <ReviewChoiceModal key="review-choice" bookingUrl={bookingUrl} projectId={projectId} reviewSource={reviewSource} onClose={() => setChoosing(false)} />
      )}
    </AnimatePresence>
  );
};

export default MentoringPromoBar;
