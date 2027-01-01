import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Info, Lock, Sparkles } from 'lucide-react';
import type { PublicAnswerKey, SimulatorAnswerKeyItem } from '../../../types/qaSimulator';
import { answerKeyReviewUrl, type PendingReview } from '../lib/answerKeyAccess';
import { useAnswerKeyAccess } from '../hooks/useAnswerKeyAccess';
import { fetchReviewOffer, fetchReviewPricing } from '../../portfolio-review/lib/portfolioReviewApi';
import { formatRupiah } from '../../../lib/portfolioReview';
import { GlassClockIcon, GlassLockIcon } from '../../../components/illustration/GlassProgramIcons';
import { useOfferViewed } from '../../../hooks/useOfferViewed';
import { track } from '../../../lib/analytics';
import Markdown from './Markdown';

/** Phases a review needs (portfolioPhases) and how many are done; ready = isPortfolioReady. */
export interface PhaseProgress {
  done: number;
  total: number;
  ready: boolean;
}

interface AnswerKeyViewProps {
  projectId: string;
  assignmentId: string;
  publicKey: PublicAnswerKey;
  phases: PhaseProgress;
  /** "Lanjutkan simulator": back to the assignment. */
  onContinue: () => void;
}

/** Stand-in for the locked item's detail: the real text never reaches the browser. */
const TEASER_DETAIL = 'Penjelasan lengkap temuan ini, alasannya, dan cara mengujinya terbuka setelah Review Portfolio dikonfirmasi.';

const ItemNumber: React.FC<{ n: number; locked?: boolean }> = ({ n, locked }) => (
  <span
    className={`flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
      locked ? 'bg-ld-frost text-ld-fog' : 'bg-amber-50 text-amber-600'
    }`}
  >
    {locked ? <Lock size={11} /> : n}
  </span>
);

const ItemBody: React.FC<{ item: SimulatorAnswerKeyItem; blurDetail?: boolean }> = ({ item, blurDetail }) => (
  <div className="flex-1 min-w-0">
    {item.tag && (
      <span className="inline-block mb-1 px-1.5 py-0.5 rounded-md bg-ld-cloud text-[10px] font-semibold text-ld-slate uppercase tracking-wide">{item.tag}</span>
    )}
    <p className="m-0 text-sm font-medium text-ld-onyx leading-snug">{item.title}</p>
    {/* Details are Markdown (test case steps, bug report sections, tables). */}
    <Markdown className={`mt-1 text-xs text-ld-slate [&_p]:my-1.5 [&_table]:text-xs ${blurDetail ? 'blur-[2px]' : ''}`}>{item.detail}</Markdown>
  </div>
);

type Offer = { kind: 'exact' | 'from'; price: number | null; open: boolean };

/** Price + whether requests are open. Signed in: the project's offer; guest: the public "mulai dari" price. */
function useReviewOffer(projectId: string, token: string, enabled: boolean): Offer | null {
  const [offer, setOffer] = useState<Offer | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load: Promise<Offer> = token
      ? fetchReviewOffer(projectId, token).then((o) => ({ kind: 'exact', price: o.price, open: o.open }))
      : fetchReviewPricing().then((from) => ({ kind: 'from', price: from, open: from !== null }));
    load
      .then((o) => { if (!cancelled) setOffer(o); })
      // Unknown: keep the CTA, the review page has its own checks.
      .catch(() => { if (!cancelled) setOffer({ kind: 'exact', price: null, open: true }); });
    return () => { cancelled = true; };
  }, [projectId, token, enabled]);
  return offer;
}

const BENEFITS = ['Kunci jawaban lengkap di semua tugas project ini', 'Catatan mentor langsung di hasil kerjamu', 'Termasuk 1x revisi dan badge "Direview mentor"'];

const CARD = 'flex flex-col items-start rounded-xl border border-ld-violet/20 bg-gradient-to-b from-ld-lilac/70 to-white px-5 py-5';
const BTN_PRIMARY =
  'w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline border-none cursor-pointer transition-colors';
const LINK_SECONDARY = 'text-xs font-medium text-ld-violet hover:underline no-underline';

const Benefits: React.FC = () => (
  <ul className="m-0 mt-3 p-0 list-none space-y-1.5">
    {BENEFITS.map((b) => (
      <li key={b} className="flex items-start gap-2 text-xs text-ld-graphite">
        <Check size={14} strokeWidth={2.5} className="mt-px text-emerald-500 shrink-0" />
        {b}
      </li>
    ))}
  </ul>
);

