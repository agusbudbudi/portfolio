import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, Download, ExternalLink, Star, X } from 'lucide-react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useAdminMentorStore } from '../../../../../store/useAdminMentorStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import ReviewStatusChip from '../../../../portfolio-review/components/ReviewStatusChip';
import {
  cancelReview, confirmReviewPayment, downloadPaymentProof, fetchAdminReviews, fetchPaymentProof, fetchReviewSettings, reassignReview, rejectReviewPayment,
} from '../../../../portfolio-review/lib/portfolioReviewApi';
import { MENTOR_LOAD_STATUSES, PAYMENT_CHOICE_LABELS, formatRupiah, mentorFeeRecap } from '../../../../../lib/portfolioReview';
import ReviewSettingsPage from './ReviewSettingsPage';
import { REVIEW_SPLIT } from '../../../../portfolio-review/lib/reviewLayout';
import PersonAvatar from '../../../../portfolio-review/components/PersonAvatar';
import { track } from '../../../../../lib/analytics';
import type { AdminPortfolioReview } from '../../../../../types/portfolioReview';
import type { PaymentProofFile } from '../../../../portfolio-review/lib/portfolioReviewApi';

// Superadmin menu "Review Portfolio" (mockup PR-Admin): settings (price per
// project, bank account, mentors who take reviews), the queue, and the
// payment check. Stage 1 of the PRD; the mentor review screen comes next.

type Filter = 'action' | 'active' | 'done' | 'all';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'action', label: 'Perlu tindakan' },
  { id: 'active', label: 'Aktif' },
  { id: 'done', label: 'Selesai & batal' },
  { id: 'all', label: 'Semua' },
];

/** Work sitting with a mentor past its deadline: the first review or the revision check. */
const WITH_MENTOR = ['submitted', 'in_review', 'revision_submitted'];
const isOverdue = (r: AdminPortfolioReview, now: number) =>
  WITH_MENTOR.includes(r.status) && !!r.slaDueAt && Date.parse(r.slaDueAt) < now;

