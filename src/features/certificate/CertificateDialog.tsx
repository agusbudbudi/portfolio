import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Download, Image as ImageIcon, Loader2, Share2, ShieldX, X } from 'lucide-react';
import { useSheetMotion } from '../../hooks/useSheetMotion';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useIsMobileSheet } from '../../hooks/useMediaQuery';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import TabToggle from '../../components/common/TabToggle';
import { track } from '../../lib/analytics';
import type { Certificate, CertificateKind } from '../../types/certificate';
import { certificateFileUrl, certificateVersion, credentialId, validateRecipientName } from '../../lib/certificate';
import { issueCertificate, renameCertificate } from './lib/certificateApi';
import { linkedInAddToProfileUrl, linkedInShareUrl, sharePostText, verifyUrl } from './lib/share';
import { useFileDownload } from './lib/useFileDownload';

// Certificate of Completion dialog (Design canvas, page "Certificate of
// Completion", artboards 4 and 6). Issues the certificate on open (idempotent
// server-side), then offers downloads, LinkedIn and the verification link.
// Bottom sheet below sm, like the other learner modals.

export interface CertificateProgram {
  kind: CertificateKind;
  /** Simulator project id, or the course slug. */
  programId: string;
  /** Tab label when the dialog offers more than one certificate. */
  label: string;
}

interface Props {
  programs: CertificateProgram[];
  /** Where it was opened from, for analytics. */
  source: 'portfolio' | 'completion';
  onClose: () => void;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; certificate: Certificate }
  | { status: 'error'; message: string };

const LINKEDIN_ORGANIZATION_ID = (import.meta.env.VITE_LINKEDIN_ORGANIZATION_ID as string | undefined) || undefined;

const LinkedInGlyph: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.4c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21H9z" />
  </svg>
);

const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 min-h-11 max-sm:min-h-12 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm max-sm:text-[15px] font-medium no-underline border-none cursor-pointer transition-colors';
const BTN_SECONDARY = 'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-ld-graphite text-sm font-medium no-underline cursor-pointer transition-colors';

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

