import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Download, Info, Loader2, Maximize2, RotateCw, ShieldX } from 'lucide-react';
import Seo from '../../../components/common/Seo';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../../components/common/StatusState';
import LoadErrorIllustration from '../../../components/illustration/LoadErrorIllustration';
import NotFoundState from '../../../components/common/NotFoundState';
import { track } from '../../../lib/analytics';
import type { PublicCertificate } from '../../../types/certificate';
import { certificateFileUrl, credentialId, normalizeCertificateCode } from '../../../lib/certificate';
import { fetchPublicCertificate } from '../lib/certificateApi';
import { certificateTitle } from '../lib/share';
import { SITE_URL } from '../../../lib/pageSeo';
import { useFileDownload } from '../lib/useFileDownload';
import VerifiedBadge from '../VerifiedBadge';
import { fetchCertificateReviewBadge } from '../../portfolio-review/lib/portfolioReviewApi';
import type { PublicReviewBadge } from '../../../types/portfolioReview';
import CertificateLightbox from '../CertificateLightbox';

// Public verification page for a Certificate of Completion: /c/:code (the
// link printed and QR-coded on the certificate, and LinkedIn's certUrl).
// Design canvas, page "Certificate of Completion", artboard 5.

type State =
  | { status: 'loading' }
  | { status: 'ready'; certificate: PublicCertificate }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

const NotFound: React.FC = () => (
  <div className="flex items-center justify-center min-h-[60vh] px-4 pt-16 font-ld-sans">
    <Seo path="/c" title="Sertifikat tidak ditemukan | Mentor.QA" description="Kode sertifikat tidak ditemukan." noindex />
    <NotFoundState
      illustrationLabel="?"
      title="Sertifikat tidak ditemukan"
      description="Cek lagi kodenya. Kode sertifikat Mentor.QA terdiri dari 6 huruf dan angka, misalnya 7K2P9X."
      actionTo="/c"
      actionLabel="Cari sertifikat lain"
    />
  </div>
);

// Loading state in the page's own two-column layout (details left,
// certificate preview right), so a recruiter opening the link from LinkedIn
// sees the page take shape instead of a spinner.
const VerifySkeleton: React.FC = () => {
  const bar = 'block rounded-full bg-ld-frost';
  return (
    <div role="status" aria-label="Mengecek sertifikat…" className="font-ld-sans max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-16">
      <div aria-hidden="true" className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start animate-pulse motion-reduce:animate-none">
        <div className="flex flex-col gap-4">
          <span className="block h-7 w-40 rounded-full bg-emerald-50" />
          <span className={`${bar} h-9 w-11/12`} />
          <span className={`${bar} h-9 w-2/3`} />
          <span className={`${bar} h-3.5 w-full bg-ld-cloud`} />
          <span className={`${bar} h-3.5 w-4/5 bg-ld-cloud`} />
          <span className="mt-2 block rounded-xl border border-ld-frost overflow-hidden">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="grid grid-cols-[150px_1fr] gap-3 px-4 py-3.5 border-b border-ld-frost last:border-b-0">
                <span className={`${bar} h-3 w-20 bg-ld-cloud`} />
                <span className={`${bar} h-3.5 ${i % 2 ? 'w-1/2' : 'w-3/4'}`} />
              </span>
            ))}
          </span>
          <span className="flex gap-2">
            <span className="block h-11 w-40 rounded-lg bg-ld-lilac" />
            <span className="block h-11 w-32 rounded-lg bg-ld-cloud" />
          </span>
        </div>
        <span className="block rounded-xl bg-ld-cloud p-3 sm:p-4">
          <span className="block w-full aspect-[1123/794] rounded bg-white/70" />
        </span>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; children: React.ReactNode; mono?: boolean }> = ({ label, children, mono }) => (
  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-0.5 sm:gap-3 px-4 py-3 border-b border-ld-frost last:border-b-0">
    <dt className="text-[13px] text-ld-steel">{label}</dt>
    <dd className={`m-0 text-sm text-ld-onyx ${mono ? 'font-ld-mono' : ''}`}>{children}</dd>
  </div>
);

