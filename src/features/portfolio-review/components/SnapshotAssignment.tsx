import React from 'react';
import type { ReviewSnapshotAssignment } from '../../../types/portfolioReview';

// The learner's frozen answer for one assignment: free text, a link, or list
// rows (test cases, bug reports). `renderRowAside` adds per-row controls (the
// mentor's "+ Catatan"), `renderRowFooter` content under a row (its notes) and
// `rowClassName` highlights rows.

interface Props {
  assignment: ReviewSnapshotAssignment;
  renderRowAside?: (index: number) => React.ReactNode;
  renderRowFooter?: (index: number) => React.ReactNode;
  rowClassName?: (index: number) => string;
}

const SnapshotAssignment: React.FC<Props> = ({ assignment, renderRowAside, renderRowFooter, rowClassName }) => {
  const { content, fields } = assignment;
  const items = content.items ?? [];
  const hasAnything = !!content.text?.trim() || !!content.url?.trim() || items.length > 0;
  if (!hasAnything) return <p className="m-0 text-sm text-ld-fog">Tidak ada jawaban.</p>;

  return (
    <div className="flex flex-col gap-3">
      {content.text?.trim() && <p className="m-0 text-sm text-ld-graphite leading-relaxed whitespace-pre-wrap break-words">{content.text}</p>}
      {content.url?.trim() && (
        <a href={content.url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm text-ld-violet break-all">{content.url}</a>
      )}
      {items.length > 0 && (
        <ol className="m-0 p-0 list-none flex flex-col gap-2.5">
          {items.map((item, index) => {
            const [first, ...rest] = fields ?? Object.keys(item).map((id) => ({ id, label: id }));
            return (
              <li key={index} className={`rounded-xl border bg-white px-4 py-3 ${rowClassName?.(index) ?? 'border-ld-frost'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 text-[11px] font-semibold tracking-wide text-ld-slate">BARIS {index + 1}</p>
                    {first && <p className="m-0 mt-0.5 text-sm font-semibold text-ld-onyx break-words">{item[first.id] || '-'}</p>}
                  </div>
                  {renderRowAside?.(index)}
                </div>
                {rest.filter((f) => item[f.id]?.trim()).length > 0 && (
                  <dl className="m-0 mt-2 grid gap-1 text-[13px] leading-relaxed">
                    {rest.filter((f) => item[f.id]?.trim()).map((f) => (
                      <div key={f.id} className="min-w-0">
                        <dt className="inline text-ld-slate">{f.label}: </dt>
                        <dd className="inline m-0 text-ld-graphite whitespace-pre-wrap break-words">{item[f.id]}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {renderRowFooter?.(index)}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};

export default SnapshotAssignment;
