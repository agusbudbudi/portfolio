import React from 'react';
import { Bone } from '../../admin/components/shared/DashboardSkeletons';
import { ADMIN_CARD, ADMIN_CARD_BODY } from '../../admin/components/shared/adminCard';

// Loading placeholders for the Review Mentor pages, each laid out like the
// page it stands in for so nothing jumps when the data arrives.

const Status: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = '' }) => (
  <div role="status" aria-busy="true" aria-label={label} className={className}>{children}</div>
);

/** DashboardCard header: optional back button, eyebrow, title (+ status chip). */
const CardHeader: React.FC<{ back?: boolean; chip?: boolean; eyebrow?: boolean; right?: boolean }> = ({ back, chip, eyebrow = true, right }) => (
  <div className="flex items-center gap-3.5 px-4 py-4 md:px-6 border-b border-ld-frost">
    {back && <Bone className="w-8 h-8 rounded-lg shrink-0" />}
    <div className="flex-1 flex flex-col gap-2 min-w-0">
      {eyebrow && <Bone className="h-3 w-24" />}
      <div className="flex items-center gap-2">
        <Bone className="h-5 w-44" />
        {chip && <Bone className="h-5 w-20 rounded-md" />}
      </div>
    </div>
    {right && <Bone className="h-4 w-16" />}
  </div>
);

/** One ReviewRow: phone thumbnail, title + chip, meta row, divider, next step + progress. */
const RowSkeleton: React.FC = () => (
  <div className="flex items-stretch rounded-xl border border-ld-frost overflow-hidden">
    <Bone className="w-[96px] sm:w-[108px] min-h-[104px] rounded-none shrink-0" />
    <div className="flex-1 min-w-0 p-3.5 md:p-4 flex flex-col">
      <div className="flex items-center gap-2"><Bone className="h-4 w-24" /><Bone className="h-4 w-20 rounded-md" /></div>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <span className="flex items-center gap-2"><Bone className="w-6 h-6 rounded-full" /><Bone className="h-3.5 w-32" /></span>
        <span className="flex items-center gap-2"><Bone className="w-5 h-5 rounded" /><Bone className="h-3.5 w-28" /></span>
      </div>
      <div className="mt-3 pt-3 border-t border-ld-frost/70 flex items-center justify-between gap-4">
        <Bone className="h-3.5 w-48" />
        <Bone className="h-1.5 w-28 rounded-full" />
      </div>
    </div>
  </div>
);

/** List page: the "Pengajuan kamu" card with review rows. */
export const ReviewListSkeleton: React.FC<{ rows?: number }> = ({ rows = 2 }) => (
  <Status label="Memuat review">
    <section className={ADMIN_CARD}>
      <CardHeader eyebrow={false} right />
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-3`}>
        {Array.from({ length: rows }, (_, i) => <RowSkeleton key={i} />)}
      </div>
    </section>
  </Status>
);

/** Summary aside (wizard + detail): phone thumbnail on top, then lines. */
const AsideSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-xl border border-ld-frost overflow-hidden ${className}`}>
    <Bone className="h-32 rounded-none" />
    <div className="p-4 flex flex-col gap-3">
      <Bone className="h-4 w-24" />
      <Bone className="h-3 w-40" />
      <div className="flex flex-col gap-2.5 pt-1">
        {[0, 1, 2].map((i) => <div key={i} className="flex gap-4"><Bone className="h-3 w-16" /><Bone className="h-3 w-28" /></div>)}
      </div>
      <Bone className="h-14 w-full rounded-lg" />
    </div>
  </div>
);

