import React from 'react';
import { Link } from 'react-router-dom';
import { type LucideIcon, ArrowRight, ArrowUpRight, Check, ChevronDown, Download, FlaskConical, GraduationCap, Users } from 'lucide-react';
import ProofIcon from '../components/ProofIcon';
import ProjectCard from '../components/ProjectCard';
import ReleaseIllustration from '../components/ReleaseIllustration';
import Reveal from '../components/Reveal';
import HeadlineGreeting from '../components/HeadlineGreeting';
import { usePauseOffscreen } from '../usePauseOffscreen';
import { PROFILE_CUTOUT, TILE_GLOW } from '../tileStyles';
import { GlassAgentIcon, GlassHeartIcon } from '../../../../components/illustration/GlassProgramIcons';
import LatestWriting from '../components/LatestWriting';
import MentoringPartners from '../components/MentoringPartners';
import { DarkBackdrop } from '../components/shared';
import { Marquee, SectionHead, Squiggle, btn, btnQuiet } from '../components/kit';
import {
  type Project,
  type Quote,
  HOME_PROJECT_IDS,
  PROJECTS,
  type Tool,
  ABOUT_PATH,
  PROJECTS_PATH,
  ARTIFACTS,
  CASE_STUDY_MENTORQA_PATH,
  CV_URL,
  OPEN_TO,
  EXPERIENCE,
  MAIN_QUOTE,
  PROOF_STATS,
  SHORT_QUOTES,
  TEACHING_OFFERS,
  TOOLKIT,
  TOOLKIT_MORE,
  type ToolGroup,
} from '../data';

// Home page in the butternut.ai style: centred aurora hero, bento of case
// studies, a rounded "how I work" panel, a navy table, a mentoring panel,
// a tools marquee and masonry quotes. The contact card is the layout's
// footer (FooterCard).

/* ─── Hero ─────────────────────────────────────────────────────────────── */

// Inline pictures in the headline, sized to the type (em), sitting on the text's middle.
const INLINE = 'inline-block align-middle h-[0.86em] -translate-y-[0.06em]';

// Both pictures share one tile: a rounded glass square, the size of the letters.
const TILE = `${INLINE} pp-glass w-[0.86em] rounded-[0.24em]`;


/** My photo (transparent cutout) on the glass tile, before "I". Hover (tap on phones) = a typed greeting. */
const HeadlinePhoto: React.FC = () => (
  <HeadlineGreeting className={`${INLINE} w-[0.86em] cursor-default`}>
    <span className="pp-glass block w-full h-full rounded-[0.24em] overflow-hidden" style={TILE_GLOW}>
      <img
        src={PROFILE_CUTOUT}
        alt="Agus Budiman"
        width={120}
        height={120}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="w-full h-full object-cover object-top scale-[1.2] origin-top translate-y-[6%]"
      />
    </span>
  </HeadlineGreeting>
);

/** Custom AI agent mark on the same glass tile as the photo, after "AI agents". */
const HeadlineAgent: React.FC = () => (
  <span className={`${TILE} inline-grid place-items-center`} style={TILE_GLOW}>
    <span className="w-[92%] h-[92%] grid" style={AGENT_FACE}>
      <GlassAgentIcon hue={AGENT_HUE} className="w-full h-full" />
    </span>
  </span>
);

// Robot in the portfolio's lilac to violet, light enough to read on the violet glow,
// with a deep indigo face.
const AGENT_HUE = { from: '#f3f0ff', to: '#a99bff', light: '#d8d0ff' };
const AGENT_FACE = { '--duo-face': '#2a1f8f' } as React.CSSProperties;

/** "loved" in the recommendations heading: the headline tile (same glass, same glow) with a glass heart. */
const HeadingHeart: React.FC = () => (
  <>
    <span className={`${TILE} inline-grid place-items-center`} style={TILE_GLOW} aria-hidden="true">
      <GlassHeartIcon hue={AGENT_HUE} className="w-[82%] h-[82%]" />
    </span>
    <span className="sr-only">loved</span>
  </>
);

// Hero lines come in one after another on first paint (.pp-enter in theme.css).
const enterDelay = (ms: number) => ({ '--pp-delay': `${ms}ms` }) as React.CSSProperties;

