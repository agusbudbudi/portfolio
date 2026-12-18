import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy } from 'lucide-react';
import { useSnackbarStore } from '../../../../store/useSnackbarStore';
import SolidCheckIcon from '../../../../components/common/SolidCheckIcon';
import { QaCourseIcon, QaSimulatorIcon } from '../../../../components/illustration/ProductIcons';
import type { LearnerCourse } from '../../../qa-course/lib/heroCourse';
import type { LearnerSimulatorRow } from '../../../qa-simulator/hooks/useLearnerSimulator';
import { simulatorShareUrl } from '../../../qa-simulator/lib/simulatorApi';
import DashboardCard from './DashboardCard';
import { resultItems } from '../../lib/learningSummary';
import { track } from '../../../../lib/analytics';

// Member dashboard home: courses the learner graduated from and simulator
// projects whose portfolio is ready, each linking to the result page (course
// graduation / simulator portfolio) plus a copy of the public share link when
// one exists. Both kinds open the shared results page (/selesai), where the
// certificate and portfolio live. Renders nothing until something is finished.
const LearningResultsCard: React.FC<{ courseRows: LearnerCourse[]; simRows: LearnerSimulatorRow[] }> = ({ courseRows, simRows }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);

  const items = resultItems(courseRows, simRows).map((item) => ({
    ...item,
    subtitle: item.kind === 'course'
      ? 'Course selesai. Sertifikat dan portfolio siap dibagikan'
      : item.shareId ? 'Sertifikat siap, portfolio publik' : 'Sertifikat dan portfolio siap. Aktifkan link publik untuk dibagikan',
    ctaLabel: 'Lihat hasil',
    shareUrl: item.kind === 'simulator' && item.shareId ? simulatorShareUrl(item.id, item.shareId) : null,
  }));

  if (items.length === 0) return null;

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showSnackbar('Link portfolio tersalin.', 'success');
    } catch {
      showSnackbar('Gagal menyalin link. Buka portfolio untuk menyalinnya.', 'error');
    }
  };

  return (
    <DashboardCard eyebrow="Hasil belajarmu" title="Bukti yang sudah kamu kumpulkan">
      <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
        {items.map((item) => {
          const Icon = item.kind === 'course' ? QaCourseIcon : QaSimulatorIcon;
          return (
            <li key={item.key} className="rounded-xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-3 flex flex-wrap items-center gap-3">
              <span className="relative shrink-0">
                <Icon size={40} />
                <SolidCheckIcon size={16} className="absolute -right-1 -bottom-1 ring-2 ring-white rounded-full" />
              </span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="m-0 text-[10px] font-semibold uppercase tracking-widest text-ld-fog">
                  {item.kind === 'course' ? 'QA Course' : 'QA Simulator'}
                </p>
                <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{item.title}</p>
                <p className="m-0 mt-0.5 text-xs text-ld-slate">{item.subtitle}</p>
              </div>
              {/* Phones: actions on their own full-width row, so every item lines up. */}
              <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 shrink-0">
                {item.shareUrl && (
                  <button
                    type="button"
                    onClick={() => { track('dashboard_result_clicked', { kind: item.kind, action: 'copy_link' }); void copy(item.shareUrl!); }}
                    className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-violet/50 hover:text-ld-violet transition-colors"
                  >
                    <Copy size={14} /> Salin link
                  </button>
                )}
                <Link
                  to={item.href}
                  onClick={() => track('dashboard_result_clicked', { kind: item.kind, action: 'open' })}
                  className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-ld-midnight text-white text-sm font-medium no-underline hover:bg-ld-onyx transition-colors"
                >
                  {item.ctaLabel} <ArrowRight size={14} />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </DashboardCard>
  );
};

export default LearningResultsCard;