function matches(filter: Filter, r: AdminPortfolioReview, now: number): boolean {
  switch (filter) {
    case 'action': return r.status === 'payment_submitted' || isOverdue(r, now);
    case 'active': return ['submitted', 'in_review', 'reviewed', 'revision_submitted', 'awaiting_payment', 'payment_rejected', 'payment_submitted'].includes(r.status);
    case 'done': return ['closed', 'expired', 'cancelled'].includes(r.status);
    default: return true;
  }
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-';

const INPUT = 'w-full box-border px-3 py-2 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-2 focus:outline-ld-violet';

// ---- selected review panel -----------------------------------------------------

interface MentorCapacity {
  /** Quota per mentor listed in the review settings; null = settings not loaded (no filtering, no warning). */
  quotas: Record<string, number> | null;
  /** Paid, unfinished reviews per mentor (MENTOR_LOAD_STATUSES), from the loaded list. */
  loads: Record<string, number>;
}

const ReviewPanel: React.FC<{ review: AdminPortfolioReview; token: string; capacity: MentorCapacity; onChanged: () => void; onClose: () => void }> = ({ review, token, capacity, onChanged, onClose }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const { quotas, loads } = capacity;
  // Same rules as the server: a verified mentor with a login account, listed in
  // the review settings, never the learner themselves.
  const mentors = useAdminMentorStore((s) => s.mentors).filter((m) =>
    m.verificationStatus === 'verified' && m.id !== review.mentorId && !!m.userId && m.userId !== review.menteeUserId
    && (quotas === null || m.id in quotas));
  const loadLabel = (id: string) => (quotas && id in quotas ? `${loads[id] ?? 0}/${quotas[id]}` : null);
  const isFull = (id: string) => !!quotas && id in quotas && (loads[id] ?? 0) >= quotas[id];
  const [proof, setProof] = useState<PaymentProofFile | null>(null);
  const [proofError, setProofError] = useState(false);
  const [reason, setReason] = useState('');
  const [newMentor, setNewMentor] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!review.hasPaymentProof) return;
    let cancelled = false;
    fetchPaymentProof(review.id, token)
      .then((file) => { if (!cancelled) setProof(file); })
      .catch(() => { if (!cancelled) setProofError(true); });
    return () => { cancelled = true; };
  }, [review.id, review.hasPaymentProof, review.paymentSubmittedAt, token]);

  const run = async (fn: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await fn();
      showSnackbar(success, 'success');
      onChanged();
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const hours = review.paymentSubmittedAt ? Math.round((Date.now() - Date.parse(review.paymentSubmittedAt)) / 3_600_000) : null;
  const withMentor = WITH_MENTOR.includes(review.status);
  const cancellable = ['awaiting_payment', 'payment_submitted', 'payment_rejected', 'submitted', 'in_review'].includes(review.status);
  const hasResult = ['reviewed', 'revision_submitted', 'closed'].includes(review.status);
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: 'Status', value: <ReviewStatusChip status={review.status} /> },
    { label: 'Project', value: review.product },
    { label: 'Mentor', value: <span className="inline-flex items-center gap-1.5 min-w-0"><PersonAvatar name={review.mentorName} src={review.mentorAvatar} size={20} /><span className="truncate">{review.mentorName}</span></span> },
    { label: 'Harga', value: formatRupiah(review.price) },
    { label: 'Diajukan', value: formatDate(review.createdAt) },
    ...(withMentor && review.slaDueAt ? [{ label: 'Tenggat mentor', value: <span className={Date.parse(review.slaDueAt) < Date.now() ? 'font-semibold text-red-700' : ''}>{formatDate(review.slaDueAt)}</span> }] : []),
    ...(review.reviewedAt ? [{ label: 'Review dikirim', value: formatDate(review.reviewedAt) }] : []),
    ...(review.closedAt ? [{ label: review.status === 'closed' ? 'Ditutup' : 'Berakhir', value: formatDate(review.closedAt) }] : []),
  ];
  const SECTION = 'flex flex-col gap-2 px-4 py-4 border-0 border-t border-solid border-ld-frost';
  const SECTION_TITLE = 'm-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate';

  return (
    <aside aria-label="Detail review" className={`${ADMIN_CARD} min-w-0 self-start lg:sticky lg:top-20 overflow-hidden`}>
      <div className="flex items-center gap-3 px-4 py-3.5">
        <PersonAvatar name={review.menteeName} src={review.menteeAvatar} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-sm font-semibold text-ld-onyx truncate">{review.menteeName}</h2>
          <p className="m-0 text-xs text-ld-slate truncate" title={review.menteeEmail}>{review.menteeEmail}</p>
        </div>
        <button type="button" aria-label="Tutup detail" onClick={onClose} className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border-none bg-transparent text-ld-slate cursor-pointer hover:bg-ld-cloud hover:text-ld-onyx"><X size={16} /></button>
      </div>

      <dl className="m-0 px-4 pb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px] items-center">
        {facts.map((f) => (
          <React.Fragment key={f.label}>
            <dt className="text-ld-slate">{f.label}</dt>
            <dd className="m-0 min-w-0 text-ld-onyx">{f.value}</dd>
          </React.Fragment>
        ))}
      </dl>

      {(review.menteeNote || review.rating !== null || hasResult) && (
        <div className={SECTION}>
          {review.menteeNote && (
            <>
              <p className={SECTION_TITLE}>Catatan mentee</p>
              <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] leading-relaxed text-ld-graphite whitespace-pre-wrap break-words">{review.menteeNote}</p>
            </>
          )}
          {review.rating !== null && (
            <>
              <p className={`${SECTION_TITLE} ${review.menteeNote ? 'mt-2' : ''}`}>Rating mentee</p>
              <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-[13px] text-ld-graphite">
                <span className="inline-flex items-center gap-1 font-semibold text-ld-honey-deep"><Star size={13} fill="currentColor" aria-hidden="true" />{review.rating}/5</span>
                {review.ratingComment && <span className="break-words">"{review.ratingComment}"</span>}
              </p>
            </>
          )}
          {hasResult && (
            <a href={`/dashboard/reviews/${review.id}`} target="_blank" rel="noopener" className={`${ADMIN_BTN_SECONDARY} mt-1 inline-flex items-center justify-center gap-1.5 no-underline`}>
              Lihat hasil review<ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {review.onlinePayment && (
        <div className={`${SECTION} ${review.onlinePayment.needsRefund ? 'bg-amber-50/40' : ''}`}>
          <p className={SECTION_TITLE}>Pembayaran online (Mayar)</p>
          {review.onlinePayment.needsRefund && (
            <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              Ada pembayaran yang masuk setelah pengajuan dibatalkan atau berakhir. Kembalikan dana lewat dashboard Mayar, lalu kabari mentee.
            </p>
          )}
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-ld-slate">Nominal</dt><dd className="m-0 text-ld-onyx">{formatRupiah(review.onlinePayment.amount)}</dd>
            <dt className="text-ld-slate">Metode</dt><dd className="m-0 text-ld-onyx">{review.onlinePayment.method ?? 'Tidak dilaporkan Mayar'}</dd>
            <dt className="text-ld-slate">Dibayar</dt><dd className="m-0 text-ld-onyx">{formatDate(review.onlinePayment.paidAt)}</dd>
            {review.onlinePayment.providerPaymentId && <><dt className="text-ld-slate">ID Mayar</dt><dd className="m-0 font-mono text-[11px] text-ld-onyx break-all">{review.onlinePayment.providerPaymentId}</dd></>}
          </dl>
        </div>
      )}

      {review.hasPaymentProof && (
        <div className={SECTION}>
          <p className={SECTION_TITLE}>Bukti transfer</p>
          {proofError && <p className="m-0 text-xs text-red-600">Gagal memuat bukti.</p>}
          {!proof && !proofError && <div className="h-40 rounded-lg bg-ld-cloud animate-pulse" aria-label="Memuat bukti" />}
          {proof?.previewUrl && (
            <img src={proof.previewUrl} alt={`Bukti transfer dari ${review.paymentSender ?? 'mentee'}`} className="block w-full max-h-80 object-contain rounded-lg border border-ld-frost bg-ld-cloud" />
          )}
          {proof && !proof.isImage && <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-xs text-ld-slate">Bukti berupa PDF. Unduh untuk membukanya.</p>}
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-ld-slate">Pengirim</dt><dd className="m-0 text-ld-onyx break-words">{review.paymentSender}</dd>
            {review.paymentMethod && <><dt className="text-ld-slate">Metode</dt><dd className="m-0 text-ld-onyx">{review.paymentMethod.name} <span className="text-ld-slate">({PAYMENT_CHOICE_LABELS[review.paymentMethod.kind]})</span></dd></>}
            <dt className="text-ld-slate">Diunggah</dt><dd className="m-0 text-ld-onyx">{formatDate(review.paymentSubmittedAt)}{hours !== null && review.status === 'payment_submitted' ? <span className="text-ld-slate"> ({hours} jam lalu)</span> : null}</dd>
          </dl>
          {proof && (
            <button type="button" onClick={() => downloadPaymentProof(proof)} className={`${ADMIN_BTN_SECONDARY} mt-1 inline-flex items-center justify-center gap-1.5`}>
              <Download size={14} aria-hidden="true" />Unduh file asli
            </button>
          )}
        </div>
      )}

      {review.status === 'payment_submitted' && (
        <div className={`${SECTION} bg-amber-50/40`}>
          <p className={SECTION_TITLE}>Konfirmasi pembayaran</p>
          <p className="m-0 text-xs leading-relaxed text-ld-slate">Cocokkan nominal dan nama pengirim dengan mutasi rekening. Setelah dikonfirmasi, tenggat mentor 3 hari kerja mulai jalan.</p>
          {isFull(review.mentorId) && (
            <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              Kuota {review.mentorName} penuh ({loadLabel(review.mentorId)}). Pertimbangkan mengalihkan review ini setelah dikonfirmasi.
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            className={`${ADMIN_BTN_PRIMARY} w-full`}
            onClick={async () => {
              // Quotas are checked when the request is made; several unpaid requests can still fill a mentor up by now.
              if (isFull(review.mentorId) && !(await confirmAction({
                title: 'Kuota mentor sudah penuh',
                description: `${review.mentorName} sedang memegang ${loadLabel(review.mentorId)} review. Konfirmasi tetap memasukkan review ini ke antriannya. Kamu juga bisa mengalihkannya ke mentor lain setelah dikonfirmasi.`,
                confirmLabel: 'Tetap konfirmasi',
              }))) return;
              await run(async () => {
              await confirmReviewPayment(review.id, token);
              track('portfolio_review_payment_confirmed', { project_id: review.projectId, hours_to_confirm: hours ?? 0 });
            }, 'Pembayaran dikonfirmasi. Review masuk antrian mentor.');
            }}
          >
            Konfirmasi pembayaran
          </button>
          <label className="block mt-2">
            <span className="block mb-1 text-xs text-ld-graphite">Atau tolak, dengan alasan untuk mentee</span>
            <input className={INPUT} value={reason} maxLength={300} placeholder="Misal: nominal tidak sesuai" onChange={(e) => setReason(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={busy || reason.trim().length < 3}
            className="w-full h-10 rounded-lg border border-red-200 bg-white text-sm font-medium text-red-600 cursor-pointer hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={() => run(async () => {
              await rejectReviewPayment(review.id, reason, token);
              track('portfolio_review_payment_rejected', { project_id: review.projectId, hours_to_confirm: hours ?? 0 });
            }, 'Bukti ditolak. Mentee diminta upload ulang.')}
          >
            Tolak bukti
          </button>
        </div>
      )}

      {WITH_MENTOR.includes(review.status) && (
        <div className={SECTION}>
          <p className={SECTION_TITLE}>Alihkan ke mentor lain</p>
          <p className="m-0 text-xs text-ld-slate">
            {review.status === 'revision_submitted'
              ? 'Mentor baru mengecek revisinya, dengan tenggat 2 hari kerja dari sekarang.'
              : 'Tenggat 3 hari kerja dimulai lagi untuk mentor baru. Draft review ikut pindah.'}
          </p>
          {mentors.length === 0 && <p className="m-0 text-xs text-ld-fog">Belum ada mentor lain yang dipilih di Pengaturan dan terhubung ke akun login.</p>}
          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <Select
                aria-label="Alihkan ke mentor"
                value={newMentor}
                onChange={setNewMentor}
                placeholder="Pilih mentor"
                options={mentors.map((m) => {
                  const load = loadLabel(m.id);
                  return { value: m.id, label: load ? `${m.name} · ${load}${isFull(m.id) ? ' (penuh)' : ''}` : m.name };
                })}
                className={INPUT}
              />
            </div>
            <button
              type="button"
              disabled={busy || !newMentor}
              className={ADMIN_BTN_SECONDARY}
              onClick={() => run(() => reassignReview(review.id, newMentor, token), 'Review dialihkan. Tenggat baru dimulai.')}
            >
              Alihkan
            </button>
          </div>
        </div>
      )}

      {cancellable && (
        <div className="px-4 py-3 border-0 border-t border-solid border-ld-frost">
          <button
            type="button"
            disabled={busy}
            className="inline-flex items-center gap-1.5 p-0 border-none bg-transparent text-xs font-medium text-red-600 cursor-pointer hover:underline"
            onClick={async () => {
              if (!(await confirmAction({ title: 'Batalkan review ini?', description: 'Pengembalian dana dilakukan manual di luar aplikasi.', confirmLabel: 'Batalkan review' }))) return;
              await run(() => cancelReview(review.id, token, true), 'Review dibatalkan.');
            }}
          >
            <Ban size={13} aria-hidden="true" />Batalkan review
          </button>
        </div>
      )}
    </aside>
  );
};

// ---- mentor fee recap ----------------------------------------------------------

const monthLabel = (month: string) =>
  new Date(`${month}-15T00:00:00.000Z`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Sent reviews per mentor per month, gross (before the mentor's share), for paying mentors by hand. */
const FeeRecapCard: React.FC<{ items: AdminPortfolioReview[] }> = ({ items }) => {
  const rows = useMemo(() => mentorFeeRecap(items), [items]);
  return (
    <section className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
        <div>
          <h2 className="m-0 text-sm font-semibold text-ld-onyx">Rekap fee mentor</h2>
          <p className="m-0 text-xs text-ld-slate">Review terkirim per mentor per bulan (WIB). Nilai kotor, sebelum bagi hasil.</p>
        </div>
      </div>
      {rows.length === 0 ? <p className="m-0 p-4 text-sm text-ld-fog">Belum ada review terkirim.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-ld-slate">
                  <th className="px-4 py-2.5 font-semibold">Bulan</th>
                  <th className="px-4 py-2.5 font-semibold">Mentor</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Review</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Nilai kotor</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.month}-${r.mentorId}`} className="border-t border-ld-frost/60">
                    <td className="px-4 py-2.5 text-ld-graphite">{monthLabel(r.month)}</td>
                    <td className="px-4 py-2.5 font-medium text-ld-onyx">{r.mentorName}</td>
                    <td className="px-4 py-2.5 text-right text-ld-graphite">{r.reviews}</td>
                    <td className="px-4 py-2.5 text-right text-ld-onyx">{formatRupiah(r.gross)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </section>
  );
};

// ---- tab -----------------------------------------------------------------------

/** Sub pages of the admin menu "Review Portfolio" (sidebar sub menu). */
export type ReviewsAdminView = 'queue' | 'settings' | 'fees';

const PortfolioReviewsTab: React.FC<{ view?: ReviewsAdminView }> = ({ view = 'queue' }) => {
  const token = useAdminAuthStore((s) => s.token);
  const [items, setItems] = useState<AdminPortfolioReview[] | null>(null);
  const [quotas, setQuotas] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('action');
  // ?review=<id> opens that review (link from Admin › Pesanan).
  const [selectedId, setSelectedId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('review'));
  // Overdue is judged against the time the list was loaded.
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminReviews(token).then((list) => { setItems(list); setNow(Date.now()); }).catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat review.'));
    // Mentor quotas for the reassign list and the confirm warning; without them the panel just skips both.
    fetchReviewSettings(token)
      .then(({ settings }) => setQuotas(Object.fromEntries(settings.mentors.map((m) => [m.mentorId, m.quota]))))
      .catch(() => setQuotas(null));
  }, [token]);

  const capacity = useMemo<MentorCapacity>(() => {
    const loads: Record<string, number> = {};
    for (const r of items ?? []) if (MENTOR_LOAD_STATUSES.includes(r.status)) loads[r.mentorId] = (loads[r.mentorId] ?? 0) + 1;
    return { quotas, loads };
  }, [items, quotas]);
  useEffect(load, [load]);

  const counts = useMemo(() => {
    const list = items ?? [];
    return {
      payment: list.filter((r) => r.status === 'payment_submitted').length,
      overdue: list.filter((r) => isOverdue(r, now)).length,
      queue: list.filter((r) => r.status === 'submitted').length,
      working: list.filter((r) => r.status === 'in_review').length,
    };
  }, [items, now]);

  if (!token) return null;
  if (view === 'settings') return <ReviewSettingsPage token={token} />;
  if (view === 'fees') {
    if (error) return <p className="m-0 p-4 text-sm text-red-600">{error}</p>;
    if (!items) return <LoadingState label="Memuat rekap" />;
    return <FeeRecapCard items={items} />;
  }
  const visible = (items ?? []).filter((r) => matches(filter, r, now));
  const selected = (items ?? []).find((r) => r.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-4">

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3"><p className="m-0 text-xs text-amber-900">Perlu konfirmasi bayar</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.payment}</p></div>
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3"><p className="m-0 text-xs text-red-800">Lewat tenggat</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.overdue}</p></div>
        <div className="rounded-xl border border-ld-frost bg-white px-4 py-3"><p className="m-0 text-xs text-ld-slate">Antri mentor</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.queue}</p></div>
        <div className="rounded-xl border border-ld-frost bg-white px-4 py-3"><p className="m-0 text-xs text-ld-slate">Dikerjakan</p><p className="m-0 mt-1 text-2xl font-bold text-ld-onyx">{counts.working}</p></div>
      </div>

      <div className={selected ? `${REVIEW_SPLIT} items-start` : ''}>
        <section aria-label="Daftar review" className={`${ADMIN_CARD} min-w-0`}>
          <div role="tablist" aria-label="Filter status" className="flex flex-wrap gap-1 px-3 py-2.5 border-b border-ld-frost/60">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 rounded-lg border-none text-[13px] cursor-pointer ${filter === f.id ? 'bg-ld-lilac text-[#1f6fbf] font-semibold' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {error && <p className="m-0 p-4 text-sm text-red-600">{error}</p>}
          {!items && !error && <LoadingState label="Memuat review" />}
          {items && visible.length === 0 && <p className="m-0 p-6 text-sm text-ld-fog">Tidak ada review di filter ini.</p>}
          {visible.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-ld-slate">
                    <th className="px-4 py-2.5 font-semibold">Mentee</th>
                    <th className="px-4 py-2.5 font-semibold">Project</th>
                    <th className="px-4 py-2.5 font-semibold">Mentor</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Tenggat</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id} className={`border-t border-ld-frost/60 ${selectedId === r.id ? 'bg-[#f5faff]' : ''}`}>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setSelectedId(r.id)} className="inline-flex items-center gap-2 p-0 border-none bg-transparent text-left font-semibold text-ld-onyx cursor-pointer hover:text-ld-violet">
                          <PersonAvatar name={r.menteeName} src={r.menteeAvatar} size={24} />
                          {r.menteeName}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-ld-graphite">{r.product}</td>
                      <td className="px-4 py-3 text-ld-graphite">{r.mentorName}</td>
                      <td className="px-4 py-3"><ReviewStatusChip status={r.status} /></td>
                      <td className={`px-4 py-3 whitespace-nowrap ${isOverdue(r, now) ? 'text-red-700 font-semibold' : 'text-ld-slate'}`}>
                        {r.slaDueAt && WITH_MENTOR.includes(r.status) ? formatDate(r.slaDueAt) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selected && <ReviewPanel key={selected.id} review={selected} token={token} capacity={capacity} onChanged={load} onClose={() => setSelectedId(null)} />}
      </div>
    </div>
  );
};

export default PortfolioReviewsTab;
