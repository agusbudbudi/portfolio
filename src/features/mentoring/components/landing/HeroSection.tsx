import React from 'react';
import HeroSectionStage from './HeroSectionStage';
import HeroSectionChat from './HeroSectionChat';
import HeroSectionCentered from './HeroSectionCentered';
import HeroSectionClassic from './HeroSectionClassic';

// /mentoring hero. Layout options kept side by side for comparison:
// 'stage'    = poster split: word-by-word headline + mentor cut-out on a blue arch (HeroSectionStage)
// 'chat'     = left headline + live session thread + topic ticker (HeroSectionChat)
// 'centered' = centered headline + three-panel strip (HeroSectionCentered)
// 'classic'  = the earlier two-column layout (HeroSectionClassic)
const HERO_LAYOUT = 'stage' as 'stage' | 'chat' | 'centered' | 'classic';

const HeroSection: React.FC = () => {
  if (HERO_LAYOUT === 'centered') return <HeroSectionCentered />;
  if (HERO_LAYOUT === 'classic') return <HeroSectionClassic />;
  if (HERO_LAYOUT === 'chat') return <HeroSectionChat />;
  return <HeroSectionStage />;
};

export default HeroSection;