/** "Open to" status above the headline: glass pill (same .pp-glass as the headline tiles), header's pulsing green light. */
const OpenToPill: React.FC = () => {
  const ref = usePauseOffscreen<HTMLParagraphElement>();
  if (!OPEN_TO.show) return null;
  return (
    <p
      ref={ref}
      className="pp-enter pp-glass m-0 inline-flex items-center gap-2.5 h-9 pl-3.5 pr-4 rounded-full text-[13px] text-white/80"
    >
      <span className="relative w-2 h-2 flex-shrink-0" aria-hidden="true">
        <span className="pp-status-pulse absolute inset-0 rounded-full bg-emerald-400" />
        <span className="absolute inset-0 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.55)]" />
      </span>
      <span>
        Open to <strong className="font-semibold text-white">{OPEN_TO.role}</strong> roles
        <span className="text-white/35"> · </span>
        {OPEN_TO.location}
      </span>
    </p>
  );
};

/** Small chevron at the hero's bottom edge that points at the case studies (sm+; phones scroll anyway). */
const ScrollCue: React.FC = () => {
  const ref = usePauseOffscreen<HTMLAnchorElement>();
  return (
    <a
      ref={ref}
      href="#work"
      aria-label="Scroll to the case studies"
      style={enterDelay(980)}
      className="pp-enter hidden sm:grid absolute bottom-6 left-1/2 -ml-5 w-10 h-10 place-items-center rounded-full border border-white/15 text-white/55 no-underline transition-colors hover:text-white hover:border-white/40"
    >
      <ChevronDown size={18} className="pp-nudge" />
    </a>
  );
};

const Hero: React.FC = () => (
  // Pulled up under the sticky, transparent header so the aurora fills the top.
  <section className="relative overflow-hidden -mt-[68px] pt-[68px]">
    <DarkBackdrop glow="hero" />
    {/* Fills the screen under the header (capped on tall screens) with the content centred,
        so the hero keeps its height whatever the copy above the headline is. */}
    <div className="relative max-w-[1200px] mx-auto px-3 sm:px-6 pt-12 pb-6 sm:pt-16 sm:pb-20 min-h-[min(calc(100svh-68px),860px)] flex flex-col items-center justify-center text-center gap-6 sm:gap-7">
      {/* 2 lines from 1180px, 3 on tablets, 4 on phones (phone size follows the width: the longest
          line, "automation and", just fits). Keep the copy this short if it changes. */}
      <OpenToPill />
      <h1 style={enterDelay(80)} className="pp-enter m-0 text-[clamp(32px,11.5vw,52px)] sm:text-[60px] md:text-[64px] lg:text-[76px] xl:text-[84px] leading-[1.04] tracking-[-0.03em] font-semibold text-[#eeeef8] max-w-[1120px]">
        <HeadlinePhoto /> I build test automation and AI agents <HeadlineAgent /> teams{' '}
        <span className="pp-gradient-text">ship on.</span>
      </h1>
      <p className="pp-enter m-0 text-[15px] sm:text-[17px] leading-relaxed text-white/65 max-w-[620px]" style={enterDelay(200)}>
        6+ years testing web and mobile products in fintech, travel and health. At Fit Hub I built agentic QA, with{' '}
        <strong className="text-white font-semibold">98% of drafted test cases accepted</strong> in review. Before that I cut a
        3-hour sanity cycle to 30 minutes.
      </p>
      <div className="pp-enter flex flex-col sm:flex-row gap-3" style={enterDelay(320)}>
        <a href="#work" className={btn}>
          Read the case studies <ArrowRight size={16} />
        </a>
        <a href={CV_URL} target="_blank" rel="noopener noreferrer" className={btnQuiet}>
          Download CV <Download size={16} />
        </a>
      </div>

      {/* Proof pill: company logos stacked like the reference's avatars. */}
      <Link
        to={`${ABOUT_PATH}#experience`}
        style={enterDelay(460)}
        className="pp-enter mt-6 inline-flex flex-col sm:flex-row items-center gap-3 sm:gap-4 px-5 sm:pl-3 sm:pr-5 py-4 sm:py-3 rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md no-underline transition-colors hover:border-white/25"
      >
        {/* Oldest to newest, left to right: the current company ends the row (and sits on top). */}
        <span className="flex flex-shrink-0">
          {[...EXPERIENCE].reverse().map((e, i) => (
            <img
              key={e.company}
              src={e.logo}
              alt={e.company}
              width={36}
              height={36}
              loading="eager"
              decoding="async"
              style={enterDelay(600 + i * 70)}
              className={`pp-pop w-9 h-9 rounded-full object-contain bg-white p-1 ring-2 ring-black ${i > 0 ? '-ml-2.5' : ''}`}
            />
          ))}
        </span>
        <span className="flex flex-col items-center sm:items-start text-center sm:text-left leading-tight min-w-0">
          <span className="text-[15px] text-white">
            <strong className="font-semibold">6+ years</strong> across {EXPERIENCE.length} product teams
          </span>
          <span className="text-[12px] text-white/55">Web · Android · iOS · API</span>
        </span>
      </Link>
    </div>
    <ScrollCue />
  </section>
);

