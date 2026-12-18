import React from 'react';
import QaLibraryArticleCard from '../../../qa-library/components/QaLibraryArticleCard';
import { useQaLibraryArticles } from '../../../qa-library/hooks/useQaLibraryArticles';
import { useQaLibraryCategories } from '../../../qa-library/hooks/useQaLibraryCategories';
import CtaLink from './CtaLink';

// Latest four QA Library articles, in the landing style (same data and
// card as the old home's HomeLibrary). Renders nothing when the library is
// empty or unreachable (e.g. plain `npm run dev` without /api).

const RevampLibrary: React.FC = () => {
  const { articles, loading } = useQaLibraryArticles();
  const { categories } = useQaLibraryCategories();
  if (!loading && articles.length === 0) return null;
  const label = (id: string) => categories.find((c) => c.id === id)?.label ?? id;

  return (
    <section
      id="qa-library"
      // white centre, soft brand-blue glow from the left and right edges (same as "Belajar apa aja")
      className="scroll-mt-16 font-ld-sans bg-white bg-[radial-gradient(ellipse_42%_75%_at_0%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%),radial-gradient(ellipse_42%_75%_at_100%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%)]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 lg:py-28">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-10">
          <div className="max-w-2xl">
            <h2 className="m-0 font-semibold text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
              Bacaan singkat untuk QA, <span className="text-ld-violet">gratis</span>
            </h2>
            <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed">
              Artikel praktis soal testing, test case, bug report, sampai automation. Baca kapan saja tanpa login.
            </p>
          </div>
          <CtaLink to="/qa-library" tone="ghost" className="self-start sm:self-auto shrink-0">Semua artikel</CtaLink>
        </div>
        {/* Mobile: horizontal snap slider bleeding to the screen edges, the next
            card peeking in as a swipe hint. sm+: regular grid. */}
        <div className="-mx-4 px-4 flex gap-4 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-4">
          {loading
            ? [0, 1, 2, 3].map((i) => (
                <div key={i} className="shrink-0 w-[78%] snap-start h-[340px] rounded-xl bg-white border border-ld-frost animate-pulse sm:w-auto" />
              ))
            : articles.slice(0, 4).map((a) => (
                <div key={a.id} className="shrink-0 w-[78%] snap-start flex sm:w-auto [&>*]:flex-1">
                  <QaLibraryArticleCard article={a} categoryLabel={label(a.categoryId)} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
};

export default RevampLibrary;
