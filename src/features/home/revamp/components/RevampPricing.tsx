import React, { useEffect, useState } from 'react';
import { mentoringPlansFrom, planDiscount } from '../../../mentoring/data/pricingPlans';
import { useActiveProducts } from '../../../orders/hooks/useActiveProducts';
import DiscountBadge from '../../../../components/common/DiscountBadge';
import SolidCheckIcon from '../../../../components/common/SolidCheckIcon';
import PremiumBadge from '../../../../components/common/PremiumBadge';
import { GlassChecklistIcon, GlassCourseIcon, GlassMentoringIcon, type GlassIconProps } from '../../../../components/illustration/GlassProgramIcons';
import { useConfig } from '../../../../hooks/useConfig';
import { bookingMentorUrl } from '../../../mentoring/lib/bookingPrefill';
import { formatRupiah } from '../../../../lib/portfolioReview';
import { fetchReviewPricing } from '../../../portfolio-review/lib/portfolioReviewApi';
import CtaLink, { PRIMARY_CTA } from './CtaLink';
import { useOfferViewed } from '../../../../hooks/useOfferViewed';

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

interface PlanCardProps {
  Icon: React.FC<GlassIconProps>;
  name: string;
  tagline: string;
  badge?: React.ReactNode;
  /** null = still loading (price placeholder). */
  price: string | null;
  /** Small line under the price (same row as the struck price), e.g. "Mulai dari, …". */
  priceHint?: string;
  unit?: string;
  originalPrice?: string;
  /** Discount in %, shown as the shared "Hemat X%" badge. */
  discount?: number | null;
  note: string;
  features: string[];
  cta: { to: string; label: string; tone: 'blue' | 'dark' | 'ghost' };
  highlighted?: boolean;
  /** Paid offer id for the offer_viewed funnel event (the free plan has none). */
  offer?: 'portfolio_review' | 'mentoring';
}

const PlanCard: React.FC<PlanCardProps> = ({ Icon, name, tagline, badge, price, priceHint, unit, originalPrice, discount, note, features, cta, highlighted, offer }) => {
  const offerRef = useOfferViewed<HTMLElement>(offer ?? '', 'home_pricing');
  return (
  <article
    ref={offer ? offerRef : undefined}
    className={`relative flex flex-col rounded-3xl bg-white p-6 sm:p-8 border ${
      highlighted ? 'border-ld-violet/40 ring-4 ring-ld-violet/[0.06]' : 'border-ld-frost'
    }`}
  >
    {/* Badge sits on the top edge so the name never shares its row (three narrow columns). */}
    {badge && <div className="absolute -top-3.5 right-6">{badge}</div>}
    <div className="flex items-center gap-3">
      <Icon size={44} className="shrink-0" />
      <div className="flex flex-col leading-snug min-w-0">
        <strong className="text-lg font-semibold text-ld-graphite">{name}</strong>
        <span className="text-sm text-ld-slate">{tagline}</span>
      </div>
    </div>

    {/* Price + unit stay on one line; 44px in the three-column layout so "Rp149.000 / project" fits. */}
    <div className="mt-7 flex items-end gap-x-2 whitespace-nowrap">
      {price === null
        ? <span className="block h-[44px] sm:h-[52px] lg:h-[44px] w-40 rounded-lg bg-ld-frost animate-pulse" aria-label="Memuat harga" />
        : <span className="font-semibold text-[44px] sm:text-[52px] lg:text-[44px] leading-none tracking-[-0.03em] text-ld-graphite">{price}</span>}
      {unit && <span className="pb-1 text-sm text-ld-slate">{unit}</span>}
    </div>
    <div className="mt-2 min-h-[26px] flex flex-wrap items-center gap-2">
      {priceHint && <span className="text-sm text-ld-steel">{priceHint}</span>}
      {originalPrice && <s className="text-sm text-ld-steel">{originalPrice}</s>}
      {discount ? <DiscountBadge percent={discount} size="md" /> : null}
    </div>
    {/* Two lines reserved on desktop so the dividers and lists line up across cards. */}
    <p className="m-0 mt-3 text-base text-ld-slate leading-relaxed lg:min-h-[52px]">{note}</p>

    <div className="my-6 h-px bg-ld-frost" />

    <ul className="m-0 mb-8 p-0 list-none flex flex-col gap-3 text-[15px] text-ld-graphite">
      {features.map((f) => (
        <li key={f} className="flex items-start gap-2.5">
          <SolidCheckIcon size={20} className="mt-0.5" />
          {f}
        </li>
      ))}
    </ul>

    <CtaLink to={cta.to} tone={cta.tone} size="lg" className="mt-auto w-full">{cta.label}</CtaLink>
  </article>
  );
};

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

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 ${showReview ? 'lg:grid-cols-3' : ''}`}>
          <PlanCard
            Icon={GlassCourseIcon}
            name="Gratis"
            tagline="Belajar dan praktik mandiri"
            price="Rp0"
            note="Tanpa kartu kredit, cukup login Google."
            features={FREE_FEATURES}
            cta={{ to: PRIMARY_CTA.to, label: 'Mulai Gratis', tone: 'blue' }}
          />
          {showReview && (
            <PlanCard
              Icon={GlassChecklistIcon}
              name="Review Portfolio"
              tagline="Async, tanpa jadwal sesi"
              badge={<PremiumBadge size="md" className="shrink-0" />}
              priceHint="Mulai dari, tergantung project"
              price={reviewFrom === undefined ? null : formatRupiah(reviewFrom)}
              unit="/ project"
              note="Mentor membedah hasil simulasi kamu lewat catatan tertulis."
              features={REVIEW_FEATURES}
              cta={{ to: '/dashboard/reviews', label: 'Minta Review', tone: 'ghost' }}
              offer="portfolio_review"
            />
          )}
          <PlanCard
            Icon={GlassMentoringIcon}
            name="Mentoring 1-on-1"
            tagline={plan.name}
            badge={<PremiumBadge size="md" className="shrink-0" />}
            price={plan.price}
            unit={plan.unit}
            originalPrice={plan.originalPrice}
            discount={planDiscount(plan)}
            note={plan.description}
            features={mentoringFeatures(plan.features)}
            cta={{ to: bookingTo, label: 'Booking Mentoring', tone: 'dark' }}
            highlighted
            offer="mentoring"
          />
        </div>
      </div>
    </section>
  );
};

export default RevampPricing;