/* ─── Selected work: bento ─────────────────────────────────────────────── */

// The four case studies on the home bento, in this order (simple cards, same as /projects).
const HOME_PROJECTS = HOME_PROJECT_IDS.map((id) => PROJECTS.find((p) => p.id === id))
  .filter((p): p is Project => Boolean(p));

const SelectedWork: React.FC = () => (
  <section id="work" className="scroll-mt-[68px] max-w-[1200px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-9 sm:gap-12">
    <Reveal>
      <SectionHead
        title={
          <>
            Tested in production, <Squiggle>not in slides</Squiggle>
          </>
        }
        intro="Case studies from the job and from products I own, each with the numbers behind it."
      />
    </Reveal>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Tall tile: the headline numbers, big italic line like the reference. */}
      <Reveal className="pp-panel relative overflow-hidden p-7 sm:p-9 flex flex-col gap-8 lg:row-span-2">
        <p className="pp-display m-0 italic font-light text-[40px] sm:text-[48px] leading-[1.08] text-white/80">
          Fewer bugs.
          <br />
          <span className="text-white/45">Faster releases.</span>
        </p>
        <ul className="m-0 p-0 list-none flex flex-col gap-5">
          {PROOF_STATS.map((s) => (
            <li key={s.label} className="flex items-center gap-4">
              <ProofIcon kind={s.icon} className="w-11 h-11 flex-shrink-0" />
              <span className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[24px] font-semibold tracking-[-0.02em] leading-none text-white">{s.value}</span>
                <span className="text-[13px] text-ld-slate leading-snug">{s.label}</span>
                <span className="text-[11px] text-ld-steel">{s.source}</span>
              </span>
            </li>
          ))}
        </ul>
        {/* Desktop only: on phones and tablets the tile is a short card in the stack. */}
        <ReleaseIllustration className="hidden lg:block mt-auto -mb-2 w-full max-w-[300px] self-center h-auto" />
      </Reveal>

      {/* Right of the tall tile: 2 x 2 simple project cards. */}
      <div className="lg:col-span-2 lg:row-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Wrapped: the card's own hover lift is a transform too. */}
        {HOME_PROJECTS.map((p, i) => (
          <Reveal key={p.id} delay={80 + i * 80} className="flex flex-col">
            <ProjectCard p={p} className="flex-grow" />
          </Reveal>
        ))}
      </div>
    </div>

    <Link to={PROJECTS_PATH} className={`${btnQuiet} self-center`}>
      All {PROJECTS.length} projects <ArrowRight size={16} />
    </Link>
  </section>
);

/* ─── How I work: rounded panel, ghost numbers ─────────────────────────── */

