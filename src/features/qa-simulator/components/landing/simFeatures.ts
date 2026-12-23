import type React from 'react';
import {
  GlassCertificateIcon,
  GlassLinkIcon,
  GlassMentoringIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import { GREEN_HUE } from '../../../portfolio-review/lib/reviewHues';
import { SIM_FEATURE_CONTENT, type SimFeatureContent, type SimFeatureId } from '../../data/landingContent';

// What a learner gets once a simulator project is finished, for the
// "Setelah simulasi" tiles (SimFeaturesSection + SimFeatureModal). The copy
// lives in data/landingContent.ts (shared with the crawler HTML); this file
// only adds each feature's icon. Keep in line with the shipped features
// (Certificate of Completion, public portfolio share, Portfolio Review,
// mentoring booking); see CLAUDE.md.

export type { SimFeatureId } from '../../data/landingContent';

export interface SimFeature extends SimFeatureContent {
  Icon: React.FC<GlassIconProps>;
  hue?: GlassIconProps['hue'];
}

const FEATURE_ICONS: Record<SimFeatureId, Pick<SimFeature, 'Icon' | 'hue'>> = {
  certificate: { Icon: GlassCertificateIcon },
  share: { Icon: GlassLinkIcon },
  review: { Icon: GlassMentoringIcon, hue: GREEN_HUE },
  mentoring: { Icon: GlassMentoringIcon },
};

export const SIM_FEATURES: SimFeature[] = SIM_FEATURE_CONTENT.map((f) => ({ ...f, ...FEATURE_ICONS[f.id] }));
