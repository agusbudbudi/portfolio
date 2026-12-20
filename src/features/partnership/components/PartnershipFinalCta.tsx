import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PixelMosaic from '../../../components/illustration/PixelMosaic';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import { GlassMailIcon, GlassMentorApplyIcon } from '../../../components/illustration/GlassProgramIcons';
import { PARTNERSHIP_OFFERS } from '../data/partnerships';
import { partnershipEmailUrl, partnershipWhatsAppUrl, trackPartnershipContact } from './contactActions';

// Closing band (same as /mentoring's FinalCTASection): copy on the left, a
// contact card rising from the band's bottom edge on the right. Last section,
// so it sits directly on the site footer.

const mentorOffer = PARTNERSHIP_OFFERS.find((o) => o.id === 'mentor');

const PartnershipFinalCta: React.FC = () => (
  <section className="relative overflow-hidden bg-ld-midnight font-ld-sans pt-16 md:pt-24">
    <PixelMosaic
      variant="white"
      className="absolute top-8 right-4 sm:right-10 opacity-30 pointer-events-none"
      style={{ width: 'min(46vw, 420px)' }}
    />
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-12 lg:gap-16 items-end">
      <div className="lg:self-center lg:pb-24">
        <h2 className="m-0 mb-4 font-semibold text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.025em] leading-[1.05] text-balance">
          Punya ide kerjasama?
        </h2>
        <p className="m-0 mb-8 max-w-lg text-ld-fog text-base sm:text-lg leading-relaxed">
          Belum masuk daftar di atas juga tidak apa-apa. Ceritakan idemu, kita cari bentuk kerjasama yang paling masuk akal.
        </p>
        <a
          href={partnershipWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackPartnershipContact('whatsapp', 'final')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
        >
          <WhatsAppIcon size={18} />
          Diskusi via WhatsApp
        </a>
      </div>

      {/* Contact card, flush on the band's bottom edge. */}
      <div className="w-full max-w-[440px] mx-auto lg:mx-0 rounded-t-3xl bg-white p-6 sm:p-7 pb-8 shadow-[0_-20px_60px_-30px_rgba(59,158,255,0.6)]">
        <p className="m-0 text-xs font-medium uppercase tracking-[0.06em] text-ld-steel">Hubungi tim Mentor.QA</p>
        <ul className="m-0 mt-4 p-0 list-none divide-y divide-ld-frost">
          <li>
            <a
              href={partnershipWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackPartnershipContact('whatsapp', 'final')}
              className="group flex items-center gap-4 py-4 no-underline"
            >
              <span className="w-11 h-11 grid place-items-center rounded-xl bg-[#25D366] text-white shrink-0">
                <WhatsAppIcon size={22} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-ld-onyx">WhatsApp</span>
                <span className="block text-[13px] text-ld-slate">Cara tercepat untuk mulai diskusi</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="text-ld-fog group-hover:text-ld-violet transition-colors" />
            </a>
          </li>
          <li>
            <a
              href={partnershipEmailUrl()}
              onClick={() => trackPartnershipContact('email', 'final')}
              className="group flex items-center gap-4 py-4 no-underline"
            >
              <span className="w-11 h-11 grid place-items-center rounded-xl bg-ld-cloud shrink-0">
                <GlassMailIcon size={30} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-ld-onyx">Email</span>
                <span className="block text-[13px] text-ld-slate">Cocok untuk kirim deck atau proposal</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" className="text-ld-fog group-hover:text-ld-violet transition-colors" />
            </a>
          </li>
          {mentorOffer?.primaryLink && (
            <li>
              <Link
                to={mentorOffer.primaryLink.to}
                onClick={() => trackPartnershipContact('mentor_apply', 'final', mentorOffer)}
                className="group flex items-center gap-4 py-4 no-underline"
              >
                <span className="w-11 h-11 grid place-items-center rounded-xl bg-ld-cloud shrink-0">
                  <GlassMentorApplyIcon size={30} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ld-onyx">{mentorOffer.primaryLink.label}</span>
                  <span className="block text-[13px] text-ld-slate">Langsung isi aplikasi di dashboard</span>
                </span>
                <ArrowRight size={16} aria-hidden="true" className="text-ld-fog group-hover:text-ld-violet transition-colors" />
              </Link>
            </li>
          )}
        </ul>
      </div>
    </div>
  </section>
);

export default PartnershipFinalCta;
