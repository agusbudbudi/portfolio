import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Github, Linkedin, Mail } from 'lucide-react';
import { ABOUT_PATH, CASE_STUDIES, CV_URL, EMAIL, GITHUB_URL, LINKEDIN_URL, PROJECTS_PATH } from '../data';
import { DarkBackdrop } from './shared';
import { usePauseOffscreen } from '../usePauseOffscreen';

// Building blocks of the butternut.ai style (dark, centred headings, big
// rounded panels, gradient-border cards). Classes live in ../theme.css.

/** Hand-drawn underline under a word of a heading, like the reference's scribble. */
export const Squiggle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="relative inline-block whitespace-nowrap">
    {children}
    <svg
      aria-hidden="true"
      viewBox="0 0 220 24"
      preserveAspectRatio="none"
      className="pp-squiggle absolute left-[-2%] -bottom-[0.32em] w-[104%] h-[0.42em] text-ld-violet"
    >
      <path d="M3 15 C 45 5, 95 4, 217 10" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" pathLength={1} />
      <path d="M40 20 C 90 13, 140 12, 190 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" pathLength={1} />
    </svg>
  </span>
);

/** Centred section heading: display title and a short intro. */
export const SectionHead: React.FC<{
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: 'center' | 'left';
  className?: string;
}> = ({ title, intro, align = 'center', className = '' }) => (
  <div
    className={`flex flex-col gap-4 ${align === 'center' ? 'items-center text-center mx-auto max-w-[760px]' : 'items-start max-w-[640px]'} ${className}`}
  >
    <h2 className="m-0 text-[32px] sm:text-[46px] leading-[1.12] font-semibold text-ld-graphite">{title}</h2>
    {intro && <p className="m-0 text-[15px] sm:text-base leading-relaxed text-ld-slate">{intro}</p>}
  </div>
);

/** Endless row of items (duplicated once so the loop has no seam). */
export function Marquee<T>({
  items,
  render,
  reverse,
  keyOf,
}: {
  items: T[];
  render: (item: T) => React.ReactNode;
  reverse?: boolean;
  keyOf: (item: T) => string;
}) {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
    <div ref={ref} className="pp-marquee">
      <ul className="pp-marquee-track m-0 p-0 list-none" data-reverse={reverse ? '' : undefined}>
        {items.map((it) => (
          <li key={keyOf(it)}>{render(it)}</li>
        ))}
        {items.map((it) => (
          <li key={`dup-${keyOf(it)}`} data-dup="" aria-hidden="true">
            {render(it)}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Primary (filled accent) and quiet (outline) buttons, small like the reference.
export const btn =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[10px] bg-ld-violet text-white text-[14px] font-medium no-underline transition-colors hover:bg-[var(--pp-accent-hover)]';
export const btnQuiet =
  'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[10px] border border-white/15 bg-white/[0.03] text-white text-[14px] font-medium no-underline transition-colors hover:border-white/40';

const FOOTER_GROUPS: { title: string; links: { label: string; to: string; external?: boolean }[] }[] = [
  {
    title: 'Portfolio',
    links: [
      { label: 'Projects', to: PROJECTS_PATH },
      { label: 'About', to: ABOUT_PATH },
      { label: 'Certifications', to: `${ABOUT_PATH}#certifications` },
      { label: 'Recommendations', to: `${ABOUT_PATH}#endorsement` },
    ],
  },
  {
    title: 'Case studies',
    // Short names: the full titles are sentences, too long for a footer link.
    links: [
      { label: 'Agentic QA', slug: 'agentic-qa' },
      { label: 'Diri Care automation', slug: 'diri-care-automation' },
      { label: 'Mentor.QA test strategy', slug: 'mentor-qa-test-strategy' },
      { label: 'TestGen', slug: 'testgen-qa-workspace' },
    ].map((l) => ({ label: l.label, to: CASE_STUDIES.find((c) => c.slug === l.slug)?.path ?? PROJECTS_PATH })),
  },
  {
    title: 'Mentor.QA',
    links: [
      { label: '1-on-1 mentoring', to: '/mentoring' },
      { label: 'QA Course', to: '/courses' },
      { label: 'QA Simulator', to: '/qa-simulator' },
      { label: 'QA Library', to: '/qa-library' },
    ],
  },
];

const SOCIALS = [
  { label: 'LinkedIn', href: LINKEDIN_URL, icon: Linkedin },
  { label: 'GitHub', href: GITHUB_URL, icon: Github },
  { label: 'Email', href: `mailto:${EMAIL}`, icon: Mail },
];

/**
 * Closing card of every page (butternut footer): contact CTA on the left, link
 * columns on the right, floating over the aurora. Carries id="contact" so the
 * header's Contact link lands here on every page.
 */
export const FooterCard: React.FC<{ onContact: () => void }> = ({ onContact }) => (
  <footer id="contact" className="scroll-mt-[68px] relative overflow-hidden pt-16 sm:pt-24 pb-10 px-3 sm:px-6">
    <div className="absolute inset-x-0 bottom-0 h-[70%]">
      <DarkBackdrop glow="footer" />
    </div>
    {/* Translucent so the aurora glows through the edges, as in the reference. */}
    <div className="relative max-w-[1200px] mx-auto rounded-3xl border border-white/10 bg-[#0a0a0e]/85 backdrop-blur-xl p-7 sm:p-12 flex flex-col gap-10">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-10">
        <div className="flex flex-col gap-6 items-start">
          <h2 className="m-0 text-[30px] sm:text-[38px] leading-[1.15] font-semibold text-white">
            Need someone to own <span className="pp-gradient-text">quality</span> on your team?
          </h2>
          <div className="flex flex-wrap gap-3">
            {/* Same contact sheet as the header's Contact button (WhatsApp, email, LinkedIn). */}
            <button type="button" onClick={onContact} aria-haspopup="dialog" className={`${btn} border-none cursor-pointer font-[inherit]`}>
              Get in touch <ArrowUpRight size={16} />
            </button>
            <a href={CV_URL} target="_blank" rel="noopener noreferrer" className={btnQuiet}>
              Download CV <Download size={16} />
            </a>
          </div>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 sm:grid-cols-3 gap-8">
          {FOOTER_GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col gap-3">
              <span className="text-sm font-semibold text-white">{g.title}</span>
              <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
                {g.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-[13px] text-white/55 hover:text-white no-underline transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <ul className="m-0 p-0 list-none flex gap-2.5">
          {SOCIALS.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target={s.href.startsWith('mailto:') ? undefined : '_blank'}
                rel="noopener noreferrer"
                aria-label={s.label}
                className="pp-glass w-10 h-10 rounded-full grid place-items-center text-white/80 hover:text-white transition-colors"
              >
                <s.icon size={16} />
              </a>
            </li>
          ))}
        </ul>
        <span className="text-[13px] text-white/50">
          © {new Date().getFullYear()} Agus Budiman · {EMAIL}
        </span>
      </div>
    </div>
  </footer>
);
