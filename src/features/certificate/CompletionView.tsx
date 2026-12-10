import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { QaPortfolioIcon } from '../../components/illustration/ProductIcons';
import TrophyIllustration from '../qa-simulator/components/TrophyIllustration';
import Seo from '../../components/common/Seo';
import CertificateDialog, { type CertificateProgram } from './CertificateDialog';
import CertificateIllustration from './CertificateIllustration';

// The one "hasil" (results) page every finished program lands on, so learners
// meet the same steps whether they finished a QA Course or a QA Simulator
// project: celebration, Certificate of Completion, then the portfolio(s).
// Used by /courses/:slug/selesai and /qa-simulator/:projectId/selesai.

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
  portfolios: CompletionPortfolio[];
  /** Secondary links under the page (next course, mentoring, …). */
  links: { to: string; label: string }[];
  /** Rendered last, e.g. the course's feedback checkpoint popup. */
  children?: React.ReactNode;
}

const CompletionView: React.FC<CompletionViewProps> = ({ seo, eyebrow, title, description, certificate, portfolios, links, children }) => {
  const [certificateOpen, setCertificateOpen] = useState(false);

  return (
    <div className="font-ld-sans max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
      <Seo path={seo.path} title={seo.title} description={seo.description} noindex />
      <div className="text-center">
        {/* Same animated trophy as QA Simulator's "all phases done" bar:
            springs in, confetti bursts, then a shine + twinkle loop. */}
        <TrophyIllustration className="mx-auto w-40 h-auto" />
        <p className="m-0 mt-4 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">{eyebrow}</p>
        <h1 className="m-0 mt-1.5 font-ld-display text-3xl font-semibold text-ld-onyx tracking-[-0.02em]">{title}</h1>
        <p className="m-0 mt-3 text-sm sm:text-base text-ld-slate leading-relaxed">{description}</p>
      </div>

      <section aria-labelledby="completion-certificate" className="mt-10 rounded-xl bg-ld-midnight text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <CertificateIllustration className="w-24 h-20 shrink-0 -my-1" />
        <div className="flex-1 min-w-0">
          <h2 id="completion-certificate" className="m-0 text-base font-semibold">Certificate of Completion</h2>
          <p className="m-0 mt-1 text-sm text-ld-fog leading-relaxed">
            Unduh sertifikat {certificate.label} sebagai PDF atau gambar, lalu pasang di profil LinkedIn kamu.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCertificateOpen(true)}
          className="inline-flex items-center justify-center min-h-11 px-5 rounded-lg bg-white hover:bg-ld-cloud text-ld-onyx text-sm font-medium border-none cursor-pointer transition-colors shrink-0"
        >
          Ambil sertifikat
        </button>
      </section>

      {portfolios.length > 0 && (
        <section aria-labelledby="completion-portfolio" className="mt-10">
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
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="text-sm text-ld-violet no-underline hover:underline">{l.label}</Link>
          ))}
        </div>
      )}

      {children}
      {certificateOpen && (
        <CertificateDialog programs={[certificate]} source="completion" onClose={() => setCertificateOpen(false)} />
      )}
    </div>
  );
};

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
