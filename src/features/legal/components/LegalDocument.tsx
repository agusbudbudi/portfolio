import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

// Shared layout of the legal pages (/kebijakan-privasi, /syarat-ketentuan):
// sticky table of contents on the left (scroll spy), collapsible on phones,
// numbered sections built from plain data.

export type LegalGroup = { title: string; items: string[] };
export type LegalRow = { term: string; detail: string };

export type LegalSection = {
  id: string;
  title: string;
  intro?: string;
  items?: string[];
  groups?: LegalGroup[];
  /** Two-column table (e.g. purpose / legal basis). */
  table?: { head: [string, string]; rows: LegalRow[] };
  outro?: string;
};

type Props = {
  title: string;
  updatedAt: string;
  intro: React.ReactNode;
  summary?: string[];
  sections: LegalSection[];
  contact: React.ReactNode;
};

const TEXT = 'm-0 text-sm sm:text-[15px] leading-relaxed text-ld-graphite';
const LIST = 'm-0 pl-5 space-y-2 list-disc';
const SCROLL_MT = 'scroll-mt-[calc(6rem+var(--top-banner-offset,0px))]';

// Scroll spy: the active entry is the first section overlapping the band just
// under the fixed header (header 64px + top banner + breathing room).
function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const elements = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        });
        const first = ids.find((id) => visible.has(id));
        if (first) setActive(first);
      },
      { rootMargin: '-112px 0px -60% 0px' }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

const List: React.FC<{ items: string[]; className?: string }> = ({ items, className = '' }) => (
  <ul className={`${LIST} ${className}`}>
    {items.map((item) => <li key={item} className={TEXT}>{item}</li>)}
  </ul>
);

type TocEntry = { id: string; title: string };

const TocLinks: React.FC<{ entries: TocEntry[]; active?: string; onNavigate?: () => void }> = ({ entries, active, onNavigate }) => (
  <ol className="m-0 p-0 list-none space-y-0.5">
    {entries.map((entry, index) => {
      const isActive = entry.id === active;
      return (
        <li key={entry.id}>
          <a
            href={`#${entry.id}`}
            onClick={onNavigate}
            aria-current={isActive ? 'location' : undefined}
            className={`flex gap-2 py-1.5 pl-3 -ml-px border-l-2 text-[13px] leading-snug no-underline transition-colors ${
              isActive
                ? 'border-ld-violet text-ld-onyx font-semibold'
                : 'border-transparent text-ld-slate hover:text-ld-violet hover:border-ld-ash'
            }`}
          >
            <span className={`w-5 shrink-0 text-right tabular-nums ${isActive ? 'text-ld-violet' : 'text-ld-fog'}`}>{index + 1}.</span>
            <span>{entry.title}</span>
          </a>
        </li>
      );
    })}
  </ol>
);