const CertificateDialog: React.FC<Props> = ({ programs, source, onClose }) => {
  const token = useAdminAuthStore((s) => s.token);
  const { close, overlay, panel, sheet } = useSheetMotion(onClose);
  const trapRef = useFocusTrap<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const [states, setStates] = useState<Record<number, LoadState>>({});
  const program = programs[active];
  const state: LoadState = !token
    ? { status: 'error', message: 'Login dulu untuk mengambil sertifikat.' }
    : states[active] ?? { status: 'loading' };

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [close]);

  // Fetch a program's certificate; state updates only land asynchronously, so
  // this is safe to start from an effect. A missing entry reads as loading.
  const requested = useRef(new Set<number>());
  const fetchProgram = useCallback((index: number) => {
    const p = programs[index];
    if (!p || !token) return;
    requested.current.add(index);
    issueCertificate(p.kind, p.programId, token)
      .then(({ certificate, created }) => {
        setStates((s) => ({ ...s, [index]: { status: 'ready', certificate } }));
        if (created) track('certificate_issued', { kind: p.kind, program_id: p.programId });
        track('certificate_viewed', { kind: p.kind, source });
      })
      .catch((e: unknown) => {
        setStates((s) => ({ ...s, [index]: { status: 'error', message: e instanceof Error ? e.message : 'Gagal menyiapkan sertifikat.' } }));
      });
  }, [programs, token, source]);

  useEffect(() => {
    if (!requested.current.has(active)) fetchProgram(active);
  }, [active, fetchProgram]);

  const retry = () => {
    setStates((s) => {
      const next = { ...s };
      delete next[active];
      return next;
    });
    fetchProgram(active);
  };

  const setCertificate = (certificate: Certificate) =>
    setStates((s) => ({ ...s, [active]: { status: 'ready', certificate } }));

  return (
    <motion.div
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center bg-ld-onyx/50 backdrop-blur-sm sm:p-4 font-ld-sans"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      {...overlay}
    >
      <motion.div
        {...panel}
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-title"
        className="relative w-full sm:max-w-[720px] max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl shadow-[0_-8px_32px_rgba(39,40,53,0.14)] sm:shadow-[0_24px_64px_rgba(39,40,53,0.18)] outline-none pb-[env(safe-area-inset-bottom)]"
      >
        {sheet && (
          <div aria-hidden="true" className="flex justify-center pt-2.5 pb-1">
            <span className="w-10 h-1 rounded-full bg-ld-ash" />
          </div>
        )}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-3 sm:pt-6">
          <div className="min-w-0">
            <h2 id="certificate-title" className="m-0 text-lg sm:text-xl font-semibold text-ld-onyx tracking-[-0.015em]">
              {state.status === 'ready' && !state.certificate.revoked ? 'Sertifikat kamu sudah terbit' : 'Sertifikat'}
            </h2>
            {!(state.status === 'ready' && state.certificate.revoked) && (
              <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">
                Unduh, pasang di LinkedIn, atau bagikan link verifikasinya.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg bg-ld-cloud hover:bg-ld-frost text-ld-slate hover:text-ld-onyx border-none cursor-pointer transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        {programs.length > 1 && (
          <div className="px-5 sm:px-6 pt-4">
            <TabToggle
              label="Pilih sertifikat"
              value={String(active)}
              onChange={(v) => setActive(Number(v))}
              options={programs.map((p, i) => ({ value: String(i), label: p.label }))}
            />
          </div>
        )}

        {state.status === 'loading' && (
          <div className="px-5 sm:px-6 py-5" aria-live="polite">
            <div className="w-full aspect-[1123/794] rounded-lg bg-ld-cloud animate-pulse" />
            <p className="m-0 mt-3 text-sm text-ld-slate text-center">Menyiapkan sertifikat…</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="px-5 sm:px-6 py-8 text-center" role="alert">
            <p className="m-0 text-sm text-ld-graphite">{state.message}</p>
            <button type="button" onClick={retry} className={`${BTN_SECONDARY} mt-4`}>Coba lagi</button>
          </div>
        )}

        {state.status === 'ready' && program && (
          <CertificateBody key={state.certificate.code} certificate={state.certificate} onChange={setCertificate} />
        )}
      </motion.div>
    </motion.div>
  );
};

const CertificatePreview: React.FC<{ certificate: Certificate }> = ({ certificate }) => {
  const [failed, setFailed] = useState(false);
  const src = certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt);
  return (
    <div className="rounded-lg bg-ld-cloud p-3 sm:p-5">
      {failed ? (
        <div className="w-full aspect-[1123/794] rounded bg-white border border-ld-frost flex flex-col items-center justify-center gap-1 text-center px-6">
          <p className="m-0 text-sm font-medium text-ld-graphite">{certificate.recipientName}</p>
          <p className="m-0 text-xs text-ld-steel">Preview gambar belum bisa dimuat. File PDF dan PNG tetap bisa diunduh.</p>
        </div>
      ) : (
        <img
          src={src}
          alt={`Sertifikat ${certificate.snapshot.title} atas nama ${certificate.recipientName}`}
          width={1123}
          height={794}
          onError={() => setFailed(true)}
          className="block w-full h-auto rounded shadow-[0_0_0_1px_rgba(39,40,53,0.08),0_12px_24px_-8px_rgba(39,40,53,0.16)]"
        />
      )}
    </div>
  );
};

const RevokedNotice: React.FC<{ certificate: Certificate }> = ({ certificate }) => (
  <div className="px-5 sm:px-6 py-8 text-center" role="alert">
    <span className="inline-flex w-12 h-12 rounded-full bg-red-50 text-red-600 items-center justify-center"><ShieldX size={24} /></span>
    <p className="m-0 mt-3 text-base font-semibold text-ld-onyx">Sertifikat ini sudah dicabut</p>
    <p className="m-0 mt-1.5 text-sm text-ld-slate leading-relaxed max-w-sm mx-auto">
      Sertifikat {credentialId(certificate.kind, certificate.code)} tidak berlaku lagi, jadi tidak bisa diunduh atau dibagikan.
      Kalau menurutmu ini keliru, hubungi tim Mentor.QA.
    </p>
  </div>
);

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

