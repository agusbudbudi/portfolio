import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import Seo from '../../../components/common/Seo';
import FaqAccordion, { type FaqItem } from '../../../components/common/FaqAccordion';
import PixelMosaic from '../../../components/illustration/PixelMosaic';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import { faqAnswerToPlainText, faqPageJsonLd } from '../../../lib/faqValidation';
import { pageSeo } from '../../../lib/pageSeo';
import { track } from '../../../lib/analytics';
import { adminWhatsAppUrl } from '../../../lib/contact';
import { FAQ_CATEGORIES, FAQ_CATEGORY_LABEL, type FaqCategory, type PublicFaq } from '../../../types/faq';
import { useFaqs } from '../hooks/useFaqs';
import FaqHeroArt from '../components/FaqHeroArt';

// /faq: every published FAQ with client-side search and a category sidebar
// (a chip row on phones). Deep links: /faq#<category> opens the page filtered
// to that category, /faq#<slug> opens and scrolls to one question. Content is
// managed in Admin > Content > FAQ.

/** Lowercase, accents stripped: "Apakah" matches "apakah", "é" matches "e". */
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const isCategory = (s: string): s is FaqCategory => (FAQ_CATEGORIES as readonly string[]).includes(s);

/** The category filter lives in the hash without a router navigation, so
 *  ScrollToTop (which fires on an empty hash) doesn't yank the page up. */
const writeHash = (category: FaqCategory | null) => {
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', `${pathname}${search}${category ? `#${category}` : ''}`);
};

const WhatsAppCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-xl border border-ld-ash bg-white p-5 ${className}`}>
    <PixelMosaic variant="blue" className="absolute -top-1 -right-1 w-[42%] max-w-[120px] opacity-60" />
    <span className="relative w-9 h-9 grid place-items-center rounded-lg bg-[#25D366] text-white">
      <WhatsAppIcon size={20} />
    </span>
    <p className="relative m-0 mt-3 text-sm font-semibold text-ld-graphite">Masih ada pertanyaan?</p>
    <p className="relative m-0 mt-1 text-[13px] leading-relaxed text-ld-slate">Tim Mentor.QA siap bantu lewat WhatsApp.</p>
    <a
      href={adminWhatsAppUrl('Halo Mentor.QA, saya mau tanya:')}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track('faq_contact_clicked', { source: 'faq_page' })}
      className="relative mt-4 w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-[13px] font-medium no-underline transition-colors"
    >
      <WhatsAppIcon size={16} /> Tanya via WhatsApp
    </a>
  </div>
);

const FaqPage: React.FC = () => {
  const { faqs, state } = useFaqs();
  const { hash } = useLocation();
  const target = decodeURIComponent(hash.slice(1));
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<FaqCategory | null>(() => (isCategory(target) ? target : null));
  // A later router hash change (footer link while on /faq) re-picks the filter.
  const [lastTarget, setLastTarget] = useState(target);
  if (target !== lastTarget) {
    setLastTarget(target);
    setActive(isCategory(target) ? target : null);
  }

  const searchIndex = useMemo(
    () => new Map(faqs.map((f) => [f.slug, normalize(`${f.question}\n${faqAnswerToPlainText(f.answer)}`)])),
    [faqs],
  );
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches = terms.length ? faqs.filter((f) => terms.every((t) => searchIndex.get(f.slug)!.includes(t))) : faqs;

  const counts = new Map<FaqCategory, number>();
  for (const f of matches) counts.set(f.category, (counts.get(f.category) ?? 0) + 1);
  // Categories with no published FAQ at all are left out of the nav.
  const navCategories = FAQ_CATEGORIES.filter((c) => faqs.some((f) => f.category === c));

  const groups = FAQ_CATEGORIES
    .filter((c) => !active || c === active)
    .map((category) => ({ category, faqs: matches.filter((f) => f.category === category) }))
    .filter((g) => g.faqs.length > 0);

  // Search analytics after the visitor pauses typing.
  const resultCount = matches.length;
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = window.setTimeout(() => track('faq_searched', { query: q.slice(0, 100), result_count: resultCount }), 800);
    return () => window.clearTimeout(t);
  }, [query, resultCount]);

  // Deep link: scroll to the list (#category) or one question (#slug) once loaded.
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!target || state === 'loading' || scrolledFor.current === target) return;
    scrolledFor.current = target;
    const id = isCategory(target) ? 'faq-list' : target;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    return () => window.clearTimeout(t);
  }, [target, state]);

  const listRef = useRef<HTMLDivElement>(null);
  const pick = (category: FaqCategory | null) => {
    setActive(category);
    writeHash(category);
    if (category) track('faq_category_selected', { category });
    // Bring the list top back into view when the visitor picked from further down.
    const top = listRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openFaq = (faq: PublicFaq | undefined) => {
    if (faq) track('faq_opened', { slug: faq.slug, category: faq.category, source: 'faq_page' });
  };

  // count only dims a category with no search match; it isn't shown.
  const navItems: { key: FaqCategory | null; label: string; count: number }[] = [
    { key: null, label: 'Semua', count: matches.length },
    ...navCategories.map((c) => ({ key: c, label: FAQ_CATEGORY_LABEL[c], count: counts.get(c) ?? 0 })),
  ];

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...pageSeo('/faq')} jsonLd={faqs.length ? faqPageJsonLd(faqs) : undefined} />

      {/* Hero: same pattern as /qa-library (gradient, eyebrow, keyword H1, search, art). */}
      <div className="relative overflow-hidden bg-gradient-to-br from-ld-lilac via-ld-cloud to-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-white/70 blur-3xl" />
        <PixelMosaic variant="blue" className="md:hidden absolute top-[72px] right-3 w-[28%] max-w-[160px] opacity-40" />
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <p className="m-0 mb-3 text-xs font-medium uppercase tracking-[0.06em] text-ld-steel">FAQ</p>
            <h1 className="m-0 mb-4 font-ld-display font-semibold text-[32px] sm:text-[40px] lg:text-[44px] leading-[1.08] tracking-[-0.025em] text-ld-graphite">
              Pertanyaan yang Sering <span className="text-ld-violet">Ditanyakan</span>
            </h1>
            <p className="text-ld-slate text-sm sm:text-base leading-relaxed max-w-xl m-0">
              Jawaban seputar QA Course, QA Simulator, Portfolio QA, dan Mentoring di Mentor.QA.
            </p>
            <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-5">
              <label htmlFor="faq-search" className="sr-only">Cari FAQ</label>
              <div className="relative w-full md:max-w-md">
                <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ld-steel" />
                <input
                  id="faq-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape' && query) { e.preventDefault(); setQuery(''); } }}
                  placeholder="Cari pertanyaan, misalnya: gratis, login, sertifikat"
                  autoComplete="off"
                  className="w-full h-11 pl-10 pr-10 rounded-lg border border-ld-ash bg-white text-[15px] text-ld-onyx placeholder:text-ld-fog outline-none transition-colors focus:border-ld-violet focus:ring-2 focus:ring-ld-lilac [&::-webkit-search-cancel-button]:appearance-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md border-none bg-transparent text-ld-steel hover:bg-ld-cloud hover:text-ld-onyx cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </form>
          </div>
          <div className="hidden md:block">
            <FaqHeroArt />
          </div>
        </div>
      </div>

      <div
        id="faq-list"
        ref={listRef}
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-16 md:pt-14 md:pb-24 scroll-mt-20 grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] gap-6 lg:gap-14"
      >
        {/* Phones / tablets: one scrollable chip row. */}
        <nav aria-label="Kategori FAQ" className="lg:hidden min-w-0">
          <ul className="m-0 p-0 list-none flex gap-2 overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navItems.map(({ key, label, count }) => {
              const selected = active === key;
              return (
                <li key={key ?? 'all'} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => pick(key)}
                    aria-pressed={selected}
                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-full border text-sm font-medium cursor-pointer transition-colors ${
                      selected ? 'border-ld-violet bg-ld-violet text-white' : 'border-ld-frost bg-white text-ld-graphite hover:border-ld-violet'
                    } ${!selected && count === 0 ? 'opacity-50' : ''}`}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Desktop: sticky sidebar card. */}
        <aside className="hidden lg:block sticky top-24 self-start">
          <nav aria-label="Kategori FAQ" className="rounded-xl border border-ld-ash bg-white p-2">
            <p className="m-0 px-3 pt-2 pb-3 text-xs font-medium uppercase tracking-[0.06em] text-ld-steel">Kategori</p>
            <ul className="m-0 p-0 list-none space-y-0.5">
              {navItems.map(({ key, label, count }) => {
                const selected = active === key;
                return (
                  <li key={key ?? 'all'}>
                    <button
                      type="button"
                      onClick={() => pick(key)}
                      aria-pressed={selected}
                      className={`w-full block px-3 py-2.5 rounded-lg border-none text-left text-sm font-medium cursor-pointer transition-colors ${
                        selected ? 'bg-ld-lilac text-ld-violet' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'
                      } ${!selected && count === 0 ? 'opacity-50' : ''}`}
                    >
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <WhatsAppCard className="mt-4" />
        </aside>

        <div className="min-w-0">
          {terms.length > 0 && groups.length > 0 && (
            <p className="m-0 mb-5 text-sm text-ld-slate" aria-live="polite">
              {groups.reduce((n, g) => n + g.faqs.length, 0)} pertanyaan untuk{' '}
              <span className="font-medium text-ld-onyx">"{query.trim()}"</span>
              {active ? ` di ${FAQ_CATEGORY_LABEL[active]}` : ''}
            </p>
          )}

          {state === 'loading' ? (
            <div className="space-y-3" aria-busy="true" aria-label="Memuat FAQ">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-[54px] rounded-xl border border-ld-ash bg-ld-canvas animate-pulse motion-reduce:animate-none" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-xl border border-dashed border-ld-ash">
              <p className="m-0 text-ld-graphite font-medium">
                {terms.length
                  ? `Belum ada jawaban untuk "${query.trim()}"${active ? ` di ${FAQ_CATEGORY_LABEL[active]}` : ''}.`
                  : 'Belum ada FAQ.'}
              </p>
              {active && terms.length > 0 && matches.length > 0 ? (
                <button
                  type="button"
                  onClick={() => pick(null)}
                  className="mt-4 px-4 py-2 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-violet hover:text-ld-violet transition-colors"
                >
                  Cari di semua kategori ({matches.length})
                </button>
              ) : (
                <>
                  <p className="m-0 mt-2 text-sm text-ld-slate">Tanyakan langsung ke tim Mentor.QA lewat WhatsApp.</p>
                  <a
                    href={adminWhatsAppUrl(terms.length ? `Halo Mentor.QA, saya mau tanya: ${query.trim()}` : undefined)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('faq_contact_clicked', { source: 'faq_empty_state', query: query.trim().slice(0, 100) || undefined })}
                    className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline"
                  >
                    <WhatsAppIcon size={16} /> Tanya via WhatsApp
                  </a>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {groups.map((g) => {
                const items: FaqItem[] = g.faqs.map((f) => ({ id: f.slug, q: f.question, a: f.answer }));
                const openId = g.faqs.some((f) => f.slug === target) ? target : null;
                return (
                  <section key={g.category} id={g.category} aria-labelledby={`faq-h-${g.category}`} className="scroll-mt-24">
                    <h2 id={`faq-h-${g.category}`} className="m-0 mb-4 text-lg font-semibold tracking-[-0.01em] text-ld-graphite">
                      {FAQ_CATEGORY_LABEL[g.category]}
                    </h2>
                    <FaqAccordion
                      // Remount on search / filter so the first match opens.
                      key={`${active ?? ''}|${terms.join(' ')}`}
                      items={items}
                      defaultOpen={terms.length ? 0 : null}
                      openId={openId}
                      onOpen={(item) => openFaq(g.faqs.find((f) => f.slug === item.id))}
                      className="max-w-none"
                    />
                  </section>
                );
              })}
            </div>
          )}

          <WhatsAppCard className="lg:hidden mt-12 sm:max-w-sm" />
        </div>
      </div>
    </div>
  );
};

export default FaqPage;
