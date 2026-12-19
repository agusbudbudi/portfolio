import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassChecklistIcon, GlassDocIcon, GlassSimulatorIcon, GlassTrophyIcon, type GlassIconProps } from '../../../components/illustration/GlassProgramIcons';
import { ADMIN_CARD } from '../../admin/components/shared/adminCard';
import { CARD_ACTION_PRIMARY, LIST_ACTION_NEUTRAL } from '../../admin/components/shared/DashboardCardHeader';
import ProjectPhoneThumb from '../../qa-simulator/components/ProjectPhoneThumb';
import { projectCompletion } from '../../qa-simulator/lib/progress';
import type { LearnerSimulatorRow } from '../../qa-simulator/hooks/useLearnerSimulator';

// Review Mentor, nothing to request yet: a glass simulator icon, what to do,
// the learner's simulator projects closest to done (each with its progress and
// a way back in), and, for a first visit, how a review works.

const SOFT_TILE = 'bg-[#f6fbff] ring-1 ring-[#e4f0fd]';

const HOW_IT_WORKS: { icon: React.FC<GlassIconProps>; title: string; text: string }[] = [
  { icon: GlassDocIcon, title: 'Ajukan project', text: 'Pilih mentor dan tulis apa yang ingin kamu fokuskan.' },
  { icon: GlassChecklistIcon, title: 'Mentor mereview', text: 'Catatan per assignment, skor rubric, dan daftar perbaikan dalam 3 hari kerja.' },
  { icon: GlassTrophyIcon, title: 'Revisi 1x', text: 'Kerjakan perbaikannya, mentor mengecek lagi. Badge "Direview mentor" tampil di portfolio.' },
];

interface Props {
  /** The learner's simulator projects (finished ones already filtered out by the caller). */
  rows: LearnerSimulatorRow[];
  /** First visit (no review requested yet): also explain how it works. */
  showHowItWorks: boolean;
}

const NotReadyCard: React.FC<Props> = ({ rows, showHowItWorks }) => {
  const projects = rows
    .map((r) => ({ ...r, completion: projectCompletion(r.project, r.progress) }))
    .sort((a, b) => b.completion.percent - a.completion.percent)
    .slice(0, 3);

  return (
    <section aria-labelledby="not-ready-title" className={ADMIN_CARD}>
      <div className="p-4 md:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <span className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${SOFT_TILE}`}><GlassSimulatorIcon size={40} /></span>
        <div className="flex-1 min-w-0">
          <h2 id="not-ready-title" className="m-0 font-ld-display text-base font-semibold text-ld-onyx">Belum ada project yang siap direview</h2>
          <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed max-w-xl">
            Selesaikan semua fase satu project QA Simulator, lalu minta mentor mereview hasilnya di sini.
          </p>
        </div>
        <Link to="/dashboard/simulator" className={`${CARD_ACTION_PRIMARY} self-start sm:self-center shrink-0`}>
          Buka QA Simulator <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {projects.length > 0 && (
        <div className="px-4 md:px-6 pb-4 md:pb-6">
          <p className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Paling dekat selesai</p>
          <ul className="m-0 p-0 list-none grid gap-3 md:grid-cols-3">
            {projects.map(({ project, completion }) => (
              <li key={project.id}>
                <Link to={`/qa-simulator/${project.id}`} className="group flex items-stretch h-full rounded-xl border border-ld-frost bg-white overflow-hidden no-underline hover:border-ld-violet transition-colors">
                  <ProjectPhoneThumb projectId={project.id} className="w-[76px] self-stretch min-h-[96px]" scaleClassName="scale-[0.4]" topClassName="top-2.5" />
                  <span className="flex-1 min-w-0 p-3 flex flex-col">
                    <span className="text-sm font-semibold text-ld-onyx truncate">{project.product}</span>
                    <span className="mt-auto pt-2 flex items-center gap-2">
                      <span className="flex-1 h-1.5 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
                        <span className="block h-full rounded-full bg-ld-violet" style={{ width: `${completion.percent}%` }} />
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-ld-slate">{completion.done}/{completion.total}</span>
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-ld-slate">{completion.done === 0 ? 'Belum dimulai' : `${completion.total - completion.done} tugas lagi`}</span>
                      <span className={`${LIST_ACTION_NEUTRAL} h-8 px-2.5 text-xs group-hover:border-ld-violet group-hover:text-ld-violet`}>
                        {completion.done === 0 ? 'Mulai' : 'Lanjutkan'}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showHowItWorks && (
        <div className="px-4 md:px-6 py-4 md:py-5 border-t border-ld-frost bg-ld-cloud/50">
          <p className="m-0 mb-3 text-sm font-semibold text-ld-onyx">Cara kerja Review Mentor</p>
          <ol className="m-0 p-0 list-none grid gap-3 md:grid-cols-3">
            {HOW_IT_WORKS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-xl border border-ld-frost bg-white p-4 flex md:flex-col gap-3">
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${SOFT_TILE}`}><Icon size={28} /></span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Langkah {i + 1}</span>
                  <span className="block mt-1 text-sm font-semibold text-ld-onyx">{title}</span>
                  <span className="block mt-1 text-[13px] text-ld-slate leading-relaxed">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
};

export default NotReadyCard;
