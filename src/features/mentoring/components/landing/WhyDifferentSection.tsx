import React from 'react';
import { Check, MonitorPlay, X } from 'lucide-react';

// Dark band: heading on top, then the Mentor.QA vs course biasa table at full width.

// One row per aspect; the aspect label carries the context so both cells stay short.
const rows = [
  { aspect: 'Format', mentorQA: '1-on-1 dengan mentor', course: 'Video satu arah' },
  { aspect: 'Mentor', mentorQA: 'Praktisi aktif industri', course: 'Kadang bukan praktisi' },
  { aspect: 'Studi kasus', mentorQA: 'Project & kasus nyata', course: 'Studi kasus generik' },
  { aspect: 'Tanya jawab', mentorQA: 'Langsung saat sesi', course: 'Tidak bisa tanya' },
  { aspect: 'Feedback', mentorQA: 'Personal untuk kamu', course: 'Tidak ada feedback' },
  { aspect: 'Jadwal', mentorQA: 'Fleksibel sesuai kebutuhan', course: 'Jadwal & materi kaku' },
  { aspect: 'Karir', mentorQA: 'Bahas karir & interview', course: 'Fokus teknikal saja' },
];

const WhyDifferentSection: React.FC = () => {
  const last = rows.length - 1;

  return (
    <section className="relative bg-ld-onyx font-ld-sans overflow-hidden py-12 md:py-24">

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 md:mb-16">
          <h2 className="font-semibold text-3xl sm:text-5xl tracking-[-0.03em] text-white leading-[1.05] mb-4">
            Kenapa Mentor.QA Berbeda?
          </h2>
          <p className="text-ld-fog text-base sm:text-lg leading-relaxed">
            Bukan sekadar kelas online. Ini pendampingan nyata dari mentor yang aktif praktik di industri.
          </p>
        </div>

        {/* Comparison: aspect | Mentor.QA (raised blue column) | Course biasa.
            Fixed % columns so the blue layer lines up with column 2 exactly. */}
        <div role="table" aria-label="Perbandingan Mentor.QA dan course biasa" className="relative py-3">
          <div
            aria-hidden
            className="absolute inset-x-0 top-3 bottom-3 rounded-2xl bg-white/[0.03] ring-1 ring-inset ring-white/10"
          />
          <div
            aria-hidden
            className="absolute left-[31%] w-[37%] top-0 bottom-0 rounded-2xl bg-ld-violet shadow-[0_30px_60px_-30px_rgba(59,158,255,0.7)]"
          />

          <div role="row" className="relative grid grid-cols-[31%_37%_32%] items-center">
            <div role="columnheader" className="px-4 sm:px-6 pt-5 pb-4 text-[13px] sm:text-sm font-medium text-ld-fog">
              Kenapa beda?
            </div>
            <div role="columnheader" className="flex items-center gap-2.5 px-3 sm:px-5 pt-5 pb-4">
              <img
                src="/shared/img/mentor-logo-96.webp"
                alt=""
                width={24}
                height={24}
                loading="lazy"
                decoding="async"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain flex-shrink-0 rounded-md ring-2 ring-white"
              />
              <span className="font-semibold text-sm sm:text-base text-white">Mentor.QA</span>
            </div>
            <div role="columnheader" className="flex items-center gap-2 px-3 sm:px-5 pt-5 pb-4">
              <MonitorPlay size={18} className="hidden sm:block flex-shrink-0 text-ld-steel" />
              <span className="font-semibold text-sm sm:text-base text-ld-mist">Course biasa</span>
            </div>
          </div>

          {rows.map((row, idx) => (
            <div role="row" key={row.aspect} className="relative grid grid-cols-[31%_37%_32%] items-stretch">
              <div
                role="rowheader"
                className={`flex items-center px-4 sm:px-6 py-3.5 text-[13px] sm:text-sm text-ld-fog ${idx === last ? '' : 'border-b border-white/[0.06]'}`}
              >
                {row.aspect}
              </div>
              <div
                role="cell"
                className={`flex items-center gap-2.5 px-3 sm:px-5 py-3.5 ${idx === last ? 'pb-5' : 'border-b border-white/15'}`}
              >
                <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full bg-white text-ld-violet">
                  <Check size={12} strokeWidth={3.2} />
                </span>
                <span className="text-[13px] sm:text-[15px] font-medium text-white leading-snug">{row.mentorQA}</span>
              </div>
              <div
                role="cell"
                className={`flex items-center gap-2.5 px-3 sm:px-5 py-3.5 ${idx === last ? '' : 'border-b border-white/[0.06]'}`}
              >
                <span className="flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full bg-white/[0.06] text-ld-steel">
                  <X size={11} strokeWidth={3} />
                </span>
                <span className="text-[13px] sm:text-[15px] text-ld-steel leading-snug">{row.course}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyDifferentSection;
