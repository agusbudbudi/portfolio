import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassBookIcon } from '../../../components/illustration/GlassProgramIcons';
import Seo from '../../../components/common/Seo';
import { track } from '../../../lib/analytics';
import {
  GLOSSARY_CATEGORIES, GLOSSARY_CATEGORY_LABEL, GLOSSARY_TERMS, glossaryTermsAZ, type GlossaryCategory,
} from '../data/glossary';
import { glossaryIndexJsonLd, glossaryIndexSeo, glossaryTermPath } from '../data/referenceSeo';
import { ChipRow, ReferenceClosing, ReferenceHero, ReferenceSearch } from '../components/ReferenceUi';
import { normalize } from '../lib/search';
import { GlossaryCategoryIcon } from '../components/CategoryIcon';

// /glosarium-qa: every term A-Z, grouped by first letter, with search and a
// category filter. Content: src/features/qa-reference/data/glossary.ts.

const firstLetter = (term: string) => {
  const c = normalize(term).charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
};

const POPULAR = ['regression-testing', 'severity', 'boundary-value-analysis', 'test-case', 'api-testing']
  .map((slug) => GLOSSARY_TERMS.find((t) => t.slug === slug))
  .filter((t) => !!t)
  .map((t) => ({ label: t.term.replace(/\s*\(.*\)\s*$/, ''), to: glossaryTermPath(t.slug) }));

const GlossaryIndexPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlossaryCategory | null>(null);

  const terms = useMemo(() => glossaryTermsAZ(), []);
  const index = useMemo(
    () => new Map(terms.map((t) => [t.slug, normalize([t.term, ...(t.aka ?? []), t.short].join('\n'))])),
    [terms],
  );
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const searched = words.length ? terms.filter((t) => words.every((w) => index.get(t.slug)!.includes(w))) : terms;
  const shown = category ? searched.filter((t) => t.category === category) : searched;

  const byLetter = new Map<string, typeof shown>();
  for (const t of shown) {
    const l = firstLetter(t.term);
    byLetter.set(l, [...(byLetter.get(l) ?? []), t]);
  }
  const groups = [...byLetter.entries()];

  const resultCount = shown.length;
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = window.setTimeout(() => track('reference_searched', { page: 'glossary', query: q.slice(0, 100), result_count: resultCount }), 800);
    return () => window.clearTimeout(t);
  }, [query, resultCount]);

  const counts = new Map<GlossaryCategory, number>();
  for (const t of searched) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
  const chips = [
    { key: null, label: 'Semua', count: searched.length },
    ...GLOSSARY_CATEGORIES.map((c) => ({ key: c, label: GLOSSARY_CATEGORY_LABEL[c], count: counts.get(c) ?? 0 })),
  ];

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...glossaryIndexSeo()} jsonLd={glossaryIndexJsonLd()} />

      <ReferenceHero
        eyebrow="Glosarium QA"
        icon={<GlassBookIcon size={20} />}
        popular={POPULAR}
        title={<>Istilah QA, dijelaskan <span className="text-ld-violet whitespace-nowrap">dengan contoh</span></>}
        intro={`${GLOSSARY_TERMS.length} istilah software testing dalam Bahasa Indonesia, dari test case dan boundary value analysis sampai regression dan Go / No-Go. Tiap istilah punya contoh nyata dan materi lanjutan.`}
      >
        <ReferenceSearch
          id="glossary-search"
          label="Cari istilah"
          value={query}
          onChange={setQuery}
          placeholder="Cari istilah, misalnya: regression, severity, API"
        />
      </ReferenceHero>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-16 md:pt-12 md:pb-20">
        <ChipRow
          label="Kategori istilah"
          items={chips}
          active={category}
          onPick={(c) => { setCategory(c); if (c) track('reference_filtered', { page: 'glossary', category: c }); }}
        />

        {groups.length > 0 && !words.length && !category && (
          <nav aria-label="Lompat ke huruf" className="mt-6 flex flex-wrap gap-1.5">
            {groups.map(([letter]) => (
              <a
                key={letter}
                href={`#huruf-${letter}`}
                className="w-9 h-9 grid place-items-center rounded-lg border border-ld-frost bg-white text-sm font-semibold text-ld-slate no-underline hover:border-ld-lavender hover:text-ld-violet transition-colors"
              >
                {letter}
              </a>
            ))}
          </nav>
        )}

        {words.length > 0 && (
          <p className="m-0 mt-6 text-sm text-ld-slate" aria-live="polite">
            {resultCount} istilah untuk <span className="font-medium text-ld-onyx">"{query.trim()}"</span>
          </p>
        )}

        {groups.length === 0 ? (
          <div className="mt-8 text-center py-12 px-4 rounded-xl border border-dashed border-ld-frost">
            <p className="m-0 text-ld-graphite font-medium">Belum ada istilah untuk "{query.trim()}".</p>
            <p className="m-0 mt-2 text-sm text-ld-slate">Coba kata lain, atau lihat semua kategori.</p>
            {category && (
              <button
                type="button"
                onClick={() => setCategory(null)}
                className="mt-4 px-4 py-2 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-violet hover:text-ld-violet transition-colors"
              >
                Cari di semua kategori
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {groups.map(([letter, items]) => (
              <section key={letter} id={`huruf-${letter}`} aria-labelledby={`h-huruf-${letter}`} className="scroll-mt-24">
                <h2 id={`h-huruf-${letter}`} className="m-0 mb-4 font-ld-display text-2xl font-semibold text-ld-violet">{letter}</h2>
                <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((t) => (
                    <li key={t.slug}>
                      <Link
                        to={glossaryTermPath(t.slug)}
                        className="group h-full flex flex-col p-5 rounded-xl border border-ld-frost bg-white no-underline transition-[border-color,box-shadow] duration-300 hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
                      >
                        <span className="flex items-center gap-2">
                          <GlossaryCategoryIcon category={t.category} size={28} className="shrink-0" />
                          <span className="text-xs font-medium text-ld-steel">{GLOSSARY_CATEGORY_LABEL[t.category]}</span>
                        </span>
                        <span className="mt-3 text-base font-semibold text-ld-graphite group-hover:text-ld-violet">{t.term}</span>
                        <span className="mt-2 text-[13px] leading-relaxed text-ld-slate line-clamp-3">{t.short}</span>
                        <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[13px] font-medium text-ld-violet">
                          Baca penjelasan <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <ReferenceClosing page="glossary" from="index" />
    </div>
  );
};

export default GlossaryIndexPage;
