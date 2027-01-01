import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, Clock3, Pause, Play, ShieldCheck, Upload } from 'lucide-react';
import GoogleLogo from '../../../../components/illustration/GoogleLogo';
import { GlassBankIcon, GlassBookIcon, GlassChecklistIcon, GlassDeviceIcon, GlassMentoringIcon, GlassQrisIcon } from '../../../../components/illustration/GlassProgramIcons';
import { CATALOG_STEPS, CATALOG_STEPS_COPY } from '../../data/catalogContent';

// "Cara Membeli" on /produk: the steps as a list on the left (number, title,
// one line, a progress bar on the open one), the open step's illustration and
// details on the right. The open step's progress bar (animate-step-fill, STEP_MS)
// is the clock: its end opens the next step, the pause button freezes it where
// it is (animation-play-state), and with prefers-reduced-motion nothing autoplays.

const STEP_MS = 6000;

// Sequential swap (old fades out, then the new one fades in), as on the home slideshow.
const SWAP = 'transition-[opacity,transform,visibility] ease-out motion-reduce:transition-none';
const SWAP_IN = 'opacity-100 translate-y-0 visible duration-300 delay-200';
const SWAP_OUT = 'opacity-0 translate-y-2 invisible duration-200 delay-0';

const Window: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-ld-frost">
    <div className="flex items-center gap-3 border-b border-ld-frost px-4 py-2.5">
      <span className="flex gap-1.5">
        <span className="h-2 w-2 rounded-full bg-ld-ash" />
        <span className="h-2 w-2 rounded-full bg-ld-ash" />
        <span className="h-2 w-2 rounded-full bg-ld-ash" />
      </span>
      <span className="truncate text-[11px] font-medium text-ld-slate">{label}</span>
    </div>
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

