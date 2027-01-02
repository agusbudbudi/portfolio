import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CaseStudyTopBar } from './CaseStudyNav';
import { DarkBackdrop } from './shared';
import { sentenceLabel } from '../caseStudyStyles';

// Building blocks shared by the three case study templates (CaseStudy,
// CaseStudyMentorQa, ProjectCaseStudy), in the theme of the other pages:
// top glow hero, navy stats panel, gradient-border cards, sentence-case labels.

/**
 * Section label above an h2. A leading number ("02 …") becomes a big faded
 * numeral in the same style as the home "Shown, not told" steps (.pp-ghost-num),
 * with the rest of the label small beside it; labels without a number stay text.
 */
export const CaseLabel: React.FC<{ children: string }> = ({ children }) => {
  const text = sentenceLabel(children);
  const m = text.match(/^(\d+)\s+(.*)$/);
  if (!m) return <span className="text-[13px] font-medium text-[var(--pp-ink)]">{text}</span>;
  return (
    <span className="flex items-end gap-3 -mb-1">
      <span aria-hidden="true" className="pp-ghost-num" style={{ fontSize: 76 }}>
        {m[1]}
      </span>
      <span className="pb-1 text-[13px] font-medium text-[var(--pp-ink)]">
        <span className="sr-only">{m[1]} </span>
        {m[2]}
      </span>
    </span>
  );
};

export const CaseH2: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="m-0 text-[26px] sm:text-[32px] leading-[1.15] font-semibold text-white">{children}</h2>
);

/**
 * Top of every case study: back link + position, then tags, title, lead, links and
 * the meta facts, over the same top glow as the About and Projects heroes.
 */
export const CaseHero: React.FC<{
  slug: string;
  code: string;
  tags: string[];
  title: React.ReactNode;
  lead?: React.ReactNode;
  links?: { label: string; href: string }[];
  meta: { label: string; value: string }[];
}> = ({ slug, code, tags, title, lead, links = [], meta }) => (
  <div className="relative overflow-hidden -mt-[68px] pt-[68px]">
    <DarkBackdrop glow="heroShort" />
    <div className="relative">
      <CaseStudyTopBar slug={slug} />
      <header className="max-w-[1200px] mx-auto px-3 sm:px-6 pt-12 sm:pt-16 pb-12 flex flex-col gap-7">
        <div className="flex gap-2 flex-wrap text-xs">
          <span className="px-2.5 py-1 rounded-full bg-white/10 text-white">{code}</span>
          {tags.map((t) => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-ld-lilac text-[var(--pp-ink)]">
              {t}
            </span>
          ))}
        </div>
        <h1 className="m-0 text-[36px] sm:text-[52px] lg:text-[60px] leading-[1.05] tracking-[-0.025em] font-semibold text-[#eeeef8] max-w-[940px]">
          {title}
        </h1>
        {lead && <p className="m-0 text-[17px] sm:text-[19px] leading-relaxed text-white/65 max-w-[760px]">{lead}</p>}
        {links.length > 0 && (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[var(--pp-ink)] hover:text-white no-underline"
              >
                {l.label} <ArrowUpRight size={16} />
              </a>
            ))}
          </div>
        )}
        <dl className="m-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-white/10 pt-6">
          {meta.map((m) => (
            <div key={m.label} className="flex flex-col gap-1.5">
              <dt className="text-[13px] text-ld-steel">{sentenceLabel(m.label)}</dt>
              <dd className="m-0 text-[15px] text-white/90">{m.value}</dd>
            </div>
          ))}
        </dl>
      </header>
    </div>
  </div>
);

const STAT_COLS: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' };

/** Headline numbers in the navy panel (same frame as the home experience table). */
export const CaseStats: React.FC<{ stats: { value: string; label: string; accent?: boolean }[] }> = ({ stats }) => (
  <div className={`pp-panel-navy p-7 sm:p-10 grid grid-cols-2 ${STAT_COLS[stats.length] ?? 'lg:grid-cols-4'} gap-8`}>
    {stats.map((s) => (
      <div key={s.label} className="flex flex-col gap-2">
        <span
          className={`text-[34px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none ${
            s.accent ? 'pp-gradient-text' : 'text-white'
          }`}
        >
          {s.value}
        </span>
        <span className="text-[14px] leading-snug text-ld-slate">{s.label}</span>
      </div>
    ))}
  </div>
);

/**
 * Sticky section list beside the content; the section being read is highlighted
 * (the last one whose top has passed a line a third down the screen).
 */
export const CaseSideNav: React.FC<{ items: { id: string; label: string }[] }> = ({ items }) => {
  const [active, setActive] = useState(items[0]?.id);
  // Keyed on the ids, not the array: callers build `items` on every render.
  const ids = items.map((it) => it.id).join('|');
  useEffect(() => {
    const list = ids.split('|');
    const onScroll = () => {
      const line = window.innerHeight / 3;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ids]);
  return (
    <nav aria-label="Sections" className="hidden lg:flex flex-col gap-1 text-[13px] sticky top-24 self-start">
      {items.map((it) => {
        const on = it.id === active;
        return (
          <a
            key={it.id}
            href={`#${it.id}`}
            aria-current={on ? 'true' : undefined}
            className={`pl-3 py-1.5 border-l-2 no-underline transition-colors ${
              on ? 'border-ld-violet text-white font-medium' : 'border-white/10 text-ld-steel hover:text-white'
            }`}
          >
            {sentenceLabel(it.label)}
          </a>
        );
      })}
    </nav>
  );
};
