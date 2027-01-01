import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, Copy, MailX, Search, Send, Users } from 'lucide-react';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import StatusBadge from '../../shared/StatusBadge';
import Pagination from '../../shared/Pagination';
import LoadingState from '../../../../../components/common/LoadingState';
import { usePagination } from '../../../../../hooks/usePagination';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { UnauthorizedError } from '../../../../../lib/adminApi';
import { apiListEmailRecipients, apiPreviewEmail } from '../../../../../lib/emailCampaignApi';
import type { EmailCampaign, EmailRecipientRow, EmailRecipientStatus } from '../../../../../types/emailCampaign';
import TabToggle from '../../../../../components/common/TabToggle';
import EmailContentText from './EmailContentText';
import { CAMPAIGN_STATUS, formatDateTime, INPUT_CLASS, RECIPIENT_STATUS, segmentSummary } from './emailUi';

interface Props {
  campaign: EmailCampaign;
  courseTitles: Record<string, string>;
  onBack: () => void;
  onContinue: (id: string) => Promise<EmailCampaign | null>;
  sending: boolean;
  sendError: string | null;
  /** Another campaign's send loop is running; continue this one after it. */
  otherSending?: boolean;
  /** Creates a new draft with this campaign's content and opens it. */
  onDuplicate: (campaign: EmailCampaign) => Promise<void>;
  duplicating: boolean;
  duplicateError: string | null;
}

const FILTERS: (EmailRecipientStatus | 'all')[] = ['all', 'sent', 'failed', 'bounced', 'complained', 'queued'];

const Stat: React.FC<{ icon: React.ElementType; label: string; value: number; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <div className="rounded-xl border border-ld-frost bg-white px-4 py-3">
    <p className="m-0 flex items-center gap-1.5 text-xs text-ld-slate"><Icon size={14} className={tone} /> {label}</p>
    <p className="m-0 mt-1 text-xl font-semibold text-ld-onyx tabular-nums">{value}</p>
  </div>
);

