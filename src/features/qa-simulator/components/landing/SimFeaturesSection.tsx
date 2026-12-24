import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import SimFeatureModal from './SimFeatureModal';
import { SIM_FEATURES, type SimFeature } from './simFeatures';
import { fetchReviewPricing } from '../../../portfolio-review/lib/portfolioReviewApi';
import { trackSimFeatureOpened } from './landingAnalytics';

// "Setelah simulasi": what a finished project unlocks (certificate, public
// portfolio, mentor review, 1-on-1). Tiles show only the icon and title, like
// SimTasksSection; clicking opens SimFeatureModal with the details. The
// Portfolio Review tile is left out while reviews aren't open (pricing endpoint
// returns nothing, or /api isn't there on plain `npm run dev`).

const HOVER_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

const FeatureTile: React.FC<{ feature: SimFeature; onOpen: (f: SimFeature) => void }> = ({ feature, onOpen }) => (
  <li className="min-w-0">
    <button
      type="button"
      onClick={() => onOpen(feature)}
      aria-haspopup="dialog"
      className={`group w-full h-full flex items-center gap-3.5 sm:gap-4 rounded-2xl border border-ld-frost bg-white p-3.5 sm:p-4 text-left cursor-pointer transition-[border-color,box-shadow,translate] ${HOVER_EASE} hover:-translate-y-0.5 hover:border-ld-lavender hover:shadow-[0_10px_24px_-14px_rgba(16,60,120,0.3)] focus-visible:outline-2 focus-visible:outline-ld-violet motion-reduce:hover:translate-y-0`}
    >
      <feature.Icon
        size={52}
        hue={feature.hue}
        className={`shrink-0 transition-[scale] ${HOVER_EASE} group-hover:scale-110 motion-reduce:transition-none`}
      />
      <span className={`flex-1 min-w-0 text-sm sm:text-[15px] font-semibold leading-snug text-ld-graphite transition-colors ${HOVER_EASE} group-hover:text-ld-violet`}>
        {feature.title}
      </span>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ld-fog transition-colors group-hover:text-ld-violet" />
    </button>
  </li>
);

const SimFeaturesSection: React.FC = () => {
  const [open, setOpen] = useState<SimFeature | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const openFeature = useCallback((f: SimFeature) => { trackSimFeatureOpened(f.id); setOpen(f); }, []);
  const [reviewPrice, setReviewPrice] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchReviewPricing().then((p) => { if (!cancelled) setReviewPrice(p); });
    return () => { cancelled = true; };
  }, []);

  const features = SIM_FEATURES.filter((f) => f.id !== 'review' || reviewPrice != null);

  return (
    <section className="py-16 md:py-24 bg-ld-canvas">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* no max width on the header: the title stays on one line from md up
            (fits at 36px / 44px), wraps balanced on phones; the intro keeps its measure */}
        <div className="mb-10 md:mb-12">
          <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Setelah simulasi</p>
          <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1] text-balance md:whitespace-nowrap">
            Yang kamu dapat setelah project selesai
          </h2>
          <p className="m-0 mt-4 max-w-2xl text-base sm:text-lg text-ld-slate leading-relaxed">
            Klik tiap item untuk lihat detailnya.
          </p>
        </div>
        <ul className={`m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 ${features.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {features.map((f) => (
            <FeatureTile key={f.id} feature={f} onOpen={openFeature} />
          ))}
        </ul>
      </div>
      <AnimatePresence>
        {open && <SimFeatureModal key={open.id} feature={open} reviewPrice={reviewPrice} onClose={close} />}
      </AnimatePresence>
    </section>
  );
};

export default SimFeaturesSection;
