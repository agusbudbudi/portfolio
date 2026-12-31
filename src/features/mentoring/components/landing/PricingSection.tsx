import React from 'react';
import { mentoringPlansFrom, planDiscount, type MentoringPlan } from '../../data/pricingPlans';
import { useActiveProducts } from '../../../orders/hooks/useActiveProducts';
import { useOfferViewed } from '../../../../hooks/useOfferViewed';
import PricingPlanCard, { RecommendedBadge } from '../../../../components/pricing/PricingPlanCard';
import { GlassLayersIcon, GlassMentoringIcon, GlassCvIcon, type GlassIconProps } from '../../../../components/illustration/GlassProgramIcons';

// "Harga Mentoring" on /mentoring: one card per active mentoring product
// (Admin › Produk; the code list until the catalog answers), same card as the
// home pricing. Each CTA opens the booking wizard with that plan picked.

const ICONS: Record<string, React.FC<GlassIconProps>> = {
  'mentoring-pack-3': GlassLayersIcon,
  'mentoring-interview-prep': GlassCvIcon,
};

// Booking is confirmed in the dashboard now, not on WhatsApp.
const features = (plan: MentoringPlan) => plan.features.filter((f) => !/whatsapp/i.test(f));

const PricingSection: React.FC = () => {
  // One offer_viewed for the whole price list, as before.
  const offerRef = useOfferViewed<HTMLDivElement>('mentoring', 'mentoring_pricing');
  const plans = mentoringPlansFrom(useActiveProducts());
  return (
    <section id="pricing" className="scroll-mt-16 py-12 md:py-24 bg-ld-canvas font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center mb-10 sm:mb-14">
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
            Harga Mentoring
          </h2>
          <p className="text-ld-slate max-w-xl mx-auto text-base leading-relaxed">
            Investasi terjangkau buat percepat progres karir QA-mu.
          </p>
        </div>

        <div ref={offerRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
          {plans.map((plan) => (
            <PricingPlanCard
              key={plan.id}
              Icon={ICONS[plan.id] ?? GlassMentoringIcon}
              name={plan.name}
              tagline="1-on-1 dengan mentor"
              badges={plan.highlighted ? [<RecommendedBadge key="recommended" />] : undefined}
              price={plan.price}
              unit={plan.unit}
              originalPrice={plan.originalPrice}
              discount={planDiscount(plan)}
              note={plan.description}
              features={features(plan)}
              cta={{ to: `/mentoring/booking?paket=${encodeURIComponent(plan.slug)}`, label: plan.cta, tone: plan.highlighted ? 'blue' : 'ghost' }}
              highlighted={plan.highlighted}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
