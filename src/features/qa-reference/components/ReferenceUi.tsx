import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronRight, Search, X } from 'lucide-react';
import {
  GlassBookIcon, GlassChatIcon, GlassCourseIcon, GlassLibraryIcon, GlassMentoringIcon, GlassSimulatorIcon,
} from '../../../components/illustration/GlassProgramIcons';
import MentorMark from '../../../components/illustration/MentorMark';
import { useArticleMeta } from '../lib/useArticleMeta';
import { track } from '../../../lib/analytics';
import { PRACTICE_PROJECTS } from '../data/articleLinks';
import { INTERVIEW_LEVEL_LABEL, type InterviewLevel, type InterviewQuestion } from '../data/interviewQuestions';
import type { GlossaryTerm } from '../data/glossary';
import { articleLinks, articlePath, glossaryTermPath, interviewQuestionPath, practicePath } from '../data/referenceSeo';

// Shared building blocks for /glosarium-qa and /interview-qa (index + detail).
// Same visual language as /faq: gradient hero, ld-* tokens, white cards.

export type ReferencePage = 'glossary' | 'interview' | 'salary';

/** Soft card surfaces (same tokens as the dashboard / review cards). */
const SOFT_CARD = 'bg-white rounded-xl border border-ld-frost overflow-hidden';
const CARD_LINK = 'rounded-xl border border-ld-frost bg-white no-underline transition-[border-color,box-shadow] duration-300 hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]';

