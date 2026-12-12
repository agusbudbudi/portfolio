import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import HeroChatArt from './HeroChatArt';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import HeroBadge from '../../../../components/common/HeroBadge';

const DEFAULT_TOPICS_COUNT = 7;
const FALLBACK_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

// /mentoring hero, layout "chat": big left-aligned headline with a hand-drawn
// underline, CTAs and the mentor's credential; a live session thread on the
// right (HeroChatArt); a ticker of every topic from the config along the bottom.
// Background (midnight gradient, glows, pixel mosaics) same as the other layouts.

const HeroSectionChat: React.FC = () => {
  const { config } = useConfig();
  const topicsCount = config?.topics.length ?? DEFAULT_TOPICS_COUNT;
  const mentor = config?.mentors[0];
  const photo = mentor?.avatar || FALLBACK_PHOTO;
  const topics = (config?.topics ?? []).map((t) => t.label);

  return (
    <section className="relative overflow-hidden bg-ld-midnight flex flex-col justify-center pt-28 pb-10 lg:pt-36 lg:pb-12 font-ld-sans">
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
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-16 items-center">
          <div>
            <HeroBadge tone="onBlue" dot="live">Sesi Tersedia · {topicsCount} Topik QA</HeroBadge>

            <h1 className="font-semibold text-[44px] sm:text-[64px] lg:text-[80px] leading-[0.95] tracking-[-0.04em] text-white mb-6">
              Jadi QA Engineer, dibimbing{' '}
              <span className="relative inline-block text-ld-lavender">
                praktisi
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 24"
                  preserveAspectRatio="none"
                  className="absolute left-0 -bottom-[0.12em] w-full h-[0.22em] text-ld-violet"
                  fill="none"
                >
                  <path d="M3 17C60 7 150 3 297 9" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
                </svg>
              </span>{' '}
              langsung.
            </h1>

            <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-lg mb-8 tracking-[-0.01em]">
              Mentoring 1-on-1 langsung dengan QA Engineer berpengalaman 6+ tahun.
              Dari fundamental testing hingga otomatisasi Cypress, belajar dari kasus nyata industri.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mb-10">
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

            {mentor && (
              <div className="flex items-center gap-3 pt-6 border-t border-white/10 max-w-md">
                <img src={photo} alt="" className="w-11 h-11 rounded-full object-cover object-top ring-2 ring-white/20" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{mentor.name}</span>
                  <span className="block text-[13px] text-white/60 truncate">{mentor.bio}</span>
                </span>
              </div>
            )}
          </div>

          <HeroChatArt />
        </div>
      </div>

      {/* Topic ticker */}
      {topics.length > 0 && (
        <div className="relative mt-14 lg:mt-16 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max gap-3 animate-[marquee_40s_linear_infinite] motion-reduce:animate-none">
            {[...topics, ...topics].map((label, i) => (
              <span
                key={i}
                aria-hidden={i >= topics.length}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/10 text-sm text-white/80 whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-ld-violet" />
                {label}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default HeroSectionChat;
