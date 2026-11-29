import React from 'react';
import { ArrowRight } from 'lucide-react';
import SolidCheckIcon from '../../../../components/common/SolidCheckIcon';
import { track } from '../../../../lib/analytics';
import type { FirstStep, FirstStepId } from '../../lib/learningSummary';
import DashboardCard from './DashboardCard';

const COPY: Record<FirstStepId, { title: string; hint: string }> = {
  lesson: { title: 'Selesaikan 1 materi QA Course', hint: 'Mulai dari materi singkat, ±5 menit baca.' },
  phase: { title: 'Selesaikan 1 phase QA Simulator', hint: 'Praktik tugas QA nyata dari PRD.' },
  portfolio: { title: 'Buat portfolio QA', hint: 'Satu halaman publik untuk dilihat recruiter.' },
  booking: { title: 'Booking sesi mentoring', hint: 'Minta review dan arahan dari mentor QA.' },
};

// Member dashboard home: a short guided path for new learners (learn →
// practise → show it → get feedback). Disappears once every step is done.
const FirstStepsCard: React.FC<{ steps: FirstStep[]; onOpen: (id: FirstStepId) => void }> = ({ steps, onOpen }) => {
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const nextId = steps.find((s) => !s.done)?.id;

  return (
    <DashboardCard
      eyebrow="Langkah awal kamu"
      title={`${doneCount}/${steps.length} langkah selesai`}
      actions={(
        // One pixel block per step, like the portfolio completeness bar.
        <div className="hidden sm:grid grid-cols-4 gap-1 w-28" role="progressbar" aria-label="Langkah awal" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length}>
          {steps.map((s) => <span key={s.id} className={`h-2 rounded-[2px] ${s.done ? 'bg-emerald-500' : 'bg-ld-frost'}`} />)}
        </div>
      )}
    >
      <ol className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {steps.map((step, i) => {
          const copy = COPY[step.id];
          const isNext = step.id === nextId;
          const body = (
            <>
              {step.done ? (
                <SolidCheckIcon size={24} aria-label="Selesai" />
              ) : (
                <span className={`w-6 h-6 rounded-full shrink-0 inline-flex items-center justify-center text-xs font-semibold ${isNext ? 'bg-ld-violet text-white' : 'bg-ld-lilac text-ld-violet'}`}>{i + 1}</span>
              )}
              <span className="min-w-0 flex-1 text-left">
                <span className={`block text-sm font-semibold ${step.done ? 'text-ld-slate' : 'text-ld-onyx'}`}>{copy.title}</span>
                {!step.done && <span className="block mt-0.5 text-xs text-ld-slate">{copy.hint}</span>}
              </span>
              {!step.done && <ArrowRight size={15} className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${isNext ? 'text-ld-violet' : 'text-ld-ash'}`} />}
            </>
          );
          return (
            <li key={step.id}>
              {step.done ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-3 flex items-center gap-3">{body}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => { track('dashboard_first_step_clicked', { step: step.id }); onOpen(step.id); }}
                  className={`group w-full rounded-xl border px-3.5 py-3 flex items-center gap-3 bg-white cursor-pointer transition-colors hover:border-ld-violet/50 hover:bg-ld-cloud/60 focus-visible:outline-2 focus-visible:outline-ld-violet ${isNext ? 'border-ld-violet/40' : 'border-ld-frost'}`}
                >
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </DashboardCard>
  );
};

export default FirstStepsCard;
