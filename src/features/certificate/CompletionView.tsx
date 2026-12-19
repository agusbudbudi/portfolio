import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { QaPortfolioIcon } from '../../components/illustration/ProductIcons';
import TrophyIllustration from '../qa-simulator/components/TrophyIllustration';
import Seo from '../../components/common/Seo';
import CertificatePanel, { type CertificateProgram } from './CertificatePanel';
import MentoringPromoBar from './MentoringPromoBar';
import { track } from '../../lib/analytics';
import type { PortfolioReviewSource } from '../../types/portfolioReview';

// The one "hasil" (results) page every finished program lands on, so learners
// meet the same steps whether they finished a QA Course or a QA Simulator
// project: a short celebration, the Certificate of Completion shown inline
// (no modal, no separate claim step), then the portfolio(s). Used by
// /courses/:slug/selesai and /qa-simulator/:projectId/selesai. Layout: Design
// canvas, page "Certificate of Completion", artboards 7 (Opsi A) and 9.

export interface CompletionPortfolio {
  projectId: string;
  product: string;
}

interface CompletionViewProps {
  seo: { path: string; title: string; description: string };
  /** Small line above the heading, e.g. "QA Course · Junior QA Ready". */
  eyebrow: string;
  title: string;
  description: React.ReactNode;
  certificate: CertificateProgram;
  /** Short program name for the mentoring promo, e.g. "SplitBill". */
  programName: string;
  portfolios: CompletionPortfolio[];
  /** Secondary links under the page (next course, mentoring, …). */
  links: { to: string; label: string }[];
  /** Where a "Minta review mentor" click came from (Portfolio Review). */
  reviewSource: PortfolioReviewSource;
  /** Rendered last, e.g. the course's feedback checkpoint popup. */
  children?: React.ReactNode;
}

const CompletionView: React.FC<CompletionViewProps> = ({ seo, eyebrow, title, description, certificate, programName, portfolios, links, reviewSource, children }) => (
  // Bottom padding leaves room for the mentoring promo bar.
  <div className="font-ld-sans max-w-[1080px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 pb-48 sm:pb-36 flex flex-col gap-7">
    <Seo path={seo.path} title={seo.title} description={seo.description} noindex />
    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5 text-center sm:text-left">
      {/* Same animated trophy as QA Simulator's "all phases done" bar:
          springs in, confetti bursts, then a shine + twinkle loop. */}
      <TrophyIllustration className="w-24 sm:w-28 h-auto shrink-0 -my-2" />
      <div className="min-w-0">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{eyebrow}</p>
        <h1 className="m-0 mt-1 font-ld-display text-2xl sm:text-3xl font-semibold text-ld-onyx tracking-[-0.02em]">{title}</h1>
        <p className="m-0 mt-1.5 text-sm sm:text-[15px] text-ld-slate leading-relaxed">{description}</p>
      </div>
    </div>

    <CertificatePanel program={certificate} />

    {portfolios.length > 0 && (
      <section aria-labelledby="completion-portfolio">
        <h2 id="completion-portfolio" className="m-0 mb-1 text-base font-semibold text-ld-onyx">
          {portfolios.length > 1 ? 'Portfolio kamu' : 'Portfolio studi kasus'}
        </h2>
        <p className="m-0 mb-4 text-sm text-ld-slate">Buka portfolio, nyalakan <strong>Publik</strong>, lalu salin link-nya ke CV atau LinkedIn.</p>
        <ul className="m-0 p-0 list-none flex flex-col gap-3">
          {portfolios.map(({ projectId, product }) => (
            <li key={projectId}>
              <Link
                to={`/qa-simulator/${projectId}/portfolio`}
                target="_blank"
                rel="noopener"
                aria-label={`QA Case Study: ${product} (buka di tab baru)`}
                className="group flex items-center gap-4 rounded-xl border border-ld-frost bg-white p-4 no-underline hover:border-ld-violet transition-colors"
              >
                <QaPortfolioIcon size={44} className="shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ld-onyx">QA Case Study: {product}</span>
                  <span className="block text-xs text-ld-slate">Test plan, test case, dan bug report yang kamu tulis</span>
                </span>
                <ArrowUpRight size={16} className="text-ld-fog group-hover:text-ld-violet shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <ul className="m-0 mt-3 p-0 list-none flex flex-col gap-3">
          {portfolios.map(({ projectId, product }) => (
            <li key={projectId} className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-ld-cloud p-4">
              <span className="flex-1 min-w-[220px]">
                <span className="block text-sm font-semibold text-ld-onyx">Minta review mentor untuk {product}</span>
                <span className="block text-xs text-ld-slate">Catatan per assignment dan daftar perbaikan dari mentor, tanpa jadwal sesi. Termasuk 1x revisi.</span>
              </span>
              <Link
                to={`/dashboard/reviews/new?project=${projectId}&source=${encodeURIComponent(reviewSource)}`}
                onClick={() => track('portfolio_review_cta_clicked', { placement: reviewSource === 'simulator' ? 'completion' : 'course_graduation', project_id: projectId })}
                className="inline-flex items-center h-10 px-4 rounded-lg bg-ld-midnight text-white text-sm font-medium no-underline hover:bg-ld-onyx"
              >
                Minta review
              </Link>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-6 text-center text-sm text-ld-slate">
          Punya portfolio di Mentor.QA? Tampilkan hasil simulasi ini lewat section <strong>QA Simulator</strong> di form portfolio.
        </p>
      </section>
    )}

    {links.length > 0 && (
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="text-sm text-ld-violet no-underline hover:underline">{l.label}</Link>
        ))}
      </div>
    )}

    {children}
    <MentoringPromoBar kind={certificate.kind} programName={programName} />
  </div>
);

/** Not finished yet (or a guest): where they stand and the way back. */
export const CompletionPending: React.FC<{ title?: string; message: string; backTo: string; backLabel: string }> = ({ title = 'Sedikit lagi', message, backTo, backLabel }) => (
  <div className="font-ld-sans max-w-xl mx-auto px-4 pt-12 md:pt-16 pb-16 text-center">
    <h1 className="m-0 font-ld-display text-2xl font-semibold text-ld-onyx">{title}</h1>
    <p className="m-0 mt-3 text-sm text-ld-slate">{message}</p>
    <Link to={backTo} className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-ld-violet text-white text-sm font-medium no-underline">
      <ArrowLeft size={15} /> {backLabel}
    </Link>
  </div>
);

export default CompletionView;
