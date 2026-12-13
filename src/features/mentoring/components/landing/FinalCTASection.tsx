import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import BookingCtaIllustration from './BookingCtaIllustration';
import { MENTORING_PLANS } from '../../data/pricingPlans';

// Full-width closing band, last section on the page so it sits directly on the
// site footer. No bottom padding: the booking card rises from the band's
// bottom edge (same idea as SimFinalCtaSection's laptop).
const FinalCTASection: React.FC = () => {
  return (
    <section className="relative overflow-hidden bg-ld-midnight font-ld-sans pt-16 md:pt-24">
      <PixelMosaic
        variant="white"
        className="absolute top-8 right-4 sm:right-10 opacity-30 pointer-events-none"
        style={{ width: 'min(46vw, 420px)' }}
      />
      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-14 lg:gap-16 items-end">
        <div className="lg:self-center lg:pb-24">
          <h2 className="m-0 mb-4 font-semibold text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.025em] leading-[1.05] text-balance">
            Siap tingkatkan skill QA-mu?
          </h2>
          <p className="m-0 mb-8 max-w-lg text-ld-fog text-base sm:text-lg leading-relaxed">
            Jangan tunda lagi. Booking sesi pertamamu sekarang dan mulai perjalanan menjadi QA Engineer yang lebih baik.
          </p>
          <Link
            to="/mentoring/booking"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
          >
            Booking Sekarang
            <ArrowRight size={18} />
          </Link>
          <p className="m-0 mt-6 text-ld-fog text-xs">
            60 menit per sesi · Online via video call · Mulai {MENTORING_PLANS[0].price}
          </p>
        </div>

        <BookingCtaIllustration className="max-w-[440px] mx-auto lg:mx-0" />
      </div>
    </section>
  );
};

export default FinalCTASection;
