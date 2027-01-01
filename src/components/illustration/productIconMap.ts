// The glass icon of a product, the same everywhere it is shown (pricing
// cards, the order detail card). Mentoring plans have their own icon by id;
// anything else falls back to its offer.
import type React from 'react';
import {
  GlassChatIcon, GlassChecklistIcon, GlassCvIcon, GlassGiftIcon, GlassKitIcon, GlassLayersIcon, GlassMentoringIcon, type GlassIconProps,
} from './GlassProgramIcons';
import type { ProductOffer } from '../../types/commerce';

const BY_PRODUCT: Record<string, React.FC<GlassIconProps>> = {
  'mentoring-pack-3': GlassLayersIcon,
  'mentoring-interview-prep': GlassCvIcon,
};

const BY_OFFER: Record<ProductOffer, React.FC<GlassIconProps>> = {
  kit: GlassKitIcon,
  portfolio_review: GlassChecklistIcon,
  mentoring: GlassMentoringIcon,
  bundle: GlassGiftIcon,
};

export function productGlassIcon(productId: string, offer: ProductOffer): React.FC<GlassIconProps> {
  return BY_PRODUCT[productId] ?? BY_OFFER[offer] ?? GlassMentoringIcon;
}

/**
 * Orders (Pesanan list and detail): one icon per kind of purchase, not per
 * plan, so every mentoring session reads the same (chat bubbles).
 */
const ORDER_BY_OFFER: Record<ProductOffer, React.FC<GlassIconProps>> = {
  ...BY_OFFER,
  mentoring: GlassChatIcon,
};

export function orderGlassIcon(offer: ProductOffer): React.FC<GlassIconProps> {
  return ORDER_BY_OFFER[offer] ?? GlassChatIcon;
}
