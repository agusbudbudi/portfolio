import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { Award, BookOpen, Check, FlaskConical } from 'lucide-react';
import { GlassCourseIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useShowcaseCard } from '../../components/showcaseStyle';

// QA Course art for the landing product slider: one pass through a course as a
// story. The course card fills its progress, a three-step track (Materi, Misi,
// Sertifikat) lights up step by step, the lesson card is read (progress bar +
// highlight), the mission's checklist ticks, and a mini certificate pops in.
// Loops while in view; reduced motion shows the finished state. Cards take the
// showcase surface (glass inside the slider).

const EASE = [0.4, 0, 0.2, 1] as const;
const T = { read: 0.6, mission: 2.0, cert: 3.5 }; // when each step starts (s)
const LOOP = 7.6; // seconds per cycle

const rise = (delay: number, y = 16): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay } },
});
const pop = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 18, delay } },
});
const grow = (delay: number, to: string, duration = 0.9): Variants => ({
  hidden: { width: '0%' },
  show: { width: to, transition: { duration, ease: EASE, delay } },
});
// a step node turning from idle to done
const lightUp = (delay: number): Variants => ({
  hidden: { backgroundColor: '#ffffff', color: '#a4abb8', borderColor: '#cdd2d9' },
  show: { backgroundColor: '#3b9eff', color: '#ffffff', borderColor: '#3b9eff', transition: { duration: 0.3, delay } },
});
const tick = (delay: number): Variants => ({
  hidden: { backgroundColor: '#ffffff', borderColor: '#cdd2d9' },
  show: { backgroundColor: '#10b981', borderColor: '#10b981', transition: { duration: 0.25, delay } },
});
const tickMark = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.4 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.25, delay } },
});

const STEPS = [
  { label: 'Materi', Icon: BookOpen, at: T.read },
  { label: 'Misi', Icon: FlaskConical, at: T.mission },
  { label: 'Sertifikat', Icon: Award, at: T.cert },
];
const CHECKS = ['Baca PRD SplitBill', 'Tandai requirement ambigu', 'Kirim 3 pertanyaan ke PM'];

