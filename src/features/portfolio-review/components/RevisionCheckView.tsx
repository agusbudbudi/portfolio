import React, { useState } from 'react';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { confirmAction } from '../../../store/useConfirmStore';
import { PRIORITY_LABELS, REVISION_NOTE_MAX, snapshotAssignments } from '../../../lib/portfolioReview';
import type { PortfolioReviewDetail } from '../../../types/portfolioReview';
import { submitRevisionCheck } from '../lib/portfolioReviewApi';
import AnnotationNote from './AnnotationNote';
import SnapshotAssignment from './SnapshotAssignment';

// The revision round, mentor side: each action item next to whether the
// learner ticked it, a done / not yet mark, a closing note, and the
// resubmitted work per assignment (with the mentor's earlier notes beside it).

interface Props {
  review: PortfolioReviewDetail;
  token: string;
  onDone: () => void;
}

const RevisionCheckView: React.FC<Props> = ({ review, token, onDone }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const result = review.review!;
  const [marks, setMarks] = useState<Record<string, boolean | undefined>>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const snapshot = review.revisionSnapshot ?? review.snapshot;
  const allMarked = result.actions.every((a) => marks[a.id] !== undefined);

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
    <div className="flex flex-wrap gap-4 items-start">
      <section aria-labelledby="revision-actions" className="flex-[1_1_340px] lg:max-w-[440px] rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-3 lg:sticky lg:top-20">
        <h2 id="revision-actions" className="m-0 text-base font-semibold text-ld-onyx">Cek action item</h2>
        <ul className="m-0 p-0 list-none flex flex-col gap-3">
          {result.actions.map((a) => (
            <li key={a.id} className="rounded-xl border border-ld-frost p-3">
              <p className="m-0 text-sm text-ld-onyx">{a.text}</p>
              <p className="m-0 mt-0.5 text-xs text-ld-slate">
                {PRIORITY_LABELS[a.priority]} · mentee: {review.actionsDone[a.id] ? 'sudah ditandai selesai' : 'belum ditandai'}
              </p>
              <fieldset className="m-0 mt-2 p-0 border-none flex gap-1.5">
                <legend className="sr-only">Hasil untuk: {a.text}</legend>
                {([true, false] as const).map((v) => (
                  <label key={String(v)} className={`inline-flex items-center h-9 px-3 rounded-full border text-[13px] cursor-pointer ${marks[a.id] === v ? (v ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold' : 'border-ld-ash bg-ld-cloud text-ld-onyx font-semibold') : 'border-ld-frost text-ld-graphite'}`}>
                    <input type="radio" className="sr-only" name={`mark-${a.id}`} checked={marks[a.id] === v} onChange={() => setMarks({ ...marks, [a.id]: v })} />
                    {v ? 'Sudah' : 'Belum'}
                  </label>
                ))}
              </fieldset>
            </li>
          ))}
        </ul>
        <label className="block">
          <span className="block mb-1 text-sm font-semibold text-ld-onyx">Catatan penutup (opsional)</span>
          <textarea
            rows={4}
            maxLength={REVISION_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full box-border px-3 py-2.5 rounded-lg border border-ld-frost text-[13px] text-ld-onyx font-[inherit] resize-y focus:outline-2 focus:outline-ld-violet"
          />
        </label>
        <button type="button" disabled={!allMarked || busy} onClick={send} className="h-11 rounded-lg border-none bg-ld-midnight text-[15px] font-medium text-white cursor-pointer disabled:bg-ld-ash disabled:cursor-not-allowed">
          {busy ? 'Menyimpan…' : 'Selesaikan revisi'}
        </button>
        {!allMarked && <p className="m-0 text-xs text-ld-slate">Tandai setiap action item dulu.</p>}
      </section>

      <section aria-label="Hasil revisi" className="flex-[999_1_440px] min-w-0 flex flex-col gap-3">
        <h2 className="m-0 text-base font-semibold text-ld-onyx">Karya setelah revisi</h2>
        {snapshotAssignments(snapshot).map((a) => {
          const notes = result.annotations.filter((n) => n.assignmentId === a.id);
          return (
            <details key={a.id} className="rounded-xl border border-ld-frost bg-white p-4" open={notes.length > 0}>
              <summary className="cursor-pointer text-[15px] font-semibold text-ld-onyx">{a.title}{notes.length > 0 && <span className="ml-2 text-xs font-normal text-ld-slate">{notes.length} catatan sebelumnya</span>}</summary>
              <div className="mt-3 flex flex-col gap-3">
                {notes.map((n) => <AnnotationNote key={n.id} annotation={n} />)}
                <SnapshotAssignment assignment={a} />
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
};

export default RevisionCheckView;