const CertificateVerifyPage: React.FC = () => {
  const { code: rawCode = '' } = useParams<{ code: string }>();
  const code = normalizeCertificateCode(rawCode);
  // /c (search) passes the certificate it just looked up; use it straight away.
  const location = useLocation();
  const navigate = useNavigate();
  const handedOver = (location.state as { certificate?: PublicCertificate } | null)?.certificate;
  const [state, setState] = useState<State>(() =>
    handedOver && handedOver.code === code ? { status: 'ready', certificate: handedOver } : { status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const closePreview = useCallback(() => setPreviewOpen(false), []);
  const { busy, error: downloadError, download } = useFileDownload();
  const viewedCode = useRef<string | null>(null);
  // "Direview mentor" row (Portfolio Review), simulator certificates only.
  const [reviewBadge, setReviewBadge] = useState<{ code: string; badge: PublicReviewBadge | null } | null>(null);
  const readyKind = state.status === 'ready' && !state.certificate.revoked ? state.certificate.kind : null;
  useEffect(() => {
    if (readyKind !== 'simulator' || !code) return;
    let cancelled = false;
    fetchCertificateReviewBadge(code).then((badge) => { if (!cancelled) setReviewBadge({ code, badge }); });
    return () => { cancelled = true; };
  }, [readyKind, code]);

  // One view event per certificate shown. source: search = came from /c,
  // direct = QR code, LinkedIn, a shared link or a typed URL.
  useEffect(() => {
    if (state.status !== 'ready' || viewedCode.current === state.certificate.code) return;
    viewedCode.current = state.certificate.code;
    const c = state.certificate;
    track('certificate_verification_viewed', {
      kind: c.kind, code: c.code, program_id: c.programId, revoked: c.revoked, source: handedOver ? 'search' : 'direct',
    });
  }, [state, handedOver]);

  // Drop the handed-over copy from history once used: a reload or a tab
  // restored later must fetch fresh data (the certificate may have been
  // revoked or renamed since) and count as a direct visit.
  useEffect(() => {
    if (handedOver) navigate(location.pathname, { replace: true, state: null });
  }, [handedOver, navigate, location.pathname]);

  useEffect(() => {
    if (!code) return;
    if (handedOver && handedOver.code === code) return;
    let cancelled = false;
    fetchPublicCertificate(code)
      .then((certificate) => { if (!cancelled) setState(certificate ? { status: 'ready', certificate } : { status: 'not-found' }); })
      .catch((e: unknown) => { if (!cancelled) setState({ status: 'error', message: e instanceof Error ? e.message : 'Gagal memuat sertifikat.' }); });
    return () => { cancelled = true; };
    // handedOver only seeds the first render; a new code always fetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, attempt]);

  if (!code) return <NotFound />;
  // Canonical URL: upper case, no separators (a typed "7k2-p9x" still works).
  if (rawCode !== code) return <Navigate to={`/c/${code}`} replace />;
  if (state.status === 'loading') return <VerifySkeleton />;
  if (state.status === 'not-found') return <NotFound />;
  if (state.status === 'error') {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-24 md:pt-28 pb-16">
        <Seo path={`/c/${code}`} title="Sertifikat belum bisa dicek | Mentor.QA" description="Koneksi ke server sedang bermasalah." noindex />
        <StatusState
          role="alert"
          illustration={<LoadErrorIllustration className="w-full h-auto" />}
          title="Sertifikat belum bisa dicek"
          message={<>Koneksi ke server Mentor.QA sedang bermasalah, bukan karena sertifikatnya. Coba lagi sebentar, atau cek kode <span className="font-ld-mono text-ld-graphite">{code}</span> lewat halaman verifikasi.</>}
          actions={(
            <>
              <button type="button" onClick={() => { setState({ status: 'loading' }); setAttempt((n) => n + 1); }} className={STATUS_PRIMARY}><RotateCw size={15} /> Coba lagi</button>
              <Link to={`/c?kode=${code}`} className={STATUS_SECONDARY}>Halaman verifikasi</Link>
            </>
          )}
        />
      </div>
    );
  }

  const cert = state.certificate;
  if (cert.revoked) {
    return (
      <div className="font-ld-sans max-w-xl mx-auto px-4 pt-24 md:pt-28 pb-16 text-center">
        <Seo path={`/c/${cert.code}`} title="Sertifikat tidak berlaku | Mentor.QA" description="Sertifikat ini sudah dicabut." noindex />
        <span className="inline-flex w-12 h-12 rounded-full bg-red-50 text-red-600 items-center justify-center"><ShieldX size={24} /></span>
        <h1 className="m-0 mt-4 text-2xl font-semibold text-ld-onyx">Sertifikat tidak berlaku</h1>
        <p className="m-0 mt-2 text-sm text-ld-slate">
          Sertifikat {credentialId(cert.kind, cert.code)} sudah dicabut oleh Mentor.QA dan tidak bisa dipakai sebagai bukti penyelesaian.
        </p>
      </div>
    );
  }

  const s = cert.snapshot;
  const programLabel = cert.kind === 'simulator' ? `QA Simulator ${s.title}` : `QA Course ${s.title}`;
  const workLabel = cert.kind === 'simulator'
    ? `${s.items.join(', ')}${s.assignmentCount ? ` (${s.assignmentCount} assignment)` : ''}`
    : `${s.items.join(', ')}${s.lessonCount ? ` (${s.lessonCount} lesson${s.missionCount ? `, ${s.missionCount} misi` : ''})` : ''}`;
  const ctaTo = cert.kind === 'simulator' ? '/qa-simulator' : '/courses';
  const ctaLabel = cert.kind === 'simulator' ? 'Coba QA Simulator' : 'Lihat QA Course';

  return (
    <div className="font-ld-sans max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-16">
      <Seo
        path={`/c/${cert.code}`}
        title={`${cert.recipientName} menyelesaikan ${programLabel} | Mentor.QA`}
        description={`Certificate of Completion ${credentialId(cert.kind, cert.code)}, diverifikasi Mentor.QA.`}
        shareTitle={`Certificate of Completion: ${cert.recipientName}`}
        shareDescription={`${certificateTitle(cert)}. ${s.items.join(', ')}.`}
        image={`${SITE_URL}${certificateFileUrl(cert.code, 'og.png', cert.updatedAt)}`}
        noindex
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <VerifiedBadge className="self-start" />
          <h1 className="m-0 text-3xl sm:text-4xl font-semibold leading-[1.12] tracking-[-0.025em] text-ld-onyx">
            {cert.recipientName} menyelesaikan {programLabel}
          </h1>
          <p className="m-0 text-[15px] text-ld-slate leading-relaxed">
            Diterbitkan Mentor.QA setelah semua {cert.kind === 'simulator' ? 'assignment dikumpulkan' : 'lesson diselesaikan'}. Sertifikat ini menyatakan penyelesaian program, bukan nilai.
          </p>

          <dl className="m-0 mt-2 rounded-xl border border-ld-frost overflow-hidden">
            <Row label="Penerima">{cert.recipientName}</Row>
            <Row label="Program">{certificateTitle(cert)}{s.subtitle ? `, ${s.subtitle}` : ''}</Row>
            <Row label="Yang dikerjakan">{workLabel}</Row>
            <Row label="Diterbitkan oleh">
              <a
                href={SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-ld-onyx no-underline hover:text-ld-violet transition-colors"
              >
                <img src="/shared/img/mentor-logo-96.webp" alt="" width={18} height={18} className="w-[18px] h-[18px] rounded-[4px]" />
                Mentor.QA
              </a>
            </Row>
            <Row label="Tanggal terbit">{formatDate(cert.issuedAt)}</Row>
            {reviewBadge?.code === cert.code && reviewBadge.badge && (
              <Row label="Review mentor">Direview oleh {reviewBadge.badge.mentorName} ({new Date(reviewBadge.badge.closedAt).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })})</Row>
            )}
            <Row label="ID kredensial" mono>{credentialId(cert.kind, cert.code)}</Row>
          </dl>

          <div className="flex flex-wrap gap-2">
            {cert.portfolioPath && (
              <Link
                to={cert.portfolioPath}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('certificate_cta_clicked', { code: cert.code, target: 'portfolio' })}
                className="inline-flex items-center min-h-11 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors"
              >
                Lihat hasil kerjanya
              </Link>
            )}
            <button
              type="button"
              disabled={busy === 'pdf'}
              aria-busy={busy === 'pdf'}
              onClick={async () => {
                if (await download('pdf', certificateFileUrl(cert.code, 'certificate.pdf', cert.updatedAt, { download: true }), `Sertifikat-${credentialId(cert.kind, cert.code)}.pdf`)) {
                  track('certificate_downloaded', { kind: cert.kind, code: cert.code, program_id: cert.programId, format: 'pdf', source: 'verify_page' });
                }
              }}
              className="inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70 disabled:hover:bg-white font-ld-sans"
            >
              {busy === 'pdf'
                ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Menyiapkan PDF…</>
                : <><Download size={16} /> Download PDF</>}
            </button>
          </div>
          {downloadError && <p className="m-0 text-xs text-red-600" role="alert">{downloadError}</p>}
        </div>

        <div className="flex flex-col gap-5 min-w-0">
          <div className="rounded-xl bg-ld-cloud p-4 sm:p-6">
            <button
              type="button"
              onClick={() => { setPreviewOpen(true); track('certificate_cta_clicked', { code: cert.code, target: 'preview' }); }}
              aria-label="Lihat sertifikat ukuran penuh"
              className="group relative block w-full p-0 border-none bg-transparent rounded cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ld-violet"
            >
              <img
                src={certificateFileUrl(cert.code, 'certificate.png', cert.updatedAt)}
                alt={`Sertifikat ${programLabel} atas nama ${cert.recipientName}`}
                width={1123}
                height={794}
                className="block w-full h-auto rounded shadow-[0_0_0_1px_rgba(39,40,53,0.08),0_16px_32px_-12px_rgba(39,40,53,0.18)] transition-transform duration-200 motion-safe:group-hover:scale-[1.01]"
              />
              <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 text-ld-onyx text-xs font-medium shadow-[0_2px_8px_rgba(39,40,53,0.25)] transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
                <Maximize2 size={13} /> Perbesar
              </span>
            </button>
          </div>

          {/* A quiet note, not a card: the certificate stays the focus. */}
          <p className="m-0 -mt-1 flex items-start gap-2 text-[13px] text-ld-slate leading-relaxed">
            <Info size={15} className="shrink-0 mt-0.5 text-ld-fog" aria-hidden="true" />
            <span>
              <span className="font-medium text-ld-graphite">Untuk recruiter:</span>{' '}
              {cert.kind === 'simulator'
                ? 'bukti kemampuannya ada di studi kasus, berisi test case, bug report, dan rekomendasi rilis yang ditulis sendiri.'
                : 'bukti kemampuannya ada di misi praktik, berisi test case, bug report, dan rekomendasi rilis yang ditulis sendiri.'}
            </span>
          </p>

          <div className="rounded-xl border border-ld-ash p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex-[1_1_220px] min-w-0">
              <p className="m-0 text-[15px] font-semibold text-ld-onyx">Mau sertifikat seperti ini?</p>
              <p className="m-0 mt-1 text-[13px] text-ld-slate">Simulasi kerja QA gratis, dari PRD sampai bug report.</p>
            </div>
            <Link
              to={ctaTo}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('certificate_cta_clicked', { code: cert.code, target: cert.kind === 'simulator' ? 'qa_simulator' : 'qa_course' })}
              className="inline-flex items-center min-h-11 px-4 rounded-lg bg-ld-midnight hover:bg-ld-onyx text-white text-sm font-medium no-underline transition-colors"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
      {previewOpen && (
        <CertificateLightbox
          src={certificateFileUrl(cert.code, 'certificate.png', cert.updatedAt)}
          alt={`Sertifikat ${programLabel} atas nama ${cert.recipientName}`}
          onClose={closePreview}
        />
      )}
    </div>
  );
};

export default CertificateVerifyPage;
