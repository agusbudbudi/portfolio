import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, Download, Info } from 'lucide-react';
import Stepper from '../../components/common/Stepper';
import {
  GlassBankIcon, GlassCalendarIcon, GlassChartIcon, GlassChecklistIcon, GlassClockIcon, GlassDocIcon, GlassFintechIcon, GlassTrophyIcon,
  type DuoHue, type GlassIconProps,
} from '../../components/illustration/GlassProgramIcons';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../store/useSnackbarStore';
import { confirmAction } from '../../store/useConfirmStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import DashboardCardHeader, { CARD_ACTION_PRIMARY, CARD_ACTION_SECONDARY, CARD_ACTION_DANGER } from '../admin/components/shared/DashboardCardHeader';
import { ADMIN_CARD, ADMIN_CARD_BODY } from '../admin/components/shared/adminCard';
import DashboardBanner from '../admin/components/shared/DashboardBanner';
import { ReviewDetailSkeleton, ReviewListSkeleton, ReviewWizardSkeleton } from './components/ReviewSkeletons';
import { useLearnerSimulator } from '../qa-simulator/hooks/useLearnerSimulator';
import { isPortfolioReady } from '../qa-simulator/lib/progress';
import { track } from '../../lib/analytics';
import {
  formatRupiah, isEndedReview, isReviewSource, MENTEE_CANCELLABLE_STATUSES, MENTEE_NOTE_MAX, PAYMENT_PROOF_MAX_BYTES, PAYMENT_PROOF_TYPES,
  PAYMENT_CHOICE_LABELS, PAYMENT_UPLOAD_STATUSES, paymentDeadline, REVIEW_SLA_WORKING_DAYS, revisionDeadline, sortLearnerReviews,
} from '../../lib/portfolioReview';
import TabToggle from '../../components/common/TabToggle';
import type { PortfolioReview, PortfolioReviewDetail, ReviewPaymentMethod } from '../../types/portfolioReview';
import {
  cancelReview, createReview, downloadPaymentProof, fetchPaymentProof, fetchReviewOffer, startReviewCheckout, syncReviewCheckout, uploadPaymentProof,
  type ReviewOfferResponse,
} from './lib/portfolioReviewApi';
import ReviewStatusChip from './components/ReviewStatusChip';
import ReviewResultView from './components/ReviewResultView';
import MentorReviewWorkspace from './components/MentorReviewWorkspace';
import ReviewProgress from './components/ReviewProgress';
import { GREEN_HUE, RED_HUE } from './lib/reviewHues';
import ReviewRow from './components/ReviewRow';
import NotReadyCard from './components/NotReadyCard';
import {
  detailKey, invalidateReviewData, mentorQueueCache, mentorQueueLoader, myReviewsCache, myReviewsLoader, reviewDetailCache, reviewDetailLoader,
} from './lib/reviewCache';
import ProofDropzone from './components/ProofDropzone';
import PaymentMethodPicker from './components/PaymentMethodPicker';
import PersonAvatar from './components/PersonAvatar';
import ProjectPhoneThumb from '../qa-simulator/components/ProjectPhoneThumb';
import { dueLabel, formatReviewDate, nextStep, type NextStepTone } from './lib/reviewProgress';
import { REVIEW_SPLIT } from './lib/reviewLayout';

// Dashboard menu "Review portfolio" (PRD tab "Portfolio Review", mockups
// PR-Request / PR-Result). Routes inside /dashboard/reviews:
//   /dashboard/reviews                          list + finished projects to request for
//   /dashboard/reviews/new?project=&source=     pick mentor, note → creates the request
//   /dashboard/reviews/:id                      status, transfer proof upload, cancel, then the result
//   /dashboard/reviews/mentor/:id               the assigned mentor's review screen
// A verified mentor also sees their queue on the list page.

const BASE = '/dashboard/reviews';

const formatDate = formatReviewDate;
const formatDateTime = (iso: string | null) => (iso
  ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) + ' WIB'
  : '-');

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

const Avatar = PersonAvatar;

// ---- list -------------------------------------------------------------------

