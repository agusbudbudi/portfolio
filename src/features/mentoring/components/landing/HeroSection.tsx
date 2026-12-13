import React from 'react';
import HeroSectionStage from './HeroSectionStage';

// /mentoring hero. Only the "stage" layout is imported so the others stay out
// of the page bundle. Earlier layouts kept in the repo for reference:
// HeroSectionChat, HeroSectionCentered, HeroSectionClassic (swap the import
// here to try one).
const HeroSection: React.FC = () => <HeroSectionStage />;

export default HeroSection;
