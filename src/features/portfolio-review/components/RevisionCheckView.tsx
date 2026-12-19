import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import TabToggle from '../../../components/common/TabToggle';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { confirmAction } from '../../../store/useConfirmStore';
import { PRIORITY_LABELS, REVISION_NOTE_MAX, snapshotAssignments, snapshotChanges } from '../../../lib/portfolioReview';
import type { ActionPriority, PortfolioReviewDetail, ReviewAnnotation, ReviewSnapshotAssignment } from '../../../types/portfolioReview';
import { submitRevisionCheck } from '../lib/portfolioReviewApi';
import AnnotationNote from './AnnotationNote';
import SnapshotAssignment from './SnapshotAssignment';
import { REVIEW_SPLIT } from '../lib/reviewLayout';

// The revision round, mentor side: each action item with whether the learner
// ticked it and a done / not yet mark, a closing note, and the resubmitted
// work per assignment: what changed since the review (rows flagged), the
// earlier notes, and a before/after toggle.

interface Props {
  review: PortfolioReviewDetail;
  token: string;
  onDone: () => void;
}

const PRIORITY_TONE: Record<ActionPriority, string> = {
  high: 'border-red-200 bg-red-50 text-red-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  low: 'border-ld-frost bg-ld-cloud text-ld-slate',
};
const PRIORITY_ORDER: ActionPriority[] = ['high', 'medium', 'low'];

const RevisedAssignment: React.FC<{
  assignment: ReviewSnapshotAssignment;
  before: ReviewSnapshotAssignment | undefined;
  phaseTitle: string;
  change: ReturnType<typeof snapshotChanges>[string] | undefined;
  notes: ReviewAnnotation[];
}> = ({ assignment, before, phaseTitle, change, notes }) => {
  const [view, setView] = useState<'after' | 'before'>('after');
  const [open, setOpen] = useState(!!change?.changed || notes.length > 0);
  const changedRows = change ? Object.keys(change.rows).length : 0;

  return (
    <article className="rounded-xl border border-ld-frost bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full flex flex-wrap items-start justify-between gap-2 px-4 py-3.5 border-none bg-transparent text-left cursor-pointer"
      >
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ld-slate">{phaseTitle}</span>
          <span className="block mt-0.5 text-[15px] font-semibold text-ld-onyx">{assignment.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs">
          {change?.changed ? (
            <span className="px-2 py-0.5 rounded-md border border-[#9fd0ff] bg-[#eef7ff] font-medium text-[#1f6fbf]">
              Diubah{changedRows > 0 ? ` · ${changedRows} baris` : ''}{change.removedRows > 0 ? ` · ${change.removedRows} dihapus` : ''}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md border border-ld-frost bg-ld-cloud text-ld-slate">Tidak berubah</span>
          )}
          {notes.length > 0 && <span className="px-2 py-0.5 rounded-md border border-ld-frost text-ld-slate">{notes.length} catatan</span>}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 flex flex-col gap-3">
          {notes.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-slate">Catatan kamu sebelumnya</p>
              {notes.map((n) => <AnnotationNote key={n.id} annotation={n} assignment={before ?? assignment} />)}
            </div>
          )}
          {before && change?.changed && (
            <TabToggle
              label={`Versi ${assignment.title}`}
              animate={false}
              value={view}
              onChange={setView}
              options={[{ value: 'after', label: 'Setelah revisi' }, { value: 'before', label: 'Sebelum revisi' }]}
            />
          )}
          {view === 'before' && before ? (
            <SnapshotAssignment assignment={before} />
          ) : (
            <SnapshotAssignment
              assignment={assignment}
              rowClassName={(i) => (change?.rows[i] ? 'border-[#9fd0ff] bg-[#f7fbff]' : 'border-ld-frost')}
              renderRowAside={(i) => change?.rows[i] && (
                <span className="shrink-0 px-2 py-0.5 rounded-md border border-[#9fd0ff] bg-white text-[11px] font-semibold text-[#1f6fbf]">
                  {change.rows[i] === 'new' ? 'Baru' : 'Diubah'}
                </span>
              )}
            />
          )}
        </div>
      )}
    </article>
  );
};

