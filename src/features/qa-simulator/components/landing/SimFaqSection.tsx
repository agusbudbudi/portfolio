import React from 'react';
import LandingFaqSection from '../../../faq/components/LandingFaqSection';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { GlassMentoringIcon } from '../../../../components/illustration/GlassProgramIcons';
import { adminWhatsAppUrl } from '../../../../lib/contact';
import { trackSimLandingCta } from './landingAnalytics';

// Same layout as the Home FAQ (RevampFaq): title, description and a "still
// have questions?" card on the left (sticky on desktop), the accordion on the
// right. Questions are the FAQs toggled on for the QA Simulator landing in
// Admin > Content > FAQ (LandingFaqSection also renders their FAQPage JSON-LD
// and the "Lihat semua FAQ" link, and hides the section when there are none).

const SimFaqSection: React.FC = () => (
  <LandingFaqSection
    landing="qa-simulator"
    // white, with a soft brand-blue glow coming down from the top edge (same as Home)
    sectionClassName="py-16 md:py-24 bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] font-ld-sans"
    containerClassName="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start"
    listClassName="max-w-none! mx-0! w-full"
    header={
      /* title + description on the left, stays in view while the answers scroll */
      <div className="lg:sticky lg:top-24">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">FAQ</p>
        <h2 className="m-0 mb-4 font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
          Pertanyaan yang <span className="text-ld-violet">sering diajukan</span>
        </h2>
        <p className="m-0 text-ld-slate max-w-md text-base sm:text-lg leading-relaxed">
          Soal biaya, login, progress, sampai portfolio dan sertifikat. Semua yang biasa ditanyakan sebelum mulai simulasi.
        </p>

        {/* still unsure: talk to the mentor */}
        <div className="mt-8 max-w-md rounded-xl bg-ld-cloud p-5 flex items-start gap-4">
          <span className="w-12 h-12 shrink-0 rounded-full bg-white flex items-center justify-center">
            <GlassMentoringIcon size={32} />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-ld-onyx">Masih ada pertanyaan?</p>
            <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">
              Tanya langsung, misalnya project mana yang cocok untuk mulai.
            </p>
            <a
              href={adminWhatsAppUrl('Halo, saya mau tanya soal QA Simulator')}
              target="_blank"
              onClick={() => trackSimLandingCta('faq', 'whatsapp')}
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-steel hover:text-ld-onyx transition-colors"
            >
              <WhatsAppIcon size={16} />
              Chat via WhatsApp
            </a>
          </div>
        </div>
      </div>
    }
  />
);

export default SimFaqSection;
