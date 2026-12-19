import React from 'react';
import type { AnnotationKind, ReviewAnnotation, ReviewSnapshotAssignment } from '../../../types/portfolioReview';
import { ANNOTATION_LABELS } from '../../../lib/portfolioReview';
import AnnotationKindIcon from './AnnotationKindIcon';

const ANNOTATION_TONE: Record<AnnotationKind, { box: string; chip: string }> = {
  praise: { box: 'bg-[#f6faf8] border-emerald-400', chip: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  issue: { box: 'bg-[#fffaf2] border-amber-400', chip: 'border-amber-200 bg-amber-50 text-amber-800' },
  suggestion: { box: 'bg-[#f7f8ff] border-indigo-400', chip: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
};

/** "Baris 3 · <first field>" or "Seluruh assignment". */
function annotationAnchor(annotation: ReviewAnnotation, assignment?: ReviewSnapshotAssignment): string {
  if (annotation.itemIndex === null) return 'Seluruh assignment';
  const row = assignment?.content.items?.[annotation.itemIndex];
  const firstField = assignment?.fields?.[0]?.id;
  const title = row && firstField ? row[firstField] : '';
  return `Baris ${annotation.itemIndex + 1}${title ? ` · ${title}` : ''}`;
}

interface Props {
  annotation: ReviewAnnotation;
  assignment?: ReviewSnapshotAssignment;
  actions?: React.ReactNode;
  /** Shown right under its row: the "Baris n" anchor would only repeat it. */
  hideAnchor?: boolean;
}

const AnnotationNote: React.FC<Props> = ({ annotation, assignment, actions, hideAnchor }) => {
  const tone = ANNOTATION_TONE[annotation.kind];
  return (
    <div className={`rounded-none border-0 border-l-[3px] border-solid px-3.5 py-3 text-[13px] leading-relaxed text-ld-graphite ${tone.box}`}>
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span className={`inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-md border text-[11px] font-semibold ${tone.chip}`}><AnnotationKindIcon kind={annotation.kind} />{ANNOTATION_LABELS[annotation.kind]}</span>
        {!hideAnchor && <span className="text-xs text-ld-slate truncate max-w-[260px]">{annotationAnchor(annotation, assignment)}</span>}
        {actions && <span className="ml-auto flex gap-1">{actions}</span>}
      </div>
      <p className="m-0 whitespace-pre-wrap break-words">{annotation.body}</p>
    </div>
  );
};

export default AnnotationNote;
