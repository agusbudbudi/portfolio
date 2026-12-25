import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { QaPortfolioIcon } from '../../components/illustration/ProductIcons';
import TrophyIllustration from '../qa-simulator/components/TrophyIllustration';
import LockIllustration from '../qa-simulator/components/LockIllustration';
import Seo from '../../components/common/Seo';
import CertificatePanel, { type CertificateProgram } from './CertificatePanel';
import MentoringPromoBar from './MentoringPromoBar';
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
  /** Where an async review request from the promo's choice modal came from (Portfolio Review). */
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
    <MentoringPromoBar kind={certificate.kind} programName={programName} projectId={portfolios[0]?.projectId} reviewSource={reviewSource} />
  </div>
);

/**
 * Loading state of a results page, in CompletionView's layout (celebration
 * row, certificate panel: preview left, actions right, then the portfolio
 * card), so the page doesn't jump from a centred spinner once it's in.
 */
export const CompletionSkeleton: React.FC = () => {
  const bar = 'block rounded-full bg-ld-frost';
  return (
    <div role="status" aria-label="Memuat hasil…" className="font-ld-sans max-w-[1080px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 pb-16">
      <div aria-hidden="true" className="flex flex-col gap-7 animate-pulse motion-reduce:animate-none">
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
          <span className="block w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-full bg-ld-lilac" />
          <span className="flex flex-col items-center sm:items-start w-full">
            <span className={`${bar} h-2.5 w-40 bg-ld-lilac`} />
            <span className={`${bar} h-8 w-72 max-w-full mt-3`} />
            <span className={`${bar} h-3.5 w-96 max-w-full mt-3 bg-ld-cloud`} />
          </span>
        </div>

        <div className="rounded-2xl border border-ld-frost bg-white p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-6 lg:gap-7">
          <span className="flex flex-col gap-3">
            <span className="block rounded-xl bg-ld-cloud p-3 sm:p-3.5">
              <span className="block w-full aspect-[1123/794] rounded bg-white/70" />
            </span>
            <span className={`${bar} h-3 w-2/3 bg-ld-cloud`} />
          </span>
          <span className="flex flex-col gap-3">
            <span className={`${bar} h-5 w-3/5`} />
            <span className={`${bar} h-3 w-full bg-ld-cloud`} />
            <span className={`${bar} h-3 w-4/5 bg-ld-cloud`} />
            <span className="mt-2 block h-11 rounded-lg bg-ld-lilac" />
            <span className="grid grid-cols-2 gap-3">
              <span className="block h-11 rounded-lg bg-ld-cloud" />
              <span className="block h-11 rounded-lg bg-ld-cloud" />
            </span>
            <span className="block h-11 rounded-lg bg-ld-cloud" />
          </span>
        </div>

        <span className="flex flex-col gap-2">
          <span className={`${bar} h-4 w-44`} />
          <span className={`${bar} h-3 w-80 max-w-full bg-ld-cloud`} />
          <span className="mt-2 flex items-center gap-4 rounded-xl border border-ld-frost bg-white p-4">
            <span className="block w-11 h-11 shrink-0 rounded-lg bg-ld-cloud" />
            <span className="flex-1 flex flex-col gap-2">
              <span className={`${bar} h-3.5 w-1/3`} />
              <span className={`${bar} h-3 w-1/2 bg-ld-cloud`} />
            </span>
          </span>
        </span>
      </div>
    </div>
  );
};

