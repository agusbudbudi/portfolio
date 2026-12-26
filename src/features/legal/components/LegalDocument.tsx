import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, ChevronDown, Link2, Printer } from 'lucide-react';

// Shared layout of the legal pages (/kebijakan-privasi, /syarat-ketentuan):
// sticky table of contents on the left (scroll spy), collapsible on phones,
// numbered sections built from plain data. Each heading has a copy-link
// button (support sends links like #pembatalan), phones get a back-to-top
// button, and printing (or Save as PDF) leaves only the document itself.

export type LegalGroup = { title: string; items: string[] };
export type LegalRow = { term: string; detail: string };
/** One entry of the change history, newest first. */
export type LegalChange = { date: string; changes: string[] };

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
  /** Change history shown at the end of the document, newest first. */
  changelog?: LegalChange[];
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

// Copies the section's full URL and puts the hash in the address bar.
function useCopySectionLink() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(window.history.state, '', `#${id}`);
    setCopied(id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard blocked: the hash is in the address bar, so it can still be copied from there.
    }
  };
  return { copied, copy };
}

const CopyLinkButton: React.FC<{ id: string; title: string; copied: boolean; onCopy: (id: string) => void }> = ({ id, title, copied, onCopy }) => (
  <button
    type="button"
    onClick={() => onCopy(id)}
    aria-label={copied ? `Link bagian ${title} disalin` : `Salin link bagian ${title}`}
    title={copied ? 'Link disalin' : 'Salin link bagian ini'}
    className={`print:hidden shrink-0 inline-flex items-center justify-center w-8 h-8 -my-1 rounded-md border-0 bg-transparent cursor-pointer transition-[opacity,color,background-color] hover:bg-ld-cloud focus-visible:opacity-100 ${
      copied ? 'opacity-100 text-ld-violet' : 'text-ld-fog hover:text-ld-violet opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
    }`}
  >
    {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
  </button>
);

// Phones and tablets only (the desktop table of contents stays in view).
const BackToTop: React.FC = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 800);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Kembali ke atas"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`lg:hidden print:hidden fixed right-4 bottom-5 z-[900] inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-ld-frost text-ld-graphite shadow-[0_6px_18px_rgba(15,23,42,0.14)] cursor-pointer transition-[opacity,transform] duration-200 ${
        show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp size={18} aria-hidden="true" />
    </button>
  );
};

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

const LegalDocument: React.FC<Props> = ({ title, updatedAt, intro, summary, sections, contact, changelog }) => {
  const [toc] = useState<TocEntry[]>(() => [
    ...sections.map(({ id, title: sectionTitle }) => ({ id, title: sectionTitle })),
    { id: 'kontak', title: 'Kontak' },
    ...(changelog && changelog.length > 0 ? [{ id: 'riwayat', title: 'Riwayat perubahan' }] : []),
  ]);
  const [tocIds] = useState(() => toc.map((entry) => entry.id));
  const active = useActiveSection(tocIds);
  const [tocOpen, setTocOpen] = useState(false);
  const { copied, copy } = useCopySectionLink();

  // The page is lazy-loaded, so the browser's own jump to #section happens
  // before the section exists. Jump once it has rendered.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-16 font-ld-sans print:p-0 print:max-w-none">
      <style>{'@media print { @page { size: A4; margin: 16mm; } }'}</style>
      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-11 print:block">
        {/* Desktop: sticky table of contents on the left. */}
        <nav aria-label="Daftar isi" className="hidden lg:block print:hidden">
          <div className="sticky top-[calc(6.5rem+var(--top-banner-offset,0px))] max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 pb-4 transition-[top] duration-300">
            <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ld-steel">Daftar isi</p>
            <div className="border-l border-ld-frost">
              <TocLinks entries={toc} active={active} />
            </div>
          </div>
        </nav>

        <article className="min-w-0 max-w-[760px] print:max-w-none">
          <header>
            <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ld-violet">Legal</p>
            <h1 className="m-0 font-ld-display font-semibold text-3xl sm:text-4xl text-ld-onyx">{title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="m-0 text-xs text-ld-slate">
                Terakhir diperbarui {updatedAt}
                {changelog && changelog.length > 0 && (
                  <>
                    {' '}&middot;{' '}
                    <a href="#riwayat" className="text-ld-slate underline decoration-ld-ash underline-offset-2 hover:text-ld-violet print:no-underline">Riwayat perubahan</a>
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="print:hidden inline-flex items-center gap-1.5 p-0 border-0 bg-transparent text-xs font-medium text-ld-violet cursor-pointer hover:underline underline-offset-2"
              >
                <Printer size={14} aria-hidden="true" />
                Cetak atau simpan PDF
              </button>
            </div>
          </header>

          <div className={`${TEXT} mt-8`}>{intro}</div>

          {/* Phone and tablet: collapsible table of contents above the content. */}
          <nav aria-label="Daftar isi" className="lg:hidden print:hidden mt-6 rounded-lg border border-ld-frost bg-ld-canvas">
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
              <div className="group flex items-start gap-1 mb-3">
                <h2 id={`${section.id}-title`} className="m-0 text-lg sm:text-xl font-semibold text-ld-onyx">
                  <span className="text-ld-violet font-medium mr-2 tabular-nums">{index + 1}.</span>
                  {section.title}
                </h2>
                <CopyLinkButton id={section.id} title={section.title} copied={copied === section.id} onCopy={copy} />
              </div>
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
            className={`mt-12 ${SCROLL_MT} rounded-lg bg-ld-cloud border border-ld-frost p-5 sm:p-6 print:break-inside-avoid`}
          >
            <div className="group flex items-start gap-1 mb-3">
              <h2 id="kontak-title" className="m-0 text-lg sm:text-xl font-semibold text-ld-onyx">Kontak</h2>
              <CopyLinkButton id="kontak" title="Kontak" copied={copied === 'kontak'} onCopy={copy} />
            </div>
            <div className={TEXT}>{contact}</div>
          </section>

          {changelog && changelog.length > 0 && (
            <section id="riwayat" aria-labelledby="riwayat-title" className={`mt-12 ${SCROLL_MT}`}>
              <div className="group flex items-start gap-1 mb-4">
                <h2 id="riwayat-title" className="m-0 text-lg sm:text-xl font-semibold text-ld-onyx">Riwayat perubahan</h2>
                <CopyLinkButton id="riwayat" title="Riwayat perubahan" copied={copied === 'riwayat'} onCopy={copy} />
              </div>
              <ol className="m-0 p-0 list-none border-l border-ld-frost space-y-6">
                {changelog.map((entry) => (
                  <li key={entry.date} className="relative pl-5 print:break-inside-avoid">
                    <span aria-hidden="true" className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-white border-2 border-ld-violet" />
                    <p className="m-0 mb-2 text-sm font-semibold text-ld-onyx">{entry.date}</p>
                    <List items={entry.changes} />
                  </li>
                ))}
              </ol>
            </section>
          )}
        </article>
      </div>

      <BackToTop />
    </div>
  );
};

export default LegalDocument;
