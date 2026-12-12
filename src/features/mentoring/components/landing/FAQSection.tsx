import React from 'react';
import FaqAccordion from '../../../../components/common/FaqAccordion';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { WHATSAPP_NUMBER } from '../../../home/career-path/lib/contact';

const MENTOR_PHOTO = '/personal-portfolio/img/profile/profile-agus.webp';

const faqs = [
  {
    q: 'Berapa lama durasi satu sesi mentoring?',
    a: 'Setiap sesi berlangsung selama 60 menit. Waktu ini mencakup diskusi topik, tanya jawab, dan review kode/test case jika diperlukan.',
  },
  {
    q: 'Apakah mentoring ini berbayar?',
    a: 'Ya, berbayar. Single session Rp99.000 (promo dari Rp150.000) dan paket 3 sesi Rp400.000. Lihat detail lengkap di bagian Harga Mentoring. Konfirmasi pembayaran dilakukan via WhatsApp setelah booking.',
  },
  {
    q: 'Platform apa yang digunakan untuk sesi?',
    a: 'Sesi mentoring dilakukan via video call (Google Meet atau platform lain sesuai kesepakatan). Koordinasi booking dan konfirmasi jadwal dilakukan via WhatsApp.',
  },
  {
    q: 'Bisakah saya memilih lebih dari satu topik?',
    a: 'Ya, kamu bisa memilih hingga 2-3 topik dalam satu sesi. Namun, disarankan untuk fokus pada 1-2 topik agar sesi lebih efektif dan mendalam.',
  },
  {
    q: 'Bagaimana jika saya perlu reschedule?',
    a: 'Reschedule bisa dilakukan dengan menghubungi mentor langsung via WhatsApp minimal 24 jam sebelum sesi dijadwalkan. Mentor akan membantu mencari waktu pengganti yang sesuai.',
  },
  {
    q: 'Apakah ada persiapan yang perlu saya lakukan?',
    a: 'Disarankan untuk menyiapkan pertanyaan spesifik atau kasus nyata yang ingin didiskusikan. Semakin spesifik pertanyaanmu, semakin efektif sesinya. Untuk topik coding, siapkan environment lokal yang sudah terinstall.',
  },
];

const FAQSection: React.FC = () => {
  return (
    <section id="faq" className="scroll-mt-16 py-12 md:py-24 bg-ld-canvas font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start">
        {/* title + description on the left, stays in view while the answers scroll */}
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

        <FaqAccordion items={faqs} className="max-w-none! mx-0! w-full" />
      </div>
    </section>
  );
};

export default FAQSection;
