import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GLASS_SURFACE } from '../../../../components/common/glass';
import TrophyIllustration from '../../../qa-simulator/components/TrophyIllustration';

// Hero visual, flat variant: a silver MacBook Pro (14") seen straight on, drawn
// in CSS around a QA Course lesson screenshot, after Apple's front product shot:
// - lid: thin dark rim, rounded top corners and square bottom ones, black
//   bezel (thicker below the screen), camera notch
// - base: silver, ~20% wider than the lid, thin with rounded ends, a lighter
//   opening lip in the middle and two dark feet
// Very large and wider than its column, so the right side runs off the screen
// (the hero section clips it). No 3D, no floating cards, no shadows.
//
// Screenshot: scripts/home/assets/course-lesson-screen.webp exported to
// public/shared/img/home/course-lesson-screen-{1200,2400}.webp (cwebp -resize).

// "Simulasi selesai!" achievement (same as the old home hero), as a glass chip
// on the bottom-left corner of the laptop: half over the screen, half reaching
// out towards the hero's buttons. Pops in after the page settles.
const DoneChip: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.9 }}
      className={`${GLASS_SURFACE} absolute z-10 origin-bottom-left left-[4%] bottom-[10%] sm:left-[2%] lg:-left-[2%] lg:bottom-[12%] flex items-center gap-2.5 rounded-2xl pl-2.5 pr-4 py-2 select-none`}
    >
      <TrophyIllustration className="w-12 h-10 shrink-0" />
      <span>
        <span className="block text-[13px] font-semibold text-ld-onyx leading-tight">Simulasi selesai!</span>
        <span className="block text-[11px] text-ld-slate leading-tight mt-0.5">Studi kasus masuk ke portfolio-mu</span>
      </span>
    </motion.div>
  );
};

const HeroScreenMockup: React.FC = () => (
  // The base is the widest part; the lid sits inset 8% on each side.
  // lg: ~58vw + 200px wide, so the lid runs well past the right edge of the viewport.
  <div className="relative -ml-[6%] w-[150%] sm:w-[125%] lg:-ml-[10%] lg:w-[max(1000px,calc(58vw+200px))]">
    {/* lid: dark aluminium rim, then the black glass bezel */}
    <div className="relative mx-[8%] rounded-t-[clamp(10px,1.5vw,20px)] p-[0.4%] pb-0 bg-gradient-to-b from-[#4b4c50] to-[#2a2a2d]">
      <div className="relative rounded-t-[clamp(9px,1.35vw,18px)] bg-[#050506] px-[1.15%] pt-[1.15%] pb-[2.6%]">
        <div className="relative overflow-hidden rounded-[clamp(2px,0.3vw,5px)] bg-white">
          <img
            src="/shared/img/home/course-lesson-screen-2400.webp"
            srcSet="/shared/img/home/course-lesson-screen-1200.webp 1200w, /shared/img/home/course-lesson-screen-2400.webp 2400w"
            sizes="(min-width: 1024px) max(840px, calc(49vw + 170px)), 126vw"
            alt="Halaman lesson QA Course Junior QA Ready di layar MacBook Pro"
            width={2400}
            height={1500}
            fetchPriority="high"
            className="block w-full h-auto"
          />
          {/* camera notch */}
          <div aria-hidden="true" className="absolute top-0 left-1/2 -translate-x-1/2 w-[11%] aspect-[6.5/1] rounded-b-[clamp(4px,0.6vw,9px)] bg-[#050506] flex items-center justify-center">
            <span className="block w-[6%] aspect-square rounded-full bg-[#1b2030] ring-1 ring-[#2b3245]" />
          </div>
        </div>
      </div>
    </div>

    {/* base: silver slab, wider than the lid, rounded ends */}
    <div aria-hidden="true" className="relative">
      <div className="relative aspect-[100/3] rounded-t-[clamp(4px,0.55vw,8px)] rounded-b-[clamp(9px,1.25vw,18px)] bg-gradient-to-b from-[#f3f4f5] via-[#d5d7db] to-[#a3a6ac] ring-1 ring-inset ring-black/10">
        {/* hinge shadow along the top edge, under the lid */}
        <div className="absolute top-0 inset-x-[8%] h-[16%] bg-gradient-to-b from-black/35 to-transparent" />
        {/* opening lip */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[14.5%] h-[48%] rounded-b-[clamp(4px,0.7vw,10px)] bg-gradient-to-b from-[#c9cbcf] via-[#eef0f2] to-[#f8f9fa] ring-1 ring-inset ring-black/10" />
      </div>
      {/* feet */}
      <div className="absolute left-[5%] bottom-0 translate-y-full w-[7%] aspect-[14/1] rounded-b-full bg-[#2c2d30]" />
      <div className="absolute right-[5%] bottom-0 translate-y-full w-[7%] aspect-[14/1] rounded-b-full bg-[#2c2d30]" />
    </div>
    <DoneChip />
  </div>
);

export default HeroScreenMockup;
