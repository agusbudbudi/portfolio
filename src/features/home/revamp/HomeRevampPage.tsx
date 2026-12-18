import React, { useRef } from 'react';
import { useHashAlign } from '../useHashAlign';
import { useSearchParams } from 'react-router-dom';
import RevampHero from './components/RevampHero';
import SkillTiles from './components/SkillTiles';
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
// /?hero=laptop shows the saved angled-laptop hero; default is the flat screen.
const HomeRevampPage: React.FC = () => {
  const [params] = useSearchParams();
  const pageRef = useRef<HTMLDivElement>(null);
  useHashAlign(pageRef);
  const visual = params.get('hero') === 'laptop' ? 'laptop' : 'screen';
  // /?bg=light shows the saved white hero; default is the blue curved band
  // (LightdashNavbar reads the same param for its white-on-blue header).
  const tone = params.get('bg') === 'light' ? 'light' : 'blue';
  // /?tiles=glass shows glass program tiles; default is soft solid tiles.
  const tileStyle = params.get('tiles') === 'glass' ? 'glass' : 'flat';
  return (
  <div ref={pageRef} className="w-full bg-ld-canvas">
    <RevampHero visual={visual} tone={tone} />
    <SkillTiles tileStyle={tileStyle} />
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
