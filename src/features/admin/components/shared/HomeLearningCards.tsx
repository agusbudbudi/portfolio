import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QaCourseIcon, QaSimulatorIcon } from '../../../../components/illustration/ProductIcons';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import type { ProgramId } from '../../../../types/onboarding';
import OnboardingRecommendationCard from '../../../onboarding/components/OnboardingRecommendationCard';
import { useLearnerCourses } from '../../../qa-course/hooks/useLearnerCourses';
import { useLearnerSimulator } from '../../../qa-simulator/hooks/useLearnerSimulator';
import { firstSteps, startedPrograms as startedPrograms_, type FirstStepId } from '../../lib/learningSummary';
import { usePortfolioProfileStore } from '../../../../store/usePortfolioProfileStore';
import { useBookingProfileStore } from '../../../../store/useBookingProfileStore';
import FirstStepsCard from './FirstStepsCard';
import { track } from '../../../../lib/analytics';
import ContinueLearningCard from './ContinueLearningCard';
import { ContinueLearningSkeleton } from './DashboardSkeletons';
import LearningResultsCard from './LearningResultsCard';
import DashboardShortcutCard from './DashboardShortcutCard';

// Top of the member dashboard home: "Lanjutkan belajar" (ongoing courses and
// simulator projects), "Hasil belajarmu" (finished ones), the onboarding
// recommendation, and start cards for QA Course / QA Simulator while the
// learner has no progress there yet. Course and simulator
// progress is loaded once here and feeds both: a recommended program the
// learner already started is not recommended again.
/** Children as a flat list, unwrapping fragments (Children.toArray keeps a fragment as one item). */
function flattenCards(node: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(node).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment ? flattenCards(child.props.children) : [child]);
}

/**
 * `shortcuts`: the other home shortcut cards, laid out in the same grid.
 * `onCreatePortfolio` / `onBook`: open those forms (state lives in MemberDashboard).
 */
const HomeLearningCards: React.FC<{ shortcuts?: React.ReactNode; onCreatePortfolio: () => void; onBook: () => void }> = ({ shortcuts, onCreatePortfolio, onBook }) => {
  const token = useAdminAuthStore((s) => s.token);
  const navigate = useNavigate();
  const firstName = useAdminAuthStore((s) => s.user?.name?.trim().split(/\s+/)[0] ?? '');
  const portfolio = usePortfolioProfileStore((s) => s.portfolio);
  const portfolioLoaded = usePortfolioProfileStore((s) => s.loaded);
  const hasBooking = useBookingProfileStore((s) => s.bookings.length > 0);
  const bookingsLoaded = useBookingProfileStore((s) => s.loaded);
  const courses = useLearnerCourses(token);
  const sims = useLearnerSimulator(token);

  // A failed load counts as "no progress", so the recommendation still shows.
  const courseRows = courses.rows ?? (courses.error ? [] : null);
  const simRows = sims.rows ?? (sims.error ? [] : null);

  const startedPrograms: ReadonlySet<ProgramId> | null = courseRows && simRows ? startedPrograms_(courseRows, simRows) : null;
  // The program the recommendation banner shows: its start card would repeat it.
  const [recommended, setRecommended] = useState<ProgramId | null>(null);
  const showStart = (id: 'course' | 'simulator') => startedPrograms !== null && !startedPrograms.has(id) && recommended !== id;

  const steps = courseRows && simRows && portfolioLoaded && bookingsLoaded
    ? firstSteps({ courseRows, simRows, hasPortfolio: Boolean(portfolio), hasBooking })
    : null;
  const isNew = steps !== null && steps.every((st) => !st.done);
  const openStep = (id: FirstStepId) => {
    if (id === 'lesson') navigate('/dashboard/courses');
    else if (id === 'phase') navigate('/dashboard/simulator');
    else if (id === 'portfolio') onCreatePortfolio();
    else onBook();
  };

  const cards = [
    showStart('course') && (
      <DashboardShortcutCard
        key="start-course"
        icon={<QaCourseIcon size={44} />}
        eyebrow="QA Course"
        title="Belajar QA terstruktur"
        ctaLabel="Mulai belajar"
        onOpen={() => { track('dashboard_start_clicked', { kind: 'course' }); navigate('/dashboard/courses'); }}
      >
        <p className="m-0 text-sm text-ld-slate">
          {courseRows?.length ? `${courseRows.length} course, ` : ''}baca materi singkat, praktik di QA Simulator, lulus bawa portfolio.
        </p>
      </DashboardShortcutCard>
    ),
    showStart('simulator') && (
      <DashboardShortcutCard
        key="start-simulator"
        icon={<QaSimulatorIcon size={44} />}
        eyebrow="QA Simulator"
        title="Simulasi kerja QA nyata"
        ctaLabel="Mulai simulasi"
        onOpen={() => { track('dashboard_start_clicked', { kind: 'simulator' }); navigate('/dashboard/simulator'); }}
      >
        <p className="m-0 text-sm text-ld-slate">
          {simRows?.length ? `${simRows.length} project, ` : ''}kerjakan tugas QA dari PRD sampai rilis dan dapatkan feedback.
        </p>
      </DashboardShortcutCard>
    ),
    ...flattenCards(shortcuts),
  ].filter(Boolean);

  return (
    <>
      <div>
        <h2 className="m-0 font-ld-display font-semibold text-2xl tracking-[-0.02em] text-ld-onyx">
          {firstName ? `Hai ${firstName}, ` : ''}{isNew ? 'mulai dari mana hari ini?' : 'selamat datang kembali'}
        </h2>
        <p className="m-0 mt-1 text-sm text-ld-slate">
          {isNew ? 'Ikuti langkah awal di bawah, satu per satu.' : 'Ini ringkasan progres belajarmu.'}
        </p>
      </div>
      {steps && <FirstStepsCard steps={steps} onOpen={openStep} />}
      {courseRows && simRows ? <ContinueLearningCard courseRows={courseRows} simRows={simRows} /> : <ContinueLearningSkeleton />}
      {courseRows && simRows && <LearningResultsCard courseRows={courseRows} simRows={simRows} />}
      <OnboardingRecommendationCard startedPrograms={startedPrograms} onShownChange={setRecommended} />
      {/* Start cards share one grid with the caller's shortcut cards (Portfolio,
          Mentoring) so an odd one out never leaves an empty cell. With 3
          cards: 3 columns on lg, first card full width on sm. */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-5 ${cards.length === 3 ? 'lg:grid-cols-3 sm:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1' : ''}`}>
        {cards}
      </div>
    </>
  );
};

export default HomeLearningCards;