export const ReferenceHero: React.FC<{
  eyebrow: string;
  icon: React.ReactNode;
  title: React.ReactNode;
  intro: string;
  /** Quick links under the search ("Populer: …"). */
  popular?: { label: string; to: string }[];
  children?: React.ReactNode;
}> = ({ eyebrow, icon, title, intro, popular, children }) => (
  <div className="relative overflow-hidden bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 md:pb-14">
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-ld-lavender bg-white/80 text-xs font-medium text-ld-violet">
        {icon}
        {eyebrow}
      </span>
      <h1 className="m-0 mt-4 mb-4 font-ld-display font-semibold text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.06] tracking-[-0.025em] text-ld-graphite max-w-3xl">
        {title}
      </h1>
      <p className="text-ld-slate text-sm sm:text-base leading-relaxed max-w-2xl m-0">{intro}</p>
      {children}
      {popular && popular.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ld-steel">Populer:</span>
          {popular.map((p) => (
            <Link
              key={p.to}
              to={p.to}
              className="px-2.5 py-1 rounded-md border border-ld-frost bg-white/80 text-[13px] text-ld-graphite no-underline hover:border-ld-lavender hover:text-ld-violet transition-colors"
            >
              {p.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  </div>
);

export const ReferenceSearch: React.FC<{
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
}> = ({ id, label, value, placeholder, onChange }) => (
  <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-5">
    <label htmlFor={id} className="sr-only">{label}</label>
    <div className="relative w-full md:max-w-md">
      <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ld-steel" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.preventDefault(); onChange(''); } }}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full h-11 pl-10 pr-10 rounded-lg border border-ld-ash bg-white text-[15px] text-ld-onyx placeholder:text-ld-fog outline-none transition-colors focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md border-none bg-transparent text-ld-steel hover:bg-ld-cloud hover:text-ld-onyx cursor-pointer"
        >
          <X size={16} />
        </button>
      )}
    </div>
  </form>
);

/** Scrollable chip row (filter). */
export function ChipRow<K extends string>({ label, items, active, onPick }: {
  label: string;
  items: { key: K | null; label: string; count?: number }[];
  active: K | null;
  onPick: (key: K | null) => void;
}) {
  return (
    <nav aria-label={label} className="min-w-0">
      <ul className="m-0 p-0 list-none flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map(({ key, label: text, count }) => {
          const selected = active === key;
          return (
            <li key={key ?? 'all'} className="shrink-0">
              <button
                type="button"
                onClick={() => onPick(key)}
                aria-pressed={selected}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full border text-sm font-medium cursor-pointer transition-colors ${
                  selected ? 'border-ld-violet bg-ld-violet text-white' : 'border-ld-frost bg-white text-ld-graphite hover:border-ld-lavender'
                } ${!selected && count === 0 ? 'opacity-50' : ''}`}
              >
                {text}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const LevelBadge: React.FC<{ level: InterviewLevel }> = ({ level }) => (
  <span className={`inline-flex self-start px-2 py-0.5 rounded-md text-[11px] font-semibold ${
    level === 'junior' ? 'bg-ld-lilac text-ld-violet' : 'bg-ld-cloud text-ld-graphite border border-ld-frost'
  }`}
  >
    {INTERVIEW_LEVEL_LABEL[level]}
  </span>
);

export const Breadcrumb: React.FC<{ items: { label: string; to?: string }[] }> = ({ items }) => (
  <nav aria-label="Breadcrumb" className="mb-4">
    <ol className="m-0 p-0 list-none flex flex-wrap items-center gap-1 text-[13px] text-ld-steel">
      {items.map((it, i) => (
        <li key={it.label} className="inline-flex items-center gap-1 min-w-0">
          {i > 0 && <ChevronRight size={14} aria-hidden="true" className="shrink-0" />}
          {it.to ? (
            <Link to={it.to} className="text-ld-steel hover:text-ld-violet no-underline truncate">{it.label}</Link>
          ) : (
            <span className="text-ld-slate truncate">{it.label}</span>
          )}
        </li>
      ))}
    </ol>
  </nav>
);

/** Section heading: the reader's scan anchors (target of the jump row). */
export const SectionHeading: React.FC<{ id: string; title: string; hint?: string }> = ({ id, title, hint }) => (
  <div className="mb-4">
    <h2 id={id} className="scroll-mt-24 m-0 text-lg sm:text-xl font-semibold tracking-[-0.01em] text-ld-graphite">{title}</h2>
    {hint && <p className="m-0 mt-0.5 text-[13px] text-ld-slate">{hint}</p>}
  </div>
);

/** "Di halaman ini" chips under a detail hero: smooth jump, the hash is written
 *  without a router navigation (ScrollToTop would otherwise fight the scroll). */
export const JumpNav: React.FC<{ items: { id: string; label: string }[] }> = ({ items }) => {
  const jump = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(window.history.state, '', `#${id}`);
  };
  return (
    <nav aria-label="Di halaman ini" className="mt-6">
      <ul className="m-0 p-0 list-none flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((j) => (
          <li key={j.id} className="shrink-0">
            <a
              href={`#${j.id}`}
              onClick={(e) => jump(e, j.id)}
              className="inline-flex items-center px-3 py-1.5 rounded-full border border-ld-frost bg-white/80 text-[13px] font-medium text-ld-graphite no-underline hover:border-ld-lavender hover:text-ld-violet transition-colors"
            >
              {j.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

/** Interview questions as a two-column card grid (level badge + question). */
export const QuestionCards: React.FC<{ questions: InterviewQuestion[]; onOpen?: (q: InterviewQuestion) => void }> = ({ questions, onOpen }) => (
  <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
    {questions.map((o) => (
      <li key={o.slug}>
        <Link to={interviewQuestionPath(o.slug)} onClick={() => onOpen?.(o)} className={`group h-full flex flex-col gap-2 p-4 ${CARD_LINK}`}>
          <LevelBadge level={o.level} />
          <span className="text-sm sm:text-[15px] font-medium leading-snug text-ld-graphite group-hover:text-ld-violet">{o.question}</span>
        </Link>
      </li>
    ))}
  </ul>
);

/** Glossary terms as pill links. */
export const TermChips: React.FC<{ terms: GlossaryTerm[]; onOpen?: (t: GlossaryTerm) => void }> = ({ terms, onOpen }) => (
  <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
    {terms.map((t) => (
      <li key={t.slug}>
        <Link
          to={glossaryTermPath(t.slug)}
          onClick={() => onOpen?.(t)}
          className="inline-flex px-3.5 py-2 rounded-full border border-ld-frost bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-lavender hover:text-ld-violet transition-colors"
        >
          {t.term}
        </Link>
      </li>
    ))}
  </ul>
);

/** Library article links with their thumbnail (fetched), title static. */
export const ArticleCards: React.FC<{ slugs?: string[]; page: ReferencePage; from: string; className?: string }> = ({ slugs, page, from, className = '' }) => {
  const items = articleLinks(slugs);
  const meta = useArticleMeta(items.map((a) => a.slug));
  if (!items.length) return null;
  return (
    <ul className={`m-0 p-0 list-none grid gap-3 ${className}`}>
      {items.map((a) => {
        const m = meta.get(a.slug);
        return (
          <li key={a.slug}>
            <Link
              to={articlePath(a.slug)}
              onClick={() => track('reference_cta_clicked', { page, from, target: 'article', article: a.slug })}
              className={`group flex items-center gap-4 p-3 ${CARD_LINK}`}
            >
              <span className="shrink-0 w-28 sm:w-36 aspect-video rounded-lg overflow-hidden bg-ld-cloud grid place-items-center">
                {m?.thumbnailUrl
                  ? <img src={m.thumbnailUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
                  : <GlassLibraryIcon size={32} />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs text-ld-steel">
                  Artikel QA Library{m?.readingTimeMinutes ? ` · ${m.readingTimeMinutes} menit baca` : ''}
                </span>
                <span className="block mt-1 text-sm sm:text-[15px] font-semibold leading-snug text-ld-graphite group-hover:text-ld-violet">{a.title}</span>
                {m?.excerpt && <span className="hidden sm:block mt-1"><span className="line-clamp-2 text-[13px] leading-relaxed text-ld-slate">{m.excerpt}</span></span>}
              </span>
              <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-ld-fog group-hover:text-ld-violet" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

/** Header of a side card (same pattern as the "Sesi 1:1" card on the review result page). */
const SideCardHeader: React.FC<{ eyebrow: string; title: string; icon: React.ReactNode; children?: React.ReactNode }> = ({ eyebrow, title, icon, children }) => (
  <div className="relative px-4 pt-4 pb-3.5 bg-[linear-gradient(135deg,#f3f9ff_0%,#ffffff_70%)]">
    <span className="absolute top-3 right-3 opacity-90">{icon}</span>
    <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">{eyebrow}</p>
    <p className="m-0 mt-1 pr-12 text-sm font-semibold text-ld-onyx">{title}</p>
    {children}
  </div>
);

const SIDE_CARD_BODY = 'px-4 pb-4 pt-3 flex flex-col gap-3 border-0 border-t border-solid border-ld-frost';
const SIDE_CARD_BUTTON = 'inline-flex items-center justify-center gap-2 h-10 rounded-lg text-sm font-medium no-underline transition-colors';

/** QA Simulator hero photo (cut-out, 1536x1024), reused for the practice banner. */
const SIM_PHOTO = '/qa-simulator/img/hero.webp';

/** Practice banner: blue band with the QA Simulator hero photo; links to the
 *  project for this topic, else the simulator landing. */
export const PracticeCard: React.FC<{ projectId?: string; page: ReferencePage; from: string }> = ({ projectId, page, from }) => {
  const project = projectId ? PRACTICE_PROJECTS[projectId] : undefined;
  return (
    <Link
      to={project ? practicePath(projectId!) : '/qa-simulator'}
      onClick={() => track('reference_cta_clicked', { page, from, target: 'practice', project_id: projectId ?? null })}
      className="group relative block overflow-hidden rounded-xl no-underline bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_45%,#3b9eff_70%,#6fbaff_100%)]"
    >
      {/* 3:2 = the photo's own ratio, so the cut-out is never cropped at any card width */}
      <div className="relative aspect-[3/2] overflow-hidden">
        <div aria-hidden="true" className="absolute inset-x-[10%] top-[12%] bottom-0 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.35),transparent)] blur-2xl" />
        {/* tilted Mentor.QA mark behind the photo, same treatment as the course detail hero:
            bigger than the person, anchored low so the photo area's edge crops it */}
        <MentorMark className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-[16%] w-[92%] max-w-none h-auto rotate-[10deg] origin-center text-white opacity-[0.32] [mask-image:linear-gradient(180deg,#000_0%,rgba(0,0,0,0.55)_35%,rgba(0,0,0,0.18)_70%,transparent_100%)]" />
        <img
          src={SIM_PHOTO}
          alt=""
          width={1536}
          height={1024}
          loading="lazy"
          decoding="async"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-none h-auto"
        />
      </div>
      <div className="relative px-5 pt-4 pb-5">
        <p className="m-0 font-ld-display text-xl font-semibold leading-tight tracking-[-0.01em] text-white">Coba jadi QA di tim produk sungguhan</p>
        <p className="m-0 mt-2 text-[13px] leading-relaxed text-white/85">
          {project ? <>Project <span className="font-semibold text-white">{project.title}</span> · {project.level}</> : 'Review PRD, tulis test case, dan cari bug di aplikasi staging.'}
        </p>
        <span className="mt-4 flex items-center justify-center gap-1.5 h-10 rounded-lg bg-white text-sm font-semibold text-[#1576d6] transition-colors group-hover:bg-ld-lilac">
          Mulai simulasi <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
};

/** Mock interview with a practitioner: links to the booking wizard. */
export const MentorPracticeCard: React.FC<{ page: ReferencePage; from: string }> = ({ page, from }) => {
  return (
    <div className={SOFT_CARD}>
      <SideCardHeader eyebrow="Sesi 1:1" title="Latihan interview bareng praktisi" icon={<GlassMentoringIcon size={40} />} />
      <div className={SIDE_CARD_BODY}>
        <p className="m-0 text-[13px] leading-relaxed text-ld-graphite">Simulasi interview 60 menit dengan mentor QA, lengkap dengan feedback untuk setiap jawabanmu.</p>
        <Link
          to="/mentoring/booking"
          onClick={() => track('reference_cta_clicked', { page, from, target: 'mentoring' })}
          className={`${SIDE_CARD_BUTTON} border border-ld-frost bg-white text-ld-onyx hover:bg-ld-cloud`}
        >
          <CalendarDays size={15} aria-hidden="true" />Booking sesi mentoring
        </Link>
      </div>
    </div>
  );
};

/** Mid-article lead block (phones never see the sidebar until the end): the
 *  free course + a simulator project to practise this topic. */
export const LearnCta: React.FC<{ topic: string; projectId?: string; page: ReferencePage; from: string }> = ({ topic, projectId, page, from }) => {
  const project = projectId ? PRACTICE_PROJECTS[projectId] : undefined;
  const cards = [
    {
      to: '/courses', target: 'course', icon: <GlassCourseIcon size={36} />, eyebrow: 'QA Course · Gratis',
      title: 'Belajar QA terarah dari nol', detail: 'Lesson singkat berurutan, misi praktik, lalu lulus dengan portfolio dan sertifikat.', cta: 'Mulai belajar',
    },
    {
      to: project ? practicePath(projectId!) : '/qa-simulator', target: 'practice', icon: <GlassSimulatorIcon size={36} />, eyebrow: 'QA Simulator · Gratis',
      title: `Praktikkan ${topic} di kasus nyata`,
      detail: project ? `Project ${project.title} (${project.level}): review PRD, tulis test case, dan cari bug.` : 'Review PRD, tulis test case, dan cari bug di aplikasi staging.',
      cta: 'Coba simulasi',
    },
  ];
  return (
    <aside aria-label="Belajar dan praktik" className="rounded-xl p-4 sm:p-5 bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
      <p className="m-0 mb-3 text-sm font-semibold text-[#1f6fbf]">Dari teori ke praktik</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.target}
            to={c.to}
            onClick={() => track('reference_cta_clicked', { page, from, target: c.target, placement: 'inline', project_id: c.target === 'practice' ? projectId ?? null : undefined })}
            className={`group flex flex-col gap-2 p-4 ${CARD_LINK}`}
          >
            <span className="flex items-center gap-2.5">
              {c.icon}
              <span className="text-[13px] font-medium text-ld-steel">{c.eyebrow}</span>
            </span>
            <span className="text-[15px] font-semibold leading-snug text-ld-onyx group-hover:text-ld-violet">{c.title}</span>
            <span className="text-[13px] leading-relaxed text-ld-slate">{c.detail}</span>
            <span className="mt-auto pt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1576d6]">
              {c.cta} <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </aside>
  );
};

/** Closing band: the other reference + the course. */
export const ReferenceClosing: React.FC<{ page: ReferencePage; from: string }> = ({ page, from }) => {
  const other = page !== 'interview'
    ? { to: '/interview-qa', target: 'interview', eyebrow: 'Interview QA', title: 'Pertanyaan interview QA dan contoh jawabannya', cta: 'Lihat pertanyaan', icon: <GlassChatIcon size={44} /> }
    : { to: '/glosarium-qa', target: 'glossary', eyebrow: 'Glosarium QA', title: 'Istilah QA dijelaskan dengan contoh', cta: 'Buka glosarium', icon: <GlassBookIcon size={44} /> };
  const cards = [
    other,
    { to: '/courses', target: 'course', eyebrow: 'QA Course gratis', title: 'Belajar QA terarah, lulus bawa portfolio', cta: 'Lihat course', icon: <GlassCourseIcon size={44} /> },
  ];
  return (
    <div className="bg-ld-canvas border-t border-ld-frost">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 md:py-16 grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            onClick={() => track('reference_cta_clicked', { page, from, target: c.target })}
            className={`group flex items-start gap-4 p-6 ${CARD_LINK}`}
          >
            <span className="shrink-0">{c.icon}</span>
            <span className="min-w-0">
              <span className="block text-xs font-medium uppercase tracking-[0.06em] text-ld-steel">{c.eyebrow}</span>
              <span className="block mt-1.5 text-lg font-semibold text-ld-graphite group-hover:text-ld-violet">{c.title}</span>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ld-violet">
                {c.cta} <ArrowRight size={15} aria-hidden="true" />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
};
