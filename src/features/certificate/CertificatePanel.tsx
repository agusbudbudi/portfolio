import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Image as ImageIcon, Loader2, Maximize2, RotateCw, Share2, ShieldX } from 'lucide-react';
import StatusState from '../../components/common/StatusState';
import LoadErrorIllustration from '../../components/illustration/LoadErrorIllustration';
import { useIsMobileSheet } from '../../hooks/useMediaQuery';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import LinkedInLogo from '../../components/common/LinkedInLogo';
import { track } from '../../lib/analytics';
import type { Certificate, CertificateKind } from '../../types/certificate';
import { certificateFileUrl, certificatePath, certificateVersion, credentialId, validateRecipientName } from '../../lib/certificate';
import { issueCertificate, renameCertificate } from './lib/certificateApi';
import { linkedInAddToProfileUrl, linkedInShareUrl, sharePostText, verifyUrl } from './lib/share';
import { useFileDownload } from './lib/useFileDownload';
import CertificateLightbox from './CertificateLightbox';

// Certificate of Completion, inline on the results page (Design canvas, page
// "Certificate of Completion", artboard 7 "Opsi A"): the certificate preview
// on the left, every action on the right, stacked on phones. Issues the
// certificate on mount (idempotent server-side), so there is no separate
// "claim" step.

export interface CertificateProgram {
  kind: CertificateKind;
  /** Simulator project id, or the course slug. */
  programId: string;
  /** Program name in copy, e.g. "QA Simulator SplitBill". */
  label: string;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; certificate: Certificate }
  | { status: 'error'; message: string };

const LINKEDIN_ORGANIZATION_ID = (import.meta.env.VITE_LINKEDIN_ORGANIZATION_ID as string | undefined) || undefined;

const BTN_PRIMARY = 'whitespace-nowrap inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm max-sm:text-[15px] font-medium font-ld-sans no-underline border-none cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70';
const BTN_SECONDARY = 'whitespace-nowrap inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium font-ld-sans no-underline cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-70';
const CARD = 'rounded-2xl border border-ld-frost bg-white p-4 sm:p-6';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

function useCopied() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async (key: string, value: string) => {
    try { await navigator.clipboard.writeText(value); } catch { return false; }
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
    return true;
  }, []);
  return { copied, copy };
}

/**
 * The certificate PNG, fetched ahead of time on phones: iOS only opens the
 * share sheet straight from a tap, and rendering the PNG takes about a second,
 * so it has to be ready before the learner taps Bagikan.
 */
function useShareFile(certificate: Certificate, enabled: boolean): File | null {
  const version = certificateVersion(certificate.updatedAt);
  const [ready, setReady] = useState<{ version: string; file: File } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch(certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt))
      .then(async (res) => {
        if (!res.ok) return;
        const file = new File([await res.blob()], `Sertifikat-${credentialId(certificate.kind, certificate.code)}.png`, { type: 'image/png' });
        if (!cancelled) setReady({ version, file });
      })
      .catch(() => { /* share falls back to text + link */ });
    return () => { cancelled = true; };
  }, [enabled, certificate.code, certificate.kind, certificate.updatedAt, version]);
  return ready && ready.version === version ? ready.file : null;
}

