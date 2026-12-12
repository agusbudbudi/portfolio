import React from 'react';
// Previous /mentoring hero layout (two columns: copy left, art right), kept for
// comparison. MentoringPage renders HeroSection; swap the import to use this one.
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import MentoringShowcase from '../../../home/components/MentoringShowcase';
import HeroMentorArt from './HeroMentorArt';
import HeroReviewArt from './HeroReviewArt';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import HeroBadge from '../../../../components/common/HeroBadge';

const DEFAULT_TOPICS_COUNT = 7;

// Hero art on the right, options kept side by side for comparison:
// 'review'   = HeroReviewArt (test case sheet + mentor comment, slot booked, live call)
// 'mentor'   = HeroMentorArt (portrait + floating glass chips)
// 'showcase' = the earlier session art shared with the home page
const HERO_ART = 'review' as 'review' | 'mentor' | 'showcase';
const HERO_ARTS = {
  review: () => <HeroReviewArt />,
  mentor: () => <HeroMentorArt />,
  showcase: () => <MentoringShowcase mosaic="none" onBlue />,
};

const HeroSectionClassic: React.FC = () => {
  const { config } = useConfig();
  const topicsCount = config?.topics.length ?? DEFAULT_TOPICS_COUNT;


  return (
    <section className="relative overflow-hidden bg-ld-midnight min-h-svh flex flex-col justify-center pt-24 pb-16 lg:pt-28 lg:pb-16 font-ld-sans">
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
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline shadow-[0_10px_24px_-10px_rgba(59,158,255,0.55)] hover:bg-[#1f87e6] transition-colors"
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

          {/* Right: hero art (see HERO_ART) */}
          <div className="lg:col-span-2 relative pt-4 pb-8 lg:py-0">
            {HERO_ARTS[HERO_ART]()}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSectionClassic;
