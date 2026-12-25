import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import type { CourseFeedbackSummary, FeedbackSummaryItem } from '../../../types/feedback';
import { fetchCourseFeedbackSummary } from '../lib/courseApi';

/** Answer counts on the cards ("8 jawaban", "2 rating"). Hidden while numbers are still small; flip to true later. */
const SHOW_COUNTS = false;

const formatAverage = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** One option row: label, bar, percent. Rating rows use the honey tokens (reserved for rating). */
const Bars: React.FC<{ item: FeedbackSummaryItem }> = ({ item }) => {
  const rating = item.type === 'rating';
  return (
    <ul
      className={`m-0 p-0 list-none grid gap-x-3 gap-y-2.5 items-center ${
        rating ? 'grid-cols-[68px_minmax(0,1fr)_40px]' : 'grid-cols-[112px_minmax(0,1fr)_40px] sm:grid-cols-[132px_minmax(0,1fr)_44px]'
      }`}
    >
      {item.options.map((o) => (
        <li key={o.label} className="contents">
          <span className="text-[13px] text-ld-graphite truncate" title={o.label}>{o.label}</span>
          <span className="h-2 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
            <span
              className={`block h-full rounded-full ${o.top ? (rating ? 'bg-ld-honey' : 'bg-ld-violet') : rating ? 'bg-ld-butter' : 'bg-ld-lavender'}`}
              style={{ width: `${o.percent}%` }}
            />
          </span>
          <span className={`text-[13px] text-right tabular-nums ${o.top ? 'font-semibold text-ld-onyx' : 'text-ld-slate'}`}>
            {o.percent}%{SHOW_COUNTS && <span className="sr-only"> ({o.count} peserta)</span>}
          </span>
        </li>
      ))}
    </ul>
  );
};

/** Five stars, filled up to the average (partial star by width). */
const Stars: React.FC<{ value: number }> = ({ value }) => {
  const row = (cls: string) => [1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} className={`shrink-0 ${cls}`} fill="currentColor" aria-hidden="true" />);
  return (
    <span className="relative inline-flex gap-0.5" role="img" aria-label={`${formatAverage(value)} dari 5 bintang`}>
      <span className="inline-flex gap-0.5 text-ld-butter">{row('')}</span>
      <span className="absolute inset-y-0 left-0 inline-flex gap-0.5 overflow-hidden text-ld-honey" style={{ width: `${(value / 5) * 100}%` }}>{row('')}</span>
    </span>
  );
};

const CARD = 'rounded-xl border border-ld-frost bg-white p-5 sm:px-[22px]';

const RatingCard: React.FC<{ item: FeedbackSummaryItem }> = ({ item }) => (
  <div className={`${CARD} flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7`}>
    <p className="m-0 text-[15px] font-semibold leading-snug text-ld-onyx sm:hidden">{item.statement}</p>
    <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1.5 sm:pr-7 sm:border-r sm:border-ld-frost shrink-0">
      <span className="text-4xl sm:text-[44px] font-semibold leading-none text-ld-onyx tabular-nums">{formatAverage(item.average ?? 0)}</span>
      <span className="flex flex-col sm:gap-1.5 gap-1">
        <Stars value={item.average ?? 0} />
        {SHOW_COUNTS && <span className="text-xs text-ld-slate">{item.total} rating</span>}
      </span>
    </div>
    <div className="flex-1 min-w-0 flex flex-col gap-3.5">
      <p className="m-0 text-[15px] font-semibold leading-snug text-ld-onyx hidden sm:block">{item.statement}</p>
      <Bars item={item} />
    </div>
  </div>
);

const StatementCard: React.FC<{ item: FeedbackSummaryItem }> = ({ item }) => (
  <div className={`${CARD} flex flex-col gap-4`}>
    <p className="m-0 text-[15px] font-semibold leading-snug text-ld-onyx">{item.statement}</p>
    <Bars item={item} />
    {SHOW_COUNTS && <p className="m-0 mt-auto text-xs text-ld-slate">{item.total} jawaban</p>}
  </div>
);

/**
 * "Kata peserta" on the course page: Feedback Checkpoint answers summarised
 * per question (only questions an admin gave a public statement). Renders
 * nothing while loading or when no question has enough answers.
 */
const CourseFeedbackSection: React.FC<{ slug: string }> = ({ slug }) => {
  const [summary, setSummary] = useState<CourseFeedbackSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCourseFeedbackSummary(slug).then((s) => { if (!cancelled) setSummary(s); });
    return () => { cancelled = true; };
  }, [slug]);

  if (!summary || summary.items.length === 0) return null;

  return (
    <section aria-labelledby="kata-peserta" className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-14">
      <h2 id="kata-peserta" className="m-0 font-ld-display text-xl font-semibold text-ld-onyx">Kata peserta</h2>
      <p className="m-0 mt-1.5 max-w-2xl text-sm leading-relaxed text-ld-slate">
        {SHOW_COUNTS
          ? `Rangkuman jawaban ${summary.respondents} peserta yang mengisi feedback setelah menyelesaikan modul.`
          : 'Rangkuman jawaban peserta yang mengisi feedback setelah menyelesaikan modul.'}
      </p>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
        {summary.items.map((item) => (item.type === 'rating'
          ? <RatingCard key={item.questionId} item={item} />
          : <StatementCard key={item.questionId} item={item} />))}
      </div>
    </section>
  );
};

export default CourseFeedbackSection;
