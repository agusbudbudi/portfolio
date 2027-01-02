import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bug, Check, ClipboardList, FileText, Flag, Pause, Play, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';

// Blue band: the four steps of a simulator project, laid out like "Cara membeli"
// on /produk (CatalogSteps): heading + steps as a vertical tab list on the left,
// the open step's progress bar is the clock (5s, animate-step-fill; its end opens
// the next step, pause freezes it; no autoplay with prefers-reduced-motion). On
// the right, a translucent panel on the blue band with the artefact the learner produces at that step
// (app window) and the step's details: title, tip, tags. Steps swap in turn.

interface Step {
  title: string;
  /** one line under the title in the list on the left */
  summary: string;
  tip: string;
  tags: string[];
  file: string;
  Icon: LucideIcon;
}

const STEPS: Step[] = [
  { title: 'Baca PRD, tandai yang ambigu', summary: 'Pahami fitur, kumpulkan pertanyaan ke PM.', tags: ['PRD', 'Pertanyaan ke PM', 'Risiko awal'], tip: 'pertanyaan bagus ke PM sering lebih berharga daripada sepuluh test case.', file: 'PRD · Split Bill v2', Icon: FileText },
  { title: 'Tulis skenario dan test case', summary: 'Rancang kasus positif, negatif, dan boundary.', tags: ['Skenario', 'Test case', 'Given / When / Then'], tip: 'selalu tulis satu kasus positif, satu negatif, dan satu boundary.', file: 'Test case · Biaya tambahan', Icon: ClipboardList },
  { title: 'Cari bug di aplikasi staging', summary: 'Temukan bug dan tulis laporannya.', tags: ['Eksplorasi', 'Bug report', 'Severity'], tip: 'bug report yang baik bisa direproduksi developer tanpa bertanya balik.', file: 'Bug report · staging', Icon: Bug },
  { title: 'Putuskan Go atau No-Go', summary: 'Nilai risiko sebelum rilis.', tags: ['Regression', 'Release readiness', 'Go / No-Go'], tip: 'keputusan rilis selalu berbasis risiko, bukan jumlah bug saja.', file: 'Release readiness · v2.0', Icon: Flag },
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
  const next = () => setStep((s) => (s + 1) % STEPS.length);

  return (
    <section aria-labelledby="home-steps-title" className="relative overflow-hidden bg-gradient-to-br from-ld-violet to-[#1f87e6] text-white font-ld-sans">
      {/* same decoration as the /qa-simulator "Pilih project" band: white pixel mosaic top right + glow bottom left */}
      <PixelMosaic variant="white" className="absolute top-10 right-6 lg:right-12" style={{ width: 'min(48%, 400px)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full bg-white/10 blur-3xl" />
      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-12 md:py-24 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-16 lg:items-center">
        {/* left: heading + the steps as a vertical tab list (same layout as
            "Cara membeli" on /produk, CatalogSteps) */}
        <div className="min-w-0">
          <h2 id="home-steps-title" className="m-0 text-3xl sm:text-4xl font-semibold tracking-[-0.02em]">Satu project, empat tahap</h2>
          <p className="m-0 mt-4 max-w-md text-base leading-relaxed text-white/85">
            Setiap project di QA Simulator berjalan seperti sprint di tim nyata, dari baca PRD sampai keputusan rilis.
          </p>

          <div role="tablist" aria-label="Tahap simulasi" aria-orientation="vertical" className="mt-8 flex flex-col gap-2">
            {STEPS.map((s, i) => {
              const open = i === step;
              return (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  id={`home-step-tab-${i}`}
                  aria-selected={open}
                  aria-controls="home-step-panel"
                  onClick={() => setStep(i)}
                  className={`group relative flex w-full cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border-none p-4 text-left text-white transition-colors ${
                    open ? 'bg-white/15 ring-1 ring-white/30' : 'bg-transparent hover:bg-white/10'
                  }`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    open ? 'bg-white text-ld-violet' : 'bg-white/15 text-white group-hover:bg-white/25'
                  }`}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold tracking-[-0.01em]">{s.title}</span>
                    <span className={`block text-sm ${open ? 'text-white/90' : 'text-white/70'}`}>{s.summary}</span>
                  </span>
                  {/* time left on the open step */}
                  {open && (
                    <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-1 overflow-hidden rounded-full bg-white/20">
                      {/* The bar is the clock: it pauses where it is, and its end opens the next step. */}
                      <span
                        key={step}
                        className={`block h-full rounded-full bg-white ${reduce ? 'w-full' : 'animate-step-fill'}`}
                        style={reduce ? undefined : { animationDuration: `${STEP_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                        onAnimationEnd={next}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            {!reduce && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Putar slideshow' : 'Jeda slideshow'}
                className="w-9 h-9 rounded-full border border-white/50 bg-transparent text-white flex items-center justify-center cursor-pointer hover:bg-white/15 transition-colors"
              >
                {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
              </button>
            )}
            <Link to="/qa-simulator" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white no-underline hover:underline">
              Coba QA Simulator gratis
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* right: the open step's app window + details (title, tip, tags), as
            on /produk. Every step sits in one grid cell, so the height never
            jumps; steps swap in turn (see SWAP_IN / SWAP_OUT). */}
        <div
          id="home-step-panel"
          role="tabpanel"
          aria-labelledby={`home-step-tab-${step}`}
          aria-live={playing ? 'off' : 'polite'}
          className="relative overflow-hidden rounded-3xl bg-white/10 p-5 text-white ring-1 ring-white/25 backdrop-blur-sm sm:p-8"
        >
          <div className="grid">
            {STEPS.map((s, i) => (
              <div key={s.title} aria-hidden={i !== step} className={`[grid-area:1/1] ${SWAP} ${i === step ? SWAP_IN : SWAP_OUT}`}>
                <div className="mx-auto max-w-[480px] overflow-hidden rounded-2xl bg-white text-ld-graphite">
                  <div className="flex items-center gap-3 border-b border-ld-frost px-4 py-2.5">
                    <span className="flex gap-1.5" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-ld-ash" />
                      <span className="h-2 w-2 rounded-full bg-ld-ash" />
                      <span className="h-2 w-2 rounded-full bg-ld-ash" />
                    </span>
                    <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 truncate text-[11px] font-medium text-ld-slate">
                      <s.Icon size={13} className="shrink-0 text-ld-violet" aria-hidden="true" />
                      {s.file}
                    </span>
                    <span className="shrink-0 rounded-full bg-ld-lilac px-2 py-0.5 text-[11px] font-semibold text-ld-violet">Tahap {i + 1}/{STEPS.length}</span>
                  </div>
                  <div className="p-4 sm:p-5"><StepPreview step={i} /></div>
                </div>
                <div className="mx-auto mt-6 max-w-[480px]">
                  <h3 className="m-0 text-xl font-semibold tracking-[-0.01em] text-white">{s.title}</h3>
                  <p className="m-0 mt-2 text-[15px] leading-relaxed text-white/85">
                    <strong className="font-semibold text-white">Tips:</strong> {s.tip}
                  </p>
                  <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0">
                    {s.tags.map((t) => <li key={t} className="rounded-md bg-white/15 px-2 py-1 text-xs font-medium text-white ring-1 ring-white/25">{t}</li>)}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default StepSlideshow;
