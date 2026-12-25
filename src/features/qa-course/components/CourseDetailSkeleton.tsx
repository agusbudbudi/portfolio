import React from 'react';

const BAR = 'block rounded-full bg-ld-frost';
const PULSE = 'animate-pulse motion-reduce:animate-none';

/**
 * Loading state of /courses/:slug in the page's own grid (hero copy left,
 * photo right, then the outline and the side card), so the page doesn't jump
 * from a centred spinner to the hero, and a missing course doesn't flash one.
 */
const CourseDetailSkeleton: React.FC = () => (
  <div role="status" aria-label="Memuat course…" className="font-ld-sans pb-16">
    <div className="bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
      <div aria-hidden="true" className={`max-w-[1200px] mx-auto px-4 sm:px-6 pt-20 md:pt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end ${PULSE}`}>
        <div className="lg:col-span-7 self-center lg:pb-16">
          <span className={`${BAR} h-3 w-40 mb-5`} />
          <span className="block h-6 w-24 rounded-md bg-ld-lilac" />
          <span className={`${BAR} h-9 sm:h-11 w-3/4 mt-4`} />
          <span className={`${BAR} h-3.5 w-full max-w-2xl mt-6 bg-ld-cloud`} />
          <span className={`${BAR} h-3.5 w-11/12 max-w-2xl mt-2.5 bg-ld-cloud`} />
          <span className={`${BAR} h-3.5 w-2/3 max-w-2xl mt-2.5 bg-ld-cloud`} />
          <span className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
            {[0, 1, 2, 3].map((i) => <span key={i} className="block h-4 w-20 rounded-full bg-ld-cloud" />)}
          </span>
          <span className="mt-7 block h-11 w-48 rounded-lg bg-ld-lilac" />
        </div>
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <span className="block h-[340px] sm:h-[440px] lg:h-[372px] xl:h-[440px] w-[260px] sm:w-[320px] rounded-t-[999px] bg-gradient-to-b from-ld-lilac to-ld-cloud/40" />
        </div>
      </div>
    </div>

    <div aria-hidden="true" className={`max-w-[1200px] mx-auto px-4 sm:px-6 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-10 ${PULSE}`}>
      <div className="lg:col-span-2">
        <span className={`${BAR} h-6 w-48`} />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-ld-frost bg-white p-4 sm:p-5">
              <span className="block h-10 w-10 shrink-0 rounded-lg bg-ld-cloud" />
              <span className="flex-1 min-w-0">
                <span className={`${BAR} h-4 w-1/2`} />
                <span className={`${BAR} h-3 w-1/3 mt-2.5 bg-ld-cloud`} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-ld-frost bg-white p-6 self-start">
        <span className={`${BAR} h-5 w-2/3`} />
        <div className="mt-5 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="block h-9 w-9 shrink-0 rounded-lg bg-ld-cloud" />
              <span className="flex-1">
                <span className={`${BAR} h-3.5 w-24`} />
                <span className={`${BAR} h-3 w-full mt-2 bg-ld-cloud`} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default CourseDetailSkeleton;