interface PaywallProps {
  projectId: string;
  lockedCount: number;
  token: string;
  pending: PendingReview | null;
  phases: PhaseProgress;
  onContinue: () => void;
}

const Paywall: React.FC<PaywallProps> = ({ projectId, lockedCount, token, pending, phases, onContinue }) => {
  const finished = phases.ready;
  const offer = useReviewOffer(projectId, token, !pending);
  const reviewUrl = answerKeyReviewUrl(projectId, pending);
  const trackCta = () => track('portfolio_review_cta_clicked', { placement: 'answer_key', project_id: projectId });
  const priceLabel = offer?.price != null ? (offer.kind === 'from' ? `Mulai ${formatRupiah(offer.price)}` : formatRupiah(offer.price)) : null;
  const offerState = pending ? 'unpaid' : finished ? 'finished' : 'unfinished';
  const offerRef = useOfferViewed<HTMLDivElement>('portfolio_review', 'answer_key', { project_id: projectId, state: offerState });

  // Proof uploaded: nothing to do but wait for the admin.
  if (pending?.status === 'payment_submitted') {
    return (
      <div className={CARD}>
        <div className="flex items-center gap-3">
          <GlassClockIcon size={40} className="shrink-0" />
          <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">Bukti transfer sedang dicek admin</p>
        </div>
        <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
          {lockedCount} kunci jawaban lainnya terbuka otomatis setelah pembayaranmu dikonfirmasi. Buka lagi kunci jawaban ini nanti.
        </p>
        <Link to={reviewUrl} className={`mt-4 ${LINK_SECONDARY}`}>Lihat status review</Link>
      </div>
    );
  }

  // Review requested, not paid yet (or the proof was rejected).
  if (pending) {
    const rejected = pending.status === 'payment_rejected';
    return (
      <div ref={offerRef} className={CARD}>
        <div className="flex items-center gap-3">
          <GlassLockIcon size={40} className="shrink-0" />
          <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">Satu langkah lagi untuk membuka {lockedCount} kunci jawaban</p>
        </div>
        <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
          {rejected
            ? 'Bukti transfermu belum bisa dikonfirmasi. Upload ulang supaya review dan kunci jawaban lengkap bisa dibuka.'
            : 'Kamu sudah mengajukan Review Portfolio. Selesaikan pembayaran, lalu kunci jawaban lengkap terbuka setelah admin mengonfirmasi.'}
        </p>
        <Link to={reviewUrl} onClick={trackCta} className={`mt-5 ${BTN_PRIMARY}`}>
          {rejected ? 'Upload ulang bukti transfer' : 'Lanjutkan pembayaran'} <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  // Mid-simulator: a review can only be requested once every phase is done.
  if (!finished) {
    const pct = phases.total ? Math.round((phases.done / phases.total) * 100) : 0;
    return (
      <div ref={offerRef} className={CARD}>
        <div className="flex items-center gap-3">
          <GlassLockIcon size={40} className="shrink-0" />
          <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">{lockedCount} kunci jawaban lainnya terkunci</p>
        </div>
        <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
          Selesaikan semua fase, lalu ambil Review Portfolio untuk membuka kunci jawaban lengkap di semua tugas project ini.
        </p>
        <div className="mt-4 w-full">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-ld-slate">Progress simulator</span>
            <span className="text-ld-slate tabular-nums">{phases.done} dari {phases.total} fase selesai</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-white border border-ld-frost overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-ld-violet transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <Benefits />
        <button type="button" onClick={onContinue} className={`mt-5 ${BTN_PRIMARY}`}>
          Lanjutkan simulator <ArrowRight size={15} />
        </button>
        <p className="m-0 mt-2 text-[11px] text-ld-fog">
          {priceLabel && offer?.open ? `${priceLabel} per project · ` : ''}
          <Link to="/#harga" onClick={trackCta} className={LINK_SECONDARY}>Tentang Review Portfolio</Link>
        </p>
      </div>
    );
  }

  const closed = offer !== null && !offer.open;
  return (
    <div ref={offerRef} className={CARD}>
      <div className="flex items-center gap-3">
        <GlassLockIcon size={40} className="shrink-0" />
        <p className="m-0 text-base font-semibold text-ld-onyx leading-snug">Buka {lockedCount} kunci jawaban lainnya</p>
      </div>
      <p className="m-0 mt-2 text-sm text-ld-slate leading-relaxed">
        Semua fase sudah selesai. Bandingkan jawabanmu dengan daftar lengkapnya, lalu minta mentor membaca hasil kerjamu lewat Review Portfolio.
      </p>
      <Benefits />
      {closed ? (
        <p className="m-0 mt-5 inline-flex items-center gap-1.5 text-xs text-ld-fog">
          <Info size={13} className="shrink-0" /> Review Portfolio sedang ditutup. Coba lagi nanti.
        </p>
      ) : (
        <>
          <Link to={reviewUrl} onClick={trackCta} className={`mt-5 ${BTN_PRIMARY}`}>
            Ambil Review Portfolio <ArrowRight size={15} />
          </Link>
          {priceLabel && <p className="m-0 mt-2 text-[11px] text-ld-fog tabular-nums">{priceLabel} per project</p>}
        </>
      )}
    </div>
  );
};

// Answer key step of the self-assessment modal: free items in full, then the
// next item half covered above a paywall card (see lib/answerKeyAccess.ts).
const AnswerKeyView: React.FC<AnswerKeyViewProps> = ({ projectId, assignmentId, publicKey, phases, onContinue }) => {
  const access = useAnswerKeyAccess(projectId, assignmentId, publicKey);
  const { key: answerKey, checking: checkingAccess, problem, unlockedByReview, token, pending } = access;
  const { visible, teaser, lockedCount } = answerKey;
  const total = visible.length + lockedCount;
  const locked = lockedCount > 0 && !checkingAccess;

  return (
    <div className="px-5 sm:px-6 py-5">
      {locked && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="uppercase tracking-widest text-ld-fog">Kunci jawaban</span>
            <span className="text-ld-slate tabular-nums">{visible.length} dari {total} terbuka</span>
          </div>
          <div className="mt-1.5 flex gap-0.5" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i < visible.length ? 'bg-amber-400' : 'bg-ld-frost'}`} />
            ))}
          </div>
        </div>
      )}
      {unlockedByReview && (
        <p className="m-0 mb-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700">
          <Sparkles size={12} /> Terbuka lengkap lewat Review Portfolio
        </p>
      )}
      {problem && (
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <AlertCircle size={14} className="mt-px shrink-0" />
          <span className="flex-1">
            {problem === 'session_expired'
              ? 'Sesi login kamu berakhir. Masuk lagi untuk membuka kunci jawaban lengkap.'
              : 'Kunci jawaban lengkap gagal dimuat.'}
          </span>
          {problem === 'load_failed' && (
            <button type="button" onClick={access.retry} className="font-semibold text-rose-700 underline bg-transparent border-none cursor-pointer p-0 shrink-0">
              Coba lagi
            </button>
          )}
        </div>
      )}

      {answerKey.intro && <p className="m-0 mb-4 text-sm text-ld-slate leading-relaxed">{answerKey.intro}</p>}

      <ol className={`m-0 p-0 list-none divide-y divide-ld-frost/70 border border-ld-frost bg-white ${locked && teaser ? 'rounded-t-lg' : 'rounded-lg'}`}>
        {visible.map((item, idx) => (
          <motion.li
            key={item.title}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(idx * 0.04, 0.4) }}
            className="flex items-start gap-3 px-3.5 py-3"
          >
            <ItemNumber n={idx + 1} />
            <ItemBody item={item} />
          </motion.li>
        ))}
        {checkingAccess && lockedCount > 0 && (
          <li className="px-3.5 py-3 space-y-2" aria-label="Memuat">
            <span className="block h-3 w-2/3 rounded bg-ld-cloud animate-pulse" />
            <span className="block h-3 w-full rounded bg-ld-cloud animate-pulse" />
          </li>
        )}
      </ol>
      {locked && teaser && (
        // Half covered: the whole row (text and side borders) fades out with a
        // mask, so it dissolves into the page instead of ending on a white block.
        <div
          aria-hidden="true"
          className="flex items-start gap-3 px-3.5 pt-3 h-24 overflow-hidden border-x border-ld-frost bg-white select-none pointer-events-none [mask-image:linear-gradient(to_bottom,black_15%,transparent_95%)]"
        >
          <ItemNumber n={visible.length + 1} locked />
          <ItemBody item={{ ...teaser, detail: TEASER_DETAIL }} blurDetail />
        </div>
      )}

      {locked && !problem && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="-mt-2 relative">
          <Paywall projectId={projectId} lockedCount={lockedCount} token={token} pending={pending} phases={phases} onContinue={onContinue} />
        </motion.div>
      )}
    </div>
  );
};

export default AnswerKeyView;