/** Loading state shaped like CompletionPending (lock art, heading, progress card, buttons). */
export const CompletionPendingSkeleton: React.FC = () => {
  const bar = 'block rounded-full bg-ld-frost';
  return (
    <div role="status" aria-label="Memuat progress…" className="font-ld-sans max-w-xl mx-auto px-4 pt-10 md:pt-16 pb-16">
      <div aria-hidden="true" className="flex flex-col items-center animate-pulse motion-reduce:animate-none">
        <span className="block w-28 h-[90px] rounded-full bg-ld-lilac" />
        <span className={`${bar} h-2.5 w-44 mt-5 bg-ld-lilac`} />
        <span className={`${bar} h-8 w-72 max-w-full mt-3`} />
        <span className={`${bar} h-3.5 w-80 max-w-full mt-4 bg-ld-cloud`} />
        <span className={`${bar} h-3.5 w-48 mt-2 bg-ld-cloud`} />
        <span className="mt-7 w-full rounded-2xl border border-ld-frost bg-white p-4 sm:p-5">
          <span className="flex justify-between">
            <span className={`${bar} h-3.5 w-28`} />
            <span className={`${bar} h-3.5 w-36 bg-ld-cloud`} />
          </span>
          <span className={`${bar} h-2 w-full mt-3 bg-ld-cloud`} />
          <span className="mt-4 flex items-center gap-4 rounded-xl bg-ld-cloud/60 p-3">
            <span className="block w-24 aspect-video shrink-0 rounded-lg bg-ld-frost" />
            <span className="flex-1 flex flex-col gap-2">
              <span className={`${bar} h-2.5 w-20 bg-ld-lilac`} />
              <span className={`${bar} h-3.5 w-4/5`} />
              <span className={`${bar} h-2.5 w-1/2`} />
            </span>
          </span>
        </span>
        <span className="mt-6 flex gap-2.5">
          <span className="block h-11 w-40 rounded-lg bg-ld-cloud" />
          <span className="block h-11 w-36 rounded-lg bg-ld-lilac" />
        </span>
      </div>
    </div>
  );
};

export interface CompletionPendingNext {
  href: string;
  /** The program's own card for where to pick up (e.g. a QA Course lesson card). */
  card: React.ReactNode;
}

interface CompletionPendingProps {
  /** Small line above the heading, e.g. "QA Course · Fintech QA Ready". */
  eyebrow?: string;
  title?: string;
  message: string;
  /** Where they stand, shown as a bar: "3 dari 16 lesson selesai". */
  progress?: { done: number; total: number; unit: string };
  /** Where to pick up: shown as a card and as the main button. */
  next?: CompletionPendingNext;
  /** Main button label when `next` is set, e.g. "Lanjutkan belajar". */
  nextCta?: string;
  backTo: string;
  backLabel: string;
}

/** Not finished yet (or a guest): where they stand, where to pick up, and the way back. */
export const CompletionPending: React.FC<CompletionPendingProps> = ({ eyebrow, title = 'Sedikit lagi', message, progress, next, nextCta = 'Lanjutkan', backTo, backLabel }) => {
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <div className="font-ld-sans max-w-xl mx-auto px-4 pt-10 md:pt-16 pb-16">
      <div className="text-center">
        <LockIllustration className="mx-auto w-28 h-auto" />
        {eyebrow && <p className="m-0 mt-4 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{eyebrow}</p>}
        <h1 className={`m-0 ${eyebrow ? 'mt-1.5' : 'mt-4'} font-ld-display text-2xl sm:text-3xl font-semibold text-ld-onyx tracking-[-0.02em] text-balance`}>{title}</h1>
        <p className="m-0 mx-auto mt-2.5 max-w-md text-sm sm:text-[15px] leading-relaxed text-ld-slate text-pretty">{message}</p>
      </div>

      {(progress || next) && (
        <div className="mt-7 rounded-2xl border border-ld-frost bg-white p-3.5 sm:p-5">
          {progress && (
            <div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-ld-graphite">Progress kamu</span>
                <span className="tabular-nums text-ld-slate">
                  <strong className="font-semibold text-ld-onyx">{progress.done}</strong> dari {progress.total} {progress.unit}
                </span>
              </div>
              <div
                className="mt-2 h-2 rounded-full bg-ld-frost overflow-hidden"
                role="progressbar"
                aria-label="Progress kamu"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-full rounded-full bg-ld-violet" style={{ width: `${Math.max(percent, progress.done > 0 ? 4 : 0)}%` }} />
              </div>
            </div>
          )}
          {next && <div className={progress ? 'mt-4' : ''}>{next.card}</div>}
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
        {next ? (
          <>
            <Link to={backTo} className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-violet hover:text-ld-violet transition-colors">
              <ArrowLeft size={15} /> {backLabel}
            </Link>
            <Link to={next.href} className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors">
              {nextCta} <ArrowRight size={15} />
            </Link>
          </>
        ) : (
          <Link to={backTo} className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors">
            <ArrowLeft size={15} /> {backLabel}
          </Link>
        )}
      </div>
    </div>
  );
};

export default CompletionView;
