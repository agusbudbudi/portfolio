import React from 'react';
import LandingFaqSection from '../../faq/components/LandingFaqSection';

// FAQs toggled on for the Home landing in Admin > Content > FAQ.
const HomeFaq: React.FC = () => (
  <LandingFaqSection
    landing="home"
    sectionClassName="py-16 md:py-24 bg-ld-cloud border-t border-ld-frost font-ld-sans"
    header={
      <div className="text-center mb-10 md:mb-14">
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">Pertanyaan umum</h2>
        <p className="m-0 text-ld-slate max-w-xl mx-auto leading-relaxed">Hal yang sering ditanyakan sebelum mulai belajar di Mentor.QA.</p>
      </div>
    }
  />
);

export default HomeFaq;
