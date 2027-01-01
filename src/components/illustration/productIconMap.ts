// The glass icon of a product, the same everywhere it is shown (pricing
// cards, the order detail card). Mentoring plans have their own icon by id;
// anything else falls back to its offer.
import type React from 'react';
import {
  GlassChecklistIcon, GlassCvIcon, GlassGiftIcon, GlassKitIcon, GlassLayersIcon, GlassMentoringIcon, type GlassIconProps,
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
