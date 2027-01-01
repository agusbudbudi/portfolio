import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import CurvedHero, { CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';
import { GlassBagIcon } from '../../../../components/illustration/GlassProgramIcons';
import type { CatalogGroup } from '../../../../lib/productCatalog';
import { CATALOG_GROUP_COPY, CATALOG_HERO } from '../../data/catalogContent';
import { trackCatalogCta } from './catalogAnalytics';

// /produk hero: same midnight CurvedHero as /mentoring and /kerjasama. Chips
// jump to a group ("Aku sedang: mau interview ..."), one per group on the page.
// Visual = the two-person cut-out standing on the band's bottom edge, same
// size and place as the /kerjasama photo (edges already faded into the band).

const HERO_PHOTO = '/produk/img/hero.webp';
export const CATALOG_HERO_ALT = 'Dua peserta Mentor.QA belajar QA bersama di depan laptop, dengan buku Software Testing dan QA Best Practices';

const EASE = [0.16, 1, 0.3, 1] as const;
const fade = (delay: number, y = 16): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay } },
});

const CatalogHero: React.FC<{ groups: CatalogGroup[] | null }> = ({ groups }) => {
  const reduce = !!useReducedMotion();
  const motionProps = { initial: reduce ? 'show' : 'hidden', animate: 'show' } as const;

  return (
    <CurvedHero
      tone="midnight"
      topPadding="pt-28"
      markOpacity="opacity-[0.04]"
      visualDecorative={false}
      copy={(
        <motion.div {...motionProps}>
          <CurvedHeroEyebrow tone="midnight" className="mb-5" icon={<GlassBagIcon size={20} />}>
            {CATALOG_HERO.eyebrow}
          </CurvedHeroEyebrow>
          <h1 className="mb-7 text-[36px] font-semibold leading-[1.06] tracking-[-0.025em] text-white sm:text-[52px] lg:text-[clamp(44px,4vw,58px)]">
            {CATALOG_HERO.headline.map((row, r) => (
              <span key={r} className="block">
                {row.map((w) => (
                  <span key={w.text} className={`mr-[0.22em] inline-block last:mr-0 ${'accent' in w && w.accent ? 'text-ld-violet' : ''}`}>{w.text}</span>
                ))}
              </span>
            ))}
          </h1>
          <motion.p variants={fade(0.1)} className="mb-8 max-w-[34rem] text-base leading-relaxed tracking-[-0.01em] text-white/70 sm:text-lg">
            {CATALOG_HERO.sub}
          </motion.p>

          {groups && groups.length > 0 && (
            // Mounts after the catalog loads (the parent already ran its entrance), so it animates on its own.
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              <p className="m-0 mb-3 text-sm text-white/60">{CATALOG_HERO.chipsLabel}</p>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {groups.map((g) => {
                  const copy = CATALOG_GROUP_COPY[g.offer];
                  return (
                    <li key={g.offer}>
                      <a
                        href={`#${copy.anchor}`}
                        onClick={() => trackCatalogCta('hero', 'group', { offer: g.offer })}
                        className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-white no-underline transition hover:border-white/60 hover:bg-white/15 active:scale-[0.98]"
                      >
                        {copy.chip}
                        <ArrowDown size={14} aria-hidden="true" className="text-white/60 transition-transform group-hover:translate-y-0.5" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </motion.div>
      )}
      visual={(
        <img
          src={HERO_PHOTO}
          alt={CATALOG_HERO_ALT}
          width={1400}
          height={893}
          // LCP candidate: static on purpose (an entrance animation delays LCP).
          fetchPriority="high"
          decoding="async"
          className="relative block h-auto w-[130%] max-w-none -ml-[15%] sm:w-[92%] sm:ml-auto sm:mx-auto lg:w-[158%] lg:ml-[-22%]"
        />
      )}
    />
  );
};

export default CatalogHero;