/** Mentor view: the queue only (the learner's own requests live in the user view). */
const MentorQueueList: React.FC<{ token: string }> = ({ token }) => {
  const queueEntry = mentorQueueCache.useEntry(token, mentorQueueLoader(token), 'Gagal memuat antrian.');
  // undefined = not loaded yet, null = not a verified mentor.
  const queue = queueEntry.value;
  if (queue === undefined) {
    if (!queueEntry.error) return <ReviewListSkeleton />;
    return (
      <DashboardCard eyebrow="Mentor" title="Antrian review kamu">
        <p className="m-0 text-sm text-red-600">{queueEntry.error}</p>
        <button type="button" className={`${CARD_ACTION_SECONDARY} mt-3`} onClick={() => void mentorQueueCache.refresh(token, mentorQueueLoader(token), 'Gagal memuat antrian.')}>
          Coba lagi
        </button>
      </DashboardCard>
    );
  }
  if (queue === null) {
    return (
      <DashboardCard eyebrow="Mentor" title="Antrian review kamu">
        <p className="m-0 text-sm text-ld-slate">Antrian review hanya untuk mentor terverifikasi yang dipilih admin.</p>
      </DashboardCard>
    );
  }
  return (
    <div className="space-y-5">
      <DashboardCard
        eyebrow="Mentor"
        title="Antrian review kamu"
        actions={<span className="text-sm text-ld-slate">{queue.filter((q) => q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted').length} perlu dikerjakan</span>}
      >
        {queue.length === 0 ? (
          <p className="m-0 text-sm text-ld-fog">Belum ada review yang ditugaskan ke kamu.</p>
        ) : (
          <ul className="m-0 p-0 list-none flex flex-col gap-3">
            {queue.map((q) => (
              <li key={q.id}>
                <ReviewRow
                  review={q}
                  to={`${BASE}/mentor/${q.id}`}
                  person={{ role: 'Mentee', name: q.menteeName, avatar: q.menteeAvatar }}
                  date={(q.status === 'submitted' || q.status === 'in_review' || q.status === 'revision_submitted') && q.slaDueAt
                    ? { label: 'Tenggat', iso: q.slaDueAt, withTime: true }
                    : { label: 'Dikirim', iso: q.reviewedAt }}
                />
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  );
};

const ReviewList: React.FC<{ token: string }> = ({ token }) => {
  const navigate = useNavigate();
  const { rows } = useLearnerSimulator(token);
  // Shared SWR caches (same pattern as the QA Course / QA Simulator tabs): a
  // revisit renders at once and refreshes in the background.
  const reviewsEntry = myReviewsCache.useEntry(token, myReviewsLoader(token), 'Gagal memuat review.');
  const items = reviewsEntry.value ?? null;
  const error = items ? null : reviewsEntry.error ?? null;

  const finished = useMemo(() => (rows ?? []).filter((r) => isPortfolioReady(r.project, r.progress)), [rows]);
  // A project leaves "Siap direview" once it has a review in progress or one
  // that was completed (closed); only cancelled or expired requests bring it back.
  const takenProjects = new Set((items ?? []).filter((r) => !['expired', 'cancelled'].includes(r.status)).map((r) => r.projectId));
  const requestable = finished.filter((r) => !takenProjects.has(r.project.id));
  const sorted = useMemo(() => sortLearnerReviews(items ?? []), [items]);
  const ongoing = sorted.filter((r) => !isEndedReview(r.status));
  const ended = sorted.filter((r) => isEndedReview(r.status));
  const [showEnded, setShowEnded] = useState(false);

  const loading = !items && !error;
  const banner = (
    <DashboardBanner
      dismissKey="review-mentor"
      title="Review hasil project dari mentor"
      description="Mentor membaca hasil QA Simulator kamu, memberi catatan per assignment dan daftar perbaikan. Tanpa jadwal sesi, termasuk 1x revisi."
    />
  );

  return (
    <div className="space-y-5">
      {banner}


      {loading && <ReviewListSkeleton />}
      {error && <p className="m-0 text-sm text-red-600">{error}</p>}

      {items && items.length > 0 && (
        <DashboardCard title="Pengajuan kamu" actions={<span className="text-sm text-ld-slate">{ongoing.length} review</span>}>
          {ongoing.length === 0 && <p className="m-0 mb-3 text-sm text-ld-fog">Tidak ada pengajuan yang berjalan.</p>}
          <ul className="m-0 p-0 list-none flex flex-col gap-3">
            {(showEnded ? [...ongoing, ...ended] : ongoing).map((r) => (
              <li key={r.id}>
                <ReviewRow review={r} to={`${BASE}/${r.id}`} person={{ role: 'Mentor', name: r.mentorName, avatar: r.mentorAvatar }} date={{ label: 'Diajukan', iso: r.createdAt }} />
              </li>
            ))}
          </ul>
          {ended.length > 0 && (
            <button
              type="button"
              aria-expanded={showEnded}
              onClick={() => setShowEnded(!showEnded)}
              className="mt-3 w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-ld-ash bg-white text-[13px] font-medium text-ld-slate cursor-pointer hover:bg-ld-cloud hover:text-ld-graphite"
            >
              {showEnded ? 'Sembunyikan' : `Tampilkan ${ended.length} pengajuan dibatalkan / kedaluwarsa`}
              <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${showEnded ? 'rotate-180' : ''}`} />
            </button>
          )}
        </DashboardCard>
      )}

      {items && requestable.length === 0 && (
        <NotReadyCard rows={(rows ?? []).filter((r) => !isPortfolioReady(r.project, r.progress))} showHowItWorks={items.length === 0} />
      )}

      {items && requestable.length > 0 && (
        <DashboardCard title="Siap direview">
          {requestable.length > 0 && (
            <ul className="m-0 p-0 list-none flex flex-col gap-3">
              {requestable.map(({ project }) => (
                <li key={project.id} className="group flex items-stretch rounded-xl border border-ld-frost overflow-hidden">
                  <ProjectPhoneThumb projectId={project.id} className="w-[96px] sm:w-[108px] self-stretch min-h-[104px]" scaleClassName="scale-[0.45] sm:scale-[0.5]" />
                  <span className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-3 p-3.5 md:p-4">
                  <span className="min-w-[160px]">
                    <span className="block text-[15px] font-semibold text-ld-onyx">{project.product}</span>
                    <span className="block mt-0.5 text-xs text-ld-slate">{project.phases.length} fase selesai · siap direview mentor</span>
                  </span>
                  <button
                    type="button"
                    className={CARD_ACTION_PRIMARY}
                    onClick={() => {
                      track('portfolio_review_cta_clicked', { placement: 'dashboard', project_id: project.id });
                      navigate(`${BASE}/new?project=${project.id}&source=simulator`);
                    }}
                  >
                    Minta review
                  </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      )}
    </div>
  );
};

// ---- request wizard ----------------------------------------------------------

const RequestWizard: React.FC<{ token: string }> = ({ token }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [params] = useSearchParams();
  const projectId = params.get('project') ?? '';
  const rawSource = params.get('source') ?? 'simulator';
  const source = isReviewSource(rawSource) ? rawSource : 'simulator';

  const [offer, setOffer] = useState<ReviewOfferResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [mentorId, setMentorId] = useState<string>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchReviewOffer(projectId, token).then((o) => {
      if (o.activeReviewId) { navigate(`${BASE}/${o.activeReviewId}`, { replace: true }); return; }
      setOffer(o);
    }).catch((err) => setError(errorText(err, 'Gagal memuat penawaran review.')));
  }, [projectId, token, navigate]);

  const shownError = projectId ? error : 'Project tidak dipilih.';
  if (shownError) return <DashboardCard title="Minta review mentor" onBack={() => navigate(BASE)}><p className="m-0 text-sm text-red-600">{shownError}</p></DashboardCard>;
  if (!offer) return <ReviewWizardSkeleton />;

  const back = () => (step === 2 ? setStep(1) : navigate(BASE));
  if (!offer.eligible || !offer.open || offer.price === null) {
    return (
      <DashboardCard title="Minta review mentor" onBack={back}>
        <p className="m-0 text-sm text-ld-slate">
          {!offer.eligible ? `Selesaikan semua fase ${offer.product} dulu, lalu ajukan review.` : 'Review portfolio untuk project ini belum dibuka. Coba lagi nanti.'}
        </p>
      </DashboardCard>
    );
  }

  const mentor = offer.mentors.find((m) => m.id === mentorId);
  const submit = async () => {
    if (!mentor) return;
    setBusy(true);
    try {
      const review = await createReview({ projectId, mentorId, note, source }, token);
      invalidateReviewData();
      track('portfolio_review_requested', { project_id: projectId, mentor_id: mentorId, price: review.price, source });
      navigate(`${BASE}/${review.id}`);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuat pengajuan.'), 'error');
      setBusy(false);
    }
  };

  return (
    <DashboardCard
      eyebrow={`Minta review · ${offer.product}`}
      title={step === 1 ? 'Pilih mentor' : 'Catatan untuk mentor'}
      onBack={back}
    >
      <div className="-mx-4 md:-mx-6 -mt-4 md:-mt-6 mb-6 px-4 md:px-6 h-12 flex items-center border-b border-ld-frost bg-ld-cloud/40">
        <Stepper
          steps={[{ label: 'Pilih mentor', short: 'Mentor' }, { label: 'Catatan untuk mentor', short: 'Catatan' }, { label: 'Pembayaran', short: 'Bayar' }]}
          current={step}
          reachable={(n) => n === 1 && step === 2}
          onGo={() => setStep(1)}
          ariaLabel="Langkah pengajuan review"
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <div className="min-w-0">
          {step === 1 && (
            <fieldset className="m-0 p-0 border-none">
              <legend className="m-0 mb-3 text-sm text-ld-slate">Mentor yang menerima review {offer.product}.</legend>
              {offer.mentors.length === 0 && <p className="m-0 text-sm text-ld-fog">Belum ada mentor yang menerima review.</p>}
              <div className="flex flex-col gap-3">
                {offer.mentors.map((m) => (
                  <label key={m.id} className={`flex gap-3.5 items-center rounded-xl border p-4 transition-colors focus-within:outline-2 focus-within:outline-ld-violet ${mentorId === m.id ? 'border-ld-violet bg-[#f5faff] shadow-[0_0_0_3px_#e3f2ff]' : 'border-ld-frost bg-white hover:border-ld-ash'} ${m.available ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
                    <input type="radio" name="mentor" value={m.id} checked={mentorId === m.id} disabled={!m.available} onChange={() => setMentorId(m.id)} className="sr-only" />
                    <Avatar name={m.name} src={m.avatar} size={48} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-semibold text-ld-onyx">{m.name}{!m.available && <span className="ml-2 text-xs font-medium text-ld-slate">Kuota penuh</span>}</span>
                      <span className="block mt-0.5 text-[13px] text-ld-slate leading-relaxed line-clamp-2">{m.bio}</span>
                    </span>
                    <span aria-hidden="true" className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center ${mentorId === m.id ? 'bg-ld-violet text-white' : 'border-2 border-ld-ash bg-white'}`}>
                      {mentorId === m.id && <Check size={14} strokeWidth={3} />}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {step === 2 && (
            <label className="block">
              <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Apa yang ingin kamu fokuskan? (opsional)</span>
              <textarea
                value={note}
                maxLength={MENTEE_NOTE_MAX}
                rows={5}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: tolong fokus ke bug report, saya sedang melamar QA fintech."
                className="w-full box-border px-3.5 py-2.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] resize-y focus:outline-2 focus:outline-ld-violet"
              />
              <span className="block mt-1 text-xs text-ld-slate text-right">{note.length}/{MENTEE_NOTE_MAX}</span>
            </label>
          )}
          {step === 2 && (
            <p className="m-0 mt-4 text-xs text-ld-slate leading-relaxed">
              Dengan lanjut ke pembayaran, kamu menyetujui{' '}
              <Link to="/syarat-ketentuan#review-portfolio" target="_blank" rel="noopener noreferrer" className="text-ld-violet">Syarat &amp; Ketentuan</Link>,
              termasuk aturan pembatalan dan pengembalian dana.
            </p>
          )}
          <div className="flex justify-between gap-3 mt-5">
            <button type="button" className={CARD_ACTION_SECONDARY} onClick={back}>Kembali</button>
            {step === 1 ? (
              <button type="button" className={CARD_ACTION_PRIMARY} disabled={!mentor} onClick={() => setStep(2)}>Lanjut</button>
            ) : (
              <button type="button" className={CARD_ACTION_PRIMARY} disabled={busy} onClick={submit}>{busy ? 'Menyimpan…' : 'Lanjut ke pembayaran'}</button>
            )}
          </div>
        </div>
        <aside aria-label="Ringkasan" className="rounded-xl border border-ld-frost overflow-hidden text-sm lg:sticky lg:top-20">
          <ProjectPhoneThumb projectId={projectId} className="h-36 border-b border-ld-frost" scaleClassName="scale-[0.62]" topClassName="top-4" lift={false} />
          <div className="p-4 flex flex-col gap-3">
          <div className="min-w-0">
            <p className="m-0 text-[15px] font-semibold text-ld-onyx">{offer.product}</p>
            <p className="m-0 mt-0.5 text-xs text-ld-slate">{offer.projectTitle}</p>
          </div>
          <p className="m-0 flex items-center gap-2 text-[13px] text-ld-slate">
            Mentor: {mentor ? <><Avatar name={mentor.name} src={mentor.avatar} size={22} /><span className="text-ld-onyx font-medium">{mentor.name}</span></> : <span className="text-ld-fog">belum dipilih</span>}
          </p>
          <div className="pt-3 border-t border-ld-frost flex justify-between font-semibold text-ld-onyx"><span>Total</span><span>{formatRupiah(offer.price)}</span></div>
          <p className="m-0 -mt-1.5 text-xs text-emerald-700">Termasuk 1x revisi</p>
          <p className="m-0 flex gap-2 rounded-lg bg-ld-cloud px-3 py-2.5 text-xs text-ld-slate leading-relaxed">
            <Info size={15} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
            <span>Mentor membaca hasil project versi saat kamu lanjut ke pembayaran. Perubahan setelahnya tidak ikut direview.</span>
          </p>
          </div>
        </aside>
      </div>
    </DashboardCard>
  );
};

// ---- detail ------------------------------------------------------------------

/** After returning from the Mayar checkout (`?bayar=selesai`): poll this long for the payment to land. */
const SYNC_POLL_MS = 4000;
const SYNC_POLL_FOR_MS = 3 * 60 * 1000;

/**
 * Checks the online payment with the server (which asks Mayar). Once on mount
 * when a checkout is open (the learner may have paid and closed the tab), and
 * every few seconds for a while after the checkout sends them back here.
 */
function useCheckoutSync(review: PortfolioReviewDetail, token: string, onPaid: () => void) {
  const [params, setParams] = useSearchParams();
  const returned = params.get('bayar') === 'selesai';
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [checking, setChecking] = useState(false);
  const watch = returned || !!review.onlineCheckout;

  const check = useCallback(async (manual = false) => {
    setChecking(true);
    try {
      const { outcome } = await syncReviewCheckout(review.id, token);
      if (outcome === 'fulfilled' || outcome === 'already_fulfilled') {
        track('portfolio_review_payment_confirmed', { project_id: review.projectId, channel: 'online', hours_to_confirm: 0 });
        showSnackbar('Pembayaran berhasil. Review masuk antrian mentor.', 'success');
        setParams((cur) => { const p = new URLSearchParams(cur); p.delete('bayar'); return p; }, { replace: true });
        onPaid();
        return true;
      }
      if (outcome === 'needs_refund') showSnackbar('Pembayaran diterima, tapi pengajuan ini sudah berakhir. Admin akan menghubungimu untuk pengembalian dana.', 'info');
      else if (manual) showSnackbar('Pembayaran belum terdeteksi. Kalau baru saja bayar, tunggu sebentar lalu cek lagi.', 'info');
    } catch (err) {
      if (manual) showSnackbar(errorText(err, 'Gagal mengecek pembayaran.'), 'error');
    } finally {
      setChecking(false);
    }
    return false;
  }, [review.id, review.projectId, token, showSnackbar, setParams, onPaid]);

  useEffect(() => {
    if (!watch) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const until = Date.now() + (returned ? SYNC_POLL_FOR_MS : 0);
    const run = async () => {
      const paid = await check();
      if (stopped || paid || Date.now() >= until) return;
      timer = setTimeout(() => { void run(); }, SYNC_POLL_MS);
    };
    void run();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
    // Only on mount / return: later checks are the learner's "Cek status" button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch, returned]);

  return { returned, checking, check: () => check(true) };
}

const OnlinePayPane: React.FC<{ review: PortfolioReviewDetail; token: string; deadline: string; onPaid: () => void }> = ({ review, token, deadline, onPaid }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [busy, setBusy] = useState(false);
  const { returned, checking, check } = useCheckoutSync(review, token, onPaid);
  const pay = async () => {
    setBusy(true);
    try {
      const { url } = await startReviewCheckout(review.id, token);
      track('portfolio_review_checkout_started', { project_id: review.projectId, price: review.price, resumed: !!review.onlineCheckout });
      window.location.assign(url);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuka pembayaran.'), 'error');
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-sm text-ld-slate leading-relaxed">
        Bayar lewat QRIS, virtual account, atau e-wallet di halaman pembayaran Mayar sebelum {formatDate(deadline, true)}.
        Pembayaran dicek otomatis, review langsung masuk antrian mentor ({REVIEW_SLA_WORKING_DAYS} hari kerja).
      </p>
      {(returned || review.onlineCheckout) && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-ld-cloud/60 px-4 py-3 text-sm text-ld-graphite">
          <span className="flex-1 min-w-[12rem]">
            {checking ? 'Mengecek pembayaran…' : returned ? 'Menunggu konfirmasi dari Mayar. Biasanya beberapa detik.' : 'Kamu sudah membuka halaman pembayaran. Lanjutkan, atau cek kalau sudah bayar.'}
          </span>
          <button type="button" className={CARD_ACTION_SECONDARY} disabled={checking} onClick={() => { void check(); }}>Cek status pembayaran</button>
        </div>
      )}
      <div className="flex items-center justify-between rounded-xl border border-ld-frost px-4 py-3">
        <span className="text-sm text-ld-slate">Total</span>
        <span className="text-base font-semibold text-ld-onyx">{formatRupiah(review.price)}</span>
      </div>
      <p className="m-0 text-xs text-ld-slate leading-relaxed">
        Pembayaran diproses oleh Mayar. Pengajuan yang sudah dibayar tidak bisa dibatalkan sendiri; pengembalian dana mengikuti{' '}
        <Link to="/syarat-ketentuan#pembatalan" target="_blank" rel="noopener noreferrer" className="text-ld-violet">aturan pembatalan</Link>.
      </p>
      <button type="button" className={`${CARD_ACTION_PRIMARY} justify-center`} disabled={busy} onClick={pay}>
        {busy ? 'Membuka pembayaran…' : review.onlineCheckout ? 'Lanjutkan pembayaran' : `Bayar ${formatRupiah(review.price)}`}
      </button>
    </div>
  );
};

const ManualPayPane: React.FC<{ review: PortfolioReviewDetail; token: string; methods: ReviewPaymentMethod[]; deadline: string; onDone: (r: PortfolioReview) => void }> = ({ review, token, methods, deadline, onDone }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const user = useAdminAuthStore((s) => s.user);
  const [methodId, setMethodId] = useState(methods[0]?.id ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [sender, setSender] = useState(user?.name ?? '');
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = (f: File | undefined) => {
    setFileError(null);
    if (!f) return;
    if (!PAYMENT_PROOF_TYPES.includes(f.type)) { setFileError('File harus JPG, PNG, WebP atau PDF.'); return; }
    if (f.size > PAYMENT_PROOF_MAX_BYTES) { setFileError('Ukuran file maksimal 2 MB.'); return; }
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setFileError('Pilih file bukti transfer.'); return; }
    setBusy(true);
    try {
      const updated = await uploadPaymentProof(review.id, methodId, file, sender, token);
      track('portfolio_review_payment_uploaded', { project_id: review.projectId, attempt: review.status === 'payment_rejected' ? 2 : 1 });
      showSnackbar('Bukti transfer terkirim. Admin akan mengecek dalam 12 jam.', 'success');
      onDone(updated);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal mengunggah bukti.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form id="manual-payment" onSubmit={submit} className="flex flex-col gap-4">
      <p className="m-0 text-sm text-ld-slate">
        Transfer lalu upload bukti sebelum {formatDate(deadline, true)}. Admin cek dalam 12 jam, lalu tenggat mentor ({REVIEW_SLA_WORKING_DAYS} hari kerja) mulai berjalan.
      </p>
      <PaymentMethodPicker methods={methods} selectedId={methodId} onSelect={setMethodId} price={review.price} />
      <ProofDropzone file={file} error={fileError} onPick={pick} onClear={() => { setFile(null); setFileError(null); }} />
      <label className="block">
        <span className="block mb-1.5 text-sm font-medium text-ld-graphite">Nama pengirim <span className="text-red-600" aria-hidden="true">*</span></span>
        <input
          value={sender}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          onChange={(e) => setSender(e.target.value)}
          className="w-full box-border h-11 px-3.5 rounded-lg border border-ld-frost text-sm text-ld-onyx font-[inherit] focus:outline-none focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/15"
        />
        <span className="block mt-1.5 text-xs text-ld-slate">Sesuai nama di rekening atau e-wallet yang kamu pakai, supaya admin mudah mencocokkan transfer.</span>
      </label>
      <p className="m-0 text-xs text-ld-slate leading-relaxed">
        Pengajuan bisa dibatalkan sebelum pembayaran dikonfirmasi admin. Kalau kamu sudah transfer, dana dikembalikan penuh.{' '}
        <Link to="/syarat-ketentuan#pembatalan" target="_blank" rel="noopener noreferrer" className="text-ld-violet">Aturan pembatalan</Link>
      </p>
      <button type="submit" className={`${CARD_ACTION_PRIMARY} justify-center`} disabled={busy || !methodId}>{busy ? 'Mengirim…' : 'Kirim bukti transfer'}</button>
    </form>
  );
};

type PayChannel = 'online' | 'manual';

const PaymentForm: React.FC<{ review: PortfolioReviewDetail; token: string; onDone: () => void; onCancel: () => void }> = ({ review, token, onDone, onCancel }) => {
  const [offer, setOffer] = useState<{ online: boolean; methods: ReviewPaymentMethod[] } | null>(null);
  const [channel, setChannel] = useState<PayChannel>('online');

  useEffect(() => {
    fetchReviewOffer(review.projectId, token)
      .then((o) => {
        setOffer({ online: o.onlinePayment, methods: o.paymentMethods });
        // A rejected transfer proof: the learner was paying by transfer, start there.
        setChannel(o.onlinePayment && (review.status !== 'payment_rejected' || o.paymentMethods.length === 0) ? 'online' : 'manual');
      })
      .catch(() => setOffer({ online: false, methods: [] }));
  }, [review.projectId, review.status, token]);

  const deadline = paymentDeadline(review.status === 'payment_rejected' ? review.updatedAt : review.createdAt);
  const both = !!offer && offer.online && offer.methods.length > 0;
  const active: PayChannel | null = !offer ? null : offer.online && (channel === 'online' || offer.methods.length === 0) ? 'online' : offer.methods.length > 0 ? 'manual' : null;
  return (
    <div className="flex flex-col gap-4">
      {review.status === 'payment_rejected' && (
        <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Bukti sebelumnya ditolak: {review.paymentRejectReason}. {offer?.online ? 'Upload ulang bukti yang benar, atau bayar online.' : 'Upload ulang bukti yang benar.'}
        </p>
      )}
      {both && (
        <TabToggle
          label="Cara bayar"
          value={channel}
          onChange={setChannel}
          options={[{ value: 'online', label: 'Bayar online' }, { value: 'manual', label: 'Transfer manual' }]}
        />
      )}
      {offer === null && <p className="m-0 text-sm text-ld-fog">Memuat metode pembayaran…</p>}
      {offer !== null && active === null && <p className="m-0 text-sm text-ld-slate">Metode pembayaran belum tersedia. Hubungi admin Mentor.QA.</p>}
      {active === 'online' && <OnlinePayPane review={review} token={token} deadline={deadline} onPaid={onDone} />}
      {active === 'manual' && offer && <ManualPayPane review={review} token={token} methods={offer.methods} deadline={deadline} onDone={() => onDone()} />}
      <div className="flex pt-4 border-t border-ld-frost">
        <button type="button" className={`${CARD_ACTION_DANGER} justify-center w-full sm:w-auto`} onClick={onCancel}>Batalkan pengajuan</button>
      </div>
    </div>
  );
};

const WHAT_YOU_GET: { icon: React.FC<GlassIconProps>; title: string; text: string }[] = [
  { icon: GlassDocIcon, title: 'Catatan per assignment', text: 'Bagian yang sudah bagus dan yang perlu diperbaiki, sampai per baris test case.' },
  { icon: GlassChartIcon, title: 'Skor rubric', text: 'Penilaian mentor dibandingkan penilaian kamu sendiri.' },
  { icon: GlassChecklistIcon, title: 'Action item + 1x revisi', text: 'Daftar perbaikan, lalu mentor mengecek hasil revisimu.' },
];

const GREY_HUE: DuoHue = { from: '#dfe3e8', to: '#9aa1ad', light: '#cdd2d9' };

/** Very pale blue tile with a hairline ring: light enough for the duotone icon's own blue to stand out. */
const SOFT_TILE = 'bg-[#f6fbff] ring-1 ring-[#e4f0fd]';

const PANEL_TONE: Record<NextStepTone, { tile: string; icon: React.FC<GlassIconProps>; hue?: DuoHue }> = {
  action: { tile: SOFT_TILE, icon: GlassCalendarIcon },
  waiting: { tile: SOFT_TILE, icon: GlassClockIcon },
  done: { tile: 'bg-emerald-50/50 ring-1 ring-emerald-100', icon: GlassTrophyIcon, hue: GREEN_HUE },
  ended: { tile: 'bg-ld-cloud/60 ring-1 ring-ld-frost', icon: GlassDocIcon, hue: GREY_HUE },
  problem: { tile: 'bg-red-50/50 ring-1 ring-red-100', icon: GlassFintechIcon, hue: RED_HUE },
};

/** "What happens now" for a review without a result yet, with a countdown chip while a mentor deadline runs. */
const StatusPanel: React.FC<{ review: PortfolioReview; action?: React.ReactNode }> = ({ review, action }) => {
  const step = nextStep(review);
  const { tile, icon: Icon, hue } = PANEL_TONE[step.tone];
  // Read once per mount: a countdown in days doesn't need to tick.
  const [now] = useState(() => Date.now());
  const counting = !!review.slaDueAt && ['submitted', 'in_review', 'revision_submitted'].includes(review.status);
  const due = counting ? dueLabel(review.slaDueAt!, now) : null;
  return (
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 rounded-xl border border-ld-frost bg-white p-4 md:p-5">
      <span className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${tile}`}><Icon size={36} hue={hue} /></span>
      <div className="flex-1 min-w-0">
        <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">{step.title}</p>
        <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">{step.detail}</p>
      </div>
      {due && (
        <span className={`hidden sm:inline-flex shrink-0 items-center px-3 py-1.5 rounded-md text-xs font-semibold ${due === 'Lewat tenggat' ? 'bg-red-50 text-red-700' : 'bg-ld-lilac text-[#1f6fbf]'}`}>
          {due}
        </span>
      )}
      {action && <div className="w-full sm:w-auto shrink-0 flex sm:block justify-end">{action}</div>}
    </div>
  );
};

/** While waiting for the mentor: the three things the review brings. */
const WhatYouGet: React.FC<{ review: PortfolioReview }> = ({ review }) => (
  <section aria-labelledby="what-you-get" className="rounded-xl bg-ld-cloud p-4 md:p-5">
    <h2 id="what-you-get" className="m-0 text-sm font-semibold text-ld-onyx">Yang akan kamu terima</h2>
    <ul className="m-0 mt-3 p-0 list-none grid gap-3 sm:grid-cols-3">
      {WHAT_YOU_GET.map(({ icon: Icon, title, text }) => (
        <li key={title} className="rounded-xl border border-ld-frost bg-white p-4 flex sm:flex-col gap-3">
          <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${SOFT_TILE}`}><Icon size={28} /></span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-ld-onyx">{title}</span>
            <span className="block mt-1 text-xs text-ld-slate leading-relaxed">{text}</span>
          </span>
        </li>
      ))}
    </ul>
    <p className="m-0 mt-4 flex items-start gap-2 text-xs text-ld-slate leading-relaxed">
      <Info size={14} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
      <span>Kami kirim email saat hasilnya siap. Sambil menunggu, <Link to={`/qa-simulator/${review.projectId}/portfolio`} className="text-ld-violet">lihat lagi portfolio {review.product}</Link>.</span>
    </p>
  </section>
);

/** The request at a glance: project, mentor, date, price, the learner's note, proof download. */
const RequestSummaryCard: React.FC<{ review: PortfolioReviewDetail; onViewProof: () => void; className?: string; showProof?: boolean }> = ({ review, onViewProof, className = '', showProof = true }) => {
  const assignments = review.snapshot.phases.reduce((n, p) => n + p.assignments.length, 0);
  return (
    <aside aria-label="Ringkasan pengajuan" className={`${ADMIN_CARD} text-sm ${className}`}>
      <ProjectPhoneThumb projectId={review.projectId} className="h-32 border-b border-ld-frost" scaleClassName="scale-[0.58]" topClassName="top-4" lift={false} />
      <div className="p-4 flex flex-col gap-4">
      <div className="min-w-0">
        <p className="m-0 text-[15px] font-semibold text-ld-onyx">{review.product}</p>
        <p className="m-0 text-xs text-ld-slate">{review.snapshot.phases.length} fase · {assignments} assignment</p>
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
        <dt className="text-ld-slate">Mentor</dt>
        <dd className="m-0 flex items-center gap-2 min-w-0 text-ld-onyx font-medium"><Avatar name={review.mentorName} src={review.mentorAvatar} size={22} /><span className="truncate">{review.mentorName}</span></dd>
        <dt className="text-ld-slate">Diajukan</dt>
        <dd className="m-0 text-ld-onyx">{formatDate(review.snapshot.takenAt)}</dd>
        <dt className="text-ld-slate">Total</dt>
        <dd className="m-0 text-ld-onyx font-semibold">{formatRupiah(review.price)} <span className="font-normal text-xs text-emerald-700">· termasuk 1x revisi</span></dd>
      </dl>
      {review.menteeNote && (
        <div>
          <p className="m-0 mb-1 text-xs text-ld-slate">Catatan kamu untuk mentor</p>
          <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite leading-relaxed">{review.menteeNote}</p>
        </div>
      )}
      <p className="m-0 flex gap-2 rounded-lg bg-ld-cloud px-3 py-2.5 text-xs text-ld-slate leading-relaxed">
        <Info size={15} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
        <span>Mentor membaca hasil project versi saat kamu mengajukan. Perubahan setelahnya di simulator tidak ikut direview.</span>
      </p>
      {showProof && review.hasPaymentProof && (
        <button type="button" onClick={onViewProof} className="self-start inline-flex items-center gap-1.5 p-0 border-none bg-transparent text-[13px] text-ld-violet cursor-pointer hover:underline">
          <Download size={14} aria-hidden="true" />Unduh bukti transfer
        </button>
      )}
      </div>
    </aside>
  );
};

/** Tab "Detail pengajuan" once the result is out: payment details, terms, and the request summary. */
const RequestDetailView: React.FC<{ review: PortfolioReviewDetail; onViewProof: () => void }> = ({ review, onViewProof }) => {
  const paidOnline = review.paymentMethod?.kind === 'online';
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: 'Total', value: <span className="font-semibold">{formatRupiah(review.price)}</span> },
    ...(review.paymentMethod ? [{ label: 'Metode', value: <>{review.paymentMethod.name} <span className="text-ld-slate">({PAYMENT_CHOICE_LABELS[review.paymentMethod.kind]})</span></> }] : []),
    ...(review.paymentSender ? [{ label: 'Nama pengirim', value: review.paymentSender }] : []),
    ...(paidOnline
      ? [{ label: 'Dibayar', value: formatDateTime(review.submittedAt) }]
      : [{ label: 'Bukti diunggah', value: formatDateTime(review.paymentSubmittedAt) }, { label: 'Dikonfirmasi admin', value: formatDateTime(review.submittedAt) }]),
    { label: 'Review dikirim', value: formatDateTime(review.reviewedAt) },
    ...(review.closedAt ? [{ label: 'Ditutup', value: formatDateTime(review.closedAt) }] : []),
  ];
  return (
    <div className={`${REVIEW_SPLIT} items-start`}>
      <div className="flex flex-col gap-3 md:gap-4 min-w-0">
        <section aria-labelledby="payment-detail" className={`${ADMIN_CARD} ${ADMIN_CARD_BODY} flex flex-col gap-4`}>
          <div className="flex items-center gap-3">
            <GlassBankIcon size={36} />
            <div>
              <h2 id="payment-detail" className="m-0 text-base font-semibold text-ld-onyx">Rincian pembayaran</h2>
              <p className="m-0 text-xs text-ld-slate">{paidOnline ? 'Dibayar online lewat Mayar.' : 'Pembayaran sudah dikonfirmasi admin.'}</p>
            </div>
            <span className="ml-auto px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Lunas</span>
          </div>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-[13px]">
            {rows.map((r) => (
              <React.Fragment key={r.label}>
                <dt className="text-ld-slate">{r.label}</dt>
                <dd className="m-0 min-w-0 text-ld-onyx break-words">{r.value}</dd>
              </React.Fragment>
            ))}
          </dl>
          {review.hasPaymentProof && (
            <button type="button" onClick={onViewProof} className={`${CARD_ACTION_SECONDARY} self-start inline-flex items-center gap-1.5`}>
              <Download size={14} aria-hidden="true" />Unduh bukti transfer
            </button>
          )}
        </section>
        <section aria-labelledby="request-terms" className={`${ADMIN_CARD} ${ADMIN_CARD_BODY} flex flex-col gap-3`}>
          <h2 id="request-terms" className="m-0 text-base font-semibold text-ld-onyx">Ketentuan</h2>
          <ul className="m-0 p-0 list-none flex flex-col gap-2.5 text-[13px] leading-relaxed text-ld-graphite">
            <li className="flex gap-2.5"><Check size={16} className="shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
              <span>1x revisi sudah termasuk{review.status === 'reviewed' && review.reviewedAt ? <>, bisa diajukan sampai <strong className="text-ld-onyx">{formatDate(revisionDeadline(review.reviewedAt))}</strong></> : ''}. Mentor mengecek revisi dalam 2 hari kerja.</span>
            </li>
            <li className="flex gap-2.5"><Check size={16} className="shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
              <span>Isi review hanya bisa dilihat kamu, mentor, dan admin. Badge "Direview mentor" boleh kamu tampilkan atau sembunyikan.</span>
            </li>
            <li className="flex gap-2.5"><Info size={16} className="shrink-0 mt-0.5 text-ld-violet" aria-hidden="true" />
              <span>Ada masalah pembayaran atau review? Hubungi admin Mentor.QA dengan menyebut ID review <span className="font-mono text-xs text-ld-onyx">{review.id}</span>.</span>
            </li>
          </ul>
        </section>
      </div>
      <RequestSummaryCard review={review} onViewProof={onViewProof} showProof={false} />
    </div>
  );
};

const ReviewDetail: React.FC<{ id: string; token: string }> = ({ id, token }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const key = detailKey(token, id);
  const entry = reviewDetailCache.useEntry(key, reviewDetailLoader(token, id), 'Review tidak ditemukan.');
  const review = entry.value ?? null;
  const error = review ? null : entry.error ?? null;
  // Once the result is out: tabs Hasil review | Detail pengajuan, kept in ?tab=.
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'pengajuan' ? 'request' : 'result';
  const setTab = (next: 'result' | 'request') => setParams((cur) => {
    const p = new URLSearchParams(cur);
    if (next === 'request') p.set('tab', 'pengajuan'); else p.delete('tab');
    return p;
  }, { replace: true });
  // After a write: everything review-related goes stale, this screen reloads at once.
  const load = useCallback(() => {
    invalidateReviewData();
    void reviewDetailCache.refresh(key, reviewDetailLoader(token, id), 'Review tidak ditemukan.');
  }, [key, token, id]);

  if (error) return <DashboardCard title="Review portfolio" onBack={() => navigate(BASE)}><p className="m-0 text-sm text-red-600">{error}</p></DashboardCard>;
  if (!review) return <ReviewDetailSkeleton />;

  const cancellable = MENTEE_CANCELLABLE_STATUSES.includes(review.status);
  const cancel = async () => {
    if (!(await confirmAction({ title: 'Batalkan pengajuan?', description: 'Kalau kamu sudah transfer, hubungi admin untuk pengembalian dana.', confirmLabel: 'Batalkan' }))) return;
    try {
      await cancelReview(review.id, token);
      showSnackbar('Pengajuan dibatalkan.', 'info');
      load();
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membatalkan.'), 'error');
    }
  };
  const viewProof = async () => {
    try {
      downloadPaymentProof(await fetchPaymentProof(review.id, token));
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuka bukti.'), 'error');
    }
  };
  // Every section is its own card on the dashboard background: the header
  // card (title + steps), then the result or the request's status / payment.
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <section className={ADMIN_CARD}>
        <DashboardCardHeader
          eyebrow="Review Mentor"
          title={`Review ${review.product}`}
          badge={<ReviewStatusChip status={review.status} />}
          onBack={() => navigate(BASE)}
          actions={review.review ? (
            <TabToggle
              label="Bagian review"
              value={tab}
              onChange={setTab}
              options={[{ value: 'result', label: 'Hasil review' }, { value: 'request', label: 'Detail pengajuan' }]}
            />
          ) : undefined}
        />
        {!['expired', 'cancelled'].includes(review.status) && (
          <div className="px-4 md:px-6 py-3 bg-ld-cloud/40"><ReviewProgress review={review} /></div>
        )}
      </section>
        {review.review ? (tab === 'request'
          ? <RequestDetailView review={review} onViewProof={viewProof} />
          : <ReviewResultView review={review} token={token} onChanged={load} />) : (
          <div className={`${REVIEW_SPLIT} items-start`}>
            <div className={`${ADMIN_CARD} ${ADMIN_CARD_BODY} min-w-0 flex flex-col gap-4`}>
              {PAYMENT_UPLOAD_STATUSES.includes(review.status)
                ? <PaymentForm review={review} token={token} onDone={load} onCancel={cancel} />
                : (
                  <StatusPanel
                    review={review}
                    action={(review.status === 'expired' || review.status === 'cancelled') && (
                      <Link to={`${BASE}/new?project=${review.projectId}&source=simulator`} className={CARD_ACTION_PRIMARY}>Ajukan lagi</Link>
                    )}
                  />
                )}
              {['payment_submitted', 'submitted', 'in_review'].includes(review.status) && <WhatYouGet review={review} />}
              {/* The payment form has its own cancel button, next to "Kirim bukti transfer". */}
              {cancellable && !PAYMENT_UPLOAD_STATUSES.includes(review.status) && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={CARD_ACTION_DANGER} onClick={cancel}>Batalkan pengajuan</button>
                </div>
              )}
            </div>
            <RequestSummaryCard review={review} onViewProof={viewProof} />
          </div>
        )}
    </div>
  );
};

/** `audience`: 'user' = the learner's requests, 'mentor' = the mentor's review queue (see MemberDashboard modes). */
const ReviewsDashboardTab: React.FC<{ audience?: 'user' | 'mentor' }> = ({ audience = 'user' }) => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const [sub, subId] = location.pathname.replace(/^\/dashboard\/reviews\/?/, '').split('/');
  if (!token) return null;
  if (sub === 'new') return <RequestWizard token={token} />;
  if (sub === 'mentor' && subId) return <MentorReviewWorkspace key={subId} id={subId} token={token} />;
  if (sub) return <ReviewDetail key={sub} id={sub} token={token} />;
  return audience === 'mentor' ? <MentorQueueList token={token} /> : <ReviewList token={token} />;
};

export default ReviewsDashboardTab;
