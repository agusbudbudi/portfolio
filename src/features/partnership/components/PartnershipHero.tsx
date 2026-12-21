import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import CurvedHero, { CurvedHeroEyebrow } from '../../../components/common/CurvedHero';
import { GlassPartnershipIcon } from '../../../components/illustration/GlassProgramIcons';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import { partnershipWhatsAppUrl, trackPartnershipContact } from './contactActions';

// /kerjasama hero: same CurvedHero as home and /mentoring (curved band, copy
// centred on the left, the team cut-out standing on the band's bottom edge,
// faint Mentor.QA mark behind it), midnight tone like /mentoring.

const HERO_PHOTO = '/kerjasama/img/hero.webp';
const EASE = [0.16, 1, 0.3, 1] as const;

const HEADLINE: { text: string; accent?: boolean }[][] = [
  [{ text: 'Kolaborasi' }, { text: 'untuk' }],
  [{ text: 'talenta' }, { text: 'QA' }],
  [{ text: 'yang', accent: true }, { text: 'siap', accent: true }, { text: 'kerja.', accent: true }],
];

const fade = (delay: number, y = 16): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay } },
});

const PartnershipHero: React.FC = () => {
  const reduce = !!useReducedMotion();

  const motionProps = { initial: reduce ? 'show' : 'hidden', animate: 'show' } as const;
  return (
    <CurvedHero
      tone="midnight"
      topPadding="pt-28"
      markOpacity="opacity-[0.04]"
      visualDecorative={false}
      copy={<motion.div {...motionProps}>
          <CurvedHeroEyebrow tone="midnight" className="mb-5" icon={<GlassPartnershipIcon size={20} />}>
            Kerjasama Mentor.QA
          </CurvedHeroEyebrow>
          <h1 className="font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-white mb-7">
            {HEADLINE.map((row, r) => (
              <span key={r} className="block">
                {row.map((w) => (
                  <span key={w.text} className={`inline-block mr-[0.22em] last:mr-0 ${w.accent ? 'text-ld-violet' : ''}`}>
                    {w.text}
                  </span>
                ))}
              </span>
            ))}
          </h1>

          <motion.p
            variants={fade(0.1)}
            className="text-base sm:text-lg text-white/70 leading-relaxed max-w-[34rem] mb-9 tracking-[-0.01em]"
          >
            Jadi mentor, training tim QA, cari kandidat, atau bawa praktik QA ke kampus dan komunitas.
            Pilih bentuk kerjasamanya, kami siapkan sisanya bareng kamu.
          </motion.p>

          <motion.div variants={fade(0.2)} className="flex flex-col sm:flex-row gap-3">
            <a
              href="#jalur"
              className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-ld-violet text-white text-[15px] font-semibold rounded-lg no-underline hover:bg-[#1f87e6] active:scale-[0.98] transition"
            >
              Lihat bentuk kerjasama
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href={partnershipWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackPartnershipContact('whatsapp', 'hero')}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-white/40 text-white text-[15px] font-medium rounded-lg no-underline hover:bg-white/10 hover:border-white active:scale-[0.98] transition"
            >
              <WhatsAppIcon size={16} />
              Diskusi via WhatsApp
            </a>
          </motion.div>
        </motion.div>}
      visual={
        <img
          src={HERO_PHOTO}
          alt="Tim Mentor.QA berdiskusi sambil melihat laptop bersama"
          width={1400}
          height={933}
          // LCP candidate: static on purpose (an entrance animation delays LCP).
          fetchPriority="high"
          decoding="async"
          className="relative block h-auto w-[130%] max-w-none -ml-[15%] sm:w-[92%] sm:ml-auto sm:mx-auto lg:w-[158%] lg:ml-[-22%]"
        />
      }
    />
  );
};

export default PartnershipHero;
