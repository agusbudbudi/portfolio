import React from 'react';
import Seo from '../../../components/common/Seo';
import { pageSeo } from '../../../lib/pageSeo';
import { partnershipJsonLd } from '../data/partnershipSeo';
import PartnershipHero from '../components/PartnershipHero';
import PartnershipFactRail from '../components/PartnershipFactRail';
import PartnershipPathsSection from '../components/PartnershipPathsSection';
import PartnershipEcosystemSection from '../components/PartnershipEcosystemSection';
import PartnershipStepsSection from '../components/PartnershipStepsSection';
import PartnershipFaqSection from '../components/PartnershipFaqSection';
import PartnershipFinalCta from '../components/PartnershipFinalCta';

// /kerjasama: partnership landing (entry point: footer), built in the same
// section rhythm as /mentoring: dark hero, fact rail, audience tabs, dark
// band, steps, FAQ, dark closing band. Contact is WhatsApp or email with a
// prefilled message per offer; the mentor offer goes to the existing
// "Ajukan Jadi Mentor" flow in the dashboard (guests log in first).
// Deep links (#<group id>, #<offer id>) are handled by PartnershipPathsSection.
//
// No background here on purpose: every section paints its own (see MentoringPage).
const SEO = pageSeo('/kerjasama');
const JSON_LD = partnershipJsonLd(SEO.title, SEO.description);

const PartnershipPage: React.FC = () => (
  <div className="w-full">
    <Seo {...SEO} jsonLd={JSON_LD} />
    <PartnershipHero />
    <PartnershipFactRail />
    <PartnershipPathsSection />
    <PartnershipEcosystemSection />
    <PartnershipStepsSection />
    <PartnershipFaqSection />
    <PartnershipFinalCta />
  </div>
);

export default PartnershipPage;