const EmailCampaignReport: React.FC<Props> = ({ campaign, courseTitles, onBack, onContinue, sending, sendError, otherSending = false, onDuplicate, duplicating, duplicateError }) => {
  const token = useAdminAuthStore((s) => s.token);
  const logout = useAdminAuthStore((s) => s.logout);
  const [recipients, setRecipients] = useState<EmailRecipientRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<EmailRecipientStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showContent, setShowContent] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const [contentView, setContentView] = useState<'display' | 'text'>('display');

  // Reload whenever the counts move (each sent batch updates the campaign).
  const countsKey = JSON.stringify(campaign.counts);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiListEmailRecipients(campaign.id, token)
      .then(({ recipients: rows }) => {
        if (cancelled) return;
        setRecipients(rows);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof UnauthorizedError) return logout();
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat penerima.');
      });
    return () => { cancelled = true; };
  }, [campaign.id, token, logout, countsKey]);

  useEffect(() => {
    if (!showContent || html || !token) return;
    const { subject, preheader, bodyMd, ctaLabel, ctaUrl, segment } = campaign;
    apiPreviewEmail({ subject, preheader, bodyMd, ctaLabel, ctaUrl, segment }, token)
      .then((r) => setHtml(r.html))
      .catch(() => setHtml('<p style="font-family:sans-serif;padding:16px">Preview tidak bisa dimuat.</p>'));
  }, [showContent, html, token, campaign]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (recipients ?? []).filter((r) =>
      (filter === 'all' || r.status === filter) && (!q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)));
  }, [recipients, filter, query]);
  const { page, setPage, totalPages, pageItems } = usePagination(filtered, 20);

  const c = campaign.counts;
  const done = c.total - c.queued;
  const percent = c.total ? Math.round((done / c.total) * 100) : 0;
  const status = CAMPAIGN_STATUS[campaign.status];

  return (
    <div className="space-y-4">
      <div className={ADMIN_CARD}>
        <div className={`${ADMIN_CARD_HEADER} justify-between`}>
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={onBack} aria-label="Kembali ke daftar" className="p-1.5 -ml-1.5 rounded-lg text-ld-slate hover:bg-ld-cloud bg-transparent border-none cursor-pointer">
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ld-onyx m-0 truncate">{campaign.subject}</h2>
              <p className="text-xs text-ld-fog m-0 mt-1 truncate">
                {segmentSummary(campaign.segment, courseTitles)} · {campaign.sentAt ? `Selesai ${formatDateTime(campaign.sentAt)}` : 'Belum selesai'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <button
              type="button"
              onClick={() => onDuplicate(campaign)}
              disabled={duplicating}
              title="Buat draft baru dengan isi dan penerima yang sama"
              className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-1.5 hover:bg-ld-cloud disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              <Copy size={14} /> {duplicating ? 'Menduplikat…' : 'Duplikat jadi draft'}
            </button>
          </div>
        </div>

        <div className={`${ADMIN_CARD_BODY} space-y-4`}>
          {duplicateError && <p className="m-0 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{duplicateError}</p>}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Stat icon={Users} label="Penerima" value={c.total} tone="text-ld-violet" />
            <Stat icon={CheckCircle2} label="Terkirim" value={c.sent} tone="text-emerald-600" />
            <Stat icon={AlertTriangle} label="Gagal" value={c.failed} tone="text-red-500" />
            <Stat icon={MailX} label="Bounce / spam" value={c.bounced + c.complained} tone="text-amber-600" />
            <Stat icon={Clock} label="Antre" value={c.queued} tone="text-ld-slate" />
          </div>

          {campaign.status === 'sending' && (
            <div className="rounded-xl border border-ld-frost p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 text-sm text-ld-graphite">
                <span>{sending ? 'Mengirim…' : `${c.queued} penerima belum dikirim.`}</span>
                <span className="tabular-nums text-ld-slate">{done}/{c.total}</span>
              </div>
              <div className="h-2 rounded-full bg-ld-cloud overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-ld-violet transition-[width]" style={{ width: `${percent}%` }} />
              </div>
              {sendError && <p className="m-0 text-sm text-red-600">{sendError}</p>}
              {!sending && (
                <button type="button" onClick={() => onContinue(campaign.id)} disabled={otherSending} title={otherSending ? 'Tunggu campaign lain selesai dikirim.' : undefined} className={`${ADMIN_BTN_PRIMARY} inline-flex items-center gap-1.5`}>
                  <Send size={14} /> Lanjutkan pengiriman
                </button>
              )}
            </div>
          )}

          <button type="button" onClick={() => setShowContent((v) => !v)} className="p-0 text-sm text-ld-violet bg-transparent border-none cursor-pointer hover:underline">
            {showContent ? 'Sembunyikan isi email' : 'Lihat isi email'}
          </button>
          {showContent && (
            <div className="bg-ld-cloud p-3 rounded-xl space-y-3">
              <TabToggle
                value={contentView}
                onChange={setContentView}
                label="Tampilan isi email"
                animate={false}
                options={[{ value: 'display', label: 'Tampilan' }, { value: 'text', label: 'Teks' }]}
              />
              {contentView === 'text'
                ? <EmailContentText data={campaign} />
                : html
                  ? <iframe title="Isi email" srcDoc={html} sandbox="" className="w-full h-[560px] bg-white border border-ld-frost rounded-lg" />
                  : <LoadingState label="Memuat isi email…" />}
            </div>
          )}
        </div>
      </div>

      <div className={ADMIN_CARD}>
        <div className={`${ADMIN_CARD_HEADER} flex-wrap justify-between`}>
          <h2 className="text-sm font-semibold text-ld-onyx m-0">Daftar penerima</h2>
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ld-fog" />
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Cari nama atau email"
              aria-label="Cari penerima"
              className={`${INPUT_CLASS} pl-9 py-2`}
            />
          </div>
        </div>
        <div className={ADMIN_CARD_BODY}>
          <div className="flex flex-wrap gap-1.5 mb-4" role="group" aria-label="Filter status">
            {FILTERS.map((f) => {
              const n = f === 'all' ? c.total : c[f];
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setFilter(f); setPage(1); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer border transition-colors ${active ? 'bg-ld-lilac border-ld-violet/30 text-ld-violet' : 'bg-white border-ld-frost text-ld-slate hover:text-ld-graphite'}`}
                >
                  {f === 'all' ? 'Semua' : RECIPIENT_STATUS[f].label} <span className="tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>

          {loadError && <p className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{loadError}</p>}

          {recipients === null && !loadError ? (
            <LoadingState label="Memuat penerima…" />
          ) : (
            <>
              <div className="overflow-x-auto border border-ld-frost rounded-xl">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-ld-cloud text-left">
                      <th className="px-4 py-3 text-xs font-medium text-ld-steel">Penerima</th>
                      <th className="px-4 py-3 text-xs font-medium text-ld-steel">Status</th>
                      <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Waktu kirim</th>
                      <th className="px-4 py-3 text-xs font-medium text-ld-steel">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((r) => (
                      <tr key={r.userId} className="border-t border-ld-frost bg-white">
                        <td className="px-4 py-3 align-top">
                          <p className="m-0 text-sm font-medium text-ld-onyx">{r.name}</p>
                          <p className="m-0 mt-0.5 text-xs text-ld-fog break-all">{r.email}</p>
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <StatusBadge tone={RECIPIENT_STATUS[r.status].tone}>{RECIPIENT_STATUS[r.status].label}</StatusBadge>
                        </td>
                        <td className="px-4 py-3 align-top text-xs text-ld-slate whitespace-nowrap">{formatDateTime(r.sentAt)}</td>
                        <td className="px-4 py-3 align-top text-xs text-ld-slate min-w-[180px]">{r.error ?? '-'}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-ld-fog">Tidak ada penerima untuk filter ini.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} pageSize={20} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailCampaignReport;
