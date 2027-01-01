import React from 'react';
import {
  GlassApiIcon, GlassBookIcon, GlassBugIcon, GlassChatIcon, GlassChecklistIcon, GlassLayersIcon, GlassLoopIcon,
  GlassReleaseIcon, type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
import type { GlossaryCategory } from '../data/glossary';
import type { InterviewCategory } from '../data/interviewQuestions';

// One glass illustration per category, shared by the glossary and interview
// pages (index cards, group headings, detail hero).

type Icon = React.FC<GlassIconProps>;

const GLOSSARY_ICONS: Record<GlossaryCategory, Icon> = {
  dasar: GlassBookIcon,
  teknik: GlassChecklistIcon,
  jenis: GlassLayersIcon,
  bug: GlassBugIcon,
  api: GlassApiIcon,
  proses: GlassReleaseIcon,
  automation: GlassLoopIcon,
};

const INTERVIEW_ICONS: Record<InterviewCategory, Icon> = {
  dasar: GlassBookIcon,
  'test-design': GlassChecklistIcon,
  bug: GlassBugIcon,
  api: GlassApiIcon,
  proses: GlassReleaseIcon,
  automation: GlassLoopIcon,
  situasional: GlassChatIcon,
};

export const GlossaryCategoryIcon: React.FC<GlassIconProps & { category: GlossaryCategory }> = ({ category, ...p }) => {
  const C = GLOSSARY_ICONS[category];
  return <C {...p} />;
};

export const InterviewCategoryIcon: React.FC<GlassIconProps & { category: InterviewCategory }> = ({ category, ...p }) => {
  const C = INTERVIEW_ICONS[category];
  return <C {...p} />;
};
