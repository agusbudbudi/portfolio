import React from 'react';
import { ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from './adminCard';

// Grey placeholder shapes shown while member-dashboard data loads, laid out
// like the real cards so nothing jumps when the data arrives.

export const Bone: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span aria-hidden="true" className={`block rounded-md bg-ld-frost animate-pulse motion-reduce:animate-none ${className}`} />
);

/** Card shell with an icon + eyebrow + title header, like DashboardCard. */
const SkeletonCard: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => (
  <section className={ADMIN_CARD} role="status" aria-busy="true" aria-label={label}>
    <div className={ADMIN_CARD_HEADER}>
      <Bone className="w-11 h-11 rounded-xl shrink-0" />
      <div className="flex-1 flex flex-col gap-2">
        <Bone className="h-3 w-24" />
        <Bone className="h-5 w-44" />
      </div>
    </div>
    <div className={ADMIN_CARD_BODY}>{children}</div>
  </section>
);

/**
 * QA Course / QA Simulator tab: one block per course or project, with the
 * thumbnail panel on the left from md up, title, progress bar, 3 step chips
 * and the footer CTA.
 */
export const LearningListSkeleton: React.FC<{ label: string; count?: number }> = ({ label, count = 2 }) => (
  <SkeletonCard label={label}>
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-xl border border-ld-frost overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-3 bg-ld-cloud/60 border-b border-ld-frost">
            <Bone className="h-4 w-40" />
            <Bone className="h-4 w-8" />
          </div>
          <div className="flex flex-col md:flex-row">
            <div className="md:w-[34%] md:p-3 bg-ld-cloud/60 border-b md:border-b-0 md:border-r border-ld-frost">
              <Bone className="w-full aspect-video rounded-none md:rounded-lg" />
            </div>
            <div className="flex-1 p-3.5 md:p-4">
              <Bone className="h-5 w-2/3" />
              <Bone className="h-3 w-1/2 mt-2" />
              <Bone className="h-2 w-full mt-5 rounded-full" />
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3 gap-2.5">
                {[0, 1, 2].map((j) => <Bone key={j} className="h-[54px] rounded-lg" />)}
              </div>
              <div className="mt-4 pt-3.5 border-t border-ld-frost/70 flex items-center justify-between">
                <Bone className="h-3 w-32" />
                <Bone className="h-9 w-28 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  </SkeletonCard>
);

/** Dashboard home "Lanjutkan belajar": two thumbnail + text rows. */
export const ContinueLearningSkeleton: React.FC = () => (
  <SkeletonCard label="Memuat progres belajar">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {[0, 1].map((i) => (
        <div key={i} className="rounded-xl border border-ld-frost p-3 flex items-center gap-3.5">
          <Bone className="w-28 sm:w-36 aspect-video rounded-lg shrink-0" />
          <div className="flex-1 flex flex-col gap-2">
            <Bone className="h-2.5 w-16" />
            <Bone className="h-4 w-3/4" />
            <Bone className="h-1.5 w-full rounded-full mt-1" />
          </div>
        </div>
      ))}
    </div>
  </SkeletonCard>
);

/** Home shortcut card (Portfolio, Mentoring, …): header, two body lines, footer CTA. */
export const ShortcutCardSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" aria-busy="true" aria-label={label} className="flex flex-col rounded-xl border border-ld-frost/70 bg-white overflow-hidden shadow-[0_4px_18px_rgba(30,27,75,0.035)]">
    <div className="flex items-center gap-3.5 px-4 pt-4 md:px-5 md:pt-5">
      <Bone className="w-11 h-11 rounded-xl shrink-0" />
      <div className="flex-1 flex flex-col gap-2">
        <Bone className="h-3 w-20" />
        <Bone className="h-5 w-40" />
      </div>
    </div>
    <div className="flex-1 px-4 py-4 md:px-5 flex flex-col gap-2">
      <Bone className="h-3 w-full" />
      <Bone className="h-3 w-2/3" />
    </div>
    <div className="px-4 py-3 md:px-5 border-t border-ld-frost">
      <Bone className="h-4 w-28" />
    </div>
  </div>
);

/** One ListItemCard row: header strip (icon, code, status, meta), title, subtitle, footer + action. */
const ListItemBone: React.FC = () => (
  <div className="rounded-xl border border-ld-frost overflow-hidden">
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-ld-cloud/60 border-b border-ld-frost">
      <div className="flex items-center gap-2">
        <Bone className="w-3.5 h-3.5" />
        <Bone className="h-3 w-24" />
        <Bone className="h-4 w-20" />
      </div>
      <Bone className="h-3 w-24" />
    </div>
    <div className="p-3.5">
      <Bone className="h-4 w-2/3" />
      <Bone className="h-3 w-32 mt-2" />
      <div className="mt-3 flex items-center justify-between gap-3">
        <Bone className="h-3 w-1/2" />
        <Bone className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  </div>
);

/** A list built from ListItemCard (Pesanan, bookings). */
export const ListItemCardSkeleton: React.FC<{ label: string; count?: number }> = ({ label, count = 3 }) => (
  <SkeletonCard label={label}>
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => <ListItemBone key={i} />)}
    </div>
  </SkeletonCard>
);

const RowsBone: React.FC<{ rows: number }> = ({ rows }) => (
  <div className="rounded-xl border border-ld-frost px-4 py-1.5">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex justify-between gap-4 py-3 border-t border-ld-frost first:border-t-0">
        <Bone className="h-3 w-24" />
        <Bone className="h-3 w-28" />
      </div>
    ))}
  </div>
);

/** Order detail: product card + facts on the left, next step + transaction rows on the right. */
export const OrderDetailSkeleton: React.FC = () => (
  <SkeletonCard label="Memuat pesanan">
    <div className="grid gap-8 lg:gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Bone className="h-3.5 w-16" />
        <div className="rounded-xl border border-ld-frost overflow-hidden">
          <div className="flex items-start gap-3.5 p-4">
            <Bone className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1">
              <Bone className="h-3 w-24" />
              <Bone className="h-4 w-2/3 mt-2" />
              <Bone className="h-3 w-1/2 mt-2" />
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3 border-t border-ld-frost">
            <Bone className="w-8 h-8 shrink-0" />
            <Bone className="h-3 w-32" />
          </div>
        </div>
        <RowsBone rows={2} />
        <Bone className="h-9 w-32 rounded-lg" />
      </div>
      <div className="flex flex-col gap-4">
        <Bone className="h-3.5 w-20" />
        <Bone className="h-12 w-full rounded-xl" />
        <RowsBone rows={5} />
      </div>
    </div>
  </SkeletonCard>
);
