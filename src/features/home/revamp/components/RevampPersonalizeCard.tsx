import React from 'react';
import { useLocation } from 'react-router-dom';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { PIXEL_PATTERN_SMALL } from '../../../../components/illustration/pixelPattern';
import { track } from '../../../../lib/analytics';
import { usePersonalizeInvite } from '../../components/HomePersonalizeCard';
import CtaLink from './CtaLink';

// The onboarding invite (4 questions → recommended program) in the /
// revamp look: white 3xl card like the program slides, soft brand-blue glow,
// the revamp CTA button. Kept to one short
// row on desktop (copy, button, photo); the cut-out photo stands on the
// card's bottom edge and pops out above its top, so the card stays low.
// Same visibility rule as the old home card (usePersonalizeInvite).

const RevampPersonalizeCard: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { pathname } = useLocation();
  const show = usePersonalizeInvite();
  if (!show) return null;

  return (
    <div
      className={`relative rounded-3xl border border-ld-frost bg-white bg-[radial-gradient(ellipse_60%_120%_at_100%_100%,rgba(59,158,255,0.16),rgba(201,228,255,0.28)_45%,transparent_80%)] font-ld-sans ${className}`}
    >
      {/* decoration clipped to the card; the photo is not */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <PixelMosaic variant="blue" pattern={PIXEL_PATTERN_SMALL} className="absolute bottom-0 right-0 hidden sm:grid opacity-60" style={{ width: 84, transform: 'scaleY(-1)' }} />
      </div>

      <div className="relative z-[1] flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6 py-5 sm:py-6 pl-5 sm:pl-8 pr-[128px] sm:pr-[260px] md:pr-[290px]">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-base sm:text-xl lg:text-2xl font-semibold leading-tight tracking-[-0.02em] text-ld-graphite">
            Bingung <span className="text-ld-violet">mulai dari mana?</span>
          </h3>
          <p className="m-0 mt-1 text-[13px] sm:text-sm text-ld-slate leading-snug">
            Jawab 4 pertanyaan, dapatkan rekomendasi program QA yang pas buatmu. Cuma 1 menit.
          </p>
        </div>
        <CtaLink
          to={`/onboarding?next=${encodeURIComponent(pathname)}`}
          onClick={() => track('onboarding_banner_clicked', { path: pathname, placement: 'home_card' })}
          className="w-fit shrink-0 max-sm:px-3.5! max-sm:py-2! max-sm:text-[13px]!"
        >
          Temukan programku
        </CtaLink>
      </div>

      <img
        src="/shared/img/journey/cta.webp"
        alt=""
        aria-hidden="true"
        width={1100}
        height={843}
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute bottom-0 right-0 sm:right-6 md:right-8 w-[132px] sm:w-[220px] md:w-[240px] h-auto rounded-br-3xl"
      />
    </div>
  );
};

export default RevampPersonalizeCard;
