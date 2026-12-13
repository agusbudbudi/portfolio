import React, { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import FaqAccordion, { type FaqItem } from '../../../components/common/FaqAccordion';
import { faqPageJsonLd } from '../../../lib/faqValidation';
import { track } from '../../../lib/analytics';
import { FAQ_LANDING_META, type FaqLanding } from '../../../types/faq';
import { useLandingFaqs } from '../hooks/useFaqs';

interface LandingFaqSectionProps {
  landing: FaqLanding;
  /** Classes of the outer <section> (background, padding). */
  sectionClassName: string;
  /** Classes of the inner width container. */
  containerClassName?: string;
  /** Heading block above the accordion. */
  header: React.ReactNode;
  defaultOpen?: number | null;
  /** "Lihat semua FAQ" link under the list (off on ad landings). */
  showViewAll?: boolean;
  /** Classes of the accordion (default: centred, max-w-3xl). */
  listClassName?: string;
}

/**
 * A landing's FAQ section, fed by Admin > Content > FAQ: the published FAQs
 * toggled on for this landing, in admin order. Renders its own FAQPage
 * JSON-LD from the same items, and hides itself when the landing has none.
 */
const LandingFaqSection: React.FC<LandingFaqSectionProps> = ({
  landing, sectionClassName, containerClassName = 'max-w-[1200px] mx-auto px-4 sm:px-6', header, defaultOpen = 0, showViewAll = true, listClassName = '',
}) => {
  const { faqs, state } = useLandingFaqs(landing);
  const items: FaqItem[] = useMemo(() => faqs.map((f) => ({ id: f.slug, q: f.question, a: f.answer })), [faqs]);
  const anchor = FAQ_LANDING_META[landing].faqAnchor;

  if (state !== 'loading' && faqs.length === 0) return null;

  return (
    <section id="faq" className={`${sectionClassName} scroll-mt-16`}>
      {faqs.length > 0 && (
        <Helmet>
          <script type="application/ld+json">{JSON.stringify(faqPageJsonLd(faqs))}</script>
        </Helmet>
      )}
      <div className={containerClassName}>
        {header}
        {/* One wrapper, so a two-column container keeps list + link together. */}
        <div className="min-w-0">
        {state === 'loading' ? (
          <div className="max-w-3xl mx-auto space-y-3" aria-busy="true" aria-label="Memuat pertanyaan">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[54px] rounded-xl border border-ld-ash bg-ld-canvas animate-pulse motion-reduce:animate-none" />
            ))}
          </div>
        ) : (
          <FaqAccordion
            items={items}
            className={listClassName}
            defaultOpen={defaultOpen}
            onOpen={(item) => {
              const faq = faqs.find((f) => f.slug === item.id);
              track('faq_opened', { slug: item.id, category: faq?.category, source: `landing_${landing}` });
            }}
          />
        )}
        {showViewAll && (
        <div className="max-w-3xl mx-auto mt-6 text-center">
          <Link
            to={anchor ? `/faq#${anchor}` : '/faq'}
            onClick={() => track('faq_view_all_clicked', { source: `landing_${landing}` })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ld-violet hover:text-[#1f87e6] no-underline"
          >
            Lihat semua FAQ <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        )}
        </div>
      </div>
    </section>
  );
};

export default LandingFaqSection;
