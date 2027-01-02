import React, { useEffect, useRef, useState } from 'react';
import { mentoringPlansFrom, planDiscount } from '../../../mentoring/data/pricingPlans';
import { useActiveProducts } from '../../../orders/hooks/useActiveProducts';
import PremiumBadge from '../../../../components/common/PremiumBadge';
import PricingPlanCard from '../../../../components/pricing/PricingPlanCard';
import { GlassChecklistIcon, GlassCourseIcon, GlassMentoringIcon } from '../../../../components/illustration/GlassProgramIcons';
import { useConfig } from '../../../../hooks/useConfig';
import { bookingMentorUrl } from '../../../mentoring/lib/bookingPrefill';
import { formatRupiah } from '../../../../lib/portfolioReview';
import { fetchReviewPricing } from '../../../portfolio-review/lib/portfolioReviewApi';
import { PRIMARY_CTA } from './CtaLink';

// Free plan, async Portfolio Review and paid mentoring, as cards with the same
// structure (header, price, note, divider, features, full-width CTA). The
// mentoring price, the struck original price and the discount badge come from
// mentoring/data/pricingPlans (shared with /mentoring). The async review price
// is "mulai dari" the cheapest project price set in /dashboard (public
// /api/portfolio-reviews/public/pricing); the card is left out while reviews
// aren't open (or /api isn't there, plain `npm run dev`).

const FREE_FEATURES = [
  'Semua project QA Simulator',
  'QA Course dari nol sampai lulus',
  'Semua artikel QA Library',
  'Portfolio online dan sertifikat',
];

const REVIEW_FEATURES = [
  'Review 1 project QA Simulator',
  'Catatan per assignment + rubric',
  'Perbaikan dalam 3 hari kerja',
  '1x revisi + badge di portfolio',
];

// Booking no longer goes through WhatsApp, so that line is left out here; one
// line on what a session covers keeps the two lists the same length.
const mentoringFeatures = (features: string[]) => [
  ...features.filter((f) => !/whatsapp/i.test(f)),
  'Bahas CV, interview, automation',
];

const RevampPricing: React.FC = () => {
  const plan = mentoringPlansFrom(useActiveProducts())[0];
  // Straight into the booking wizard with the first mentor of the config
  // already selected (mentor order is set in /dashboard).
  const { config } = useConfig();
  const firstMentor = config?.mentors[0]?.id;
  const bookingTo = firstMentor ? bookingMentorUrl(firstMentor) : '/mentoring/booking';
  // undefined = loading, null = not open (card hidden).
  const [reviewFrom, setReviewFrom] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    fetchReviewPricing().then((from) => { if (!cancelled) setReviewFrom(from); });
    return () => { cancelled = true; };
  }, []);
  const showReview = reviewFrom !== null;
  const cards = [
    <PricingPlanCard
      key="free"
      Icon={GlassCourseIcon}
      name="Gratis"
      tagline="Belajar dan praktik mandiri"
      price="Rp0"
      note="Tanpa kartu kredit, cukup login Google."
      features={FREE_FEATURES}
      cta={{ to: PRIMARY_CTA.to, label: 'Mulai Gratis', tone: 'blue' }}
    />,
    ...(showReview ? [
      <PricingPlanCard
        key="review"
        Icon={GlassChecklistIcon}
        name="Review Portfolio"
        tagline="Async, tanpa jadwal sesi"
        badges={[<PremiumBadge key="premium" size="md" className="shrink-0" />]}
        priceHint="Mulai dari, tergantung project"
        price={reviewFrom === undefined ? null : formatRupiah(reviewFrom)}
        unit="/ project"
        note="Mentor membedah hasil simulasi kamu lewat catatan tertulis."
        features={REVIEW_FEATURES}
        cta={{ to: '/dashboard/reviews', label: 'Minta Review', tone: 'ghost' }}
        offer="portfolio_review"
      />,
    ] : []),
    <PricingPlanCard
      key="mentoring"
      Icon={GlassMentoringIcon}
      name="Mentoring 1-on-1"
      tagline={plan.name}
      badges={[<PremiumBadge key="premium" size="md" className="shrink-0" />]}
      price={plan.price}
      unit={plan.unit}
      originalPrice={plan.originalPrice}
      discount={planDiscount(plan)}
      note={plan.description}
      features={mentoringFeatures(plan.features)}
      cta={{ to: bookingTo, label: 'Booking Mentoring', tone: 'dark' }}
      highlighted
      offer="mentoring"
    />,
  ];

  // phone rail: which card is centred (for the dots), and scrolling to one
  const railRef = useRef<HTMLDivElement>(null);
  const [railAt, setRailAt] = useState(0);
  const onRailScroll = () => {
    const rail = railRef.current;
    if (!rail) return;
    const mid = rail.scrollLeft + rail.clientWidth / 2;
    let best = 0;
    const dist = (el: Element) => Math.abs((el as HTMLElement).offsetLeft + (el as HTMLElement).offsetWidth / 2 - mid);
    Array.from(rail.children).forEach((el, i) => { if (dist(el) < dist(rail.children[best])) best = i; });
    setRailAt(best);
  };
  const scrollToCard = (i: number) => {
    const rail = railRef.current;
    const el = rail?.children[i] as HTMLElement | undefined;
    if (!rail || !el) return;
    rail.scrollTo({ left: el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <section
      id="harga"
      // white with a soft brand-blue glow rising from the bottom edge (same as the hero)
      className="relative bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] scroll-mt-16 font-ld-sans"
    >
      {/* Three cards use the page's 1200px width (same as the other sections); two stay narrower. */}
      <div className={`${showReview ? 'max-w-[1200px]' : 'max-w-[1040px]'} mx-auto px-4 sm:px-6 py-20 lg:py-28 flex flex-col gap-10 lg:gap-12`}>
        <div className="text-center flex flex-col items-center gap-4">
          <h2 className="m-0 font-semibold text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
            Belajar gratis, <span className="text-ld-violet">mentor saat butuh</span>
          </h2>
          <p className="m-0 max-w-[560px] text-base sm:text-lg text-ld-slate leading-relaxed">
            Semua materi dan simulasi gratis. Bayar hanya kalau kamu mau masukan dari praktisi QA, lewat review tertulis atau sesi 1-on-1.
          </p>
        </div>

        {/* phones: a swipe rail (scroll-snap, the next card peeks in) with dots;
            md+: the grid. pt-4 keeps the highlighted card's top badge unclipped. */}
        <div
          ref={railRef}
          onScroll={onRailScroll}
          aria-label="Pilihan paket"
          className={`-mx-4 -mt-4 px-4 pt-4 sm:-mx-6 sm:px-6 flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-none md:mx-0 md:px-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible lg:gap-6 ${showReview ? 'lg:grid-cols-3' : ''}`}
        >
          {cards.map((card) => (
            <div key={card.key} className="flex shrink-0 basis-[86%] snap-center min-w-0 md:basis-auto [&>*]:w-full">{card}</div>
          ))}
        </div>
        {cards.length > 1 && (
          <div className="-mt-4 flex justify-center gap-1 md:hidden">
            {cards.map((card, i) => (
              <button
                key={card.key}
                type="button"
                aria-label={`Tampilkan paket ${i + 1}`}
                aria-current={i === railAt}
                onClick={() => scrollToCard(i)}
                className="w-7 h-7 border-0 bg-transparent p-0 flex items-center justify-center cursor-pointer"
              >
                <span className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${i === railAt ? 'w-7 bg-ld-violet' : 'w-2 bg-ld-ash'}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default RevampPricing;
