import React from 'react';
import { useOfferViewed } from '../../../../hooks/useOfferViewed';
import { formatRupiah } from '../../../../lib/portfolioReview';
import type { CatalogGroup } from '../../../../lib/productCatalog';
import { CATALOG_GROUP_COPY } from '../../data/catalogContent';
import ProductCatalogCard from './ProductCatalogCard';
import PricingPlanCard, { RecommendedBadge } from '../../../../components/pricing/PricingPlanCard';
import { GlassCvIcon, GlassLayersIcon, GlassMentoringIcon, type GlassIconProps } from '../../../../components/illustration/GlassProgramIcons';
import { planDiscount, planFromProduct } from '../../../mentoring/data/pricingPlans';
import { trackCatalogCard } from './catalogAnalytics';

// One need on /produk (kit, review, mentoring, bundle): heading + intro, then
// its products. A group with one product shows one wide card. Mentoring plans
// use the same PricingPlanCard as the home and /mentoring price lists.

/** Same icons as /mentoring's "Harga Mentoring". */
const MENTORING_ICONS: Record<string, React.FC<GlassIconProps>> = {
  'mentoring-pack-3': GlassLayersIcon,
  'mentoring-interview-prep': GlassCvIcon,
};

interface Props {
  group: CatalogGroup;
  /** Position of the group's first card on the page (analytics). */
  startPosition: number;
  held: Map<string, string>;
  first: boolean;
}

const CatalogGroupSection: React.FC<Props> = ({ group, startPosition, held, first }) => {
  const copy = CATALOG_GROUP_COPY[group.offer];
  const viewRef = useOfferViewed<HTMLElement>(group.offer, 'product_catalog', { products: group.items.length });
  const single = group.items.length === 1;

  return (
    <section
      ref={viewRef}
      id={copy.anchor}
      aria-labelledby={`${copy.anchor}-title`}
      className={`scroll-mt-[calc(4rem+var(--top-banner-offset,0px))] py-10 md:py-14 ${first ? '' : 'border-t border-ld-frost'}`}
    >
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id={`${copy.anchor}-title`} className="m-0 text-2xl font-semibold tracking-[-0.02em] text-ld-onyx sm:text-3xl">{copy.title}</h2>
          <p className="m-0 mt-2 max-w-2xl text-[15px] leading-relaxed text-ld-slate">{copy.intro}</p>
        </div>
        {group.items.length > 1 && (
          <p className="m-0 shrink-0 text-sm text-ld-slate md:pb-1">
            {group.items.length} pilihan · mulai <span className="font-semibold text-ld-onyx tabular-nums">{formatRupiah(group.fromPrice)}</span>
          </p>
        )}
      </div>

      {group.offer === 'mentoring' ? (
        // pt leaves room for the badges on the cards' top edge
        <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 pt-2 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {group.items.map((item, i) => {
            const plan = planFromProduct(item.product);
            return (
              <li key={item.product.id} className="flex min-w-0 flex-col [&>article]:flex-1">
                <PricingPlanCard
                  Icon={MENTORING_ICONS[plan.id] ?? GlassMentoringIcon}
                  name={plan.name}
                  tagline="1-on-1 dengan mentor"
                  badges={plan.highlighted ? [<RecommendedBadge key="recommended" label="Rekomendasi" />] : undefined}
                  price={plan.price}
                  unit={plan.unit}
                  originalPrice={plan.originalPrice}
                  discount={planDiscount(plan)}
                  note={plan.description}
                  // booking no longer goes through WhatsApp (same filter as the home price list)
                  features={plan.features.filter((f) => !/whatsapp/i.test(f))}
                  cta={{
                    to: `/produk/${item.product.slug}`,
                    label: 'Lihat detail',
                    tone: plan.highlighted ? 'blue' : 'ghost',
                    onClick: () => trackCatalogCard({ product_id: item.product.id, offer: item.product.offer, position: startPosition + i, owned: false }),
                  }}
                  highlighted={plan.highlighted}
                />
              </li>
            );
          })}
        </ul>
      ) : (
      <ul className={`m-0 grid list-none gap-4 p-0 sm:gap-5 ${single ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {group.items.map((item, i) => (
          <li key={item.product.id} className="min-w-0">
            <ProductCatalogCard
              item={item}
              position={startPosition + i}
              note={copy.cardNote}
              heldOrderId={held.get(item.product.id)}
              wide={single}
            />
          </li>
        ))}
      </ul>
      )}
    </section>
  );
};

export default CatalogGroupSection;
