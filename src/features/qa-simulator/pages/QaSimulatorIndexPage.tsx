import React, { useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { GLASS_SURFACE } from '../../../components/common/glass';
import { GlassClockIcon, GlassFlagIcon, GlassGiftIcon, GlassLayersIcon } from '../../../components/illustration/GlassProgramIcons';
import { GREEN_HUE } from '../../portfolio-review/lib/reviewHues';
import DifficultyBadge from '../../../components/common/DifficultyBadge';
import Seo from '../../../components/common/Seo';
import { useSimulatorIndex } from '../hooks/useSimulatorData';
import type { SimulatorProjectSummary } from '../../../types/qaSimulator';
import SimHeroSection from '../components/landing/SimHeroSection';
import SimFactRail from '../components/landing/SimFactRail';
import SimTasksSection from '../components/landing/SimTasksSection';
import SimHowItWorksSection from '../components/landing/SimHowItWorksSection';
import SimPortfolioSection from '../components/landing/SimPortfolioSection';
import SimFeaturesSection from '../components/landing/SimFeaturesSection';
import SimSkillsSection from '../components/landing/SimSkillsSection';
import SimFaqSection from '../components/landing/SimFaqSection';
import SimFinalCtaSection from '../components/landing/SimFinalCtaSection';
import CoursePromoStrip from '../../qa-course/components/CoursePromoStrip';
import { PROJECT_MOCKUPS } from '../components/landing/projectMockupMap';
import { pageSeo } from '../../../lib/pageSeo';
import { simulatorJsonLd } from '../data/simulatorSeo';
import { trackSimProjectClicked } from '../components/landing/landingAnalytics';

const SEO = pageSeo('/qa-simulator');
const SEO_DESCRIPTION = SEO.description;


// One timing for every hover piece (card lift, shadow, mockup rise, title,
// arrow) so they move together. Tailwind v4 translate utilities set the CSS
// `translate` property, so transitions must list `translate`, not `transform`.
const HOVER_EASE = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';

// "Pilih project" on the white canvas: every project at once in a grid (few
// enough that a carousel only hid them). Each card: the product's phone mockup
// on its tinted panel, then level, title, summary and effort (hours, phase count).
// Available cards are the link; coming-soon ones are dashed and muted.
const ProjectCard: React.FC<{ project: SimulatorProjectSummary; recommended: boolean; position: number }> = ({ project, recommended, position }) => {
  const available = project.status === 'available';
  const mock = PROJECT_MOCKUPS[project.id];
  const content = (
    <>
      <div className={`relative aspect-[16/11] overflow-hidden ${available && mock ? mock.bg : 'bg-ld-cloud'}`}>
        {mock && (
          <div className={`absolute top-[13%] left-1/2 -translate-x-1/2 ${HOVER_EASE} transition-[translate] will-change-[translate] motion-reduce:transition-none ${available ? 'group-hover:-translate-y-2' : 'opacity-50 grayscale'}`}>
            <div className="scale-[1.15] origin-top"><mock.Mockup /></div>
          </div>
        )}
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          <span className="px-2.5 py-1 rounded-md bg-white/85 backdrop-blur-sm text-[11px] font-semibold uppercase tracking-widest text-ld-graphite">
            {project.product}
          </span>
          {recommended && available && (
            // liquid-glass pill (same surface as the hero chips) with the duotone
            // start flag, so it reads on every panel tint without shouting
            <span className={`${GLASS_SURFACE} relative inline-flex items-center gap-1.5 rounded-full pl-1 pr-3 py-1 text-[11px] font-semibold text-ld-violet shadow-[0_6px_16px_-8px_rgba(21,118,214,0.55)]`}>
              <GlassFlagIcon size={20} />
              Mulai dari sini
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 gap-3 p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <DifficultyBadge difficulty={project.difficulty} />
          <span className="text-xs text-ld-steel">{project.domain}</span>
        </div>
        <h3 className={`m-0 text-xl font-semibold leading-snug tracking-[-0.01em] transition-colors ${HOVER_EASE} ${available ? 'text-ld-graphite group-hover:text-ld-violet' : 'text-ld-slate'}`}>
          {project.title}
        </h3>
        <p className="m-0 text-sm leading-relaxed text-ld-slate flex-1">{project.summary}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ld-steel">
          <span className="inline-flex items-center gap-1.5"><GlassClockIcon size={20} /> ±{project.estimatedHours} jam</span>
          <span className="inline-flex items-center gap-1.5"><GlassLayersIcon size={20} /> {project.phaseTitles.length} phase</span>
        </div>
        {/* the phases in order, so a visitor can pick by skill, not only by level;
            same as the home ProjectSlider: readable text with a light chevron between */}
        {project.phaseTitles.length > 0 && (
          <ol
            aria-label="Tahapan project"
            className={`m-0 p-0 list-none flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm ${available ? 'text-ld-slate' : 'text-ld-fog'}`}
          >
            {project.phaseTitles.map((title, i) => (
              <li key={title} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-ld-mist" />}
                {title}
              </li>
            ))}
          </ol>
        )}
        <div className="mt-2 pt-4 border-t border-ld-frost flex items-center justify-between gap-3">
          {available ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ld-violet">
                Mulai simulasi <ArrowRight size={15} className={`transition-[translate] ${HOVER_EASE} group-hover:translate-x-1 motion-reduce:transition-none`} />
              </span>
              {/* plain icon + label (no pill): duotone gift in the review verdicts' green */}
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <GlassGiftIcon size={20} hue={GREEN_HUE} />
                Gratis
              </span>
            </>
          ) : (
            <span className="text-sm font-medium text-ld-fog">Segera hadir</span>
          )}
        </div>
      </div>
    </>
  );
  const cls = 'group flex flex-col h-full rounded-2xl border overflow-hidden no-underline';
  return available ? (
    <Link
      to={`/qa-simulator/${project.id}`}
      onClick={() => trackSimProjectClicked({ projectId: project.id, placement: 'project_card', difficulty: project.difficulty, position, recommended })}
      className={`${cls} bg-white border-ld-frost shadow-[0_1px_2px_rgba(26,27,37,0.04)] transition-[translate,box-shadow,border-color] ${HOVER_EASE} hover:-translate-y-1 motion-reduce:transition-[box-shadow,border-color] hover:border-ld-lavender hover:shadow-[0_16px_36px_-16px_rgba(16,60,120,0.28)] motion-reduce:hover:translate-y-0`}
    >
      {content}
    </Link>
  ) : (
    <div className={`${cls} bg-white/60 border-dashed border-ld-ash`} aria-disabled="true">{content}</div>
  );
};

const ProjectsSection: React.FC = () => {
  const { index, loading, error, retry } = useSimulatorIndex();
  const projects = index?.projects ?? [];
  // The easiest open project gets the "start here" tag (index order is not guaranteed).
  const LEVEL = { beginner: 0, intermediate: 1, advanced: 2 } as const;
  const recommendedId = projects
    .filter((p) => p.status === 'available')
    .sort((a, b) => (LEVEL[a.difficulty] ?? 9) - (LEVEL[b.difficulty] ?? 9))[0]?.id;

  return (
    <section
      id="project"
      // white centre, soft brand-blue glow from the left and right edges (same as the home "Bacaan singkat untuk QA")
      className="relative py-16 md:py-24 scroll-mt-16 bg-white bg-[radial-gradient(ellipse_42%_75%_at_0%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%),radial-gradient(ellipse_42%_75%_at_100%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%)]"
    >

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="mb-10 md:mb-12">
          <div className="max-w-2xl">
            <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Pilih project</p>
            <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1]">
              Project simulasi QA yang bisa kamu kerjakan
            </h2>
            <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed">
              Tiap project punya produk, PRD dan aplikasi staging sendiri. Mulai dari level yang paling cocok, lalu naik ke studi kasus yang lebih kompleks.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Memuat project…">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[560px] rounded-2xl bg-ld-cloud animate-pulse" />
            ))}
          </div>
        ) : error || !index ? (
          <div className="text-center py-16 rounded-2xl border border-ld-frost bg-white">
            <p className="text-sm text-ld-slate mb-4">{error ?? 'Gagal memuat project.'}</p>
            <button onClick={retry} className="px-5 py-2.5 rounded-lg bg-ld-violet text-white text-sm font-medium cursor-pointer border-none hover:bg-[#1f87e6] transition-colors">Coba lagi</button>
          </div>
        ) : (
          <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Daftar project">
            {projects.map((p, i) => (
              <li key={p.id} className="min-w-0"><ProjectCard project={p} recommended={p.id === recommendedId} position={i + 1} /></li>
            ))}
          </ul>
        )}

        {/* Beginners without the theory yet: point them to the guided course
            right where they pick a project. Spacing lives on the strip, so
            nothing is left behind when it hides (no published course). */}
        <CoursePromoStrip
          className="mt-6 mb-0"
          body="Belum paham dasar QA? Ikuti QA Course dulu: materi singkat berurutan, lalu misi di simulator ini, dan lulus bawa portfolio."
        />
      </div>
    </section>
  );
};

const QaSimulatorIndexPage: React.FC = () => {
  const { hash } = useLocation();
  // same index ProjectsSection and SimFactRail read (one shared request)
  const { index } = useSimulatorIndex();
  const jsonLd = useMemo(() => simulatorJsonLd(SEO_DESCRIPTION, index?.projects ?? []), [index]);

  // Deep links like /qa-simulator#project (the Labs header "Projects" link).
  // App's ScrollToTop skips hashed URLs so this effect owns the scroll.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (!el) return;
    const t = window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <div className="w-full bg-ld-canvas font-ld-sans">
      <Seo {...SEO} jsonLd={jsonLd} />
      <SimHeroSection />
      <SimFactRail />
      <ProjectsSection />
      <SimTasksSection />
      <SimHowItWorksSection />
      <SimPortfolioSection />
      <SimFeaturesSection />
      <SimSkillsSection />
      <SimFaqSection />
      <SimFinalCtaSection />
    </div>
  );
};

export default QaSimulatorIndexPage;
