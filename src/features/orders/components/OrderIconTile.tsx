import React from 'react';
import { orderGlassIcon } from '../../../components/illustration/productIconMap';
import type { ProductOffer } from '../../../types/commerce';

const SIZES = {
  sm: { tile: 'w-11 h-11 rounded-lg', icon: 30 },
  md: { tile: 'w-14 h-14 rounded-xl', icon: 38 },
} as const;

/** The purchase's glass icon in a bordered tile (no fill). */
const OrderIconTile: React.FC<{ offer: ProductOffer; size?: keyof typeof SIZES }> = ({ offer, size = 'md' }) => (
  <span className={`${SIZES[size].tile} shrink-0 bg-white border border-ld-frost flex items-center justify-center`} aria-hidden="true">
    {React.createElement(orderGlassIcon(offer), { size: SIZES[size].icon })}
  </span>
);

export default OrderIconTile;
