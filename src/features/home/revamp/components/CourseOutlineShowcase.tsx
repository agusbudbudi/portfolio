import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import {
  GlassChecklistIcon,
  GlassCourseIcon,
  GlassDocIcon,
  GlassSimulatorIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import { useShowcaseCard } from '../../components/showcaseStyle';
import { ShowcaseStage } from './showcaseKit';
import { EASE, pop } from './showcaseMotion';

// QA Course art for the landing product slider (simple, phone-friendly): the
// course card's progress fills, the current lesson is ticked off and the
// mission becomes the next step ("Mulai").

const T = { tick: 1.0, next: 1.7 };

const ROWS: { title: string; kind: 'Belajar' | 'Praktik'; Icon: React.FC<GlassIconProps>; state: 'done' | 'doing' | 'next' }[] = [
  { title: 'Cara Membaca PRD', kind: 'Belajar', Icon: GlassDocIcon, state: 'done' },
  { title: 'Acceptance Criteria', kind: 'Belajar', Icon: GlassChecklistIcon, state: 'doing' },
  { title: 'Misi: Analisis PRD', kind: 'Praktik', Icon: GlassSimulatorIcon, state: 'next' },
];

const CourseOutlineShowcase: React.FC = () => {
  const CARD = useShowcaseCard();
  return (
    <ShowcaseStage loop={6}>
      {({ d }) => (
        <>
          {/* course card */}
          <div className={`relative rounded-2xl ${CARD} p-4 flex items-center gap-3`}>
            <span className="w-12 h-12 shrink-0 rounded-xl bg-white flex items-center justify-center"><GlassCourseIcon size={36} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[16px] font-semibold text-ld-onyx">Junior QA Ready</span>
              <span className="mt-2 block h-2 rounded-full bg-ld-frost overflow-hidden">
                <motion.span
                  variants={{ hidden: { width: '30%' }, show: { width: '55%', transition: { duration: 0.6, ease: EASE, delay: d(T.tick) } } }}
                  className="block h-full rounded-full bg-gradient-to-r from-ld-violet to-emerald-500"
                />
              </span>
            </span>
          </div>

          {/* lessons */}
          <div className={`relative flex-1 rounded-2xl ${CARD} p-3 flex flex-col gap-2`}>
            {ROWS.map((r) => (
              <motion.div
                key={r.title}
                variants={
                  r.state === 'next'
                    ? {
                        hidden: { backgroundColor: 'rgba(255,255,255,0.7)', borderColor: 'rgba(236,239,243,1)' },
                        show: { backgroundColor: 'rgba(227,242,255,1)', borderColor: 'rgba(59,158,255,0.5)', transition: { duration: 0.3, delay: d(T.next) } },
                      }
                    : undefined
                }
                className="flex-1 rounded-xl border border-ld-frost bg-white/70 px-3 flex items-center gap-3"
              >
                <span className="w-9 h-9 shrink-0 rounded-lg bg-white flex items-center justify-center"><r.Icon size={28} /></span>
                <span className="flex-1 min-w-0 leading-tight">
                  <span className="block truncate text-[14px] font-semibold text-ld-onyx">{r.title}</span>
                  <span className={`block mt-0.5 text-[11px] font-semibold ${r.kind === 'Belajar' ? 'text-emerald-700' : 'text-amber-700'}`}>{r.kind}</span>
                </span>
                {r.state === 'done' && (
                  <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check size={14} strokeWidth={3.5} /></span>
                )}
                {r.state === 'doing' && (
                  <motion.span
                    variants={{
                      hidden: { backgroundColor: '#ffffff', borderColor: '#cdd2d9' },
                      show: { backgroundColor: '#10b981', borderColor: '#10b981', transition: { duration: 0.25, delay: d(T.tick) } },
                    }}
                    className="w-6 h-6 rounded-full border-2 text-white flex items-center justify-center"
                  >
                    <motion.span variants={pop(d(T.tick + 0.05))}><Check size={14} strokeWidth={3.5} /></motion.span>
                  </motion.span>
                )}
                {r.state === 'next' && (
                  <motion.span variants={pop(d(T.next + 0.1))} className="rounded-lg bg-ld-violet px-3 py-1.5 text-[12px] font-semibold text-white">
                    Mulai
                  </motion.span>
                )}
              </motion.div>
            ))}
          </div>
        </>
      )}
    </ShowcaseStage>
  );
};

export default CourseOutlineShowcase;
