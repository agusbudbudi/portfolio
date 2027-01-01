import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, Copy, Link2, Linkedin, Loader2, LogIn } from 'lucide-react';
import ShareLinkArt from '../../../components/illustration/ShareLinkArt';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { apiGetSimulatorProgress, apiSetSimulatorShare, simulatorShareUrl } from '../lib/simulatorApi';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * Owner-only share banner above a finished simulator portfolio: turns the
 * public link on, copies it, shares it to LinkedIn, or turns it off again
 * (which revokes the link; turning it on later mints a new one).
 */
const ShareBanner: React.FC<{ projectId: string }> = ({ projectId }) => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const [result, setResult] = useState<{ token: string; shareId: string | null } | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiGetSimulatorProgress(projectId, token)
      .then((record) => { if (!cancelled) setResult({ token, shareId: record?.shareId ?? null }); })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [projectId, token]);

  const state: LoadState = loadError ? 'error' : result && result.token === token ? 'ready' : 'loading';
  const shareId = state === 'ready' ? result!.shareId : null;
  const url = shareId ? simulatorShareUrl(projectId, shareId) : null;

  const toggle = async (enabled: boolean) => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const record = await apiSetSimulatorShare(projectId, enabled, token);
      setResult({ token, shareId: record.shareId ?? null });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengubah pengaturan share.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Gagal menyalin. Salin link secara manual.');
    }
  };

  const btnPrimary = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer no-underline transition-colors disabled:opacity-60 disabled:cursor-wait';
  const btnSecondary = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-ld-frost bg-white text-ld-graphite text-sm font-medium cursor-pointer no-underline hover:border-ld-violet transition-colors';

  let title: React.ReactNode;
  let subtitle: React.ReactNode;
  let actions: React.ReactNode = null;

  if (!token) {
    title = 'Login untuk membagikan portfolio ini';
    subtitle = 'Buat link publik untuk CV atau LinkedIn setelah login.';
    actions = (
      <Link to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} className={btnPrimary}>
        <LogIn size={15} /> Masuk
      </Link>
    );
  } else if (state === 'loading') {
    title = 'Memuat pengaturan share…';
    subtitle = <span className="inline-block h-3 w-48 rounded bg-ld-frost animate-pulse align-middle" />;
    actions = <Loader2 size={18} className="animate-spin text-ld-fog" aria-label="Memuat" />;
  } else if (state === 'error') {
    title = 'Pengaturan share gagal dimuat';
    subtitle = 'Muat ulang halaman untuk mencoba lagi.';
  } else if (!url) {
    title = 'Bagikan portfolio ini ke recruiter';
    subtitle = 'Buat link publik untuk CV atau LinkedIn. Bisa dimatikan kapan saja.';
    actions = (
      <button type="button" onClick={() => toggle(true)} disabled={busy} className={btnPrimary}>
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Link2 size={15} />} Buat link publik
      </button>
    );
  } else {
    title = (
      <span className="inline-flex items-center gap-2">
        Portfolio kamu publik
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Aktif
        </span>
      </span>
    );
    subtitle = (
      <span className="flex items-center gap-2 min-w-0">
        <span className="font-ld-mono text-xs text-ld-slate truncate">{url.replace(/^https?:\/\//, '')}</span>
        <button
          type="button"
          onClick={() => toggle(false)}
          disabled={busy}
          className="shrink-0 text-xs text-ld-steel bg-transparent border-none p-0 cursor-pointer underline-offset-2 hover:text-red-600 hover:underline disabled:opacity-60"
        >
          Jadikan privat
        </button>
      </span>
    );
    actions = (
      <>
        <button type="button" onClick={copy} className={btnPrimary}>
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Tersalin' : 'Salin link'}
        </button>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={btnSecondary}
        >
          <Linkedin size={15} className="text-[#0a66c2]" /> LinkedIn
        </a>
      </>
    );
  }

  return (
    <section
      aria-label="Bagikan portfolio"
      className="print:hidden mb-4 rounded-xl border border-ld-lavender bg-gradient-to-r from-ld-lilac to-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-3"
    >
      <ShareLinkArt active={Boolean(url)} />
      <div className="flex-1 min-w-[200px]">
        <p className="m-0 text-sm font-semibold text-ld-onyx">{title}</p>
        <div className="m-0 mt-1 text-xs text-ld-slate">{subtitle}</div>
        {error && <p className="m-0 mt-1 text-xs text-red-600">{error}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </section>
  );
};

export default ShareBanner;
