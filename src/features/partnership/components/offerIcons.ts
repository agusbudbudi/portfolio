import type React from 'react';
import {
  GlassCalendarIcon,
  GlassCourseIcon,
  GlassDocIcon,
  GlassLayersIcon,
  GlassMentoringIcon,
  GlassSearchIcon,
  GlassStarIcon,
  type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
import type { PartnershipIconKey } from '../data/partnerships';

export const OFFER_ICON: Record<PartnershipIconKey, React.FC<GlassIconProps>> = {
  mentor: GlassMentoringIcon,
  doc: GlassDocIcon,
  layers: GlassLayersIcon,
  search: GlassSearchIcon,
  star: GlassStarIcon,
  course: GlassCourseIcon,
  calendar: GlassCalendarIcon,
};
