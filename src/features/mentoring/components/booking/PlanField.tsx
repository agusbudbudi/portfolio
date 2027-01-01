import React from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import DiscountBadge from '../../../../components/common/DiscountBadge';
import { formatRupiah } from '../../../../lib/portfolioReview';
import type { PublicProduct } from '../../../../types/commerce';

// Booking step 1: which mentoring product (plan) this booking is for. One per
// active mentoring product in the catalog (Admin › Produk); preselected from
// ?paket=<slug> (product page, pricing cards), always changeable here.

interface Props {
  plans: PublicProduct[];
  value: string;
  onChange: (productId: string) => void;
}

const discountOf = (p: PublicProduct) =>
  p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : null;

const PlanField: React.FC<Props> = ({ plans, value, onChange }) => (
  <div className="flex flex-col gap-2">
    <span id="plan-field-label" className="flex items-center gap-2 text-sm font-medium text-ld-graphite">
      <Package size={15} className="text-ld-violet flex-shrink-0" aria-hidden="true" />
      Pilih Paket <span className="text-red-500 ml-0.5">*</span>
    </span>
    <div role="radiogroup" aria-labelledby="plan-field-label" className="grid gap-2.5 sm:grid-cols-3">
      {plans.map((p) => {
        const selected = p.id === value;
        const discount = discountOf(p);
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(p.id)}
            className={`relative flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left cursor-pointer transition-colors ${
              selected ? 'border-ld-violet bg-[#f5faff] ring-2 ring-ld-violet/15' : 'border-ld-frost bg-white hover:border-ld-ash'
            }`}
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span className="text-sm font-semibold text-ld-onyx">{p.name}</span>
              <span aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${selected ? 'border-ld-violet bg-ld-violet shadow-[inset_0_0_0_2px_white]' : 'border-ld-ash bg-white'}`} />
            </span>
            <span className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-[15px] font-semibold tabular-nums text-ld-onyx">{formatRupiah(p.price)}</span>
              {p.unit && <span className="text-xs text-ld-slate">{p.unit}</span>}
              {p.compareAtPrice && <span className="text-xs text-ld-fog line-through tabular-nums">{formatRupiah(p.compareAtPrice)}</span>}
            </span>
            {discount ? <DiscountBadge percent={discount} /> : null}
            {p.content.subheadline && <span className="text-xs leading-relaxed text-ld-slate">{p.content.subheadline}</span>}
          </button>
        );
      })}
    </div>
    <Link to="/mentoring#pricing" target="_blank" rel="noopener noreferrer" className="self-start text-xs font-medium text-ld-violet">Bandingkan paket</Link>
  </div>
);

export default PlanField;