const CertificateBody: React.FC<{ certificate: Certificate; onChange: (c: Certificate) => void }> = ({ certificate, onChange }) => {
  if (certificate.revoked) return <RevokedNotice certificate={certificate} />;
  return <IssuedBody certificate={certificate} onChange={onChange} />;
};

const IssuedBody: React.FC<{ certificate: Certificate; onChange: (c: Certificate) => void }> = ({ certificate, onChange }) => {
  const token = useAdminAuthStore((s) => s.token);
  const { copied, copy } = useCopied();
  const [name, setName] = useState(certificate.recipientName);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const kind = certificate.kind;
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
      track('certificate_name_changed', { kind });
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
      track('certificate_shared', { kind, target: 'native' });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      if (await copy('link', link)) track('certificate_shared', { kind, target: 'copy_link' });
      else setShareError('Tidak bisa membuka menu bagikan. Salin link di bawah.');
    }
  };

  const postToLinkedIn = async () => {
    await copy('post', sharePostText(certificate));
    track('certificate_shared', { kind, target: 'linkedin_post' });
    window.open(linkedInShareUrl(certificate.code), '_blank', 'noopener,noreferrer');
  };

  const nameDirty = name.trim().replace(/\s+/g, ' ') !== certificate.recipientName;
  const changesLeft = certificate.nameChangesLeft;

  return (
    <>
      <div className="px-5 sm:px-6 pt-4">
        <CertificatePreview certificate={certificate} />
      </div>

      <form onSubmit={saveName} className="px-5 sm:px-6 pt-4 flex flex-col gap-1.5">
        <label htmlFor="certificate-name" className="text-[13px] font-medium text-ld-graphite">Nama di sertifikat</label>
        <div className="flex flex-wrap gap-2">
          <input
            id="certificate-name"
            value={name}
            onChange={(e) => { setName(e.target.value); setNameError(null); }}
            maxLength={60}
            autoComplete="name"
            disabled={changesLeft === 0}
            aria-invalid={nameError ? true : undefined}
            aria-describedby="certificate-name-hint"
            className="flex-[1_1_240px] min-w-0 min-h-11 px-3 rounded-lg border border-ld-ash bg-white text-[15px] sm:text-sm text-ld-onyx focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/20 disabled:bg-ld-cloud disabled:text-ld-slate"
          />
          <button type="submit" disabled={!nameDirty || saving || changesLeft === 0} className={`${BTN_SECONDARY} disabled:opacity-50 disabled:cursor-not-allowed`}>
            {saving ? 'Menyimpan…' : 'Simpan nama'}
          </button>
        </div>
        <p id="certificate-name-hint" className={`m-0 text-xs ${nameError ? 'text-red-600' : 'text-ld-steel'}`} role={nameError ? 'alert' : undefined}>
          {nameError ?? (changesLeft === 0
            ? 'Nama sudah diubah 3 kali dan tidak bisa diubah lagi.'
            : `Tulis nama lengkap seperti di LinkedIn. Bisa diubah ${changesLeft} kali lagi, ID sertifikat tetap sama.`)}
        </p>
      </form>

      <div className="px-5 sm:px-6 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy !== null}
          aria-busy={busy === 'pdf'}
          onClick={() => {
            track('certificate_downloaded', { kind, format: 'pdf' });
            void download('pdf', certificateFileUrl(certificate.code, 'certificate.pdf', certificate.updatedAt, { download: true }), `${fileBase}.pdf`);
          }}
          className={`${BTN_PRIMARY} font-ld-sans disabled:cursor-wait disabled:opacity-70`}
        >
          {busy === 'pdf' ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Menyiapkan PDF…</> : <><Download size={16} /> Download PDF</>}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          aria-busy={busy === 'png'}
          onClick={() => {
            track('certificate_downloaded', { kind, format: 'png' });
            void download('png', certificateFileUrl(certificate.code, 'certificate.png', certificate.updatedAt, { download: true }), `${fileBase}.png`);
          }}
          className={`${BTN_SECONDARY} font-ld-sans disabled:cursor-wait disabled:opacity-70`}
        >
          {busy === 'png' ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Menyiapkan gambar…</> : <><ImageIcon size={16} /> Download gambar (PNG)</>}
        </button>
      </div>
      {downloadError && <p className="m-0 px-5 sm:px-6 pt-2 text-xs text-red-600" role="alert">{downloadError}</p>}

      <section aria-labelledby="certificate-linkedin" className="mx-5 sm:mx-6 mt-5 p-4 rounded-xl border border-ld-frost flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-md bg-[#0a66c2] text-white flex items-center justify-center"><LinkedInGlyph /></span>
          <h3 id="certificate-linkedin" className="m-0 text-[15px] font-semibold text-ld-onyx">Pamerkan di LinkedIn</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={linkedInAddToProfileUrl(certificate, LINKEDIN_ORGANIZATION_ID)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('certificate_shared', { kind, target: 'linkedin_profile' })}
            className="flex flex-col gap-0.5 p-3 rounded-lg bg-ld-midnight hover:bg-ld-onyx text-white no-underline transition-colors"
          >
            <span className="text-sm font-medium">Tambah ke profil</span>
            <span className="text-xs text-ld-fog">Masuk ke Licenses &amp; certifications, ID dan link terisi otomatis</span>
          </a>
          <button
            type="button"
            onClick={postToLinkedIn}
            className="flex flex-col gap-0.5 p-3 rounded-lg border border-ld-ash bg-white hover:bg-ld-cloud text-left cursor-pointer transition-colors font-ld-sans"
          >
            <span className="text-sm font-medium text-ld-graphite">{copied === 'post' ? 'Teks disalin, tempel di LinkedIn' : 'Buat postingan'}</span>
            <span className="text-xs text-ld-slate">Teks siap pakai disalin, link verifikasi jadi preview kartu</span>
          </button>
        </div>
        {canShareFiles && (
          <button type="button" onClick={nativeShare} className={`${BTN_SECONDARY} sm:hidden`}>
            <Share2 size={16} /> Bagikan (Instagram, WhatsApp)
          </button>
        )}
        {shareError && <p className="m-0 text-xs text-red-600" role="alert">{shareError}</p>}
      </section>

      <div className="px-5 sm:px-6 pt-5 pb-6 flex flex-col gap-1.5">
        <label htmlFor="certificate-link" className="text-[13px] font-medium text-ld-graphite">Link verifikasi</label>
        <div className="flex items-center gap-1.5 min-w-0 rounded-lg bg-ld-cloud border border-ld-frost pl-3 pr-1 py-1">
          <input
            id="certificate-link"
            readOnly
            value={link.replace(/^https:\/\/www\./, '')}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 bg-transparent border-none font-ld-mono text-xs text-ld-slate focus:outline-none"
          />
          <button
            type="button"
            onClick={async () => { if (await copy('link', link)) track('certificate_shared', { kind, target: 'copy_link' }); }}
            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-md text-xs font-medium text-ld-graphite hover:text-ld-violet hover:bg-white cursor-pointer border-none bg-transparent transition-colors shrink-0"
          >
            {copied === 'link' ? <><Check size={14} className="text-green-600" /> Tersalin</> : <><Copy size={14} /> Salin link</>}
          </button>
        </div>
        <p className="m-0 text-xs text-ld-steel">
          Siapa pun dengan link ini bisa mengecek keaslian sertifikat. Isi portfolio tetap privat sampai kamu menyalakan share.
        </p>
      </div>
    </>
  );
};

export default CertificateDialog;