const HowIWork: React.FC = () => (
  <section id="artifacts" className="scroll-mt-[68px] px-3 sm:px-6 py-6">
    <div className="pp-panel max-w-[1200px] mx-auto px-5 sm:px-12 py-12 sm:py-20 flex flex-col gap-10 sm:gap-14">
      <Reveal>
        <SectionHead
          title={
            <>
              Shown, not <Squiggle>told</Squiggle>
            </>
          }
          intro="The three documents I hand every team. Each links to a real one from Mentor.QA, so nothing here is an employer's confidential work."
        />
      </Reveal>
      <ol className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-10 md:gap-6 items-start">
        {ARTIFACTS.map((a, i) => (
          <React.Fragment key={a.title}>
            {i > 0 && (
              <li aria-hidden="true" className="hidden md:flex pt-16 text-white/40">
                <ArrowRight size={28} strokeWidth={1.5} />
              </li>
            )}
            <Reveal as="li" delay={i * 120} className="relative flex flex-col items-center text-center">
              <span aria-hidden="true" className="pp-ghost-num">
                {i + 1}
              </span>
              <div className="mt-1 relative flex flex-col items-center gap-2.5">
                <span className="text-[20px] font-semibold text-white">{a.title}</span>
                <span className="text-[14px] leading-relaxed text-ld-slate max-w-[280px]">{a.description}</span>
                <Link
                  to={`${CASE_STUDY_MENTORQA_PATH}#${a.anchor}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--pp-ink)] hover:text-white no-underline"
                >
                  See the real one <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>
          </React.Fragment>
        ))}
      </ol>
    </div>
  </section>
);

/* ─── Experience: navy table ───────────────────────────────────────────── */

const Experience: React.FC = () => (
  <section id="experience" className="scroll-mt-[68px] max-w-[1100px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-9 sm:gap-12">
    <Reveal>
    <SectionHead
      title="Five teams, one win at each"
      intro={
        <>
          Health, fintech, travel and enterprise products.{' '}
          <Link to={ABOUT_PATH} className="text-[var(--pp-ink)] hover:text-white no-underline">
            Full story on the About page.
          </Link>
        </>
      }
    />
    </Reveal>
    <Reveal as="ol" className="pp-panel-navy m-0 p-0 list-none px-5 sm:px-10 py-3">
      {EXPERIENCE.map((e, i) => (
        <li
          key={e.company}
          className={`grid grid-cols-[44px_minmax(0,1fr)] md:grid-cols-[44px_220px_minmax(0,1fr)_28px] gap-x-5 gap-y-1.5 items-center py-6 ${
            i > 0 ? 'border-t border-white/[0.08]' : ''
          }`}
        >
          <img
            src={e.logo}
            alt=""
            width={44}
            height={44}
            loading="lazy"
            decoding="async"
            className="w-11 h-11 rounded-full object-contain bg-white p-1.5 row-span-2 md:row-span-1 self-start md:self-center"
          />
          <span className="flex flex-col leading-snug">
            <span className="text-[15px] font-semibold text-white">{e.company}</span>
            <span className="text-[12px] text-ld-steel">
              {e.role} · {e.period}
            </span>
          </span>
          <span className="text-[14px] leading-relaxed text-ld-slate">{e.highlight}</span>
          <span className="hidden md:grid w-7 h-7 rounded-full bg-ld-violet place-items-center text-white" aria-hidden="true">
            <Check size={15} strokeWidth={2.5} />
          </span>
        </li>
      ))}
    </Reveal>
  </section>
);

/* ─── Teaching: mentoring info panel ──────────────────────────────────── */

const OFFER_ICONS: Record<string, LucideIcon> = {
  '/mentoring': Users,
  '/courses': GraduationCap,
  '/qa-simulator': FlaskConical,
};

const Teaching: React.FC = () => (
  <section id="teaching" className="scroll-mt-[68px] px-3 sm:px-6 py-6">
    {/* Rounded panel with the aurora inside: info only, the offers live on Mentor.QA. */}
    <div className="pp-panel relative overflow-hidden max-w-[1200px] mx-auto">
      <DarkBackdrop glow="left" />
      <div className="relative px-5 sm:px-12 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-9 lg:gap-12 items-center">
        <Reveal className="flex flex-col gap-5 items-start">
          <h2 className="m-0 text-[30px] sm:text-[40px] leading-[1.15] font-semibold text-white">
            I also teach QA, 1-on-1 and through my own <span className="pp-gradient-text">learning platform</span>
          </h2>
          <p className="m-0 text-[15px] sm:text-base leading-relaxed text-white/70 max-w-[520px]">
            Explaining testing to beginners keeps my own fundamentals sharp. Mentor.QA covers manual, automation and API testing.
          </p>
        </Reveal>
        <ul className="m-0 p-0 list-none flex flex-col gap-3">
          {TEACHING_OFFERS.map((o, i) => {
            const Icon = OFFER_ICONS[o.to] ?? ArrowUpRight;
            return (
              <Reveal as="li" key={o.to} delay={100 + i * 90}>
                <Link
                  to={o.to}
                  className="group flex items-center gap-4 p-4 rounded-2xl border border-white/[0.08] bg-black/30 backdrop-blur-md no-underline transition-colors hover:border-white/25"
                >
                  <span className="pp-glass w-12 h-12 flex-shrink-0 rounded-[14px] grid place-items-center text-[var(--pp-ink)]">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0 flex-grow">
                    <span className="text-[16px] font-semibold text-white">{o.title}</span>
                    <span className="text-[13px] text-white/60">{o.description}</span>
                  </span>
                  <ArrowUpRight size={18} className="flex-shrink-0 text-white/40 transition-colors group-hover:text-white" />
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </div>
  </section>
);

/* ─── Tools: starburst + marquee ───────────────────────────────────────── */

const ToolChip: React.FC<{ tool: Tool }> = ({ tool }) => (
  <span className="pp-light h-12 px-4 flex items-center gap-2.5 rounded-xl bg-white text-ld-graphite" title={tool.name}>
    {tool.logo ? (
      <img
        src={tool.logo}
        alt={tool.wordmark ? tool.name : ''}
        loading="lazy"
        decoding="async"
        className={`${tool.wordmark ? 'h-6 w-auto max-w-[104px] object-contain' : 'h-6 w-6 object-contain'} ${tool.imgClass ?? ''}`}
      />
    ) : (
      <span aria-hidden="true" className="w-6 h-6 rounded-md bg-ld-lilac text-ld-violet text-xs font-semibold flex items-center justify-center">
        {tool.name[0]}
      </span>
    )}
    {!tool.wordmark && <span className="text-sm font-medium whitespace-nowrap">{tool.name}</span>}
  </span>
);

const ToolRows: React.FC<{ groups: ToolGroup[] }> = ({ groups }) => (
  <div className="flex flex-col">
    {groups.map((g, i) => (
      <div
        key={g.group}
        className={`grid grid-cols-1 lg:grid-cols-[200px_minmax(0,1fr)] gap-3 lg:gap-6 py-5 border-white/[0.08] ${i === 0 ? 'border-y' : 'border-b'}`}
      >
        <span className="text-sm font-medium text-ld-slate lg:pt-3.5">{g.group}</span>
        <ul className="m-0 p-0 list-none flex flex-wrap gap-2.5">
          {g.tools.map((t) => (
            <li key={t.name}>
              <ToolChip tool={t} />
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

const MAIN_TOOLS = TOOLKIT.flatMap((g) => g.tools);
const MORE_TOOLS = TOOLKIT_MORE.flatMap((g) => g.tools);

const Toolkit: React.FC = () => (
  <section id="tools" className="scroll-mt-[68px] relative overflow-hidden py-14 sm:py-28">
    <div className="pp-burst" />
    <div className="relative flex flex-col gap-9 sm:gap-12">
      <Reveal>
        <SectionHead
          title="Tools I work with"
          intro="The day-to-day stack on the first row, everything else I've shipped with on the second."
          className="px-3"
        />
      </Reveal>
      <div className="flex flex-col gap-3">
        <Marquee items={MAIN_TOOLS} keyOf={(t) => t.name} render={(t) => <ToolChip tool={t} />} />
        <Marquee items={MORE_TOOLS} keyOf={(t) => t.name} render={(t) => <ToolChip tool={t} />} reverse />
      </div>
      {/* The same list by category, for anyone checking a specific tool. */}
      <details className="group max-w-[1200px] w-full mx-auto px-3 sm:px-6">
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer w-fit mx-auto inline-flex items-center gap-2 text-[14px] font-medium text-[var(--pp-ink)] hover:text-white">
          <span className="group-open:hidden">See every tool by category</span>
          <span className="hidden group-open:inline">Hide the list</span>
          <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-8">
          <ToolRows groups={[...TOOLKIT, ...TOOLKIT_MORE]} />
        </div>
      </details>
    </div>
  </section>
);

/* ─── Recommendations: equal-height cards ─────────────────────────────────────────── */

const QuoteCard: React.FC<{ q: Quote }> = ({ q }) => (
  <figure className="pp-card m-0 h-full p-6 flex flex-col gap-5">
    <blockquote className="m-0 flex-grow text-[16px] leading-relaxed text-white/90">“{q.text}”</blockquote>
    <figcaption className="flex items-center gap-3 text-[13px] text-ld-slate">
      <img src={q.photo} alt="" width={36} height={36} loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover bg-ld-frost" />
      <span className="flex flex-col leading-snug">
        <a href={q.linkedin} target="_blank" rel="noopener noreferrer" className="text-white font-medium hover:text-[var(--pp-ink)] no-underline">
          {q.name}
        </a>
        <span>{q.context}</span>
      </span>
    </figcaption>
  </figure>
);

const Endorsements: React.FC = () => (
  <section className="max-w-[1100px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-9 sm:gap-12">
    <Reveal>
      <SectionHead
        title={
          <>
            What my teams <HeadingHeart /> about working with me
          </>
        }
      />
    </Reveal>
    {/* Same height per row; the quote grows so every name sits on the same line. */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
      {[MAIN_QUOTE, ...SHORT_QUOTES].map((q, i) => (
        <Reveal key={q.name} delay={i * 90}>
          <QuoteCard q={q} />
        </Reveal>
      ))}
    </div>
    <Link to={`${ABOUT_PATH}#endorsement`} className={`${btn} self-center`}>
      All recommendations <ArrowUpRight size={16} />
    </Link>
  </section>
);

const Home: React.FC = () => (
  <>
    <Hero />
    <SelectedWork />
    <HowIWork />
    <Experience />
    <Teaching />
    <Reveal>
      <MentoringPartners />
    </Reveal>
    <Toolkit />
    <Reveal>
      <LatestWriting />
    </Reveal>
    <Endorsements />
  </>
);

export default Home;