const CourseJourneyShowcase: React.FC = () => {
  const reduce = !!useReducedMotion();
  const CARD = useShowcaseCard();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = window.setTimeout(() => setCycle((c) => c + 1), LOOP * 1000);
    return () => window.clearTimeout(t);
  }, [cycle, inView, reduce]);
  const state = reduce || inView ? 'show' : 'hidden';

  return (
    <div ref={ref} aria-hidden="true" className="relative w-full max-w-[500px] mx-auto select-none font-ld-sans">
      <motion.div key={cycle} initial={reduce ? 'show' : 'hidden'} animate={state} className="flex flex-col gap-3.5">
        {/* course header: thumbnail, title, progress */}
        <motion.div variants={rise(0)} className={`relative rounded-2xl ${CARD} p-3.5 flex items-center gap-3`}>
          <span className="w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br from-ld-lilac to-white flex items-center justify-center">
            <GlassCourseIcon size={34} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold text-ld-onyx">Junior QA Ready</span>
              <span className="rounded bg-emerald-50 px-1.5 py-px text-[9px] font-semibold text-emerald-700">Pemula</span>
            </span>
            <span className="block text-[10px] text-ld-steel">3 modul · 12 lesson · ±8 jam</span>
            <span className="mt-1.5 block h-1.5 rounded-full bg-ld-frost overflow-hidden">
              <motion.span variants={grow(0.3, '100%', T.cert + 0.4)} className="block h-full rounded-full bg-gradient-to-r from-ld-violet to-emerald-500" />
            </span>
          </span>
        </motion.div>

        {/* step track */}
        <motion.div variants={rise(0.15)} className="relative px-6 py-1">
          <span className="absolute left-12 right-12 top-[22px] h-0.5 rounded-full bg-ld-ash/60" />
          <motion.span
            variants={grow(T.read, 'calc(100% - 96px)', T.cert - T.read)}
            className="absolute left-12 top-[22px] h-0.5 rounded-full bg-ld-violet"
          />
          <div className="relative flex justify-between">
            {STEPS.map(({ label, Icon, at }) => (
              <span key={label} className="flex flex-col items-center gap-1.5 w-12">
                <motion.span variants={lightUp(at)} className="w-10 h-10 rounded-full border-2 flex items-center justify-center bg-white">
                  <Icon size={17} />
                </motion.span>
                <span className="text-[10px] font-semibold text-ld-graphite">{label}</span>
              </span>
            ))}
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-3">
          {/* lesson being read */}
          <motion.div variants={rise(T.read - 0.2)} className={`relative rounded-2xl ${CARD} p-3 flex flex-col gap-2`}>
            <span className="flex items-center justify-between">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-emerald-700">Belajar</span>
              <span className="text-[9px] text-ld-steel">4 menit</span>
            </span>
            <span className="text-[11.5px] font-semibold leading-snug text-ld-onyx">Acceptance Criteria yang Bisa Dites</span>
            <span className="flex flex-col gap-1">
              <span className="h-1.5 w-full rounded-full bg-ld-frost" />
              <span className="relative h-1.5 w-[86%] rounded-full bg-ld-frost overflow-hidden">
                <motion.span variants={grow(T.read + 0.5, '100%', 0.6)} className="absolute inset-y-0 left-0 bg-amber-200" />
              </span>
              <span className="h-1.5 w-[64%] rounded-full bg-ld-frost" />
            </span>
            <span className="mt-auto flex items-center gap-1.5">
              <span className="flex-1 h-1 rounded-full bg-ld-frost overflow-hidden">
                <motion.span variants={grow(T.read, '100%', 1.2)} className="block h-full bg-emerald-500" />
              </span>
              <motion.span variants={pop(T.read + 1.2)} className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check size={10} strokeWidth={3.5} />
              </motion.span>
            </span>
          </motion.div>

          {/* mission checklist */}
          <motion.div variants={rise(T.mission - 0.3)} className={`relative rounded-2xl ${CARD} p-3 flex flex-col gap-2`}>
            <span className="flex items-center justify-between">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-amber-700">Praktik</span>
              <span className="text-[9px] text-ld-steel">SplitBill</span>
            </span>
            <span className="text-[11.5px] font-semibold leading-snug text-ld-onyx">Misi: Requirement Analysis</span>
            <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
              {CHECKS.map((c, i) => (
                <li key={c} className="flex items-center gap-1.5 text-[10px] text-ld-slate">
                  <motion.span variants={tick(T.mission + 0.3 + i * 0.35)} className="relative w-3.5 h-3.5 shrink-0 rounded border flex items-center justify-center">
                    <motion.span variants={tickMark(T.mission + 0.35 + i * 0.35)} className="text-white">
                      <Check size={9} strokeWidth={4} />
                    </motion.span>
                  </motion.span>
                  {c}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* certificate pops in at the end */}
        <motion.div
          variants={pop(T.cert + 0.2)}
          className="relative self-end w-[78%] origin-top-right rounded-2xl bg-ld-onyx p-3.5 flex items-center gap-3 overflow-hidden"
        >
          <span className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-ld-violet/30 blur-2xl" />
          <span className="relative w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-[#6cbcff] to-[#1f87e6] ring-4 ring-white/10 flex items-center justify-center text-white">
            <Award size={20} />
          </span>
          <span className="relative min-w-0">
            <span className="block text-[9px] font-semibold uppercase tracking-widest text-ld-lavender">Certificate of completion</span>
            <span className="block text-[13px] font-semibold text-white">Lulus Junior QA Ready</span>
            <span className="block text-[10px] text-white/60">Terverifikasi di mentorqa.com/c</span>
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default CourseJourneyShowcase;
