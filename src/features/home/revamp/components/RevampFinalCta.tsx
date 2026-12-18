import React from 'react';
import { Link } from 'react-router-dom';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import BugHuntCtaIllustration from './BugHuntCtaIllustration';
import CtaLink, { PRIMARY_CTA } from './CtaLink';

// Closing band above the site footer, same layout as the /mentoring
// FinalCTASection: full-width dark band, copy on the left, an animated card
// rising from the band's bottom edge on the right (no bottom padding, so it
// sits on the footer). Straight into Phase 1 of SplitBill.

const RevampFinalCta: React.FC = () => (
  <section id="mulai" className="relative overflow-hidden bg-ld-midnight font-ld-sans pt-16 md:pt-24">
    <PixelMosaic
      variant="white"
      className="absolute top-8 right-4 sm:right-10 opacity-30 pointer-events-none"
      style={{ width: 'min(46vw, 420px)' }}
    />
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] gap-14 lg:gap-16 items-end">
      <div className="lg:self-center lg:pb-24">
        <h2 className="m-0 mb-4 font-semibold text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.025em] leading-[1.05] text-balance">
          Bug pertamamu sudah menunggu di staging.
        </h2>
        <p className="m-0 mb-8 max-w-[620px] text-ld-fog text-base sm:text-lg leading-relaxed">
          Mulai belajar software testing gratis di QA Course Junior QA Ready: materi singkat, lalu langsung praktik di SplitBill sampai menemukan bug pertamamu. Hasilnya masuk portfolio.
        </p>
        <CtaLink to={PRIMARY_CTA.to} size="lg">{PRIMARY_CTA.label}</CtaLink>
        <p className="m-0 mt-6 text-ld-fog text-xs">
          Gratis · Lesson pertama tanpa login · ±5 jam ·{' '}
          <Link to="/qa-simulator/splitbill" className="text-white underline underline-offset-2 hover:text-ld-lavender">
            sudah paham dasar? Langsung ke Simulator
          </Link>
        </p>
      </div>

      <BugHuntCtaIllustration className="max-w-[460px] mx-auto lg:mx-0" />
    </div>
  </section>
);

export default RevampFinalCta;
