import React, { useCallback, useState } from 'react';
import { Download, ExternalLink, Loader2, Maximize2 } from 'lucide-react';
import { track } from '../../lib/analytics';
import type { PublicCertificate } from '../../types/certificate';
import { certificateFileUrl, certificatePath, credentialId } from '../../lib/certificate';
import { useFileDownload } from './lib/useFileDownload';
import VerifiedBadge from './VerifiedBadge';
import CertificateLightbox from './CertificateLightbox';

// One of the owner's certificates beside their public QA case study
// (/qa-simulator/:id/portfolio/:shareId, sticky right column, following the
// QA Course | QA Simulator tab), so a recruiter who opens the portfolio first
// still sees it is backed by a verifiable certificate. Links to the
// verification page for the full record.

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

const PortfolioCertificateCard: React.FC<{ certificate: PublicCertificate }> = ({ certificate }) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { busy, error, download } = useFileDownload();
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
        <VerifiedBadge className="self-start scale-90 origin-left" />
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
      </div>
    </div>

    <div className="hidden lg:flex rounded-lg border border-ld-frost bg-white p-4 flex-col gap-4 font-ld-sans">
      <div className="flex flex-col gap-2">
        <VerifiedBadge className="self-start" />
        <h2 className="m-0 text-[15px] font-semibold text-ld-onyx">Certificate of Completion</h2>
      </div>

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
          className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors"
        >
          Lihat verifikasi <ExternalLink size={14} aria-hidden="true" />
        </a>
        <button
          type="button"
          disabled={busy !== null}
          aria-busy={busy === 'pdf'}
          onClick={() => void download('pdf', certificateFileUrl(certificate.code, 'certificate.pdf', certificate.updatedAt, { download: true }), `Sertifikat-${id}.pdf`)}
          className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium font-ld-sans cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70"
        >
          {busy === 'pdf' ? <><Loader2 size={15} className="motion-safe:animate-spin" /> Menyiapkan PDF…</> : <><Download size={15} /> Download PDF</>}
        </button>
        {error && <p className="m-0 text-xs text-red-600" role="alert">{error}</p>}
      </div>

      <p className="m-0 text-xs text-ld-steel leading-relaxed">
        Diterbitkan Mentor.QA setelah semua {certificate.kind === 'simulator' ? 'phase simulasi' : 'lesson course'} ini selesai. Menyatakan penyelesaian program, bukan nilai.
      </p>

    </div>
    {open && <CertificateLightbox src={src} alt={alt} onClose={close} />}
    </>
  );
};

export default PortfolioCertificateCard;
