import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useQaLibraryArticles } from '../../../qa-library/hooks/useQaLibraryArticles';
import type { QaLibraryArticleSummary } from '../../../../types/qaLibrary';
import { LINKEDIN_URL } from '../data';

const SHOWN = 3;

// The library may carry other authors later; this section is about my writing.
const isMine = (a: QaLibraryArticleSummary) => !a.authorName || /agus/i.test(a.authorName);

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const ArticleCard: React.FC<{ a: QaLibraryArticleSummary }> = ({ a }) => (
  <Link
    to={`/qa-library/${a.slug}`}
    className="group h-full flex flex-col pp-card overflow-hidden no-underline text-ld-graphite hover:-translate-y-1"
  >
    {a.thumbnailUrl ? (
      <img src={a.thumbnailUrl} alt="" loading="lazy" decoding="async" className="w-full aspect-video object-cover bg-ld-cloud block" />
    ) : (
      <div aria-hidden="true" className="w-full aspect-video bg-ld-lilac" />
    )}
    <div className="p-5 sm:p-6 flex flex-col gap-2.5 flex-grow">
      <span className="text-[17px] font-semibold leading-snug tracking-[-0.01em] group-hover:text-ld-violet transition-colors">
        {a.title}
      </span>
      {a.excerpt && <span className="text-sm leading-relaxed text-ld-slate line-clamp-2">{a.excerpt}</span>}
      <span className="mt-auto pt-2 text-[13px] text-ld-steel">
        {[formatDate(a.updatedAt), a.readingTimeMinutes ? `${a.readingTimeMinutes} min read` : null].filter(Boolean).join(' · ')}
      </span>
    </div>
  </Link>
);

const CardSkeleton: React.FC = () => (
  <div aria-hidden="true" className="h-full flex flex-col bg-ld-canvas rounded-xl ring-1 ring-ld-frost overflow-hidden animate-pulse">
    <div className="w-full aspect-video bg-ld-frost" />
    <div className="p-5 sm:p-6 flex flex-col gap-3">
      <div className="h-4 w-4/5 rounded bg-ld-frost" />
      <div className="h-3 w-full rounded bg-ld-frost" />
      <div className="h-3 w-2/3 rounded bg-ld-frost" />
    </div>
  </div>
);

/**
 * Latest QA Library articles (live from /api/qa-library, newest first), so the
 * home page stays current whenever I publish. If the list can't load, the
 * section keeps its links and simply shows no cards.
 */
const LatestWriting: React.FC = () => {
  const { articles, loading } = useQaLibraryArticles();
  const mine = articles.filter(isMine).slice(0, SHOWN);

  return (
    <section id="writing" className="scroll-mt-[68px] max-w-[1200px] mx-auto px-4 sm:px-6 py-20 sm:py-24 flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-3 max-w-[640px]">
          <h2 className="m-0 text-[32px] sm:text-[46px] leading-[1.12] font-semibold">Latest writing</h2>
          <p className="m-0 text-base leading-relaxed text-ld-slate">
            Practical QA articles from the Mentor.QA library: testing fundamentals, automation and career notes.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium">
          <Link to="/qa-library" className="inline-flex items-center gap-1.5 text-ld-violet hover:text-[var(--pp-ink)] no-underline">
            All articles <ArrowRight size={16} />
          </Link>
          <a
            href={`${LINKEDIN_URL}/recent-activity/all/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-ld-slate hover:text-ld-graphite no-underline"
          >
            Posts on LinkedIn <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
      {(loading || mine.length > 0) && (
        <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-3 gap-5">
          {loading
            ? Array.from({ length: SHOWN }, (_, i) => (
                <li key={i}>
                  <CardSkeleton />
                </li>
              ))
            : mine.map((a) => (
                <li key={a.id}>
                  <ArticleCard a={a} />
                </li>
              ))}
        </ul>
      )}
    </section>
  );
};

export default LatestWriting;
