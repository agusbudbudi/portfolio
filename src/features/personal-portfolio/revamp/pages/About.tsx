import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Download, MapPin } from 'lucide-react';
import experienceData from '../../data/experience.json';
import educationData from '../../data/education.json';
import endorsementData from '../../data/endorsements.json';
import certificationData from '../../data/certifications.json';
import { DarkBackdrop, Tag } from '../components/shared';
import { SectionHead, btn, btnQuiet } from '../components/kit';
import DomainIcon, { type DomainKind } from '../components/DomainIcon';
import { CASE_STUDIES, CV_URL, LINKEDIN_URL } from '../data';
import { formatDuration, formatPeriod } from '../utils';

// One card per domain, each tied to a role in experience.json. Mitratex's
// consulting clients share one card so a single early role doesn't read as three.
const DOMAINS: { kind: DomainKind; name: string; where: string }[] = [
  { kind: 'health', name: 'Health & fitness', where: 'Diri Care, Fit Hub' },
  { kind: 'fintech', name: 'FinTech', where: 'Traveloka Financial Services' },
  { kind: 'travel', name: 'Travel (OTA)', where: 'Traveloka, Pegipegi' },
  { kind: 'insurance', name: 'Insurance, banking & edutech', where: 'Client projects at PT Mitratex Konsultan' },
];

const FACTS = [
  { value: '6+ yrs', label: 'in software QA' },
  { value: 'Web · Android · iOS', label: 'platforms tested' },
  { value: 'Playwright · Cypress · Appium', label: 'automation I ship with' },
];

// Case studies that came out of a role, linked under its bullets.
const ROLE_CASE_STUDIES: Record<string, string[]> = {
  'Fit Hub': ['agentic-qa'],
  'Diri Care': ['diri-care-automation', 'allure-google-chat-report', 'testgen-qa-workspace'],
};

// experience.json keeps a placeholder bullet for roles not written up yet.
const PLACEHOLDER = 'Description will be added soon.';

// Centred heading, same as the home sections.
const SectionHeading: React.FC<{ title: string; intro?: string }> = ({ title, intro }) => (
  <SectionHead title={title} intro={intro} />
);

const Hero: React.FC = () => (
  // Centred aurora hero, pulled up under the transparent header (same as home, shorter).
  <section className="relative overflow-hidden -mt-[68px] pt-[68px]">
    <DarkBackdrop glow="heroShort" />
    <div className="relative max-w-[900px] mx-auto px-3 sm:px-6 pt-10 sm:pt-14 pb-8 sm:pb-10 flex flex-col items-center text-center gap-5">
      <h1 className="m-0 text-[40px] sm:text-[60px] leading-[1.04] tracking-[-0.025em] font-semibold text-[#eeeef8]">
        The QA behind <span className="pp-gradient-text">the work</span>
      </h1>
      <p className="m-0 text-[15px] sm:text-[17px] leading-relaxed text-white/65 max-w-[600px]">
        Background, every role so far, and what the people I've worked with say.
      </p>
    </div>
  </section>
);

