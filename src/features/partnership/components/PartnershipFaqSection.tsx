import React from 'react';
import FaqAccordion from '../../../components/common/FaqAccordion';
import { PARTNERSHIP_FAQS } from '../data/partnershipFaqs';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import { partnershipWhatsAppUrl, trackPartnershipContact } from './contactActions';

// FAQ in the /mentoring layout (sticky title + contact card left, answers
// right). Questions live in data/partnershipFaqs.ts (also the FAQPage JSON-LD
// and the bot HTML).

const PartnershipFaqSection: React.FC = () => (
  <section className="py-12 md:py-24 bg-ld-canvas font-ld-sans">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start">
      <div className="lg:sticky lg:top-24">
        <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
          Pertanyaan Seputar Kerjasama
        </h2>
        <p className="m-0 text-ld-slate max-w-md text-base leading-relaxed">
          Biaya, syarat jadi mentor, sampai cara kami merekomendasikan kandidat.
        </p>

        <div className="mt-8 max-w-md rounded-xl bg-ld-cloud p-5">
          <p className="m-0 text-sm font-semibold text-ld-onyx">Pertanyaanmu belum terjawab?</p>
          <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">
            Ceritakan rencana kerjasamamu, tim Mentor.QA akan membantu.
          </p>
          <a
            href={partnershipWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackPartnershipContact('whatsapp', 'faq')}
            className="mt-4 inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-steel hover:text-ld-onyx transition-colors"
          >
            <WhatsAppIcon size={16} />
            Chat via WhatsApp
          </a>
        </div>
      </div>

      <FaqAccordion items={PARTNERSHIP_FAQS} className="max-w-none! mx-0! w-full" />
    </div>
  </section>
);

export default PartnershipFaqSection;
