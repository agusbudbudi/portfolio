import React, { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Maximize2 } from 'lucide-react';
import { track } from '../../lib/analytics';
import type { PublicCertificate } from '../../types/certificate';
import { certificateFileUrl, certificatePath, credentialId } from '../../lib/certificate';
import CertificateLightbox from './CertificateLightbox';

// A certificate beside a QA case study, in the portfolio's sticky right
// column (following the QA Course | QA Simulator tab). On the public copy
// (/qa-simulator/:id/portfolio/:shareId) it shows a recruiter the work is
// backed by a verifiable certificate; on the owner's copy it adds a link to
// manage it on the results page. ClaimCertificateCard fills the column for an
// owner who hasn't opened their certificate yet.

/** The fields the card shows: an owner's Certificate or a PublicCertificate. */
type CardCertificate = Pick<PublicCertificate, 'code' | 'kind' | 'recipientName' | 'snapshot' | 'issuedAt' | 'updatedAt'>;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

const PortfolioCertificateCard: React.FC<{ certificate: CardCertificate; manageHref?: string }> = ({ certificate, manageHref }) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const id = credentialId(certificate.kind, certificate.code);
  const src = certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt);
  const alt = `Sertifikat ${certificate.snapshot.title} atas nama ${certificate.recipientName}`;
  const program = `${certificate.kind === 'simulator' ? 'QA Simulator' : 'QA Course'} ${certificate.snapshot.title}`;

  return (
    <>
    {/* Phones: a compact strip, so the case study stays the first thing in view. */}
    <div className="lg:hidden rounded-lg border border-ld-frost bg-white p-3 flex items-center gap-3 font-ld-sans">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Lihat sertifikat ukuran penuh"
        className="shrink-0 w-24 p-0 border-none bg-transparent rounded cursor-zoom-in"
      >
        <img src={src} alt={alt} width={1123} height={794} className="block w-full h-auto rounded shadow-[0_0_0_1px_rgba(39,40,53,0.08)]" />
      </button>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <p className="m-0 text-[13px] font-semibold text-ld-onyx truncate">{program}</p>
        <a
          href={certificatePath(certificate.code)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('certificate_cta_clicked', { code: certificate.code, target: 'verify_from_portfolio' })}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-ld-violet no-underline"
        >
          Lihat verifikasi <ExternalLink size={13} aria-hidden="true" />
        </a>
        {manageHref && (
          <Link to={manageHref} className="inline-flex items-center gap-1 text-[13px] font-medium text-ld-graphite no-underline">
            Kelola sertifikat <ArrowRight size={13} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>

    <div className="hidden lg:flex rounded-lg border border-ld-frost bg-white p-4 flex-col gap-4 font-ld-sans">
      <h2 className="m-0 text-[15px] font-semibold text-ld-onyx">Certificate of Completion</h2>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Lihat sertifikat ukuran penuh"
        className="group relative block w-full p-0 border-none bg-transparent rounded cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ld-violet"
      >
        <img
          src={src}
          alt={alt}
          width={1123}
          height={794}
          className="block w-full h-auto rounded shadow-[0_0_0_1px_rgba(39,40,53,0.08),0_10px_20px_-8px_rgba(39,40,53,0.18)] transition-transform duration-200 motion-safe:group-hover:scale-[1.01]"
        />
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/95 text-ld-onyx text-[11px] font-medium shadow-[0_2px_8px_rgba(39,40,53,0.25)] transition-opacity opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Maximize2 size={12} /> Perbesar
        </span>
      </button>

      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
        <dt className="text-ld-steel">Penerima</dt>
        <dd className="m-0 text-ld-onyx font-medium min-w-0 break-words">{certificate.recipientName}</dd>
        <dt className="text-ld-steel">Program</dt>
        <dd className="m-0 text-ld-graphite min-w-0">{program}</dd>
        <dt className="text-ld-steel">Terbit</dt>
        <dd className="m-0 text-ld-graphite">{formatDate(certificate.issuedAt)}</dd>
        <dt className="text-ld-steel">ID</dt>
        <dd className="m-0 font-ld-mono text-xs text-ld-graphite self-center">{id}</dd>
      </dl>

      <div className="flex flex-col gap-2">
        <a
          href={certificatePath(certificate.code)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('certificate_cta_clicked', { code: certificate.code, target: 'verify_from_portfolio' })}
          className="flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors"
        >
          Lihat verifikasi <ExternalLink size={14} aria-hidden="true" />
        </a>
        {manageHref && (
          <Link
            to={manageHref}
            className="flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium no-underline transition-colors"
          >
            Kelola sertifikat <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      <p className="m-0 text-xs text-ld-steel leading-relaxed">
        Diterbitkan Mentor.QA setelah semua {certificate.kind === 'simulator' ? 'phase simulasi' : 'lesson course'} ini selesai. Menyatakan penyelesaian program, bukan nilai.
      </p>

    </div>
    {open && <CertificateLightbox src={src} alt={alt} onClose={close} />}
    </>
  );
};

/**
 * Owner's portfolio, certificate not opened yet: point to the results page,
 * where it is issued on open. Keeps the column (and the layout) in place.
 */
export const ClaimCertificateCard: React.FC<{ programLabel: string; href: string }> = ({ programLabel, href }) => (
  <div className="rounded-lg border border-ld-frost bg-white p-4 flex flex-col gap-3 font-ld-sans">
    <div>
      <h2 className="m-0 text-[15px] font-semibold text-ld-onyx">Certificate of Completion</h2>
      <p className="m-0 mt-1 text-[13px] text-ld-slate leading-relaxed">
        Sertifikat {programLabel} kamu siap. Ambil di halaman hasil, lalu pasang di profil LinkedIn.
      </p>
    </div>
    <Link
      to={href}
      className="flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors"
    >
      Ambil sertifikat <ArrowRight size={14} aria-hidden="true" />
    </Link>
  </div>
);

export default PortfolioCertificateCard;