const LegalDocument: React.FC<Props> = ({ title, updatedAt, intro, summary, sections, contact }) => {
  const [toc] = useState<TocEntry[]>(() => [
    ...sections.map(({ id, title: sectionTitle }) => ({ id, title: sectionTitle })),
    { id: 'kontak', title: 'Kontak' },
  ]);
  const [tocIds] = useState(() => toc.map((entry) => entry.id));
  const active = useActiveSection(tocIds);
  const [tocOpen, setTocOpen] = useState(false);

  // The page is lazy-loaded, so the browser's own jump to #section happens
  // before the section exists. Jump once it has rendered.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-16 font-ld-sans">
      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-11">
        {/* Desktop: sticky table of contents on the left. */}
        <nav aria-label="Daftar isi" className="hidden lg:block">
          <div className="sticky top-[calc(6.5rem+var(--top-banner-offset,0px))] max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 pb-4 transition-[top] duration-300">
            <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ld-steel">Daftar isi</p>
            <div className="border-l border-ld-frost">
              <TocLinks entries={toc} active={active} />
            </div>
          </div>
        </nav>

        <article className="min-w-0 max-w-[760px]">
          <header>
            <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ld-violet">Legal</p>
            <h1 className="m-0 font-ld-display font-semibold text-3xl sm:text-4xl text-ld-onyx">{title}</h1>
            <p className="m-0 mt-2 text-xs text-ld-slate">Terakhir diperbarui {updatedAt}</p>
          </header>

          <div className={`${TEXT} mt-8`}>{intro}</div>

          {/* Phone and tablet: collapsible table of contents above the content. */}
          <nav aria-label="Daftar isi" className="lg:hidden mt-6 rounded-lg border border-ld-frost bg-ld-canvas">
            <button
              type="button"
              onClick={() => setTocOpen((open) => !open)}
              aria-expanded={tocOpen}
              aria-controls="daftar-isi-mobile"
              className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-ld-onyx bg-transparent border-0 cursor-pointer"
            >
              <span>Daftar isi <span className="font-normal text-ld-slate">({toc.length} bagian)</span></span>
              <ChevronDown size={18} className={`text-ld-slate transition-transform ${tocOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {tocOpen && (
              <div id="daftar-isi-mobile" className="px-5 pb-4">
                <div className="border-l border-ld-frost">
                  <TocLinks entries={toc} active={active} onNavigate={() => setTocOpen(false)} />
                </div>
              </div>
            )}
          </nav>

          {summary && summary.length > 0 && (
            <aside aria-labelledby="ringkasan-title" className="mt-6 rounded-lg bg-ld-cloud border border-ld-frost p-5 sm:p-6">
              <h2 id="ringkasan-title" className="m-0 mb-3 text-base font-semibold text-ld-onyx">Ringkasan singkat</h2>
              <List items={summary} />
            </aside>
          )}

          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className={`mt-10 pt-10 border-t border-ld-frost first-of-type:border-t-0 first-of-type:pt-0 ${SCROLL_MT}`}
            >
              <h2 id={`${section.id}-title`} className="m-0 mb-3 text-lg sm:text-xl font-semibold text-ld-onyx">
                <span className="text-ld-violet font-medium mr-2 tabular-nums">{index + 1}.</span>
                {section.title}
              </h2>
              {section.intro && <p className={TEXT}>{section.intro}</p>}
              {section.items && <List items={section.items} className={section.intro ? 'mt-3' : ''} />}
              {section.groups && (
                <div className={`space-y-5 ${section.intro ? 'mt-4' : ''}`}>
                  {section.groups.map((group) => (
                    <div key={group.title}>
                      <h3 className="m-0 mb-2 text-sm sm:text-[15px] font-semibold text-ld-onyx">{group.title}</h3>
                      <List items={group.items} />
                    </div>
                  ))}
                </div>
              )}
              {section.table && (
                <dl className="m-0 mt-4 rounded-lg border border-ld-frost divide-y divide-ld-frost overflow-hidden">
                  <div className="hidden sm:grid sm:grid-cols-[3fr_2fr] sm:gap-6 px-4 py-2.5 bg-ld-cloud text-xs font-semibold uppercase tracking-[0.08em] text-ld-steel">
                    <span>{section.table.head[0]}</span>
                    <span>{section.table.head[1]}</span>
                  </div>
                  {section.table.rows.map((row) => (
                    <div key={row.term} className="px-4 py-3 sm:grid sm:grid-cols-[3fr_2fr] sm:gap-6">
                      <dt className={TEXT}>{row.term}</dt>
                      <dd className="m-0 mt-1 sm:mt-0 text-sm sm:text-[15px] leading-relaxed text-ld-slate">{row.detail}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {section.outro && <p className={`${TEXT} mt-3`}>{section.outro}</p>}
            </section>
          ))}

          <section
            id="kontak"
            aria-labelledby="kontak-title"
            className={`mt-12 ${SCROLL_MT} rounded-lg bg-ld-cloud border border-ld-frost p-5 sm:p-6`}
          >
            <h2 id="kontak-title" className="m-0 mb-3 text-lg sm:text-xl font-semibold text-ld-onyx">Kontak</h2>
            <div className={TEXT}>{contact}</div>
          </section>
        </article>
      </div>
    </div>
  );
};

export default LegalDocument;
