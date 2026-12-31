import React from 'react';
import { ThumbsUp } from 'lucide-react';
import DiscountBadge from '../common/DiscountBadge';
import SolidCheckIcon from '../common/SolidCheckIcon';
import type { GlassIconProps } from '../illustration/GlassProgramIcons';
import CtaLink from '../../features/home/revamp/components/CtaLink';
import { useOfferViewed } from '../../hooks/useOfferViewed';

// One pricing card for every price list (home "Harga", /mentoring "Harga
// Mentoring"): header (glass icon, name, tagline), price on one line, struck
// price + discount, note, divider, features, full-width CTA. Badges sit in one
// row on the top edge, so several never overlap or share the name's row.

export interface PricingPlanCardProps {
  Icon: React.FC<GlassIconProps>;
  name: string;
  tagline?: string;
  /** Badges on the top edge, left to right (e.g. RecommendedBadge, PremiumBadge). */
  badges?: React.ReactNode[];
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
  cta: { to: string; label: string; tone: 'blue' | 'dark' | 'ghost'; onClick?: () => void };
  highlighted?: boolean;
  /** Paid offer for the offer_viewed funnel event (none = not tracked). */
  offer?: 'portfolio_review' | 'mentoring';
  /** offer_viewed placement. */
  placement?: string;
}

/**
 * "Cocok untuk pemula" label for the recommended plan: same 3D pill as
 * PremiumBadge (darker edge under the pill, top-lit gradient, glossy upper half,
 * shine sweep), in brand blue instead of gold.
 */
export const RecommendedBadge: React.FC<{ label?: string }> = ({ label = 'Cocok untuk pemula' }) => (
  <span className="relative inline-flex items-center gap-1 overflow-hidden rounded-full border border-[#1f87e6]/70 bg-gradient-to-b from-[#8fc8ff] via-[#5aaeff] to-[#3b9eff] px-2.5 py-1 text-[11px] font-semibold leading-none tracking-wide text-white [text-shadow:0_1px_0_rgba(15,80,160,0.35)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_1px_0_#1670c9,0_2px_5px_-2px_rgba(22,112,201,0.45)]">
    <ThumbsUp size={12} aria-hidden="true" className="shrink-0" />
    {label}
    {/* glossy top half */}
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full bg-gradient-to-b from-white/35 to-white/0" />
    {/* shine sweep (same keyframes as PremiumBadge) */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/45 motion-safe:animate-[premium-shine_3.2s_ease-in-out_infinite]"
    />
  </span>
);

const PricingPlanCard: React.FC<PricingPlanCardProps> = ({
  Icon, name, tagline, badges, price, priceHint, unit, originalPrice, discount, note, features, cta, highlighted, offer, placement = 'home_pricing',
}) => {
  const offerRef = useOfferViewed<HTMLElement>(offer ?? '', placement);
  const shown = (badges ?? []).filter(Boolean);
  return (
    <article
      ref={offer ? offerRef : undefined}
      className={`relative flex flex-col rounded-3xl bg-white p-6 sm:p-8 border ${
        highlighted ? 'border-ld-violet/40 ring-4 ring-ld-violet/[0.06]' : 'border-ld-frost'
      }`}
    >
      {shown.length > 0 && (
        <div className="absolute -top-3.5 right-6 flex items-center gap-1.5">
          {shown.map((b, i) => <React.Fragment key={i}>{b}</React.Fragment>)}
        </div>
      )}
      <div className="flex items-center gap-3">
        <Icon size={44} className="shrink-0" />
        <div className="flex flex-col leading-snug min-w-0">
          <strong className="text-lg font-semibold text-ld-graphite">{name}</strong>
          {tagline && <span className="text-sm text-ld-slate">{tagline}</span>}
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
            <SolidCheckIcon size={20} className="mt-0.5 shrink-0" />
            {f}
          </li>
        ))}
      </ul>

      <CtaLink to={cta.to} tone={cta.tone} size="lg" onClick={cta.onClick} className="mt-auto w-full">{cta.label}</CtaLink>
    </article>
  );
};

export default PricingPlanCard;
