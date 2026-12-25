import React from 'react';
import { GlassCertificateIcon, GlassCourseIcon, GlassReviewedSealIcon, GlassSimulatorIcon, type GlassIconProps } from '../../../components/illustration/GlassProgramIcons';
import type { Certificate } from '../../../types/certificate';
import { formatDay, formatMonthYear, type Achievements, type ReviewBadge } from '../lib/achievements';

// The "verified by Mentor.QA" block: numbers rail, certificate list and
// mentor review badges. Data in, markup out: no fetching and no owner-only
// controls of its own (the owner's buttons come in through the render props),
// so a public talent page can mount it later as is.

interface Props {
  achievements: Achievements;
  /** Show zero counts (the owner's page, to give direction); a public page hides them. */
  showZeroCounts?: boolean;
  renderCertificateActions?: (certificate: Certificate) => React.ReactNode;
  renderReviewAction?: (badge: ReviewBadge) => React.ReactNode;
  /** Rendered instead of the lists when there is nothing yet. */
  empty?: React.ReactNode;
  /** Extra link in the header (e.g. to the certificate search page). */
  headerAction?: React.ReactNode;
}

const CARD = 'rounded-2xl border border-ld-frost bg-white';

const VerifiedAchievements: React.FC<Props> = ({ achievements, showZeroCounts = true, renderCertificateActions, renderReviewAction, empty, headerAction }) => {
  const stats: { label: string; value: number; Icon: React.FC<GlassIconProps> }[] = [
    { label: 'Course lulus', value: achievements.coursesCompleted, Icon: GlassCourseIcon },
    { label: 'Simulator selesai', value: achievements.simulatorsCompleted, Icon: GlassSimulatorIcon },
    { label: 'Sertifikat', value: achievements.certificates.length, Icon: GlassCertificateIcon },
    { label: 'Review mentor', value: achievements.reviews.length, Icon: GlassReviewedSealIcon },
  ].filter((s) => showZeroCounts || s.value > 0);
  const isEmpty = achievements.total === 0;

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="pf-achievements" className={`${CARD} p-5 md:p-6 flex flex-col gap-4`}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Diverifikasi Mentor.QA</p>
            <h2 id="pf-achievements" className="m-0 mt-1 text-lg font-semibold text-ld-onyx">Pencapaian</h2>
          </div>
          {headerAction}
        </div>
        {stats.length > 0 && (
          <dl className="m-0 grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {stats.map((s) => (
              <div key={s.label} className="relative rounded-xl border border-ld-frost p-3.5 flex flex-col-reverse gap-1">
                <dt className="text-xs text-ld-slate pr-8">{s.label}</dt>
                <dd className={`m-0 text-2xl font-semibold tabular-nums ${s.value > 0 ? 'text-ld-onyx' : 'text-ld-fog'}`}>{s.value}</dd>
                <s.Icon size={28} className={`absolute top-3 right-3 ${s.value > 0 ? '' : 'opacity-45 grayscale'}`} />
              </div>
            ))}
          </dl>
        )}
        {isEmpty && empty}
      </section>

      {achievements.certificates.length > 0 && (
        <section aria-labelledby="pf-certificates" className={CARD}>
          <div className="flex items-center justify-between px-5 md:px-6 py-4 border-b border-ld-frost">
            <h2 id="pf-certificates" className="m-0 text-[15px] font-semibold text-ld-onyx">Sertifikat</h2>
            <span className="text-xs text-ld-fog">{achievements.certificates.length} aktif</span>
          </div>
          <ul className="m-0 p-0 list-none">
            {achievements.certificates.map((c) => (
              <li key={c.code} className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 px-5 md:px-6 py-4 border-b last:border-b-0 border-ld-frost/70">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <span aria-hidden="true" className="w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-xl bg-ld-lilac/50 flex items-center justify-center">
                    {c.kind === 'simulator' ? <GlassSimulatorIcon size={36} /> : <GlassCourseIcon size={36} />}
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-fog">{c.kind === 'simulator' ? 'QA Simulator' : 'QA Course'}</p>
                    <p className="m-0 mt-0.5 text-[15px] font-semibold text-ld-onyx truncate">{c.snapshot.title}</p>
                    <p className="m-0 mt-0.5 text-xs text-ld-slate">
                      Terbit {formatDay(c.issuedAt)} · Kode <span className="font-ld-mono text-ld-graphite">{c.code}</span>
                    </p>
                  </div>
                </div>
                {renderCertificateActions && <div className="flex flex-wrap gap-2">{renderCertificateActions(c)}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {achievements.reviews.map((badge) => (
        <section key={badge.reviewId} aria-label={`Direview mentor: ${badge.projectTitle}`} className={`${CARD} px-5 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4`}>
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <span aria-hidden="true" className="w-12 h-12 shrink-0 rounded-xl bg-ld-lilac/50 flex items-center justify-center">
              <GlassReviewedSealIcon size={34} />
            </span>
            <div className="min-w-0">
              <p className="m-0 text-[15px] font-semibold text-ld-onyx">Direview mentor</p>
              <p className="m-0 mt-0.5 text-[13px] text-ld-slate">
                QA Simulator {badge.projectTitle} · direview {badge.mentorName} · {formatMonthYear(badge.reviewedAt)}
              </p>
            </div>
          </div>
          {renderReviewAction?.(badge)}
        </section>
      ))}
    </div>
  );
};

export default VerifiedAchievements;
