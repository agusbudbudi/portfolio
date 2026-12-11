import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import HeroBento from './HeroBento';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import HeroBadge from '../../../../components/common/HeroBadge';

const DEFAULT_TOPICS_COUNT = 7;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

// Centered hero: badge, big headline with the mentor's face inline (online dot),
// sub, CTAs, then a wide three-panel strip (HeroBento).
// Background (midnight gradient, glows, pixel mosaics) unchanged.
// The earlier two-column layout lives on in HeroSectionClassic.tsx.

const HeroSectionCentered: React.FC = () => {
  const { config } = useConfig();
  const topicsCount = config?.topics.length ?? DEFAULT_TOPICS_COUNT;
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;


  return (
    <section className="relative overflow-hidden bg-ld-midnight flex flex-col justify-center pt-28 pb-16 lg:pt-36 lg:pb-20 font-ld-sans">
      {/* Full midnight hero, same dark as the closing CTA (the header turns transparent over it). Two white
          pixel mosaics scatter from the top-left and bottom-right corners; the base
          pattern is dense toward top-right, so each one is mirrored to point into
          its corner. Inset from the edges so no tile is clipped (DESIGN.md "Pixel mosaic"). */}
      {/* Depth: midnight fading to onyx, a soft brand-blue glow behind the
          session art (top-right) and a fainter one bottom-left. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: [
            'radial-gradient(55% 60% at 86% 55%, rgba(59,158,255,0.24), rgba(59,158,255,0) 70%)',
            'radial-gradient(45% 45% at 8% 100%, rgba(59,158,255,0.12), rgba(59,158,255,0) 70%)',
            'linear-gradient(180deg, #272835 0%, #1f2030 60%, #1a1b25 100%)',
          ].join(', '),
        }}
      />
      <PixelMosaic
        variant="white"
        className="absolute top-20 left-4 sm:left-8 lg:top-24 lg:left-10 opacity-30"
        style={{ width: 'min(62vw, 640px)', transform: 'scaleX(-1)' }}
      />
      <PixelMosaic
        variant="white"
        className="absolute bottom-6 right-4 sm:right-8 lg:right-10 hidden sm:grid opacity-30"
        style={{ width: 'min(48vw, 520px)', transform: 'scaleY(-1)' }}
      />
      <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <HeroBadge tone="onBlue" dot="live">Sesi Tersedia · {topicsCount} Topik QA</HeroBadge>

          <h1 className="max-w-[940px] font-semibold text-[40px] sm:text-[60px] lg:text-[76px] leading-[1] tracking-[-0.035em] text-white mb-6">
            Jadi QA Engineer,{' '}
            <span className="inline-flex align-middle items-center -mt-2 mx-1 sm:mx-2 h-[0.9em] pl-[0.08em] pr-[0.3em] gap-[0.12em] rounded-full bg-white/10 ring-1 ring-inset ring-white/20">
              <img
                src={photo}
                alt=""
                className="h-[0.74em] w-[0.74em] rounded-full object-cover object-top"
              />
              <span className="h-[0.22em] w-[0.22em] rounded-full bg-emerald-400" />
            </span>{' '}
            dibimbing <span className="text-ld-violet">praktisi langsung</span>
          </h1>

          <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-xl mb-8 tracking-[-0.01em]">
            Mentoring 1-on-1 langsung dengan QA Engineer berpengalaman 6+ tahun.
            Dari fundamental testing hingga otomatisasi Cypress, belajar dari kasus nyata industri.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <Link
              to="/mentoring/booking"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-ld-violet text-white text-[15px] font-semibold rounded-lg no-underline shadow-[0_10px_24px_-10px_rgba(59,158,255,0.55)] hover:bg-[#1f87e6] transition-colors"
            >
              Booking Sekarang
              <ArrowRight size={16} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-white/40 bg-white/5 text-white text-[15px] font-medium rounded-lg no-underline hover:bg-white/15 hover:border-white transition-colors"
            >
              Cara Kerja
            </a>
          </div>
        </div>

        <div className="mt-14 lg:mt-16 max-w-[1100px] mx-auto">
          <HeroBento />
        </div>
      </div>
    </section>
  );
};

export default HeroSectionCentered;
