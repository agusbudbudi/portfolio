import React from 'react';
import type { AnnotationKind } from '../../../types/portfolioReview';
import { GlassBulbIcon, GlassStarIcon, GlassWarningIcon } from '../../../components/illustration/GlassProgramIcons';
import { AMBER_HUE, GREEN_HUE, INDIGO_HUE } from '../lib/reviewHues';

/** Glass icon per note kind: Bagus = star, Perlu perbaikan = warning, Saran = bulb. Decorative. */
const AnnotationKindIcon: React.FC<{ kind: AnnotationKind; size?: number }> = ({ kind, size = 16 }) => {
  if (kind === 'praise') return <GlassStarIcon size={size} hue={GREEN_HUE} />;
  if (kind === 'issue') return <GlassWarningIcon size={size} hue={AMBER_HUE} />;
  return <GlassBulbIcon size={size} hue={INDIGO_HUE} />;
};

export default AnnotationKindIcon;
