import React from 'react';
import LandingFaqSection from '../../../faq/components/LandingFaqSection';

// FAQs toggled on for the Portfolio landing in Admin > Content > FAQ.
const FAQSection: React.FC = () => (
  <LandingFaqSection
    landing="portfolio"
    sectionClassName="py-8 md:py-20 bg-ld-canvas font-ld-sans"
    header={
      <div className="text-center mb-8 sm:mb-14">
        <h2 className="font-ld-display font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
          Pertanyaan Umum
        </h2>
        <p className="text-ld-slate max-w-xl mx-auto text-base leading-relaxed">
          Masih ada yang mengganjal? Berikut jawaban seputar Portfolio QA di Mentor.QA.
        </p>
      </div>
    }
  />
);

export default FAQSection;
