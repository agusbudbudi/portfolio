import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import BookingStepIllustration, { type BookingStepIllustrationName } from './BookingStepIllustration';

const steps: { step: string; art: BookingStepIllustrationName; title: string; description: string }[] = [
  // Mirrors the booking wizard's three steps (BookingWizard.tsx).
  {
    step: '01',
    art: 'form',
    title: 'Pilih Topik & Mentor',
    description: 'Pilih materi yang mau dibahas dan mentor yang cocok, lalu ceritakan singkat tujuan sesimu.',
  },
  {
    step: '02',
    art: 'schedule',
    title: 'Pilih Jadwal',
    description: 'Pilih tanggal dan jam yang pas. Hanya slot yang masih kosong yang muncul.',
  },
  {
    step: '03',
    art: 'whatsapp',
    title: 'Booking & Tunggu Konfirmasi',
    description: 'Kirim booking dari website, lalu mentor mengonfirmasi jadwal dan pembayaran lewat WhatsApp.',
  },
];

const HowItWorksSection: React.FC = () => {
  // Phones: the steps are a swipeable scroll-snap row; `active` drives the dots.
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const onTrackScroll = () => {
    const el = trackRef.current;
    const first = el?.firstElementChild?.nextElementSibling?.nextElementSibling as HTMLElement | null;
    if (!el || !first) return;
    const i = Math.round(el.scrollLeft / (first.offsetWidth + 16));
    setActive((a) => (a === i ? a : Math.min(Math.max(i, 0), steps.length - 1)));
  };
  const goTo = (i: number) => {
    const el = trackRef.current;
    const card = el?.children[i + 2] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - 16, behavior: 'smooth' });
  };

  return (
    <section id="how-it-works" className="scroll-mt-16 py-12 md:py-24 bg-ld-cloud font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-14">
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
            3 Langkah Mudah
          </h2>
          <p className="text-ld-slate max-w-xl mx-auto text-base leading-relaxed">
            Proses booking dirancang sesimple mungkin. Dari pilih jadwal hingga konfirmasi, semuanya cepat.
          </p>
        </div>

        {/* Below md: horizontal scroll-snap slider bleeding to the screen edges,
            next card peeking. md+: three columns with dashed connectors. */}
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="relative -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 flex md:grid md:grid-cols-3 gap-4 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {/* dashed connectors between the step illustrations */}
          <div className="hidden md:block absolute top-[72px] left-[calc(16.667%+6.5rem)] right-[calc(50%+6.5rem)] border-t-2 border-dashed border-ld-ash z-0" />
          <div className="hidden md:block absolute top-[72px] left-[calc(50%+6.5rem)] right-[calc(16.667%+6.5rem)] border-t-2 border-dashed border-ld-ash z-0" />

          {steps.map(({ step, art, title, description }, idx) => (
            <div
              key={step}
              className="relative z-10 flex flex-col items-center text-center w-[82%] sm:w-[60%] md:w-auto shrink-0 md:shrink snap-start rounded-2xl border border-ld-frost bg-ld-canvas md:bg-transparent md:border-0 p-5 md:p-0"
            >
              <div className="relative z-10 mb-4 h-36 flex items-center justify-center">
                <BookingStepIllustration name={art} className="h-36 w-auto" />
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
          {steps.map((st, i) => (
            <button
              key={st.step}
              type="button"
              role="tab"
              aria-selected={active === i}
              aria-label={`Langkah ${i + 1}`}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all ${active === i ? 'w-6 bg-ld-violet' : 'w-2 bg-ld-ash'}`}
            />
          ))}
        </div>

        <div className="text-center mt-14">
          <Link
            to="/mentoring/booking"
            className="inline-flex items-center gap-2 px-6 py-3 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
          >
            Mulai Booking Sekarang
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
