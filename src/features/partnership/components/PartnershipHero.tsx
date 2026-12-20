import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PixelMosaic from '../../../components/illustration/PixelMosaic';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import { partnershipWhatsAppUrl, trackPartnershipContact } from './contactActions';

// /kerjasama hero, same language as the /mentoring hero (midnight gradient,
// pixel mosaic, big headline that paints at once for LCP). Right: a team photo
// (3:2, dark backdrop) flush on the hero's bottom edge, its left/top/right
// edges masked so the photo's black melts into the midnight gradient.

const HERO_PHOTO = '/kerjasama/img/hero.webp';
// Fades the left edge into the copy and a thin strip at the top; heads stay solid.
const PHOTO_MASK = 'linear-gradient(to right, transparent 0%, #000 24%), linear-gradient(to bottom, transparent 0%, #000 12%)';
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

  return (
    <section className="relative overflow-hidden bg-ld-midnight pt-28 font-ld-sans lg:flex lg:flex-col lg:justify-end lg:min-h-[min(calc(100svh-124px),780px)]">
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

      <motion.div
        className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 lg:gap-8"
        initial={reduce ? 'show' : 'hidden'}
        animate="show"
      >
        <div className="lg:col-span-6 self-center pb-10 lg:pb-20">
          <p className="m-0 mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.08em] text-white/70">
            <span className="w-1.5 h-1.5 rounded-full bg-ld-violet" aria-hidden="true" />
            Kerjasama Mentor.QA
          </p>
          <h1 className="font-semibold text-[44px] sm:text-[64px] lg:text-[60px] xl:text-[68px] leading-[1.02] tracking-[-0.045em] text-white mb-7">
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
        </div>

        {/* Team photo, flush on the bottom edge; wider than its column on
            desktop (the section clips the overflow on the right). */}
        <div aria-hidden="true" className="lg:col-span-6 self-end relative">
          <img
            src={HERO_PHOTO}
            alt=""
            width={1400}
            height={933}
            // LCP candidate: static on purpose (an entrance animation delays LCP).
            fetchPriority="high"
            decoding="async"
            className="block w-[118%] max-w-none -ml-[9%] sm:w-[108%] sm:-ml-[4%] lg:w-[146%] lg:-ml-[16%] h-auto"
            style={{ maskImage: PHOTO_MASK, WebkitMaskImage: PHOTO_MASK, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }}
          />
        </div>
      </motion.div>
    </section>
  );
};

export default PartnershipHero;
