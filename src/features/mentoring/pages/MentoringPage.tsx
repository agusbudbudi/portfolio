import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import HeroSection from '../components/landing/HeroSection';
import FactRail from '../components/landing/FactRail';
import ForWhomSection from '../components/landing/ForWhomSection';
import WhyDifferentSection from '../components/landing/WhyDifferentSection';
import BenefitsSection from '../components/landing/BenefitsSection';
import TopicsSection from '../components/landing/TopicsSection';
import ToolsSection from '../components/landing/ToolsSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import MentorProfileSection from '../components/landing/MentorProfileSection';
import TestimonialsSection from '../components/landing/TestimonialsSection';
import PricingSection from '../components/landing/PricingSection';
import PromotionSection from '../components/landing/PromotionSection';
import FAQSection from '../components/landing/FAQSection';
import FinalCTASection from '../components/landing/FinalCTASection';

const MentoringPage: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const element = document.getElementById(location.hash.substring(1));
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, [location]);

  // No background here on purpose: every section paints its own, and a white
  // layer whose top edge sits exactly on the dark hero's top edge bled through
  // as a thin light line on phones with fractional pixel ratios.
  return (
    <div className="w-full">
      <HeroSection />
      <FactRail />
      <ForWhomSection />
      <TopicsSection />
      <WhyDifferentSection />
      <BenefitsSection />
      <ToolsSection />
      <MentorProfileSection />
      <TestimonialsSection />
      <PricingSection />
      <PromotionSection />
      <HowItWorksSection />
      <FAQSection />
      <FinalCTASection />
    </div>
  );
};

export default MentoringPage;
