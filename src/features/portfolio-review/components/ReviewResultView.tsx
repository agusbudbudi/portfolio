import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Checkbox from '../../../components/common/Checkbox';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { track } from '../../../lib/analytics';
import { bookingPrefillUrl } from '../../mentoring/lib/bookingPrefill';
import {
  assignmentScores, canRequestRevision, overallScores, PRIORITY_LABELS, revisionDeadline, rubricGaps, VERDICT_LABELS,
} from '../../../lib/portfolioReview';
import type { ActionPriority, PhaseVerdict, PortfolioReviewDetail } from '../../../types/portfolioReview';
import { confirmAction } from '../../../store/useConfirmStore';
import { rateReview, requestReviewRevision, setReviewActionDone, setReviewBadgeHidden } from '../lib/portfolioReviewApi';
import RatingForm from './RatingForm';
import AnnotationNote from './AnnotationNote';
import SnapshotAssignment from './SnapshotAssignment';

// The learner's review result (mockups PR-Result / PR-Mobile): mentor summary,
// self vs mentor score, verdict per phase, notes per assignment and the
// action item checklist. Also shown read-only to the mentor and admins.

const VERDICT_TONE: Record<PhaseVerdict, string> = {
  ready: 'border-[#d5efe2] bg-[#f6faf8] text-emerald-700',
  almost: 'border-[#f7dcb4] bg-[#fffaf2] text-amber-800',
  redo: 'border-red-200 bg-red-50 text-red-700',
};
const PRIORITY_TONE: Record<ActionPriority, string> = { high: 'text-red-700', medium: 'text-amber-800', low: 'text-ld-slate' };
const COLLAPSED_COUNT = 2;

const ScoreBar: React.FC<{ label: string; value: number; strong?: boolean }> = ({ label, value, strong }) => (
  <div>
    <p className="m-0 mb-1.5 flex justify-between text-[13px]"><span>{label}</span><span className={strong ? 'font-bold text-ld-onyx' : 'font-semibold'}>{value}%</span></p>
    <span className="block h-2 rounded-full bg-[#e3e7ec] overflow-hidden" role="img" aria-label={`${label} ${value}%`}>
      <span className={`block h-2 ${strong ? 'bg-ld-violet' : 'bg-ld-fog'}`} style={{ width: `${value}%` }} />
    </span>
  </div>
);

interface Props {
  review: PortfolioReviewDetail;
  token: string;
  /** Reload the review after a status change (revision, close, rating). */
  onChanged?: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
}

/** What the learner can do next: revision round, close with a rating, rate later, badge. */
const ClosingPanel: React.FC<{ review: PortfolioReviewDetail; token: string; onChanged?: () => void }> = ({ review, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [mode, setMode] = useState<'idle' | 'close'>('idle');
  const [busy, setBusy] = useState(false);
  const [badgeHidden, setBadgeHidden] = useState(review.badgeHidden);
  // Time-based: read once when the panel mounts (lint-pure render).
  const [now] = useState(() => new Date().toISOString());
  const result = review.review!;

  const run = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try { await fn(); showSnackbar(message, 'success'); onChanged?.(); } catch (err) { showSnackbar(err instanceof Error ? err.message : 'Gagal.', 'error'); } finally { setBusy(false); }
  };

  if (review.status === 'reviewed') {
    const open = canRequestRevision(review.status, review.reviewedAt, now);
    if (mode === 'close') {
      return (
        <div className="rounded-xl border border-ld-frost bg-white p-4">
          <RatingForm
            submitLabel="Tutup review"
            busy={busy}
            onCancel={() => setMode('idle')}
            onSubmit={(rating, comment) => run(async () => {
              await rateReview(review.id, 'close', rating, comment, token);
              track('portfolio_review_closed', { project_id: review.projectId, rating, revised: false });
            }, 'Review ditutup. Terima kasih atas rating-nya.')}
          />
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-2.5">
        <p className="m-0 text-sm font-semibold text-ld-onyx">Revisi (1x, termasuk)</p>
        <p className="m-0 text-[13px] text-ld-slate leading-relaxed">
          {open
            ? `Kerjakan action item di simulator, lalu ajukan revisi sebelum ${formatDate(revisionDeadline(review.reviewedAt!))}. Mentor mengecek dalam 2 hari kerja.`
            : 'Masa revisi sudah lewat.'}
        </p>
        {open && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const done = result.actions.filter((a) => review.actionsDone[a.id]).length;
              if (!(await confirmAction({
                title: 'Ajukan revisi?',
                description: `Mentor akan membaca hasil project terbaru kamu di simulator. Revisi hanya 1x. ${done} dari ${result.actions.length} action item sudah kamu tandai selesai.`,
                confirmLabel: 'Ajukan revisi',
              }))) return;
              await run(async () => {
                await requestReviewRevision(review.id, token);
                track('portfolio_review_revision_requested', { project_id: review.projectId, actions_done: done, actions_total: result.actions.length });
              }, 'Revisi diajukan. Mentor akan mengecek dalam 2 hari kerja.');
            }}
            className="h-11 rounded-lg border-none bg-ld-midnight text-[15px] font-medium text-white cursor-pointer disabled:opacity-60"
          >
            Ajukan revisi
          </button>
        )}
        <button type="button" onClick={() => setMode('close')} className="h-10 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer hover:bg-ld-cloud">
          Tutup tanpa revisi
        </button>
      </div>
    );
  }

  if (review.status === 'revision_submitted') {
    return (
      <div className="rounded-xl border border-ld-frost bg-white p-4">
        <p className="m-0 text-sm font-semibold text-ld-onyx">Revisi sedang dicek</p>
        <p className="m-0 mt-1 text-[13px] text-ld-slate leading-relaxed">Mentor mengecek action item kamu paling lambat {formatDate(review.slaDueAt)}.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-3">
      {review.rating === null ? (
        <RatingForm
          submitLabel="Kirim rating"
          busy={busy}
          onSubmit={(rating, comment) => run(async () => {
            await rateReview(review.id, 'rating', rating, comment, token);
            track('portfolio_review_closed', { project_id: review.projectId, rating, revised: !!review.revisionResult });
          }, 'Terima kasih atas rating-nya.')}
        />
      ) : (
        <p className="m-0 text-sm text-ld-graphite">Rating kamu: <span className="font-semibold text-ld-onyx">{review.rating}/5</span></p>
      )}
      <div className="pt-3 border-t border-ld-frost">
        <Checkbox
          checked={!badgeHidden}
          disabled={busy}
          onChange={(on) => {
            setBadgeHidden(!on);
            void run(() => setReviewBadgeHidden(review.id, !on, token), on ? 'Badge ditampilkan di portfolio.' : 'Badge disembunyikan.');
          }}
          description="Tampil di portfolio QA Simulator publik kamu. Isi review tetap privat."
        >
          Tampilkan badge "Direview mentor"
        </Checkbox>
      </div>
    </div>
  );
};

