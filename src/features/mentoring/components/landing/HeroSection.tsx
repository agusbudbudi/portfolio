import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import MentoringShowcase from '../../../home/components/MentoringShowcase';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import HeroBadge from '../../../../components/common/HeroBadge';

const DEFAULT_TOPICS_COUNT = 7;

const HeroSection: React.FC = () => {
  const { config } = useConfig();
  const topicsCount = config?.topics.length ?? DEFAULT_TOPICS_COUNT;


  return (
    <section className="relative overflow-hidden bg-ld-violet min-h-svh flex flex-col justify-center pt-24 pb-16 lg:pt-28 lg:pb-16 font-ld-sans">
      {/* Full brand-blue hero (the header turns transparent over it). Two white
          pixel mosaics scatter from the top-left and bottom-right corners; the base
          pattern is dense toward top-right, so each one is mirrored to point into
          its corner. Inset from the edges so no tile is clipped (DESIGN.md "Pixel mosaic"). */}
      <PixelMosaic
        variant="white"
        className="absolute top-20 left-4 sm:left-8 lg:top-24 lg:left-10"
        style={{ width: 'min(62vw, 640px)', transform: 'scaleX(-1)' }}
      />
      <PixelMosaic
        variant="white"
        className="absolute bottom-6 right-4 sm:right-8 lg:right-10 hidden sm:grid opacity-30"
        style={{ width: 'min(48vw, 520px)', transform: 'scaleY(-1)' }}
      />
      <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-14 lg:gap-8 items-center">
          {/* Left two-thirds: headline + sub + CTAs */}
          <div className="lg:col-span-3">
            <HeroBadge tone="onBlue" dot="live">Sesi Tersedia · {topicsCount} Topik QA</HeroBadge>

            <h1 className="font-semibold text-[42px] sm:text-[56px] lg:text-[64px] leading-[0.98] tracking-[-0.025em] text-white mb-5">
              Jadi QA Engineer, Dibimbing Praktisi Langsung
            </h1>

            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-lg mb-8 tracking-[-0.01em]">
              Mentoring 1-on-1 langsung dengan QA Engineer berpengalaman 6+ tahun.
              Dari fundamental testing hingga otomatisasi Cypress, belajar dari kasus nyata industri.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/mentoring/booking"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-ld-violet text-sm font-semibold rounded-lg no-underline shadow-[0_10px_24px_-10px_rgba(16,60,120,0.45)] hover:bg-ld-lilac transition-colors"
              >
                Booking Sekarang
                <ArrowRight size={16} />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-white/50 bg-white/10 text-white text-sm font-medium rounded-lg no-underline hover:bg-white/20 hover:border-white transition-colors"
              >
                Cara Kerja
              </a>
            </div>

          </div>

          {/* Right: same 1-on-1 session art as the home page Mentoring row */}
          <div className="lg:col-span-2 relative pt-4 pb-8 lg:py-0">
            <MentoringShowcase mosaic="none" onBlue />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