/** Detail page: header, 5-step tracker, status panel + "what you'll get", summary aside. */
export const ReviewDetailSkeleton: React.FC = () => (
  <Status label="Memuat review">
    <section className={ADMIN_CARD}>
      <CardHeader back chip />
      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-6`}>
        <div className="-mx-4 md:-mx-6 -mt-4 md:-mt-6 px-4 md:px-6 py-3 border-b border-ld-frost bg-ld-cloud/40 flex items-center gap-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <React.Fragment key={i}>
              {i > 0 && <Bone className="flex-1 min-w-3 h-0.5" />}
              <div className="flex items-center gap-2.5 shrink-0">
                <Bone className="w-9 h-9 rounded-[10px] shrink-0" />
                <div className={`flex-col gap-1.5 ${i === 3 ? 'flex' : 'hidden md:flex'}`}><Bone className="h-3 w-20" /><Bone className="h-2.5 w-14" /></div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="flex flex-wrap gap-6 items-start">
          <div className="flex-[999_1_420px] min-w-0 flex flex-col gap-4">
            <div className="flex items-center gap-4 rounded-xl border border-ld-frost p-4 md:p-5">
              <Bone className="w-14 h-14 rounded-2xl shrink-0" />
              <div className="flex-1 flex flex-col gap-2"><Bone className="h-4 w-2/3" /><Bone className="h-3 w-1/2" /></div>
              <Bone className="hidden sm:block h-7 w-24 rounded-md" />
            </div>
            <div className="rounded-xl bg-ld-cloud p-4 md:p-5">
              <Bone className="h-4 w-40 bg-white" />
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-xl border border-ld-frost bg-white p-4 flex sm:flex-col gap-3">
                    <Bone className="w-11 h-11 rounded-xl shrink-0" />
                    <div className="flex-1 flex flex-col gap-2"><Bone className="h-3.5 w-3/4" /><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <AsideSkeleton className="flex-[1_1_320px] max-w-full lg:max-w-[360px]" />
        </div>
      </div>
    </section>
  </Status>
);

/** Request wizard: header, stepper band, mentor cards + buttons, wide summary aside. */
export const ReviewWizardSkeleton: React.FC = () => (
  <Status label="Memuat penawaran review">
    <section className={ADMIN_CARD}>
      <CardHeader back />
      <div className={ADMIN_CARD_BODY}>
        <div className="-mx-4 md:-mx-6 -mt-4 md:-mt-6 mb-6 px-4 md:px-6 h-12 flex items-center gap-3 border-b border-ld-frost bg-ld-cloud/40">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`flex items-center gap-2 ${i < 2 ? 'flex-1' : ''}`}>
              <Bone className="w-6 h-6 rounded-full shrink-0" />
              <Bone className="h-3.5 w-24" />
              {i < 2 && <Bone className="flex-1 h-px" />}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          <div className="flex flex-col gap-3">
            <Bone className="h-3.5 w-56" />
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3.5 rounded-xl border border-ld-frost p-4">
                <Bone className="w-12 h-12 rounded-full shrink-0" />
                <div className="flex-1 flex flex-col gap-2"><Bone className="h-4 w-36" /><Bone className="h-3 w-56" /></div>
                <Bone className="w-6 h-6 rounded-full shrink-0" />
              </div>
            ))}
            <div className="flex justify-between mt-2"><Bone className="h-11 w-24 rounded-lg" /><Bone className="h-11 w-24 rounded-lg" /></div>
          </div>
          <AsideSkeleton />
        </div>
      </div>
    </section>
  </Status>
);

/** Mentor review screen: header bar, assignment nav, work column, rubric/notes panel, bottom bar. */
/** Mirrors MentorReviewWorkspace: header, steps + assignment nav, the work, the assessment panel, full-width bottom bar. */
export const MentorWorkspaceSkeleton: React.FC = () => (
  <Status label="Membuka review" className="flex flex-col gap-3 max-lg:pb-36 lg:h-[calc(100dvh-4.75rem)] lg:-mb-3">
    <div className="shrink-0 flex items-center justify-between gap-3 rounded-xl border border-ld-frost bg-white px-3.5 md:px-4 py-2.5">
      <div className="flex items-center gap-3">
        <Bone className="w-9 h-9 rounded-full shrink-0" />
        <div className="flex flex-col gap-1.5"><Bone className="h-4 w-56" /><Bone className="h-3 w-44" /></div>
      </div>
      <Bone className="h-3 w-24" />
    </div>

    <div className="flex flex-wrap gap-3 items-start lg:flex-nowrap lg:items-stretch lg:flex-1 lg:min-h-0">
      <div className="flex-[1_1_220px] lg:flex-[0_0_220px] rounded-xl border border-ld-frost bg-white p-2.5 flex flex-col gap-3 lg:overflow-hidden">
        <div className="rounded-lg bg-ld-cloud/60 p-2.5 flex flex-col gap-2.5">
          {[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-2"><Bone className="w-5 h-5 rounded-full shrink-0" /><Bone className={`h-3 ${i === 0 ? 'w-36' : 'w-28'}`} /></div>)}
        </div>
        <Bone className="h-14 w-full rounded-lg" />
        {[3, 2, 2].map((n, g) => (
          <div key={g} className="flex flex-col gap-2">
            <Bone className="h-2.5 w-28 ml-2" />
            {Array.from({ length: n }, (_, i) => <div key={i} className="flex items-center gap-2 px-2 py-1"><Bone className="w-4 h-4 rounded-full shrink-0" /><Bone className="h-3.5 flex-1" /></div>)}
          </div>
        ))}
      </div>

      <div className="flex-[999_1_420px] min-w-0 rounded-xl border border-ld-frost bg-white p-4 md:p-5 flex flex-col gap-3 lg:overflow-hidden">
        <Bone className="h-2.5 w-24" />
        <div className="flex items-center justify-between gap-3"><Bone className="h-5 w-64" /><Bone className="h-8 w-52 rounded-md" /></div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="mt-1 rounded-xl border border-ld-frost px-4 py-3 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5"><Bone className="h-2.5 w-14" /><Bone className="h-3.5 w-48" /></div>
              <Bone className="h-8 w-20 rounded-md" />
            </div>
            <Bone className="h-3 w-4/5" />
            <Bone className="h-3 w-3/5" />
          </div>
        ))}
        <div className="mt-auto pt-4 border-0 border-t border-solid border-ld-frost flex justify-between">
          <Bone className="h-10 w-28 rounded-lg" />
          <Bone className="h-10 w-48 rounded-lg" />
        </div>
      </div>

      <div className="flex-[1_1_320px] lg:flex-[0_0_360px] xl:flex-[0_0_400px] flex flex-col gap-3 lg:overflow-hidden">
        <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2"><Bone className="w-5 h-5 rounded-full" /><Bone className="h-4 w-28" /><Bone className="h-3 w-10" /></div>
          <Bone className="h-3 w-4/5" />
          {[0, 1, 2].map((i) => <div key={i} className="flex items-center justify-between gap-3"><span className="flex items-center gap-2"><Bone className="w-4 h-4 rounded" /><Bone className="h-3.5 w-40" /></span><Bone className="h-3 w-16" /></div>)}
        </div>
        <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2"><Bone className="w-5 h-5 rounded-full" /><Bone className="h-4 w-24" /><Bone className="h-3 w-14" /></div>
          <Bone className="h-3 w-full" />
          <div className="flex gap-1.5"><Bone className="h-7 w-16 rounded-md" /><Bone className="h-7 w-24 rounded-md" /></div>
        </div>
        <div className="rounded-xl border border-ld-frost bg-white p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2"><Bone className="w-5 h-5 rounded-full" /><Bone className="h-4 w-40" /></div>
          <Bone className="h-3 w-4/5" />
          <div className="flex gap-1.5">{[0, 1, 2].map((i) => <Bone key={i} className="h-9 w-24 rounded-lg" />)}</div>
        </div>
      </div>
    </div>

    <div className="shrink-0 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 z-20 lg:-mx-3 flex flex-wrap items-center justify-between gap-3 border-0 border-t border-solid border-ld-frost bg-white px-4 md:px-6 py-3">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-1.5">{['w-20', 'w-24', 'w-20', 'w-28', 'w-24'].map((w, i) => <Bone key={i} className={`h-7 ${w} rounded-md`} />)}</div>
        <Bone className="h-3 w-72" />
      </div>
      <Bone className="h-11 w-32 rounded-lg" />
    </div>
  </Status>
);
