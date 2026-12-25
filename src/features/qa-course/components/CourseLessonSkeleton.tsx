import React from 'react';

const BAR = 'rounded-full bg-ld-cloud';

// Line widths of the placeholder paragraphs: varied so it reads as text.
const PARAGRAPHS = [
  ['w-full', 'w-full', 'w-11/12', 'w-2/3'],
  ['w-full', 'w-10/12', 'w-full', 'w-1/2'],
  ['w-full', 'w-full', 'w-3/4'],
];

/** Title, meta row and thumbnail, shaped like the article head. */
const HeadSkeleton: React.FC = () => (
  <>
    <div className={`${BAR} h-8 w-4/5 mb-2`} />
    <div className={`${BAR} h-8 w-1/2 mb-5`} />
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="h-6 w-24 rounded-md bg-ld-cloud" />
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-full bg-ld-cloud" />
        <div className="space-y-1.5">
          <div className={`${BAR} h-3 w-28`} />
          <div className={`${BAR} h-2.5 w-44`} />
        </div>
      </div>
    </div>
    <div className="w-full aspect-video rounded-xl bg-ld-cloud mb-8" />
  </>
);

/** Shaped like the article body. */
const BodySkeleton: React.FC = () => (
  <div className="space-y-8">
    {PARAGRAPHS.map((lines, i) => (
      <div key={i} className="space-y-3">
        {i === 1 && <div className={`${BAR} h-5 w-2/5 mb-5`} />}
        {lines.map((w, j) => <div key={j} className={`${BAR} h-3.5 ${w}`} />)}
      </div>
    ))}
  </div>
);

interface CourseLessonSkeletonProps {
  /** The real article head once the article is in; a placeholder before that. */
  head?: React.ReactNode;
}

/**
 * Loading state of a course lesson, in the same grid as the loaded lesson
 * (sidebar on lg, position card on smaller screens), so nothing jumps when
 * the lesson appears. Used while the article loads and again while the
 * course progress loads.
 */
const CourseLessonSkeleton: React.FC<CourseLessonSkeletonProps> = ({ head }) => (
  <div
    role="status"
    aria-label="Memuat lesson…"
    className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12"
  >
    <aside aria-hidden="true" className="hidden lg:block animate-pulse motion-reduce:animate-none">
      <div className={`${BAR} h-3.5 w-36`} />
      <div className={`${BAR} h-2.5 w-20 mt-6`} />
      <div className={`${BAR} h-5 w-56 mt-2.5`} />
      <div className={`${BAR} h-1.5 w-full mt-5`} />
      <div className="mt-7 space-y-6">
        {[3, 4].map((count, m) => (
          <div key={m}>
            <div className={`${BAR} h-3 w-40 mb-4`} />
            <div className="space-y-3.5">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-ld-cloud shrink-0" />
                  <div className={`${BAR} h-3 ${i % 2 ? 'w-3/5' : 'w-4/5'}`} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>

    <div className="min-w-0 max-w-3xl">
      <div aria-hidden="true" className="lg:hidden animate-pulse motion-reduce:animate-none">
        <div className={`${BAR} h-3.5 w-36 mb-6`} />
        <div className="flex items-center justify-between gap-3 mb-6 px-4 py-3 rounded-xl border border-ld-frost bg-ld-cloud/60">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="h-2.5 w-32 rounded-full bg-ld-frost" />
            <div className="h-2.5 w-52 max-w-full rounded-full bg-ld-frost" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-white border border-ld-frost shrink-0" />
        </div>
      </div>
      <div aria-hidden="true" className={`hidden lg:block ${BAR} h-3 w-60 mb-4 animate-pulse motion-reduce:animate-none`} />

      {head ?? <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none"><HeadSkeleton /></div>}
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <BodySkeleton />
      </div>
    </div>
  </div>
);

export default CourseLessonSkeleton;