const CertificatePanel: React.FC<{ program: CertificateProgram }> = ({ program }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [loaded, setLoaded] = useState<LoadState | null>(null);
  const requested = useRef(false);

  // State updates land only asynchronously, so this is safe to start from an effect.
  const fetchCertificate = useCallback(() => {
    if (!token) return;
    requested.current = true;
    issueCertificate(program.kind, program.programId, token)
      .then(({ certificate, created }) => {
        setLoaded({ status: 'ready', certificate });
        if (created) track('certificate_issued', { kind: program.kind, program_id: program.programId });
        track('certificate_viewed', { kind: program.kind, source: 'completion' });
      })
      .catch((e: unknown) => setLoaded({ status: 'error', message: e instanceof Error ? e.message : 'Gagal menyiapkan sertifikat.' }));
  }, [program.kind, program.programId, token]);

  useEffect(() => {
    if (!requested.current) fetchCertificate();
  }, [fetchCertificate]);

  const state: LoadState = !token
    ? { status: 'error', message: 'Login dulu untuk mengambil sertifikat.' }
    : loaded ?? { status: 'loading' };

  if (state.status === 'loading') {
    return (
      <section className={`${CARD} grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-7`} aria-live="polite" aria-busy="true">
        <div className="w-full aspect-[1123/794] rounded-lg bg-ld-cloud animate-pulse" />
        <div className="flex flex-col gap-3">
          <div className="h-6 w-2/3 rounded bg-ld-cloud animate-pulse" />
          <div className="h-11 rounded-lg bg-ld-cloud animate-pulse" />
          <div className="h-11 rounded-lg bg-ld-cloud animate-pulse" />
          <p className="m-0 text-sm text-ld-slate">Menyiapkan sertifikat…</p>
        </div>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className={`${CARD} py-8 sm:py-10`}>
        <StatusState
          compact
          role="alert"
          illustration={<LoadErrorIllustration className="w-full h-auto" />}
          title="Sertifikat belum bisa disiapkan"
          message={<>Progress dan kelulusanmu tetap aman, sertifikatnya saja yang belum siap. Coba lagi sebentar.<span className="block mt-1.5 text-ld-steel">{state.message}</span></>}
          actions={token ? (
            <button type="button" onClick={() => { setLoaded(null); fetchCertificate(); }} className={BTN_SECONDARY}><RotateCw size={15} /> Coba lagi</button>
          ) : undefined}
        />
      </section>
    );
  }

  if (state.certificate.revoked) {
    const cert = state.certificate;
    return (
      <section className={`${CARD} text-center py-10`} role="alert">
        <span className="inline-flex w-12 h-12 rounded-full bg-red-50 text-red-600 items-center justify-center"><ShieldX size={24} /></span>
        <h2 className="m-0 mt-3 text-base font-semibold text-ld-onyx">Sertifikat ini sudah dicabut</h2>
        <p className="m-0 mt-1.5 text-sm text-ld-slate leading-relaxed max-w-md mx-auto">
          Sertifikat {credentialId(cert.kind, cert.code)} tidak berlaku lagi, jadi tidak bisa diunduh atau dibagikan.
          Kalau menurutmu ini keliru, hubungi tim Mentor.QA.
        </p>
      </section>
    );
  }

  return <IssuedPanel key={state.certificate.code} certificate={state.certificate} onChange={(certificate) => setLoaded({ status: 'ready', certificate })} />;
};

const Preview: React.FC<{ certificate: Certificate }> = ({ certificate }) => {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const src = certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt);
  const alt = `Sertifikat ${certificate.snapshot.title} atas nama ${certificate.recipientName}`;

  return (
    <div className="rounded-xl bg-ld-cloud p-3 sm:p-3.5">
      {failed ? (
        <div className="w-full aspect-[1123/794] rounded bg-white border border-ld-frost flex flex-col items-center justify-center gap-1 text-center px-6">
          <p className="m-0 text-sm font-medium text-ld-graphite">{certificate.recipientName}</p>
          <p className="m-0 text-xs text-ld-steel">Preview gambar belum bisa dimuat. File PDF dan PNG tetap bisa diunduh.</p>
        </div>
      ) : (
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
            onError={() => setFailed(true)}
            className="block w-full h-auto rounded shadow-[0_0_0_1px_rgba(39,40,53,0.08),0_12px_24px_-8px_rgba(39,40,53,0.16)] transition-transform duration-200 motion-safe:group-hover:scale-[1.01]"
          />
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 text-ld-onyx text-xs font-medium shadow-[0_2px_8px_rgba(39,40,53,0.25)] transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
            <Maximize2 size={13} /> Perbesar
          </span>
        </button>
      )}
      {open && <CertificateLightbox src={src} alt={alt} onClose={close} />}
    </div>
  );
};

