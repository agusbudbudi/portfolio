import React, { useRef } from 'react';
import { useHashAlign } from '../useHashAlign';
import RevampHero from './components/RevampHero';
import SkillTiles from './components/SkillTiles';
import HomeVideoSection from './components/HomeVideoSection';
import ProductSlider from './components/ProductSlider';
import StepSlideshow from './components/StepSlideshow';
import ProjectSlider from './components/ProjectSlider';
import PortfolioBand from './components/PortfolioBand';
import RevampPricing from './components/RevampPricing';
import RevampLibrary from './components/RevampLibrary';
import RevampFaq from './components/RevampFaq';
import RevampFinalCta from './components/RevampFinalCta';

// Mentor.QA landing ("/"): introduces every program (QA Course, QA Simulator,
// QA Library, Portfolio QA, Mentoring) and routes visitors into each one.
// Layout follows the Design canvas "Landing Page" V5 (LP5-Landing / LP5-Mobile);
// colours, type and radii follow docs/DESIGN.md (ld-* tokens, Inter, 8px buttons).
const HomeRevampPage: React.FC = () => {
  const pageRef = useRef<HTMLDivElement>(null);
  useHashAlign(pageRef);
  return (
  <div ref={pageRef} className="w-full bg-ld-canvas">
    <RevampHero />
    <SkillTiles />
    <HomeVideoSection />
    <ProductSlider />
    <StepSlideshow />
    <ProjectSlider />
    <PortfolioBand />
    <RevampPricing />
    <RevampLibrary />
    <RevampFaq />
    <RevampFinalCta />
  </div>
  );
};

export default HomeRevampPage;
