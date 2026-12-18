import React from 'react';
import { GLASS_FRAME, GLASS_TINT } from '../../../components/common/glass';

// Product tag: glass pill in the project's thumbnail tint with a letter logo.
const PRODUCT_TAG: Record<string, { tint: string; logo: string; text: string }> = {
  splitbill: { tint: GLASS_TINT.teal, logo: 'from-teal-400 to-emerald-600', text: 'text-emerald-800' },
  ewallet: { tint: GLASS_TINT.indigo, logo: 'from-indigo-400 to-violet-600', text: 'text-indigo-800' },
  ecommerce: { tint: GLASS_TINT.orange, logo: 'from-orange-400 to-amber-600', text: 'text-orange-800' },
};
const ProductTag: React.FC<{ id: string; product: string }> = ({ id, product }) => {
  const t = PRODUCT_TAG[id] ?? { tint: 'bg-ld-lilac', logo: 'from-[#6cbcff] to-[#1f87e6]', text: 'text-ld-violet' };
  return (
    <span className={`relative inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full ${GLASS_FRAME} ${t.tint}`}>
      <span aria-hidden="true" className={`flex items-center justify-center w-[18px] h-[18px] rounded-full bg-gradient-to-br ${t.logo} text-white text-[10px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]`}>
        {product.charAt(0).toUpperCase()}
      </span>
      <span className={`text-xs font-semibold ${t.text}`}>{product}</span>
    </span>
  );
};

export default ProductTag;
