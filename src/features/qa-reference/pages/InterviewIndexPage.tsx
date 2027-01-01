import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassChatIcon } from '../../../components/illustration/GlassProgramIcons';
import Seo from '../../../components/common/Seo';
import { track } from '../../../lib/analytics';
import {
  INTERVIEW_CATEGORIES, INTERVIEW_CATEGORY_LABEL, INTERVIEW_LEVEL_LABEL, INTERVIEW_QUESTIONS,
  type InterviewCategory, type InterviewLevel,
} from '../data/interviewQuestions';
import { interviewIndexJsonLd, interviewIndexSeo, interviewQuestionPath } from '../data/referenceSeo';
import { ChipRow, LevelBadge, ReferenceClosing, ReferenceHero, ReferenceSearch } from '../components/ReferenceUi';
import { normalize } from '../lib/search';
import { InterviewCategoryIcon } from '../components/CategoryIcon';

// /interview-qa: every question grouped by category, with search and level /
// category filters. Content: src/features/qa-reference/data/interviewQuestions.ts.

const POPULAR = [
  { label: 'Severity vs priority', slug: 'beda-severity-dan-priority' },
  { label: 'Testing halaman login', slug: 'cara-testing-halaman-login' },
  { label: 'Bug report yang baik', slug: 'apa-isi-bug-report-yang-baik' },
  { label: 'API testing', slug: 'apa-yang-dicek-saat-api-testing' },
].map((p) => ({ label: p.label, to: interviewQuestionPath(p.slug) }));

const InterviewIndexPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<InterviewCategory | null>(null);
  const [level, setLevel] = useState<InterviewLevel | null>(null);

  const index = useMemo(
    () => new Map(INTERVIEW_QUESTIONS.map((q) => [q.slug, normalize([q.question, q.intent, ...q.answer].join('\n'))])),
    [],
  );
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const searched = INTERVIEW_QUESTIONS
    .filter((q) => !level || q.level === level)
    .filter((q) => !words.length || words.every((w) => index.get(q.slug)!.includes(w)));

  const groups = INTERVIEW_CATEGORIES
    .filter((c) => !category || c === category)
    .map((c) => ({ category: c, items: searched.filter((q) => q.category === c) }))
    .filter((g) => g.items.length > 0);
  const resultCount = groups.reduce((n, g) => n + g.items.length, 0);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = window.setTimeout(() => track('reference_searched', { page: 'interview', query: q.slice(0, 100), result_count: resultCount }), 800);
    return () => window.clearTimeout(t);
  }, [query, resultCount]);

  const counts = new Map<InterviewCategory, number>();
  for (const q of searched) counts.set(q.category, (counts.get(q.category) ?? 0) + 1);

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...interviewIndexSeo()} jsonLd={interviewIndexJsonLd()} />

      <ReferenceHero
        eyebrow="Interview QA"
        icon={<GlassChatIcon size={20} />}
        popular={POPULAR}
        title={<>Pertanyaan interview QA dan <span className="text-ld-violet whitespace-nowrap">contoh jawabannya</span></>}
        intro={`${INTERVIEW_QUESTIONS.length} pertanyaan yang sering muncul di interview QA Engineer. Tiap pertanyaan dilengkapi alasan kenapa ditanyakan, contoh jawaban, poin yang dinilai, dan jawaban yang sebaiknya dihindari.`}
      >
        <ReferenceSearch
          id="interview-search"
          label="Cari pertanyaan"
          value={query}
          onChange={setQuery}
          placeholder="Cari pertanyaan, misalnya: severity, API, test case"
        />
      </ReferenceHero>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-16 md:pt-12 md:pb-20">
        <div className="flex flex-col gap-3">
          <ChipRow
            label="Level"
            items={[
              { key: null, label: 'Semua level' },
              { key: 'junior' as const, label: INTERVIEW_LEVEL_LABEL.junior },
              { key: 'mid' as const, label: INTERVIEW_LEVEL_LABEL.mid },
            ]}
            active={level}
            onPick={(l) => { setLevel(l); if (l) track('reference_filtered', { page: 'interview', level: l }); }}
          />
          <ChipRow
            label="Kategori pertanyaan"
            items={[
              { key: null, label: 'Semua', count: searched.length },
              ...INTERVIEW_CATEGORIES.map((c) => ({ key: c, label: INTERVIEW_CATEGORY_LABEL[c], count: counts.get(c) ?? 0 })),
            ]}
            active={category}
            onPick={(c) => { setCategory(c); if (c) track('reference_filtered', { page: 'interview', category: c }); }}
          />
        </div>

        {words.length > 0 && (
          <p className="m-0 mt-6 text-sm text-ld-slate" aria-live="polite">
            {resultCount} pertanyaan untuk <span className="font-medium text-ld-onyx">"{query.trim()}"</span>
          </p>
        )}

        {groups.length === 0 ? (
          <div className="mt-8 text-center py-12 px-4 rounded-xl border border-dashed border-ld-frost">
            <p className="m-0 text-ld-graphite font-medium">Belum ada pertanyaan yang cocok.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setCategory(null); setLevel(null); }}
              className="mt-4 px-4 py-2 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite cursor-pointer hover:border-ld-violet hover:text-ld-violet transition-colors"
            >
              Tampilkan semua pertanyaan
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {groups.map((g) => (
              <section key={g.category} aria-labelledby={`h-${g.category}`}>
                <h2 id={`h-${g.category}`} className="m-0 mb-4 flex items-center gap-2.5 text-lg font-semibold tracking-[-0.01em] text-ld-graphite">
                  <InterviewCategoryIcon category={g.category} size={32} className="shrink-0" />
                  {INTERVIEW_CATEGORY_LABEL[g.category]}
                  <span className="text-sm font-normal text-ld-steel">{g.items.length}</span>
                </h2>
                <ul className="m-0 p-0 list-none grid gap-3 md:grid-cols-2">
                  {g.items.map((q) => (
                    <li key={q.slug}>
                      <Link
                        to={interviewQuestionPath(q.slug)}
                        className="group h-full flex flex-col p-5 rounded-xl border border-ld-frost bg-white no-underline transition-[border-color,box-shadow] duration-300 hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
                      >
                        <LevelBadge level={q.level} />
                        <span className="mt-2 text-base font-semibold leading-snug text-ld-graphite group-hover:text-ld-violet">{q.question}</span>
                        <span className="mt-2 text-[13px] leading-relaxed text-ld-slate line-clamp-2">{q.intent}</span>
                        <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[13px] font-medium text-ld-violet">
                          Lihat contoh jawaban <ArrowRight size={14} aria-hidden="true" />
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

      <ReferenceClosing page="interview" from="index" />
    </div>
  );
};

export default InterviewIndexPage;
