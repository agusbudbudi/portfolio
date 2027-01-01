import type React from 'react';
import { GlassBookIcon, GlassChecklistIcon, GlassGiftIcon, GlassMentoringIcon, type GlassIconProps } from '../../../../components/illustration/GlassProgramIcons';
import type { ProductOffer } from '../../../../types/commerce';

/** One glass icon per offer (catalog cards without a cover). Review = same icon as its home pricing card. */
export const OFFER_ICON: Record<ProductOffer, React.FC<GlassIconProps>> = {
  kit: GlassBookIcon,
  portfolio_review: GlassChecklistIcon,
  mentoring: GlassMentoringIcon,
  bundle: GlassGiftIcon,
};