// Profile card right under the hero: photo, who I am, CV, and the headline facts.
const Profile: React.FC = () => (
  <section className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-12 sm:pt-16">
    <div className="pp-card overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)]">
        {/* Zoomed in from the bottom edge: shoulders stay on the card's base, the face grows into the top padding. */}
        {/* Transparent cutout on the card itself, with a violet glow behind it so the dark shirt
            still separates from the dark card. */}
        <div
          className="relative flex items-end justify-center pt-12 px-6 md:px-0 overflow-hidden"
          style={{ background: 'radial-gradient(70% 60% at 50% 62%, rgba(124,109,255,0.38), rgba(124,109,255,0) 72%)' }}
        >
          <img
            src="/personal-portfolio/img/profile/id-card-agus-cutout.webp"
            alt="Agus Budiman"
            width={400}
            height={400}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="relative w-[200px] md:w-[240px] aspect-square object-contain object-bottom block scale-[1.3] origin-bottom"
          />
        </div>
        <div className="p-6 sm:p-10 flex flex-col gap-5 min-w-0">
          <div className="flex flex-col gap-2">
            <h2 className="m-0 text-[32px] sm:text-4xl tracking-[-0.03em] font-semibold">
              Agus <span className="pp-gradient-text">Budiman</span>
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ld-slate">
              <span>QA Engineer at Fit Hub</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} /> Jakarta, Indonesia
              </span>
            </div>
          </div>
          <p className="m-0 text-[17px] leading-relaxed text-ld-slate">
            QA Engineer with 6+ years across health, fintech, travel, insurance, banking and edutech products. I own the test
            cycle from grooming to release: risk-based test plans, automation with Playwright, Cypress and WebdriverIO +
            Appium, API tests, and agentic QA testing with AI. And I explain risk clearly to the people deciding whether to
            ship.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <a href={CV_URL} target="_blank" rel="noopener noreferrer" className={btn}>
              Download CV <Download size={16} />
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className={btnQuiet}>
              LinkedIn <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
      <dl className="m-0 grid grid-cols-1 sm:grid-cols-3 border-t border-white/[0.07]">
        {FACTS.map((f, i) => (
          <div key={f.label} className={`px-5 sm:px-10 py-6 flex flex-col gap-1 ${i > 0 ? 'border-t sm:border-t-0 sm:border-l border-white/[0.07]' : ''}`}>
            <dt className="order-2 text-sm text-ld-slate">{f.label}</dt>
            <dd className="order-1 m-0 text-2xl sm:text-[28px] font-semibold tracking-[-0.02em]">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

// Sections follow the home page: centred heads, gradient-border cards, glass icons.
const Domains: React.FC = () => (
  <section className="max-w-[1200px] mx-auto px-3 sm:px-6 py-14 sm:py-24 flex flex-col gap-10">
    <SectionHeading title="Industries I've tested" intro="Each one tied to a role below." />
    <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {DOMAINS.map((d) => (
        <li key={d.kind} className="pp-card group flex items-center gap-4 p-4">
          <span className="pp-glass w-16 h-16 flex-shrink-0 rounded-[16px] flex items-center justify-center">
            <DomainIcon kind={d.kind} className="w-14 h-14 transition-transform duration-300 group-hover:scale-110" />
          </span>
          <span className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[15px] font-semibold text-ld-graphite">{d.name}</span>
            <span className="text-[13px] leading-snug text-ld-slate">{d.where}</span>
          </span>
        </li>
      ))}
    </ul>
  </section>
);

// The first role with a write-up starts open, so the section never loads as a
// wall of closed rows (a new role may only have the placeholder bullet).
const FIRST_DETAILED = Math.max(
  0,
  experienceData.findIndex((e) => e.responsibilities.some((r) => r !== PLACEHOLDER)),
);

const Experience: React.FC = () => {
  const [open, setOpen] = useState<Set<number>>(() => new Set([FIRST_DETAILED]));
  const allOpen = open.size === experienceData.length;
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section id="experience" className="scroll-mt-[68px]">
      <div className="max-w-[1100px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-10">
        <div className="flex flex-col items-center gap-6">
          <SectionHeading title="Experience" intro="Every role, with what I owned there." />
          <button
            type="button"
            onClick={() => setOpen(allOpen ? new Set() : new Set(experienceData.map((_, i) => i)))}
            className={`${btnQuiet} h-9 cursor-pointer`}
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
            <ChevronDown size={15} className={`transition-transform ${allOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {/* Rows in the navy panel, the same frame as the home page's experience table. */}
        <ol className="pp-panel-navy m-0 list-none px-5 sm:px-10 py-2">
          {experienceData.map((e, i) => {
            const bullets = e.responsibilities.filter((r) => r !== PLACEHOLDER);
            const studies = (ROLE_CASE_STUDIES[e.company] ?? []).map((slug) => CASE_STUDIES.find((c) => c.slug === slug)!);
            const duration = formatDuration(e.period);
            const isOpen = open.has(i);
            const panelId = `exp-panel-${i}`;
            return (
              <li key={e.company} className={i > 0 ? 'border-t border-white/[0.08]' : ''}>
                <h3 className="m-0">
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="group w-full grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_auto] items-center gap-3 lg:gap-8 py-6 px-0 bg-transparent border-none cursor-pointer text-left font-[inherit] text-ld-graphite"
                  >
                    <span className="flex lg:flex-col gap-x-2 gap-y-1 text-sm text-ld-slate">
                      <span className="text-ld-graphite font-medium">{formatPeriod(e.period)}</span>
                      {duration && (
                        <span>
                          <span className="lg:hidden">· </span>
                          {duration}
                        </span>
                      )}
                    </span>
                    <span className="flex gap-4 items-center min-w-0">
                      <img
                        src={e.logo}
                        alt=""
                        width={48}
                        height={48}
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-12 flex-shrink-0 rounded-full object-contain bg-white p-1.5"
                      />
                      <span className="flex flex-col gap-1 min-w-0">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-xl font-semibold tracking-[-0.01em] group-hover:text-[var(--pp-ink)] transition-colors">
                            {e.role} · {e.company}
                          </span>
                          {i === 0 && <Tag>Current</Tag>}
                        </span>
                        <span className="text-sm font-normal text-ld-slate">
                          {e.employmentType} · {e.locationType} · {e.location}
                          {e.endReason && <> · {e.endReason}</>}
                        </span>
                      </span>
                      <ChevronDown
                        size={20}
                        aria-hidden="true"
                        className={`lg:hidden ml-auto flex-shrink-0 text-ld-steel transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                    <ChevronDown
                      size={20}
                      aria-hidden="true"
                      className={`hidden lg:block text-ld-steel transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </h3>
                {/* 0fr -> 1fr rows animates height without measuring it. */}
                <div
                  id={panelId}
                  role="region"
                  aria-label={`${e.role} at ${e.company}`}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                >
                  <div className="overflow-hidden" inert={!isOpen}>
                    <div className="lg:ml-[252px] pl-16 pb-7">
                      {bullets.length > 0 && (
                        <ul className="m-0 pl-5 flex flex-col gap-2 text-[15px] leading-relaxed text-ld-slate list-disc marker:text-ld-ash">
                          {bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {studies.length > 0 && (
                        <div className="mt-5 flex flex-col gap-2">
                          <span className="text-xs text-ld-steel">Case studies from this role</span>
                          <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
                            {studies.map((c) => (
                              <li key={c.slug}>
                                <Link
                                  to={c.path}
                                  className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--pp-ink)] hover:text-white no-underline"
                                >
                                  <span className="text-xs text-ld-steel font-normal">{c.code}</span>
                                  {c.title}
                                  <ArrowRight size={15} className="flex-shrink-0" />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

const EducationAndCerts: React.FC = () => (
  <section id="certifications" className="scroll-mt-[68px] max-w-[1200px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-9 sm:gap-12">
    <SectionHeading title="Education & certifications" intro="A degree earned while working full-time, and certificates you can verify." />
    <div className="flex flex-col gap-5">
      <ul className="pp-card m-0 p-2 list-none flex flex-col">
        {educationData.map((ed, i) => (
          <li key={ed.institution} className={`flex items-center gap-5 p-5 sm:px-7 ${i > 0 ? 'border-t border-white/[0.07]' : ''}`}>
            <span className="pp-glass w-14 h-14 flex-shrink-0 rounded-[16px] grid place-items-center">
              <img
                src={ed.logo}
                alt={ed.institution}
                width={40}
                height={40}
                loading="lazy"
                decoding="async"
                className="w-10 h-10 rounded-full object-contain bg-white p-1"
              />
            </span>
            <div className="flex flex-col gap-1">
              <span className="text-[17px] font-semibold leading-snug text-white">{ed.degree}</span>
              <span className="text-[14px] text-ld-slate">
                {ed.major} · {ed.institution}
              </span>
              <span className="text-[13px] text-ld-steel">
                {ed.period.replace(' - ', ' – ')}
                {ed.note && <> · {ed.note}</>}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {certificationData.map((c) => (
          <li key={c.title}>
            <a
              href={c.verifyLink}
              target="_blank"
              rel="noopener noreferrer"
              className="pp-card group h-full p-2.5 flex flex-col no-underline text-ld-graphite hover:-translate-y-1"
            >
              {/* Certificates are light documents: shown whole on a white 16:9 frame. */}
              <span className="block aspect-video rounded-[12px] overflow-hidden bg-white">
                <img src={c.image} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover object-top block" />
              </span>
              <div className="px-2 pt-4 pb-2 flex flex-col gap-1.5 flex-grow">
                <span className="text-[15px] font-semibold leading-snug">{c.title}</span>
                <span className="text-[13px] text-ld-slate">
                  {c.issuer} · {c.year}
                </span>
                <span className="mt-auto pt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--pp-ink)]">
                  Verify <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const EndorsementCard: React.FC<{ e: (typeof endorsementData)[number] }> = ({ e }) => {
  const [open, setOpen] = useState(false);
  // Only offer "Read full" when the 5-line clamp actually hides text.
  const textRef = useRef<HTMLQuoteElement>(null);
  const [clamped, setClamped] = useState(false);
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <figure className="pp-card m-0 h-full flex flex-col gap-5 p-6 sm:p-7">
      <figcaption className="flex items-center gap-3">
        <img
          src={e.image}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          decoding="async"
          className="w-12 h-12 flex-shrink-0 rounded-full object-cover bg-ld-frost"
        />
        <span className="flex flex-col leading-snug min-w-0">
          <a href={e.linkedin} target="_blank" rel="noopener noreferrer" className="text-white font-semibold hover:text-[var(--pp-ink)] no-underline">
            {e.name}
          </a>
          <span className="text-sm text-ld-slate">
            {e.role} at {e.company}
          </span>
        </span>
        <img src={e.logo} alt={e.company} width={28} height={28} loading="lazy" decoding="async" className="ml-auto w-8 h-8 rounded-full object-contain bg-white p-1" />
      </figcaption>
      <blockquote ref={textRef} className={`m-0 text-[15px] leading-relaxed text-white/80 whitespace-pre-line ${open ? '' : 'line-clamp-5'}`}>
        {e.content}
      </blockquote>
      {(clamped || open) && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-auto self-start p-0 bg-transparent border-none cursor-pointer text-sm font-medium text-[var(--pp-ink)] hover:text-white"
          aria-expanded={open}
        >
          {open ? 'Show less' : 'Read full recommendation'}
        </button>
      )}
    </figure>
  );
};

const Endorsements: React.FC = () => (
  <section id="endorsement" className="scroll-mt-[68px]">
    <div className="max-w-[1100px] mx-auto px-3 sm:px-6 py-14 sm:py-28 flex flex-col gap-9 sm:gap-12">
      <SectionHeading title="What people I've worked with say" intro="From managers and colleagues, as written on LinkedIn." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {endorsementData.map((e) => (
          <EndorsementCard key={e.name} e={e} />
        ))}
      </div>
    </div>
  </section>
);

const About: React.FC = () => (
  <>
    <Hero />
    <Profile />
    <Domains />
    <Experience />
    <EducationAndCerts />
    <Endorsements />
  </>
);

export default About;
