import React from 'react';
import { productGlassIcon } from './productIconMap';
import type { GlassIconProps } from './GlassProgramIcons';
import type { ProductOffer } from '../../types/commerce';

/** A product's glass icon (see productGlassIcon) as an element. */
const ProductGlassIcon: React.FC<GlassIconProps & { productId: string; offer: ProductOffer }> = ({ productId, offer, ...props }) =>
  React.createElement(productGlassIcon(productId, offer), props);

export default ProductGlassIcon;
