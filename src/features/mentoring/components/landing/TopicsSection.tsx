import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowRight, AlertCircle, ThumbsUp, Check, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import type { TopicConfig } from '../../../../types/mentoring';
import LoadingState from '../../../../components/common/LoadingState';

// Stacking cards: every card is its own `position: sticky` element pinned at
// the same top offset, so as you scroll the next card slides up and covers
// the previous one. The covered card shrinks and dims slightly while it's
// being covered, then fades out once fully hidden so its edges never peek.

const GAP_PX = 32; // flow gap between cards = extra scroll before the next one starts covering
const NAV_PX = 64; // fixed LightdashNavbar height

const pad = (n: number) => String(n).padStart(2, '0');

interface StackLayout {
  /** window.scrollY at which card 0 pins. */
  start: number;
  /** Scroll distance between two cards pinning (card height + gap). */
  step: number;
}

interface TopicCardProps {
  topic: TopicConfig;
  index: number;
  total: number;
  durationMinutes: number | undefined;
  isLast: boolean;
  scrollY: MotionValue<number>;
  layout: MotionValue<StackLayout>;
  minHeight: number | undefined;
  top: string;
  reduceMotion: boolean;
  cardRef: (el: HTMLDivElement | null) => void;
}

const TopicCard: React.FC<TopicCardProps> = ({
  topic,
  index,
  total,
  durationMinutes,
  isLast,
  scrollY,
  layout,
  minHeight,
  top,
  reduceMotion,
  cardRef,
}) => {
  // 0 → 1 while the next card travels up over this one; > 1 once fully covered.
  // Reads both scrollY and layout, so it also updates when the layout is
  // measured without any scrolling (e.g. browser Back restores the scroll
  // position mid-stack before the cards are measured).
  const covered = useTransform(() => {
    const y = scrollY.get();
    const { start, step } = layout.get();
    if (isLast || step <= 0) return 0;
    return Math.max(0, (y - (start + index * step)) / step);
  });
  const scale = useTransform(covered, [0, 1], [1, reduceMotion ? 1 : 0.92]);
  const dim = useTransform(covered, [0, 1], [0, 0.18]);
  const opacity = useTransform(covered, [1, 1.25], [1, 0]);

  return (
    <>
      <div ref={cardRef} className="sticky" style={{ top, zIndex: index + 1 }}>
        <motion.article
          style={{ scale, opacity, minHeight, transformOrigin: 'center top' }}
          className="relative flex flex-col overflow-hidden rounded-[22px] sm:rounded-[28px] border border-ld-frost bg-ld-canvas"
        >
          {/* Top bar: position in the list + popular chip */}
          <div className="flex items-center gap-2.5 sm:gap-4 px-4 sm:px-7 py-3.5 sm:py-4 border-b border-ld-frost">
            <span className="text-xs sm:text-[13px] font-semibold text-ld-onyx">Topik {pad(index + 1)}</span>
            <span className="text-xs sm:text-[13px] text-ld-fog">dari {pad(total)}</span>
            <div aria-hidden className="hidden sm:flex gap-1 w-40 lg:w-52 ml-2">
              {Array.from({ length: total }, (_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-ld-violet' : 'bg-ld-frost'}`}
                />
              ))}
            </div>
            {topic.popular && (
              <span className="ml-auto inline-flex items-center gap-1.5 h-6 sm:h-7 px-2.5 sm:px-3 rounded-full bg-ld-lilac text-[#1f87e6] text-[11px] sm:text-xs font-semibold">
                <ThumbsUp size={12} />
                Populer
              </span>
            )}
          </div>

          <div className="flex-1 grid grid-cols-[80px_1fr] sm:grid-cols-[200px_1fr] lg:grid-cols-[300px_1fr] items-start gap-x-4 sm:gap-x-8 lg:gap-x-11 gap-y-5 p-4 sm:p-6 lg:p-7 lg:pr-11">
            <div className="sm:row-span-3 w-20 h-20 sm:w-[200px] sm:h-[200px] lg:w-[300px] lg:h-[300px] overflow-hidden rounded-2xl lg:rounded-[20px] bg-ld-lilac">
              {topic.image && (
                <img
                  src={topic.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              )}
            </div>

            <div className="min-w-0 self-center sm:self-start sm:pt-1">
              <h3 className="text-lg sm:text-2xl lg:text-[2rem] font-semibold text-ld-onyx tracking-[-0.025em] leading-tight mb-1.5 sm:mb-3">
                {topic.label}
              </h3>
              <p className="text-[13px] sm:text-base lg:text-[17px] text-ld-slate leading-relaxed line-clamp-3">
                {topic.description}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 sm:col-start-2 min-w-0">
              <h4 className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-ld-fog mb-3 sm:mb-4">
                Yang dibahas
              </h4>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-2.5 sm:gap-y-3.5">
                {(topic.materials ?? []).map((material, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 sm:gap-3 text-sm sm:text-[15px] text-ld-graphite leading-normal"
                  >
                    <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-ld-lilac text-[#1f87e6]">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span>{material}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1 sm:col-start-2 flex flex-wrap items-center gap-3 pt-4 sm:pt-5 border-t border-dashed border-ld-frost">
              <span className="inline-flex items-center gap-2 text-[13px] sm:text-sm text-ld-slate">
                <Clock size={15} />
                {topic.materials?.length ?? 0} materi
                {durationMinutes ? `, sesi ${durationMinutes} menit` : ''}
              </span>
              <Link
                to={`/mentoring/booking?topik=${encodeURIComponent(topic.id)}`}
                className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 h-11 px-4.5 rounded-lg bg-ld-onyx text-white text-sm font-semibold no-underline hover:bg-ld-graphite transition-colors"
              >
                Booking topik ini
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* Darkens the card as the next one slides over it */}
          <motion.div
            aria-hidden
            style={{ opacity: dim }}
            className="pointer-events-none absolute inset-0 bg-ld-onyx"
          />
        </motion.article>
      </div>
      {/* Gap as a separate spacer: a margin on the sticky box itself would let the
        containing block push the covered card up by GAP_PX when the stack ends. */}
      {!isLast && <div aria-hidden style={{ height: GAP_PX }} />}
    </>
  );
};

const TopicsSection: React.FC = () => {
  const { config, loading, error } = useConfig();
  const reduceMotion = !!useReducedMotion();
  const [cardHeight, setCardHeight] = useState<number | undefined>(undefined);
  const stackRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // Space between the stuck header's bottom and the pinned card's bottom. Used as
  // the header's margin-bottom (cancelled by a negative margin on the stack) so
  // the sticky header releases exactly when the last card starts scrolling away.
  const [releaseGap, setReleaseGap] = useState(0);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const layout = useMotionValue<StackLayout>({ start: 0, step: 0 });
  const { scrollY } = useScroll();

  const topics = config?.topics ?? [];
  const total = topics.length;

  // Cards pin just below the sticky header.
  const pinBase = NAV_PX + headerHeight;
  const top = `${pinBase + 8}px`;

  // Equalize card heights (so a shorter card never reveals the one beneath it)
  // and record the scroll geometry the per-card transforms read from.
  // `loading` is a dependency because the stack only mounts once loading ends:
  // with a cached config (browser Back) `total` is already set while loading,
  // so without it this would run once before the stack exists and never again.
  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack || total === 0) return;

    const measure = () => {
      const cards = cardEls.current.slice(0, total).filter(Boolean) as HTMLDivElement[];
      if (cards.length === 0) return;
      const tallest = Math.max(
        ...cards.map((c) => (c.firstElementChild as HTMLElement | null)?.scrollHeight ?? 0),
      );
      setCardHeight((h) => (h === tallest ? h : tallest));

      const header = headerRef.current?.offsetHeight ?? 0;
      setHeaderHeight((h) => (h === header ? h : header));

      const pinTop = parseFloat(getComputedStyle(cards[0]).top) || 0;
      const gap = Math.max(0, Math.round(pinTop + tallest - NAV_PX - header));
      setReleaseGap((g) => (g === gap ? g : gap));
      const stackTop = stack.getBoundingClientRect().top + window.scrollY;
      const nextLayout = { start: stackTop - pinTop, step: tallest + GAP_PX };
      const prev = layout.get();
      if (prev.start !== nextLayout.start || prev.step !== nextLayout.step) layout.set(nextLayout);
    };

    // On viewport resize drop the forced height so cards can re-flow to their
    // natural size; the effect re-runs (cardHeight dep) and re-measures.
    const onResize = () => setCardHeight(undefined);

    measure();
    // Observe the body too: `start` depends on everything above the stack
    // (hero, stats, late-loading images/fonts), not just the stack itself.
    const ro = new ResizeObserver(measure);
    ro.observe(stack);
    ro.observe(document.body);
    window.addEventListener('resize', onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [total, loading, cardHeight, headerHeight, releaseGap, layout]);

  // Warm the cache for every topic image.
  useEffect(() => {
    config?.topics.forEach((t) => {
      if (t.image) new Image().src = t.image;
    });
  }, [config]);

  return (
    <section id="topics" className="scroll-mt-16 pt-12 md:pt-24 pb-12 md:pb-24 bg-ld-cloud font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header + stack share a wrapper so the sticky title releases together
            with the last card (see releaseGap). */}
        <div className="relative">
          <div
            ref={headerRef}
            className="sticky z-[50] bg-ld-cloud text-center pt-4 pb-3 sm:pt-6 sm:pb-4"
            style={{ top: NAV_PX, marginBottom: releaseGap }}
          >
            <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-2 sm:mb-3">
              {total > 0 ? `${total} Topik QA Engineering` : 'Topik QA Engineering'}
            </h2>
            <p className="text-ld-slate mx-auto text-sm sm:text-base leading-relaxed">
              Pilih satu atau kombinasi topik sesuai kebutuhan karirmu.
            </p>
          </div>

          <div style={{ marginTop: -releaseGap }}>
            {loading && <LoadingState label="Memuat topik…" className="py-16" />}

            {!loading && error && (
              <div className="flex items-center justify-center gap-2 py-16 text-ld-slate">
                <AlertCircle size={18} />
                <span className="text-sm">Gagal memuat topik.</span>
              </div>
            )}

            {!loading && total > 0 && (
              <div className="w-full max-w-5xl mx-auto">
                <div ref={stackRef} className="relative">
                  {topics.map((topic, i) => (
                    <TopicCard
                      key={topic.id}
                      topic={topic}
                      index={i}
                      total={total}
                      durationMinutes={config?.bookingRules?.sessionDurationMinutes}
                      isLast={i === total - 1}
                      scrollY={scrollY}
                      layout={layout}
                      minHeight={cardHeight}
                      top={top}
                      reduceMotion={reduceMotion}
                      cardRef={(el) => {
                        cardEls.current[i] = el;
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="text-center mt-8">
          <Link
            to="/mentoring/booking"
            className="inline-flex items-center gap-2 px-6 py-3 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
          >
            Pilih Topik & Booking
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default TopicsSection;
