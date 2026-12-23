import React from 'react';
import { GlassSimulatorIcon } from '../../../../components/illustration/GlassProgramIcons';
import CurvedHero, { CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';
import CtaLink from '../../../home/revamp/components/CtaLink';
import { FEATURED_PROJECT_PATH } from './content';
import { useBannerEligible } from '../../../onboarding/bannerEligibility';

// Same look as the home hero (RevampHero PhotoHero): copy on the left, the
// cut-out (learner at a laptop) standing on the curved blue band's bottom edge.
// Photo: 1536x1024 RGBA cut-out, cwebp -q 90 -alpha_q 100 -sharp_yuv.

const HERO_PHOTO = '/qa-simulator/img/hero.webp';
// Keep in line with api/_lib/pageImages.ts (bot HTML for Google Images).
const HERO_ALT = 'Peserta QA Simulator mengerjakan simulasi kerja QA Engineer di laptop';

// All-white duotone so the flask reads on the blue band.
const WHITE_HUE = { from: '#ffffff', to: '#ffffff', light: '#ffffff' };

const HeroCopy: React.FC = () => (
  <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none">
    <CurvedHeroEyebrow tone="blue" className="-mb-1" icon={<GlassSimulatorIcon size={20} hue={WHITE_HUE} />}>
      QA Simulator · Gratis untuk pemula &amp; fresh graduate
    </CurvedHeroEyebrow>
    <h1 className="m-0 font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-balance text-white">
      Simulasi Kerja QA Engineer <span className="text-ld-lavender">dengan Project Nyata</span>
    </h1>
    <p className="m-0 text-base sm:text-lg leading-relaxed max-w-[560px] text-white/85">
      Belajar software testing lewat praktik langsung: review PRD, tulis test case, cari bug di aplikasi
      staging, buat bug report, dan beri rekomendasi rilis Go / No-Go. Selesai simulasi, kamu punya
      portfolio studi kasus QA untuk melamar kerja.
    </p>
    <div className="w-full flex flex-col sm:w-auto sm:flex-row gap-3">
      <CtaLink to={FEATURED_PROJECT_PATH} tone="light" size="lg" className="!text-ld-violet">Mulai Simulasi Gratis</CtaLink>
      {/* same-page anchor: a plain <a>, styled like CtaLink outlineLight */}
      <a
        href="#project"
        className="inline-flex items-center justify-center gap-2 rounded-lg font-medium no-underline transition-colors border border-white/30 text-white hover:bg-white/10 px-6 py-3 text-base"
      >
        Lihat semua project
      </a>
    </div>
  </div>
);

// The navbar renders no onboarding spacer here (SELF_PADDED_HERO_PATHS): while
// the strip shows, the band itself gets 36px more top padding (pt-24 + 36px),
// so the gradient runs up under the transparent header and strip.
const SimHeroSection: React.FC = () => {
  const bannerShown = useBannerEligible();
  return (
    <CurvedHero
      tone="blue"
      topPadding={bannerShown ? 'pt-[132px]' : 'pt-24'}
      markOpacity="opacity-[0.09]"
      copy={<HeroCopy />}
      // the photo has a real alt (also in api/_lib/pageImages.ts), not decorative
      visualDecorative={false}
      visual={
        <>
          {/* soft white halo behind the group, lifts the dark clothes off the blue */}
          <div className="pointer-events-none absolute inset-x-[5%] top-[10%] bottom-0 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.35),transparent)] blur-2xl" />
          <img
            src={HERO_PHOTO}
            alt={HERO_ALT}
            width={1536}
            height={1024}
            fetchPriority="high"
            decoding="async"
            className="relative block h-auto w-[130%] max-w-none -ml-[15%] sm:w-[92%] sm:ml-auto sm:mx-auto lg:w-[158%] lg:ml-[-22%]"
          />
        </>
      }
    />
  );
};

export default SimHeroSection;
