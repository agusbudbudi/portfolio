import React, { useRef, useState } from 'react';
import PartnershipStepIllustration, { type PartnershipStepArt } from './PartnershipStepIllustration';

// "Alur kerjasama": same layout as /mentoring's "3 Langkah Mudah" (dashed
// connectors on desktop, swipeable scroll-snap row with dots on phones), with
// its own step art (PartnershipStepIllustration): the prefilled partnership
// message, a needs call with a checklist, a signed proposal and a start date.

const STEPS: { art: PartnershipStepArt; title: string; description: string }[] = [
  {
    art: 'message',
    title: 'Kirim Pesan',
    description: 'Hubungi kami lewat WhatsApp atau email. Pesannya sudah terisi, tinggal lengkapi nama dan kebutuhanmu.',
  },
  {
    art: 'discuss',
    title: 'Diskusi Kebutuhan',
    description: 'Ngobrol singkat untuk menyamakan tujuan, format, jumlah peserta, dan timeline.',
  },
  {
    art: 'proposal',
    title: 'Proposal & Mulai',
    description: 'Kami kirim proposal dan jadwal. Setelah disepakati, kerjasama berjalan dengan PIC dari Mentor.QA.',
  },
];

const PartnershipStepsSection: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // children[0..1] are the two connectors, the cards start at index 2.
  const onTrackScroll = () => {
    const el = trackRef.current;
    const first = el?.children[2] as HTMLElement | undefined;
    if (!el || !first) return;
    const i = Math.round(el.scrollLeft / (first.offsetWidth + 16));
    setActive((a) => (a === i ? a : Math.min(Math.max(i, 0), STEPS.length - 1)));
  };
  const goTo = (i: number) => {
    const el = trackRef.current;
    const card = el?.children[i + 2] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - 16, behavior: 'smooth' });
  };

  return (
    <section id="alur" className="scroll-mt-16 py-12 md:py-24 bg-ld-cloud font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-14">
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
            Mulai dari Satu Pesan
          </h2>
          <p className="text-ld-slate max-w-xl mx-auto text-base leading-relaxed">
            Tidak perlu proposal dulu. Ceritakan idemu, kami bantu menyusun bentuk kerjasama yang pas.
          </p>
        </div>

        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="relative -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 flex md:grid md:grid-cols-3 gap-4 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="hidden md:block absolute top-[72px] left-[calc(16.667%+6.5rem)] right-[calc(50%+6.5rem)] border-t-2 border-dashed border-ld-ash z-0" />
          <div className="hidden md:block absolute top-[72px] left-[calc(50%+6.5rem)] right-[calc(16.667%+6.5rem)] border-t-2 border-dashed border-ld-ash z-0" />

          {STEPS.map(({ art, title, description }, idx) => (
            <div
              key={title}
              className="relative z-10 flex flex-col items-center text-center w-[82%] sm:w-[60%] md:w-auto shrink-0 md:shrink snap-start rounded-2xl border border-ld-frost bg-ld-canvas md:bg-transparent md:border-0 p-5 md:p-0"
            >
              <div className="relative z-10 mb-4 h-36 flex items-center justify-center">
                <PartnershipStepIllustration name={art} className="h-36 w-auto" />
                <span className="absolute top-1 left-1/2 -translate-x-[88px] w-7 h-7 rounded-full bg-ld-violet text-white text-xs font-semibold flex items-center justify-center shadow-[0_4px_10px_rgba(59,158,255,0.35)]">
                  {idx + 1}
                </span>
              </div>
              <h3 className="text-base font-semibold text-ld-graphite tracking-[-0.01em] mb-2">{title}</h3>
              <p className="text-sm text-ld-slate leading-relaxed max-w-xs">{description}</p>
            </div>
          ))}
        </div>

        <div className="md:hidden flex justify-center gap-2 mt-5" role="tablist" aria-label="Langkah">
          {STEPS.map((st, i) => (
            <button
              key={st.title}
              type="button"
              role="tab"
              aria-selected={active === i}
              aria-label={`Langkah ${i + 1}`}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full border-none cursor-pointer transition-all ${active === i ? 'w-6 bg-ld-violet' : 'w-2 bg-ld-ash'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PartnershipStepsSection;