/** What the buyer sees at each step, as a small app window. Decorative. */
const StepArt: React.FC<{ step: number }> = ({ step }) => {
  if (step === 0) {
    return (
      <Window label="mentorqa.com/produk">
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {[
            { Icon: GlassBookIcon, name: 'QA Interview & Portfolio Kit', price: 'Rp79.000', on: true },
            { Icon: GlassChecklistIcon, name: 'Review Portfolio', price: 'Mulai Rp49.000' },
            { Icon: GlassMentoringIcon, name: 'Mentoring 1-on-1', price: 'Mulai Rp99.000' },
          ].map((p) => (
            <li key={p.name} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${p.on ? 'bg-ld-lilac/60 ring-2 ring-ld-violet' : 'bg-ld-cloud/70'}`}>
              <p.Icon size={30} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ld-onyx">{p.name}</span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-ld-graphite">{p.price}</span>
            </li>
          ))}
        </ul>
        <span className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl border border-ld-ash bg-white text-[13px] font-semibold text-ld-graphite">
          <GoogleLogo size={16} />
          Masuk dengan Google
        </span>
      </Window>
    );
  }
  if (step === 1) {
    const methods = [
      { Icon: GlassBankIcon, label: 'Transfer bank', on: true },
      { Icon: GlassDeviceIcon, label: 'E-wallet' },
      { Icon: GlassQrisIcon, label: 'QRIS' },
    ];
    return (
      <Window label="Pembayaran · QA Interview & Portfolio Kit">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-ld-onyx">Pilih metode bayar</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
            <Clock3 size={12} /> Sisa 47:59:12
          </span>
        </div>
        <ul className="m-0 mt-3 grid list-none grid-cols-3 gap-2 p-0">
          {methods.map((m) => (
            <li key={m.label} className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-center ${m.on ? 'bg-ld-lilac/60 ring-2 ring-ld-violet' : 'bg-ld-cloud/70'}`}>
              <m.Icon size={30} />
              <span className="text-[11px] font-semibold text-ld-graphite">{m.label}</span>
            </li>
          ))}
        </ul>
        <span className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-ld-ash px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ld-lilac text-ld-violet"><Upload size={15} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold text-ld-onyx">bukti-transfer.jpg</span>
            <span className="block text-[11px] text-ld-steel">Terunggah · menunggu konfirmasi</span>
          </span>
          <Check size={16} strokeWidth={3} className="shrink-0 text-emerald-600" />
        </span>
      </Window>
    );
  }
  return (
    <Window label="mentorqa.com/dashboard">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 size={13} /> Pembayaran dikonfirmasi
      </span>
      <div className="mt-3 grid grid-cols-[96px_minmax(0,1fr)] gap-3">
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {['Pesanan', 'Kit Saya', 'Review', 'Booking'].map((item) => (
            <li key={item} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium ${item === 'Kit Saya' ? 'bg-ld-lilac text-ld-violet' : 'text-ld-slate'}`}>{item}</li>
          ))}
        </ul>
        <div className="rounded-xl bg-ld-midnight p-3 text-white">
          <span className="block text-[10px] text-white/60">Kit Saya</span>
          <span className="mt-0.5 block text-[13px] font-semibold leading-snug">QA Interview &amp; Portfolio Kit</span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full w-[35%] rounded-full bg-ld-violet" />
          </span>
          <span className="mt-3 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-ld-onyx">
            Buka kit <ArrowRight size={11} />
          </span>
        </div>
      </div>
    </Window>
  );
};

const CatalogSteps: React.FC = () => {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const playing = !paused && !reduce;
  const next = () => setStep((s) => (s + 1) % CATALOG_STEPS.length);

  return (
    <section
      aria-labelledby="cara-beli-title"
      className="bg-ld-canvas py-12 font-ld-sans md:py-24"
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        {/* left: heading + the steps as a list */}
        <div>
          <h2 id="cara-beli-title" className="m-0 text-3xl font-semibold tracking-[-0.02em] text-ld-graphite sm:text-4xl">{CATALOG_STEPS_COPY.title}</h2>
          <p className="m-0 mt-4 max-w-md text-base leading-relaxed text-ld-slate">{CATALOG_STEPS_COPY.intro}</p>

          <div role="tablist" aria-label="Langkah membeli" aria-orientation="vertical" className="mt-8 flex flex-col gap-2">
            {CATALOG_STEPS.map((s, i) => {
              const open = i === step;
              return (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  id={`cara-beli-tab-${i}`}
                  aria-selected={open}
                  aria-controls="cara-beli-panel"
                  onClick={() => setStep(i)}
                  className={`group relative flex w-full cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border-none p-4 text-left transition-colors ${
                    open ? 'bg-white shadow-[0_12px_30px_-18px_rgba(30,27,75,0.35)] ring-1 ring-ld-frost' : 'bg-transparent hover:bg-ld-cloud'
                  }`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    open ? 'bg-ld-violet text-white shadow-[0_6px_16px_-6px_rgba(59,158,255,0.7)]' : 'bg-ld-cloud text-ld-steel group-hover:bg-white'
                  }`}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className={`block text-base font-semibold tracking-[-0.01em] ${open ? 'text-ld-onyx' : 'text-ld-graphite'}`}>{s.title}</span>
                    <span className="block text-sm text-ld-slate">{s.summary}</span>
                  </span>
                  {/* time left on the open step */}
                  {open && (
                    <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-1 overflow-hidden rounded-full bg-ld-frost">
                      {/* The bar is the clock: it pauses where it is, and its end opens the next step. */}
                      <span
                        key={step}
                        className={`block h-full rounded-full bg-ld-violet ${reduce ? 'w-full' : 'animate-step-fill'}`}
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
                aria-label={paused ? 'Putar langkah otomatis' : 'Jeda langkah otomatis'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-ld-ash bg-white text-ld-graphite transition-colors hover:border-ld-steel"
              >
                {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
              </button>
            )}
            <Link to="/syarat-ketentuan#pembatalan" className="inline-flex items-center gap-1.5 text-sm font-medium text-ld-violet no-underline hover:underline">
              <ShieldCheck size={16} aria-hidden="true" />
              Ketentuan pembatalan dan refund
            </Link>
          </div>
        </div>

        {/* right: the open step's illustration + details (every step in one grid cell, so the height never jumps) */}
        <div
          id="cara-beli-panel"
          role="tabpanel"
          aria-labelledby={`cara-beli-tab-${step}`}
          aria-live={playing ? 'off' : 'polite'}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ld-lilac via-[#f5faff] to-white p-5 ring-1 ring-ld-violet/10 sm:p-8"
        >
          <div className="grid">
            {CATALOG_STEPS.map((s, i) => (
              <div key={s.title} aria-hidden={i !== step} className={`[grid-area:1/1] ${SWAP} ${i === step ? SWAP_IN : SWAP_OUT}`}>
                <div className="mx-auto max-w-[440px]"><StepArt step={i} /></div>
                <div className="mx-auto mt-6 max-w-[440px]">
                  <h3 className="m-0 text-xl font-semibold tracking-[-0.01em] text-ld-onyx">{s.title}</h3>
                  <p className="m-0 mt-2 text-[15px] leading-relaxed text-ld-slate">{s.description}</p>
                  <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0">
                    {s.tags.map((t) => <li key={t} className="rounded-md bg-white px-2 py-1 text-xs font-medium text-ld-graphite ring-1 ring-ld-frost">{t}</li>)}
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

export default CatalogSteps;