const ReviewResultView: React.FC<Props> = ({ review, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const result = review.review!;
  const [actionsDone, setActionsDone] = useState(review.actionsDone);
  const [showAll, setShowAll] = useState(false);
  const isOwner = review.viewerRole === 'mentee';

  useEffect(() => {
    if (isOwner) track('portfolio_review_viewed', { project_id: review.projectId, round: 1 });
  }, [isOwner, review.projectId]);

  const scores = overallScores(review.snapshot, result);
  const gaps = rubricGaps(review.snapshot, result).slice(0, 2).map((g) => g.label);
  const annotated = review.snapshot.phases.flatMap((p) => p.assignments.map((a) => ({ phase: p, assignment: a })))
    .filter(({ assignment }) => result.annotations.some((n) => n.assignmentId === assignment.id));
  const shown = showAll ? annotated : annotated.slice(0, COLLAPSED_COUNT);
  const hiddenNotes = annotated.slice(COLLAPSED_COUNT).reduce((n, { assignment }) => n + result.annotations.filter((x) => x.assignmentId === assignment.id).length, 0);
  const doneCount = result.actions.filter((a) => actionsDone[a.id]).length;

  const toggle = async (actionId: string, done: boolean, priority: ActionPriority) => {
    const previous = actionsDone;
    setActionsDone((cur) => {
      const next = { ...cur };
      if (done) next[actionId] = new Date().toISOString(); else delete next[actionId];
      return next;
    });
    try {
      setActionsDone(await setReviewActionDone(review.id, actionId, done, token));
      if (done) track('portfolio_review_action_done', { project_id: review.projectId, priority });
    } catch (err) {
      setActionsDone(previous);
      showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Ringkasan review" className="flex flex-wrap gap-6">
        <div className="flex-[999_1_380px] min-w-0 flex flex-col gap-3">
          <p className="m-0 text-[13px] text-ld-slate">Direview oleh <span className="font-semibold text-ld-onyx">{review.mentorName}</span></p>
          <p className="m-0 text-[15px] leading-[1.7] text-ld-graphite whitespace-pre-wrap">{result.summary}</p>
        </div>
        <div className="flex-[1_1_240px] rounded-xl bg-ld-cloud p-4 flex flex-col gap-3 self-start">
          <p className="m-0 text-xs font-semibold text-ld-slate">Skor rubric</p>
          <ScoreBar label="Penilaian kamu" value={scores.self} />
          <ScoreBar label="Penilaian mentor" value={scores.mentor} strong />
          {gaps.length > 0 && <p className="m-0 text-xs text-ld-slate leading-relaxed">Selisih terbesar: {gaps.join(', ')}.</p>}
        </div>
        <div className="basis-full grid gap-2.5 grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          {review.snapshot.phases.map((p) => {
            const verdict = result.verdicts[p.id];
            return (
              <div key={p.id} className={`rounded-[10px] border px-3.5 py-3 ${verdict ? VERDICT_TONE[verdict] : 'border-ld-frost'}`}>
                <p className="m-0 text-xs text-ld-slate">{p.title}</p>
                <p className="m-0 mt-1 text-sm font-semibold">{verdict ? VERDICT_LABELS[verdict] : '-'}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap gap-5 items-start">
        <section aria-labelledby="review-notes" className="flex-[999_1_440px] min-w-0 flex flex-col gap-3">
          <h2 id="review-notes" className="m-0 text-base font-semibold text-ld-onyx">Catatan per assignment</h2>
          {annotated.length === 0 && <p className="m-0 text-sm text-ld-fog">Tidak ada catatan.</p>}
          {shown.map(({ phase, assignment }) => {
            const s = assignmentScores(assignment, result);
            return (
              <details key={assignment.id} className="group rounded-xl border border-ld-frost bg-white p-4" open>
                <summary className="flex flex-wrap items-baseline justify-between gap-2 cursor-pointer list-none">
                  <span>
                    <span className="block text-xs text-ld-slate">{phase.title}</span>
                    <span className="block text-[15px] font-semibold text-ld-onyx">{assignment.title}</span>
                  </span>
                  <span className="text-xs text-ld-slate">Kamu {s.self}% · Mentor {s.mentor}%</span>
                </summary>
                <div className="mt-3 flex flex-col gap-2.5">
                  {result.annotations.filter((n) => n.assignmentId === assignment.id).map((n) => (
                    <AnnotationNote key={n.id} annotation={n} assignment={assignment} />
                  ))}
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[13px] font-medium text-ld-violet">Lihat karya yang kamu ajukan</summary>
                    <div className="mt-3"><SnapshotAssignment assignment={assignment} /></div>
                  </details>
                </div>
              </details>
            );
          })}
          {!showAll && annotated.length > COLLAPSED_COUNT && (
            <button type="button" onClick={() => setShowAll(true)} className="h-12 rounded-xl border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:bg-ld-cloud">
              Tampilkan {annotated.length - COLLAPSED_COUNT} assignment lain ({hiddenNotes} catatan)
            </button>
          )}
        </section>

        <aside aria-labelledby="review-actions" className="flex-[1_1_300px] flex flex-col gap-3 lg:sticky lg:top-20">
          <div className="rounded-xl border border-ld-frost bg-white p-4">
            <div className="flex justify-between items-baseline">
              <h2 id="review-actions" className="m-0 text-base font-semibold text-ld-onyx">Action item</h2>
              <span className="text-[13px] text-ld-slate">{doneCount} dari {result.actions.length} selesai</span>
            </div>
            <ul className="m-0 mt-2 p-0 list-none">
              {result.actions.map((a) => (
                <li key={a.id} className="py-3 border-t border-ld-frost first:border-t-0">
                  <Checkbox checked={!!actionsDone[a.id]} disabled={!isOwner} onChange={(on) => toggle(a.id, on, a.priority)}>
                    <span className={actionsDone[a.id] ? 'text-ld-steel line-through' : 'text-ld-onyx'}>{a.text}</span>
                  </Checkbox>
                  <span className="flex flex-wrap gap-3 mt-1 pl-7 text-xs">
                    <span className={`font-semibold ${PRIORITY_TONE[a.priority]}`}>{PRIORITY_LABELS[a.priority]}</span>
                    {review.revisionResult && (
                      <span className={`font-semibold ${review.revisionResult.actions[a.id] ? 'text-emerald-700' : 'text-ld-slate'}`}>
                        Mentor: {review.revisionResult.actions[a.id] ? 'sudah' : 'belum'}
                      </span>
                    )}
                    {a.link && (a.link.startsWith('/')
                      ? <Link to={a.link} className="text-ld-violet">Buka materi</Link>
                      : <a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className="text-ld-violet">Buka materi</a>)}
                  </span>
                </li>
              ))}
            </ul>
            {review.revisionResult?.note && (
              <p className="m-0 mt-2 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-graphite leading-relaxed whitespace-pre-wrap">
                <span className="block text-xs font-semibold text-ld-slate mb-0.5">Catatan revisi dari mentor</span>{review.revisionResult.note}
              </p>
            )}
          </div>
          {isOwner && <ClosingPanel review={review} token={token} onChanged={onChanged} />}
          {isOwner && (
            <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-2.5">
              <p className="m-0 text-sm font-semibold text-ld-onyx">Mau bahas langsung?</p>
              <p className="m-0 text-[13px] text-ld-slate leading-relaxed">Booking sesi 1:1 dengan mentor. Topik Review Portfolio sudah terisi.</p>
              <Link
                to={bookingPrefillUrl('simulator', review.product)}
                onClick={() => track('portfolio_review_booking_clicked', { mentor_id: review.mentorId })}
                className="inline-flex items-center justify-center h-10 rounded-lg border border-ld-frost text-sm font-medium text-ld-graphite no-underline hover:bg-ld-cloud"
              >
                Booking sesi
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ReviewResultView;
