import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import SimTaskModal from './SimTaskModal';
import { SIM_TASKS, type SimTask } from './simTasks';
import { SIM_INTERVIEW_QUESTIONS } from '../../data/landingContent';
import { useIsMobileSheet } from '../../../../hooks/useMediaQuery';
import { trackSimTaskOpened } from './landingAnalytics';

// "Siap interview": real QA interview questions, each tied to the simulator
// task that trains the answer. Only the question is written here; what the
// task involves lives in simTasks.ts (the "Tugas di simulator" bento), and a
// card opens that same SimTaskModal, so the two sections never repeat each
// other. The intro carries the "no experience without a job" pitch (the old
// "Kenapa simulasi?" section); what goes in the portfolio is SimPortfolioSection's.

// copy in data/landingContent.ts (shared with the crawler HTML)
const QUESTIONS = SIM_INTERVIEW_QUESTIONS;

const HOVER_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

// Phones (< 640px): the cards are a swipeable row that also advances by
// itself. It only runs while the row is on screen, no dialog is open and the
// visitor hasn't touched it in the last few seconds; never with reduced motion.
const AUTOPLAY_MS = 4500;
const IDLE_AFTER_TOUCH_MS = 8000;

function useAutoSlider(count: number, enabled: boolean) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const pausedUntil = useRef(0);

  // scrollLeft at which slide i sits at the start of the row (after its padding)
  const slideLeft = (el: HTMLElement, slide: HTMLElement) =>
    slide.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft);

  const goTo = useCallback((i: number) => {
    const el = trackRef.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slideLeft(el, slide), behavior: 'smooth' });
  }, []);

  // which card is closest to the start of the row
  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    let best = 0;
    let bestDist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs(slideLeft(el, c as HTMLElement) - el.scrollLeft);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    setActive(best);
  }, []);

  const pause = useCallback(() => { pausedUntil.current = Date.now() + IDLE_AFTER_TOUCH_MS; }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || !enabled) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !inView || count < 2) return;
    const t = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      goTo((active + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [enabled, inView, count, active, goTo]);

  return { trackRef, active, goTo, onScroll, pause };
}

const SimSkillsSection: React.FC = () => {
  const [open, setOpen] = useState<SimTask | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const items = QUESTIONS.flatMap(({ question, taskId }) => {
    const task = SIM_TASKS.find((t) => t.id === taskId);
    return task ? [{ question, task }] : [];
  });

  const mobile = useIsMobileSheet();
  const reduce = useReducedMotion();
  const { trackRef, active, goTo, onScroll, pause } = useAutoSlider(items.length, mobile && !reduce && !open);

  return (
    // same light-blue to white gradient as SimTasksSection (same cards, same
    // modal); the white bottom runs into the FAQ's white band below
    <section className="py-16 md:py-24 bg-[linear-gradient(180deg,#f7faff,#ffffff)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-16 items-start">
        <div className="lg:sticky lg:top-24">
          <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Siap interview</p>
          <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1]">
            Pertanyaan interview QA yang bisa kamu jawab dengan contoh nyata
          </h2>
          <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed max-w-md">
            Lowongan minta pengalaman, padahal pengalaman baru didapat setelah kerja. Di sini kamu dapat pengalamannya dulu: tiap jawaban punya contoh dari project yang kamu kerjakan sendiri. Klik pertanyaan untuk lihat tugas yang melatihnya.
          </p>
        </div>

        <div className="min-w-0">
        {/* phones: auto-advancing, swipeable row (scroll-snap, next card peeks in,
            track runs to the screen edges); sm and up: a 2 column grid */}
        <ul
          ref={trackRef}
          onScroll={onScroll}
          onPointerDown={pause}
          onTouchStart={pause}
          onFocus={pause}
          aria-label="Pertanyaan interview"
          className="m-0 p-0 list-none flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 scroll-px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 sm:gap-4"
        >
          {items.map(({ question, task }) => (
            <li key={task.id} className="min-w-0 shrink-0 w-[85%] snap-start sm:w-auto">
              <button
                type="button"
                onClick={() => { trackSimTaskOpened(task.id, 'interview'); setOpen(task); }}
                aria-haspopup="dialog"
                className={`group w-full h-full flex flex-col gap-4 rounded-2xl border border-ld-frost bg-white p-4 sm:p-5 text-left cursor-pointer transition-[border-color,box-shadow,translate] ${HOVER_EASE} hover:-translate-y-0.5 hover:border-ld-lavender hover:shadow-[0_10px_24px_-14px_rgba(16,60,120,0.3)] focus-visible:outline-2 focus-visible:outline-ld-violet motion-reduce:hover:translate-y-0`}
              >
                <span className="flex-1 text-[15px] sm:text-base font-semibold leading-snug text-ld-graphite">
                  <span aria-hidden="true" className="text-ld-violet">“</span>{question}<span aria-hidden="true" className="text-ld-violet">”</span>
                </span>
                <span className="flex items-center gap-2.5 pt-3 border-t border-ld-frost/70">
                  <task.Icon size={28} className="shrink-0" />
                  <span className="flex-1 min-w-0 text-xs leading-snug">
                    <span className="block text-ld-steel">Dilatih di</span>
                    <span className={`block font-semibold text-ld-graphite transition-colors ${HOVER_EASE} group-hover:text-ld-violet`}>{task.title}</span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ld-fog transition-colors group-hover:text-ld-violet" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {/* position dots (phones only); tap to jump */}
        <div className="flex justify-center gap-1.5 mt-4 sm:hidden">
          {items.map(({ task }, i) => (
            <button
              key={task.id}
              type="button"
              aria-label={`Pertanyaan ${i + 1}`}
              aria-current={active === i ? 'true' : undefined}
              onClick={() => { pause(); goTo(i); }}
              className={`h-1.5 rounded-full border-none p-0 cursor-pointer transition-[width,background-color] duration-300 ${active === i ? 'w-5 bg-ld-violet' : 'w-1.5 bg-ld-frost'}`}
            />
          ))}
        </div>
        </div>
      </div>
      <AnimatePresence>{open && <SimTaskModal key={open.id} task={open} source="interview" onClose={close} />}</AnimatePresence>
    </section>
  );
};

export default SimSkillsSection;
