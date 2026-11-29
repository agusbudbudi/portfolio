import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { QaCourseIcon, QaSimulatorIcon } from '../../../../components/illustration/ProductIcons';
import type { LearnerCourse } from '../../../qa-course/lib/heroCourse';
import type { LearnerSimulatorRow } from '../../../qa-simulator/hooks/useLearnerSimulator';
import { PROJECT_MOCKUPS } from '../../../qa-simulator/components/landing/projectMockupMap';
import DashboardCard from './DashboardCard';
import { ongoingItems, type OngoingItem } from '../../lib/learningSummary';
import { track } from '../../../../lib/analytics';

const THUMB_BOX = 'relative shrink-0 w-28 sm:w-36 aspect-video rounded-lg overflow-hidden border border-ld-frost';

/** Course: its 16:9 thumbnail. Simulator: the phone mockup from the QA Simulator tab, cropped. */
const Thumb: React.FC<{ item: OngoingItem; fallback: React.ReactNode }> = ({ item, fallback }) => {
  if (item.kind === 'course' && item.thumb) {
    return (
      <div className={THUMB_BOX}>
        <img src={item.thumb} alt="" loading="lazy" className="block w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]" />
      </div>
    );
  }
  const mock = item.kind === 'simulator' && item.thumb ? PROJECT_MOCKUPS[item.thumb] : undefined;
  if (mock) {
    return (
      <div className={`${THUMB_BOX} ${mock.bg}`}>
        <div className="absolute top-[14%] left-1/2 -translate-x-1/2 transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
          <div className="scale-[0.42] sm:scale-50 origin-top"><mock.Mockup /></div>
        </div>
      </div>
    );
  }
  return <div className="shrink-0">{fallback}</div>;
};

// Member dashboard home: every QA Course and QA Simulator project the learner
// started but hasn't finished, each a one-click jump back to where they left
// off. Data comes from HomeLearningCards. Renders nothing when nothing is ongoing.
const ContinueLearningCard: React.FC<{ courseRows: LearnerCourse[]; simRows: LearnerSimulatorRow[] }> = ({ courseRows, simRows }) => {
  const items = ongoingItems(courseRows, simRows);

  if (items.length === 0) return null;

  return (
    <DashboardCard
      eyebrow="Lanjutkan belajar"
      title="Yuk lanjutkan progres kamu"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((item) => {
          const Icon = item.kind === 'course' ? QaCourseIcon : QaSimulatorIcon;
          return (
            <Link
              key={item.key}
              to={item.href}
              onClick={() => track('dashboard_continue_clicked', { kind: item.kind, title: item.title, percent: item.percent })}
              className="group rounded-xl border border-ld-frost p-3 flex items-center gap-3.5 no-underline transition-colors hover:border-ld-violet/50 hover:bg-ld-cloud/60 focus-visible:outline-2 focus-visible:outline-ld-violet"
            >
              <Thumb item={item} fallback={<Icon size={44} />} />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[10px] font-semibold uppercase tracking-widest text-ld-fog">
                  {item.kind === 'course' ? 'QA Course' : 'QA Simulator'}
                </p>
                <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{item.title}</p>
                {item.next && <p className="m-0 mt-0.5 text-xs text-ld-slate truncate">Berikutnya: {item.next}</p>}
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-ld-frost overflow-hidden">
                    <div className="h-full rounded-full bg-ld-violet" style={{ width: `${item.percent}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-ld-violet tabular-nums">{item.percent}%</span>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-ld-violet shrink-0">
                Lanjutkan <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </DashboardCard>
  );
};

export default ContinueLearningCard;
