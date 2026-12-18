import React, { useEffect, useState } from 'react';
import { Bug, Check, ClipboardList, FileText, Flag, Pause, Play, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { GLASS_SURFACE } from '../../../../components/common/glass';

// Blue band: the four steps of a simulator project as a slideshow (5s per
// step, pausable; no autoplay with prefers-reduced-motion). On the right, the
// artefact the learner produces at that step, as an app window inside a glass
// frame (no drop shadows). Steps swap in turn (fade out, then fade in).

interface Step {
  title: string;
  tip: string;
  file: string;
  Icon: LucideIcon;
}

const STEPS: Step[] = [
  { title: 'Baca PRD, tandai yang ambigu', tip: 'pertanyaan bagus ke PM sering lebih berharga daripada sepuluh test case.', file: 'PRD · Split Bill v2', Icon: FileText },
  { title: 'Tulis skenario dan test case', tip: 'selalu tulis satu kasus positif, satu negatif, dan satu boundary.', file: 'Test case · Biaya tambahan', Icon: ClipboardList },
  { title: 'Cari bug di aplikasi staging', tip: 'bug report yang baik bisa direproduksi developer tanpa bertanya balik.', file: 'Bug report · staging', Icon: Bug },
  { title: 'Putuskan Go atau No-Go', tip: 'keputusan rilis selalu berbasis risiko, bukan jumlah bug saja.', file: 'Release readiness · v2.0', Icon: Flag },
];

const STEP_MS = 5000;

const pill = 'px-2.5 py-1 rounded-full text-[11px] font-semibold';
const muted = 'text-[11px] font-semibold uppercase tracking-widest text-ld-steel';

const StepPreview: React.FC<{ step: number }> = ({ step }) => {
  if (step === 0) {
    return (
      <div className="flex flex-col gap-3">
        <span className={muted}>3. Biaya tambahan</span>
        <p className="m-0 text-[15px] leading-relaxed text-ld-slate">3.1 Pengguna bisa menambahkan pajak dan service charge dalam persen.</p>
        <p className="m-0 text-[15px] leading-relaxed text-ld-graphite">
          <mark className="bg-amber-100 text-ld-graphite px-1 rounded">3.2 Diskon diterapkan ke subtotal.</mark>
        </p>
        <div className="space-y-2" aria-hidden="true">
          <span className="block h-2 w-[86%] rounded-full bg-ld-frost" />
          <span className="block h-2 w-[64%] rounded-full bg-ld-frost" />
        </div>
        <div className="mt-1 flex items-start gap-2.5">
          {/* Sari Wulandari, QA Lead of the SplitBill team in the simulator */}
          <img
            src="/qa-simulator/team/sari-wulandari.webp"
            alt="Sari Wulandari, QA"
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            className="w-8 h-8 shrink-0 rounded-full object-cover bg-ld-lilac"
          />
          <div className="bg-ld-midnight text-white rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-snug">
            <strong className="font-semibold">Q-03</strong> · Service charge dihitung sebelum atau sesudah diskon?
          </div>
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-base font-semibold text-ld-graphite">TC-07 · Service charge + diskon</strong>
          <span className={`${pill} bg-emerald-50 text-emerald-700`}>Positive</span>
        </div>
        <div className="rounded-xl bg-ld-cloud border border-ld-frost px-4 py-3.5 flex flex-col gap-2 font-ld-mono text-[13px] text-ld-graphite">
          <span><strong className="text-ld-violet font-semibold">Given</strong> subtotal Rp375.000, diskon 10%</span>
          <span><strong className="text-ld-violet font-semibold">When</strong> service charge 5% diaktifkan</span>
          <span><strong className="text-ld-violet font-semibold">Then</strong> service charge = Rp18.750</span>
        </div>
        <ul className="m-0 p-0 list-none flex flex-col gap-1.5 text-sm">
          {[
            ['TC-08 · Diskon 100%', 'Boundary', 'bg-amber-50 text-amber-700'],
            ['TC-09 · Service charge negatif', 'Negative', 'bg-rose-50 text-rose-600'],
          ].map(([name, tag, tone]) => (
            <li key={name} className="flex items-center justify-between gap-3 rounded-lg border border-ld-frost px-3 py-2 text-ld-slate">
              {name}
              <span className={`${pill} ${tone}`}>{tag}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <strong className="text-base font-semibold text-ld-graphite leading-snug">BUG-014 · Service charge dihitung setelah diskon</strong>
          <span className={`${pill} bg-rose-600 text-white shrink-0`}>High</span>
        </div>
        <ol className="m-0 pl-5 list-decimal text-sm text-ld-slate space-y-1 marker:text-ld-steel">
          <li>Buat tagihan Rp375.000</li>
          <li>Aktifkan diskon 10% dan service 5%</li>
          <li>Lihat rincian biaya</li>
        </ol>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-emerald-50 p-3.5">
            <div className="text-[11px] font-semibold text-emerald-700">Expected</div>
            <div className="text-lg font-semibold text-ld-graphite">Rp18.750</div>
          </div>
          <div className="rounded-xl bg-rose-50 p-3.5">
            <div className="text-[11px] font-semibold text-rose-600">Actual</div>
            <div className="text-lg font-semibold text-ld-graphite">Rp16.875</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      {[
        ['BUG-014 · Service charge', 'Open', 'text-rose-600 bg-rose-50'],
        ['BUG-016 · Pembulatan rupiah', 'Fixed', 'text-emerald-700 bg-emerald-50'],
        ['Regression 38/40 lulus', 'Lulus', 'text-emerald-700 bg-emerald-50'],
      ].map(([name, status, tone]) => (
        <div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-ld-frost px-3.5 py-2.5 text-sm text-ld-graphite">
          {name}
          <span className={`${pill} ${tone}`}>{status}</span>
        </div>
      ))}
      <div className="mt-1 flex items-center gap-2">
        <span className="px-4 py-2 rounded-lg border border-ld-ash text-sm font-medium text-ld-steel">Go</span>
        <span className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium inline-flex items-center gap-1.5">
          <Check size={14} strokeWidth={3} aria-hidden="true" /> No-Go
        </span>
        <span className="text-xs text-ld-slate">sampai BUG-014 fixed</span>
      </div>
    </div>
  );
};

// Sequential swap, never a crossfade: the old step fades out in 200ms, the new
// one fades in (and rises 8px) only after that, so two titles never overlap.
const SWAP_IN = 'opacity-100 translate-y-0 visible duration-300 delay-200';
const SWAP_OUT = 'opacity-0 translate-y-2 invisible duration-200 delay-0';
const SWAP = 'transition-[opacity,transform,visibility] ease-out motion-reduce:transition-none';

const StepSlideshow: React.FC = () => {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const playing = !paused && !reduce;

  // Restart the 5s clock whenever the step changes (auto or picked).
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(t);
  }, [step, playing]);

  const current = STEPS[step];
  const FileIcon = current.Icon;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-ld-violet to-[#1f87e6] text-white font-ld-sans">
      {/* same decoration as the /qa-simulator "Pilih project" band: white pixel mosaic top right + glow bottom left */}
      <PixelMosaic variant="white" className="absolute top-10 right-6 lg:right-12" style={{ width: 'min(48%, 400px)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full bg-white/10 blur-3xl" />
      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-12 items-center">
        {/* centred below lg, left-aligned beside the card on desktop */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-7 lg:gap-8 min-w-0">
          {/* section heading for screen readers and the outline only (no visible
              eyebrow); the step titles below are h3 */}
          <h2 className="sr-only">Satu project, empat tahap</h2>
          <div role="tablist" aria-label="Tahap simulasi" className="flex gap-2">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={i === step}
                aria-controls="home-step-panel"
                aria-label={`Tahap ${i + 1}: ${s.title}`}
                onClick={() => setStep(i)}
                className={`w-9 h-9 rounded-full border-[1.5px] border-white text-sm font-semibold cursor-pointer transition-colors ${
                  i === step ? 'bg-white text-ld-violet' : 'bg-transparent text-white hover:bg-white/15'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {/* Every step is rendered in the same grid cell, only the current one is
              visible: the block is as tall as the tallest step, so the section
              never changes height; steps swap in turn (see SWAP_IN / SWAP_OUT). */}
          <div className="w-full mt-2 lg:mt-4 grid">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                aria-hidden={i !== step}
                className={`[grid-area:1/1] flex flex-col items-center lg:items-start gap-4 lg:gap-5 ${SWAP} ${i === step ? SWAP_IN : SWAP_OUT}`}
              >
                {/* always one line: the longest title fits the column at these sizes */}
                <h3 className="m-0 whitespace-nowrap font-semibold text-[clamp(22px,6.2vw,30px)] sm:text-[36px] lg:text-[clamp(32px,3.1vw,44px)] leading-[1.12] tracking-[-0.025em]">
                  {s.title}
                </h3>
                <p className="m-0 text-base sm:text-lg text-white/90 max-w-[460px] leading-relaxed">
                  <strong className="font-semibold">Tips:</strong> {s.tip}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-2 lg:mt-4 flex items-center gap-4">
            <div className="flex gap-1.5" aria-hidden="true">
              {STEPS.map((s, i) => (
                <span
                  key={s.title}
                  className={`block h-1.5 rounded-full bg-white/25 overflow-hidden transition-[width] duration-300 ${i === step ? 'w-12' : 'w-3.5'}`}
                >
                  {i === step && (
                    <span
                      key={`${step}-${playing}`}
                      className={`block h-full bg-white ${playing ? 'animate-step-fill' : 'w-full'}`}
                    />
                  )}
                </span>
              ))}
            </div>
            {!reduce && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={playing ? 'Jeda slideshow' : 'Putar slideshow'}
                className="w-10 h-10 rounded-full border border-white/50 bg-transparent text-white flex items-center justify-center cursor-pointer hover:bg-white/15 transition-colors"
              >
                {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              </button>
            )}
          </div>
        </div>

        {/* glass frame around an app window: the same surface as the hero eyebrow
            and the program tiles (components/common/glass.ts), no drop shadow */}
        <div className="relative">
          <div className={`${GLASS_SURFACE} relative rounded-[30px] p-3.5 sm:p-[18px]`}>
            <div
              id="home-step-panel"
              role="tabpanel"
              aria-live={playing ? 'off' : 'polite'}
              className="rounded-[20px] bg-white text-ld-graphite overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-ld-frost">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-ld-ash" />
                  <span className="w-2.5 h-2.5 rounded-full bg-ld-ash" />
                  <span className="w-2.5 h-2.5 rounded-full bg-ld-ash" />
                </span>
                <span className="flex-1 min-w-0 inline-flex items-center gap-1.5 text-xs font-medium text-ld-slate truncate">
                  <FileIcon size={14} className="shrink-0 text-ld-violet" aria-hidden="true" />
                  {current.file}
                </span>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-ld-lilac text-ld-violet text-[11px] font-semibold">Tahap {step + 1}/4</span>
              </div>
              {/* same stacking as the copy: fixed height, sequential swap */}
              <div className="p-5 sm:p-6 grid">
                {STEPS.map((s, i) => (
                  <div
                    key={s.title}
                    aria-hidden={i !== step}
                    className={`[grid-area:1/1] ${SWAP} ${i === step ? SWAP_IN : SWAP_OUT}`}
                  >
                    <StepPreview step={i} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StepSlideshow;