const RevisionCheckView: React.FC<Props> = ({ review, token, onDone }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const result = review.review!;
  const [marks, setMarks] = useState<Record<string, boolean | undefined>>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const snapshot = review.revisionSnapshot ?? review.snapshot;
  const changes = useMemo(() => (review.revisionSnapshot ? snapshotChanges(review.snapshot, review.revisionSnapshot) : {}), [review.snapshot, review.revisionSnapshot]);
  const beforeById = useMemo(() => new Map(snapshotAssignments(review.snapshot).map((a) => [a.id, a])), [review.snapshot]);
  const actions = [...result.actions].sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority));
  const marked = result.actions.filter((a) => marks[a.id] !== undefined).length;
  const allMarked = marked === result.actions.length;
  const menteeTicked = result.actions.filter((a) => review.actionsDone[a.id]).length;
  const changedCount = Object.values(changes).filter((c) => c.changed).length;
  const totalAssignments = snapshotAssignments(snapshot).length;

  const send = async () => {
    if (!(await confirmAction({ title: 'Selesaikan revisi?', description: 'Review ditutup dan mentee langsung melihat hasil cek kamu.', confirmLabel: 'Selesaikan' }))) return;
    setBusy(true);
    try {
      await submitRevisionCheck(review.id, { actions: Object.fromEntries(result.actions.map((a) => [a.id, marks[a.id] === true])), note }, token);
      showSnackbar('Revisi selesai dicek. Review ditutup.', 'success');
      onDone();
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <ul aria-label="Ringkasan revisi" className="m-0 p-0 list-none grid gap-2.5 grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
        {[
          { label: 'Action item dicentang mentee', value: `${menteeTicked}/${result.actions.length}` },
          { label: 'Assignment diubah', value: `${changedCount}/${totalAssignments}` },
          { label: 'Sudah kamu cek', value: `${marked}/${result.actions.length}` },
        ].map((x) => (
          <li key={x.label} className="rounded-xl border border-ld-frost bg-ld-cloud/50 px-4 py-3">
            <span className="block text-xl font-semibold text-ld-onyx tabular-nums">{x.value}</span>
            <span className="block text-xs text-ld-slate">{x.label}</span>
          </li>
        ))}
      </ul>

      <div className={`${REVIEW_SPLIT} items-start`}>
        <section aria-label="Hasil revisi" className="min-w-0 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-base font-semibold text-ld-onyx">Karya setelah revisi</h2>
            {changedCount > 0 && changedCount < totalAssignments && (
              <TabToggle
                label="Assignment yang ditampilkan"
                animate={false}
                value={onlyChanged ? 'changed' : 'all'}
                onChange={(v) => setOnlyChanged(v === 'changed')}
                options={[{ value: 'all', label: 'Semua', count: totalAssignments }, { value: 'changed', label: 'Yang diubah', count: changedCount }]}
              />
            )}
          </div>
          {snapshot.phases.flatMap((p) => p.assignments.map((a) => ({ p, a })))
            .filter(({ a }) => !onlyChanged || changes[a.id]?.changed)
            .map(({ p, a }) => (
              <RevisedAssignment
                key={a.id}
                assignment={a}
                before={beforeById.get(a.id)}
                phaseTitle={p.title}
                change={changes[a.id]}
                notes={result.annotations.filter((n) => n.assignmentId === a.id)}
              />
            ))}
        </section>

        <aside aria-labelledby="revision-actions" className="min-w-0 rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-3 lg:sticky lg:top-20">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="revision-actions" className="m-0 text-base font-semibold text-ld-onyx">Cek action item</h2>
            <span className="text-[13px] text-ld-slate">{marked}/{result.actions.length} dicek</span>
          </div>
          <span className="block h-1.5 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
            <span className="block h-1.5 bg-ld-violet transition-[width]" style={{ width: `${result.actions.length ? (marked / result.actions.length) * 100 : 0}%` }} />
          </span>
          <p className="m-0 text-xs text-ld-slate leading-relaxed">
            Bandingkan dengan karya di samping, lalu tandai setiap action item. Centang mentee hanya klaim mereka.
          </p>
          {marked === 0 && menteeTicked > 0 && (
            <button
              type="button"
              onClick={() => setMarks(Object.fromEntries(result.actions.map((a) => [a.id, !!review.actionsDone[a.id]])))}
              className="self-start p-0 border-none bg-transparent text-xs font-medium text-ld-violet underline cursor-pointer"
            >
              Isi sesuai centang mentee, lalu periksa satu per satu
            </button>
          )}
          <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
            {actions.map((a) => {
              const ticked = !!review.actionsDone[a.id];
              const mark = marks[a.id];
              return (
                <li key={a.id} className={`rounded-xl border p-3 ${mark === undefined ? 'border-ld-frost' : mark ? 'border-emerald-200 bg-emerald-50/40' : 'border-ld-ash bg-ld-cloud/50'}`}>
                  <p className="m-0 text-sm leading-snug text-ld-onyx">{a.text}</p>
                  <span className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                    <span className={`px-2 py-0.5 rounded-md border font-semibold ${PRIORITY_TONE[a.priority]}`}>{PRIORITY_LABELS[a.priority]}</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium ${ticked ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-ld-frost bg-white text-ld-slate'}`}>
                      {ticked && <Check size={11} strokeWidth={3} aria-hidden="true" />}Mentee: {ticked ? 'selesai' : 'belum'}
                    </span>
                    {a.link && (a.link.startsWith('/')
                      ? <Link to={a.link} className="inline-flex items-center gap-0.5 font-medium text-ld-violet no-underline hover:underline">Materi<ArrowUpRight size={11} aria-hidden="true" /></Link>
                      : <a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-0.5 font-medium text-ld-violet no-underline hover:underline">Materi<ArrowUpRight size={11} aria-hidden="true" /></a>)}
                  </span>
                  <fieldset className="m-0 mt-2.5 p-0 border-none grid grid-cols-2 gap-1.5">
                    <legend className="sr-only">Hasil untuk: {a.text}</legend>
                    {([true, false] as const).map((v) => (
                      <label
                        key={String(v)}
                        className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border text-[13px] cursor-pointer transition-colors ${
                          mark === v
                            ? (v ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold' : 'border-ld-ash bg-white text-ld-onyx font-semibold')
                            : 'border-ld-frost bg-white text-ld-graphite hover:bg-ld-cloud'
                        }`}
                      >
                        <input type="radio" className="sr-only" name={`mark-${a.id}`} checked={mark === v} onChange={() => setMarks({ ...marks, [a.id]: v })} />
                        {mark === v && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                        {v ? 'Sudah dikerjakan' : 'Belum'}
                      </label>
                    ))}
                  </fieldset>
                </li>
              );
            })}
          </ul>
          <label className="block">
            <span className="block text-sm font-semibold text-ld-onyx">Catatan penutup <span className="font-normal text-ld-slate">(opsional)</span></span>
            <span className="block mb-1.5 text-xs text-ld-slate">Apresiasi progresnya dan satu saran untuk langkah berikutnya.</span>
            <textarea
              rows={4}
              maxLength={REVISION_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full box-border px-3 py-2.5 rounded-lg border border-ld-frost text-[13px] leading-relaxed text-ld-onyx font-[inherit] resize-y focus:outline-2 focus:outline-ld-violet"
            />
            <span className="block mt-1 text-right text-[11px] text-ld-slate">{note.length}/{REVISION_NOTE_MAX}</span>
          </label>
          <button type="button" disabled={!allMarked || busy} onClick={send} className="h-11 rounded-lg border-none bg-ld-midnight text-[15px] font-medium text-white cursor-pointer disabled:bg-ld-ash disabled:cursor-not-allowed">
            {busy ? 'Menyimpan…' : 'Selesaikan revisi'}
          </button>
          {!allMarked && <p className="m-0 -mt-1 text-xs text-ld-slate text-center">{result.actions.length - marked} action item belum ditandai.</p>}
        </aside>
      </div>
    </div>
  );
};

export default RevisionCheckView;
