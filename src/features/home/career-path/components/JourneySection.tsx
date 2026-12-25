import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { JOURNEYS } from '../data/programs';
import MentorMark from '../../../../components/illustration/MentorMark';
import {
  GlassCourseIcon,
  GlassMentoringIcon,
  GlassPortfolioIcon,
  GlassSimulatorIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import { track } from '../../../../lib/analytics';

// Glass icon(s) of the program(s) each journey points at, in `via` order.
const VIA_ICONS: Record<string, React.FC<GlassIconProps>[]> = {
  new: [GlassCourseIcon],
  improve: [GlassSimulatorIcon, GlassCourseIcon],
  showcase: [GlassPortfolioIcon],
  grow: [GlassMentoringIcon],
};

const JourneySection: React.FC = () => (
  // soft blue glow from the top edge, same as the home sections (ProductSlider, RevampFaq)
  <section
    id="journey"
    className="scroll-mt-16 bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] py-16 md:py-24"
  >
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h2 className="m-0 text-3xl font-semibold leading-tight tracking-[-0.02em] text-ld-graphite sm:text-4xl">Sudah Tahu Tujuanmu? Langsung Pilih</h2>
        <p className="m-0 mt-3 text-base text-ld-slate sm:text-lg">Lewati quiz dan langsung ke program yang sesuai dengan posisimu saat ini.</p>
      </div>
      {/* Phones: swipeable slider (next card peeks in); sm+: grid. */}
      <ul aria-label="Pilih tujuanmu" className="-mx-4 my-0 flex list-none snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:py-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {JOURNEYS.map((j) => (
          <li key={j.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <Link
              to={j.to}
              onClick={() => track('journey_card_click', { journey: j.id })}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ld-frost bg-white no-underline transition-all motion-safe:hover:-translate-y-1 hover:border-ld-violet/50 hover:shadow-[0_6px_16px_rgba(16,60,120,0.16)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ld-violet"
            >
              <div className="relative flex h-52 justify-center overflow-hidden bg-ld-lilac pt-3">
                {/* big faint Mentor.QA mark behind the person, tilted right like the course detail hero */}
                <MentorMark className="pointer-events-none absolute left-1/2 -bottom-[20%] w-[88%] max-w-[330px] -translate-x-1/2 rotate-[10deg] origin-center h-auto text-ld-violet opacity-[0.12]" />
                <img
                  src={`/shared/img/journey/${j.id}.webp`}
                  alt=""
                  width={600}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="relative h-full w-auto max-w-full object-contain object-bottom transition-transform duration-300 motion-safe:group-hover:scale-105 origin-bottom"
                />
                {/* Program label, on hover / keyboard focus: a blue band slides up from the
                    bottom, then the glass icon(s) + program name rise in. On leave the
                    content fades first and the band slides back down after it. */}
                <div className="absolute inset-x-0 bottom-0 z-10 h-12 overflow-hidden">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 translate-y-full bg-gradient-to-r from-ld-violet to-[#1f87e6] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] delay-150 group-hover:translate-y-0 group-hover:delay-0 group-focus-visible:translate-y-0 group-focus-visible:delay-0 motion-reduce:transition-none"
                  />
                  <p className="relative m-0 flex h-full items-center justify-center gap-2 px-4 text-sm font-semibold text-white opacity-0 translate-y-1.5 transition-[opacity,translate] duration-200 delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:delay-200 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:delay-200 motion-reduce:translate-y-0">
                    <span aria-hidden="true" className="flex shrink-0 -space-x-1.5">
                      {(VIA_ICONS[j.id] ?? []).map((Icon, i) => (
                        <span key={i} className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(16,60,120,0.25)]">
                          <Icon size={22} />
                        </span>
                      ))}
                    </span>
                    <span className="truncate">{j.via}</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="m-0 text-lg font-semibold leading-snug text-ld-onyx">{j.title}</h3>
                <p className="m-0 mt-2 text-sm leading-relaxed text-ld-slate">{j.description}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-ld-violet">
                  Mulai <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default JourneySection;