const IssuedPanel: React.FC<{ certificate: Certificate; onChange: (c: Certificate) => void }> = ({ certificate, onChange }) => {
  const token = useAdminAuthStore((s) => s.token);
  const { copied, copy } = useCopied();
  const [name, setName] = useState(certificate.recipientName);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const kind = certificate.kind;
  // Shared props for every action event on this panel (results page).
  const meta = { kind, code: certificate.code, program_id: certificate.programId, source: 'completion' as const };
  const link = verifyUrl(certificate.code);
  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';
  const phone = useIsMobileSheet();
  const shareFile = useShareFile(certificate, canShareFiles && phone);
  const { busy, error: downloadError, download } = useFileDownload();
  const fileBase = `Sertifikat-${credentialId(kind, certificate.code)}`;

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validateRecipientName(name);
    if (!checked.ok) { setNameError(checked.error); return; }
    if (checked.name === certificate.recipientName || !token) return;
    setSaving(true);
    setNameError(null);
    try {
      const updated = await renameCertificate(certificate.code, checked.name, token);
      onChange(updated);
      setName(updated.recipientName);
      track('certificate_name_changed', meta);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Gagal menyimpan nama.');
    } finally {
      setSaving(false);
    }
  };

  // No await before navigator.share: it must run in the tap's own turn (iOS).
  const nativeShare = async () => {
    setShareError(null);
    try {
      const withFile: ShareData | null = shareFile ? { files: [shareFile], text: sharePostText(certificate), url: link } : null;
      if (withFile && navigator.canShare?.(withFile)) await navigator.share(withFile);
      else await navigator.share({ text: sharePostText(certificate), url: link });
      track('certificate_shared', { ...meta, target: 'native' });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      if (await copy('link', link)) track('certificate_shared', { ...meta, target: 'copy_link' });
      else setShareError('Tidak bisa membuka menu bagikan. Salin link di bawah.');
    }
  };

  const postToLinkedIn = async () => {
    await copy('post', sharePostText(certificate));
    track('certificate_shared', { ...meta, target: 'linkedin_post' });
    window.open(linkedInShareUrl(certificate.code), '_blank', 'noopener,noreferrer');
  };

  const nameDirty = name.trim().replace(/\s+/g, ' ') !== certificate.recipientName;
  const changesLeft = certificate.nameChangesLeft;

  return (
    <section aria-labelledby="certificate-heading" className={`${CARD} grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-6 lg:gap-7 items-start`}>
      {/* Left: the certificate itself */}
      <div className="flex flex-col gap-3 min-w-0">
        <Preview certificate={certificate} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ld-slate">
          <span className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-[#e3f2ff] text-[#0b4f9c] text-xs font-semibold">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24">
              <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="#1a74d4" />
              <path d="m8.5 12.2 2.4 2.4 4.6-4.9" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Terbit {formatDate(certificate.issuedAt)}
          </span>
          <span className="font-ld-mono text-xs">{credentialId(kind, certificate.code)}</span>
          <a href={certificatePath(certificate.code)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-ld-violet no-underline hover:underline">
            Lihat halaman verifikasi <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Right: actions. Phones get downloads and LinkedIn first, name and link last. */}
      <div className="flex flex-col gap-5 min-w-0">
        <div className="order-0">
          <h2 id="certificate-heading" className="m-0 text-lg font-semibold text-ld-onyx tracking-[-0.01em]">Certificate of Completion</h2>
          <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">Unduh, pasang di LinkedIn, atau bagikan link verifikasinya.</p>
        </div>

        <form onSubmit={saveName} className="order-3 lg:order-1 flex flex-col gap-1.5">
          <label htmlFor="certificate-name" className="text-[13px] font-medium text-ld-graphite">Nama di sertifikat</label>
          <div className="flex gap-2">
            <input
              id="certificate-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setNameError(null); }}
              maxLength={60}
              autoComplete="name"
              disabled={changesLeft === 0}
              aria-invalid={nameError ? true : undefined}
              aria-describedby="certificate-name-hint"
              className="flex-1 min-w-0 min-h-11 px-3 rounded-lg border border-ld-ash bg-white text-[15px] sm:text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/20 disabled:bg-ld-cloud disabled:text-ld-slate"
            />
            <button type="submit" disabled={!nameDirty || saving || changesLeft === 0} className={`${BTN_SECONDARY} shrink-0 disabled:opacity-50 disabled:cursor-not-allowed`}>
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
          <p id="certificate-name-hint" className={`m-0 text-xs ${nameError ? 'text-red-600' : 'text-ld-steel'}`} role={nameError ? 'alert' : undefined}>
            {nameError ?? (changesLeft === 0
              ? 'Nama sudah diubah 3 kali dan tidak bisa diubah lagi.'
              : `Tulis nama lengkap seperti di LinkedIn. Bisa diubah ${changesLeft} kali lagi, ID sertifikat tetap sama.`)}
          </p>
        </form>

        <div className="order-1 lg:order-2 flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy !== null}
              aria-busy={busy === 'pdf'}
              onClick={async () => {
                // Counted once the file is actually saved, not on a click that fails.
                if (await download('pdf', certificateFileUrl(certificate.code, 'certificate.pdf', certificate.updatedAt, { download: true }), `${fileBase}.pdf`)) {
                  track('certificate_downloaded', { ...meta, format: 'pdf' });
                }
              }}
              className={BTN_PRIMARY}
            >
              {busy === 'pdf' ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Menyiapkan…</> : <><Download size={16} /> Download PDF</>}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              aria-busy={busy === 'png'}
              onClick={async () => {
                // Counted once the file is actually saved, not on a click that fails.
                if (await download('png', certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt, { download: true }), `${fileBase}.png`)) {
                  track('certificate_downloaded', { ...meta, format: 'png' });
                }
              }}
              className={BTN_SECONDARY}
            >
              {busy === 'png' ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Menyiapkan…</> : <><ImageIcon size={16} /> Gambar (PNG)</>}
            </button>
          </div>
          {downloadError && <p className="m-0 text-xs text-red-600" role="alert">{downloadError}</p>}
        </div>

        <section aria-labelledby="certificate-linkedin" className="order-2 lg:order-3 p-3.5 rounded-xl border border-ld-frost flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <LinkedInLogo size={22} className="shrink-0" />
            <h3 id="certificate-linkedin" className="m-0 text-sm font-semibold text-ld-onyx">Pamerkan di LinkedIn</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={linkedInAddToProfileUrl(certificate, LINKEDIN_ORGANIZATION_ID)}
              target="_blank"
              rel="noopener noreferrer"
              title="Masuk ke Licenses & certifications, ID dan link terisi otomatis"
              onClick={() => track('certificate_shared', { ...meta, target: 'linkedin_profile' })}
              className="whitespace-nowrap inline-flex items-center justify-center gap-2 min-h-11 sm:min-h-10 px-3 rounded-lg bg-ld-midnight hover:bg-ld-onyx text-white text-[13px] font-medium no-underline transition-colors"
            >
              <LinkedInLogo size={15} /> Tambah ke profil
            </a>
            <button
              type="button"
              onClick={postToLinkedIn}
              title="Teks postingan disalin, lalu LinkedIn terbuka"
              className="whitespace-nowrap inline-flex items-center justify-center min-h-11 sm:min-h-10 px-3 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-[13px] font-medium font-ld-sans cursor-pointer transition-colors"
            >
              {copied === 'post' ? 'Teks disalin' : 'Buat postingan'}
            </button>
          </div>
          {canShareFiles && (
            <button type="button" onClick={nativeShare} className={`${BTN_SECONDARY} sm:hidden`}>
              <Share2 size={16} /> Bagikan (Instagram, WhatsApp)
            </button>
          )}
          {shareError && <p className="m-0 text-xs text-red-600" role="alert">{shareError}</p>}
        </section>

        <div className="order-4 flex items-center gap-2 min-w-0 text-sm">
          <span className="shrink-0 font-medium text-ld-graphite"><span className="sm:hidden">Link:</span><span className="hidden sm:inline">Link verifikasi:</span></span>
          <a
            href={certificatePath(certificate.code)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('certificate_cta_clicked', { ...meta, target: 'verify_link' })}
            className="flex-1 min-w-0 truncate font-ld-mono text-xs sm:text-[13px] text-ld-slate no-underline hover:text-ld-violet"
          >
            {link.replace(/^https:\/\/www\./, '')}
          </a>
          <button
            type="button"
            onClick={async () => { if (await copy('link', link)) track('certificate_shared', { ...meta, target: 'copy_link' }); }}
            className="shrink-0 inline-flex items-center gap-1.5 h-9 px-2 -mr-2 rounded-md text-[13px] font-medium text-ld-graphite hover:text-ld-violet hover:bg-ld-cloud cursor-pointer border-none bg-transparent transition-colors font-ld-sans"
          >
            {copied === 'link' ? <><Check size={15} className="text-green-600" /> Tersalin</> : <><Copy size={15} /> Salin link</>}
          </button>
        </div>
      </div>
    </section>
  );
};

export default CertificatePanel;
