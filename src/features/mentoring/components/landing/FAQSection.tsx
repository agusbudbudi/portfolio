import React from 'react';
import LandingFaqSection from '../../../faq/components/LandingFaqSection';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { WHATSAPP_NUMBER } from '../../../home/career-path/lib/contact';

const MENTOR_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

// FAQs toggled on for the Mentoring landing in Admin > Content > FAQ.
const FAQSection: React.FC = () => (
  <LandingFaqSection
    landing="mentoring"
    sectionClassName="py-12 md:py-24 bg-ld-canvas font-ld-sans"
    containerClassName="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start"
    listClassName="max-w-none! mx-0! w-full"
    header={
      // title + description on the left, stays in view while the answers scroll
      <div className="lg:sticky lg:top-24">
        <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
          Pertanyaan Seputar Mentoring
        </h2>
        <p className="text-ld-slate max-w-md text-base leading-relaxed">
          Durasi, harga, cara bayar, sampai reschedule. Semua yang biasa ditanyakan sebelum booking sesi pertama.
        </p>

        {/* still unsure: talk to the mentor */}
        <div className="mt-8 max-w-md rounded-xl bg-ld-cloud p-5 flex items-start gap-4">
          <img
            src={MENTOR_PHOTO}
            alt=""
            className="w-12 h-12 rounded-full object-cover object-top shrink-0 ring-2 ring-white"
          />
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-ld-onyx">Masih ada pertanyaan?</p>
            <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">
              Tanya langsung ke mentor sebelum booking, misalnya soal topik yang cocok untukmu.
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Halo, saya mau tanya soal mentoring QA di Mentor.QA')}`}
              target="_blank"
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

export default FAQSection;
