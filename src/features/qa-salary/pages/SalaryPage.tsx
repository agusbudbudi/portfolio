import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { GlassBulbIcon, GlassChartIcon } from '../../../components/illustration/GlassProgramIcons';
import Seo from '../../../components/common/Seo';
import FaqAccordion from '../../../components/common/FaqAccordion';
import { track } from '../../../lib/analytics';
import { useStickyTop } from '../../../hooks/useStickyTop';
import {
  Breadcrumb, ChipRow, JumpNav, MentorPracticeCard, PracticeCard, ReferenceClosing, SectionHeading,
} from '../../qa-reference/components/ReferenceUi';
import {
  BENEFITS, EXPERIENCE_BANDS, FACTORS, MARKET, MEDIAN_BUCKET, METHOD_NOTES, OVERALL_ABOVE_11, RAISES,
  RESPONDENT_FACTS, SALARY_FAQS, SATISFACTION, SOURCE, SURVEY_YEAR, THP_DISTRIBUTION, TRENDS,
  type Bar, type ExperienceKey,
} from '../data/salarySurvey';
import { salaryJsonLd, salarySeo } from '../data/salarySeo';

// /gaji-qa: QA salary in Indonesia from the ISQA Annual Survey 2026, with our
// reading of what it means per career stage. Numbers + copy live in
// data/salarySurvey.ts (also sent to bots); this file only lays them out.
// Charts are single-series horizontal bars (one hue, the highlighted bar in
// the deep tone) with the value written next to each bar, so no legend and
// nothing depends on colour alone. Every number shows the ISQA source.

const CARD = 'rounded-xl border border-ld-frost bg-white';
const BAR = '#6fb4ff';
const BAR_STRONG = '#1576d6';

const fmt = (v: number) => `${String(v).replace('.', ',')}%`;

const trackCta = (target: string, extra?: Record<string, string>) =>
  track('reference_cta_clicked', { page: 'salary', from: 'index', target, ...extra });

/** Horizontal bar list: label, bar, value. `max` sets the scale (default 100). */
const BarList: React.FC<{
  bars: Bar[];
  max?: number;
  highlight?: number;
  /** Dashed reference line (e.g. the overall share), in the same unit. */
  reference?: { value: number; label: string };
  caption: string;
  /** stacked = label and value on one line, full-width bar under it (narrow cards). */
  layout?: 'row' | 'stacked';
}> = ({ bars, max = 100, highlight, reference, caption, layout = 'row' }) => (
  <figure className="m-0">
    {layout === 'stacked' ? (
      <ul className="m-0 p-0 list-none flex flex-col gap-3" aria-label={caption}>
        {bars.map((b, i) => {
          const strong = highlight === i;
          return (
            <li key={b.label} title={`${b.label}: ${fmt(b.value)}${b.n ? ` (n=${b.n})` : ''}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className={`min-w-0 text-[13px] leading-snug ${strong ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>
                  {b.label}
                  {b.n !== undefined && <span className="ml-1.5 text-[11px] font-normal text-ld-steel">n={b.n}</span>}
                </span>
                <span className={`shrink-0 text-[13px] tabular-nums ${strong ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>{fmt(b.value)}</span>
              </div>
              <div className="relative mt-1.5 h-2.5 rounded-[4px] bg-ld-cloud">
                <span
                  className="absolute inset-y-0 left-0 rounded-[4px]"
                  style={{ width: `${Math.max(1.5, (b.value / max) * 100)}%`, background: strong ? BAR_STRONG : BAR }}
                />
                {reference && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-y-1 border-0 border-l border-dashed border-ld-slate"
                    style={{ left: `${(reference.value / max) * 100}%` }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    ) : (
    <ul className="m-0 p-0 list-none flex flex-col gap-2" aria-label={caption}>
      {bars.map((b, i) => {
        const strong = highlight === i;
        return (
          <li
            key={b.label}
            title={`${b.label}: ${fmt(b.value)}${b.n ? ` (n=${b.n})` : ''}`}
            className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.25rem] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_3.5rem] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-ld-cloud transition-colors"
          >
            <span className={`text-[13px] leading-tight ${strong ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>
              {b.label}
              {b.n !== undefined && <span className="block text-[11px] text-ld-steel font-normal">n={b.n}</span>}
            </span>
            <span className="relative h-3.5">
              <span
                className="absolute inset-y-0 left-0 rounded-r-[4px]"
                style={{ width: `${Math.max(1.5, (b.value / max) * 100)}%`, background: strong ? BAR_STRONG : BAR }}
              />
              {reference && (
                <span
                  aria-hidden="true"
                  className="absolute -inset-y-1 border-0 border-l border-dashed border-ld-slate"
                  style={{ left: `${(reference.value / max) * 100}%` }}
                />
              )}
            </span>
            <span className={`text-right text-[13px] tabular-nums ${strong ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>{fmt(b.value)}</span>
          </li>
        );
      })}
    </ul>
    )}
    {/* stacked cards sit under a section hint that already explains the line */}
    {reference && layout === 'row' && (
      <figcaption className="mt-2 flex items-center gap-2 text-[12px] text-ld-steel">
        <span aria-hidden="true" className="inline-block h-3 border-0 border-l border-dashed border-ld-slate" />
        {reference.label}
      </figcaption>
    )}
  </figure>
);

/** Median THP per experience band as floating range bars on one Rp scale. */
const RangeChart: React.FC<{ active: ExperienceKey; onPick: (k: ExperienceKey) => void }> = ({ active, onPick }) => {
  const max = 24;
  const ticks = [0, 5, 10, 15, 20];
  return (
    <figure className="m-0">
      <div className="flex flex-col gap-1.5">
        {EXPERIENCE_BANDS.map((b) => {
          const on = b.key === active;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => onPick(b.key)}
              aria-pressed={on}
              title={`${b.label}: median ${b.median} (n=${b.n})`}
              className={`grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 px-1 py-1.5 rounded-md border-none text-left cursor-pointer transition-colors ${on ? 'bg-ld-lilac' : 'bg-transparent hover:bg-ld-cloud'}`}
            >
              <span className={`text-[13px] ${on ? 'font-semibold text-ld-onyx' : 'text-ld-graphite'}`}>{b.label}</span>
              <span className="relative h-5 mr-12 sm:mr-14">
                <span
                  className="absolute inset-y-0 rounded-[4px]"
                  style={{ left: `${(b.low / max) * 100}%`, width: `${((b.high - b.low) / max) * 100}%`, background: on ? BAR_STRONG : BAR }}
                />
                <span
                  className={`absolute top-1/2 -translate-y-1/2 pl-2 whitespace-nowrap text-[12px] ${on ? 'font-semibold text-ld-onyx' : 'text-ld-slate'}`}
                  style={{ left: `${(b.high / max) * 100}%` }}
                >
                  {b.low}-{b.high} jt
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-1 mt-1" aria-hidden="true">
        <span />
        <span className="relative h-4 mr-12 sm:mr-14 border-0 border-t border-solid border-ld-frost">
          {ticks.map((t) => (
            <span key={t} className="absolute top-1 -translate-x-1/2 text-[11px] text-ld-steel tabular-nums" style={{ left: `${(t / max) * 100}%` }}>{t}</span>
          ))}
        </span>
      </div>
      <figcaption className="mt-3 text-[12px] text-ld-steel">Median take-home pay per bulan (Rp juta), n={SOURCE.salaryRespondents}. Klik grup untuk melihat penjelasannya.</figcaption>
    </figure>
  );
};

const SourceNote: React.FC<{ n?: number; className?: string }> = ({ n, className = '' }) => (
  <p className={`m-0 text-[12px] text-ld-steel ${className}`}>
    {n ? `n=${n}. ` : ''}Sumber:{' '}
    <a href={SOURCE.url} target="_blank" rel="noopener" onClick={() => track('salary_source_clicked', { placement: 'chart' })} className="text-ld-steel underline decoration-ld-ash underline-offset-2 hover:text-ld-violet">
      ISQA Annual Survey {SURVEY_YEAR}
    </a>
  </p>
);

const NNote: React.FC<{ n?: number; className?: string }> = ({ n, className = '' }) =>
  n ? <p className={`m-0 text-[12px] text-ld-steel ${className}`}>n={n}</p> : null;

/** Phones: compact source card under the hero (the sidebar card sits at the very end there). */
const SourceStrip: React.FC = () => (
  <a
    href={SOURCE.url}
    target="_blank"
    rel="noopener"
    onClick={() => track('salary_source_clicked', { placement: 'hero_strip' })}
    className="lg:hidden mt-4 flex items-center gap-3 p-2.5 rounded-xl border border-ld-frost bg-white no-underline"
  >
    <span className="shrink-0 grid place-items-center w-16 h-12 rounded-lg bg-ld-cloud">
      <img src={SOURCE.ogImage} alt="" referrerPolicy="no-referrer" className="max-h-7 w-auto max-w-[52px] object-contain" />
    </span>
    <span className="min-w-0">
      <span className="block text-[11px] text-ld-steel">Sumber data · {SOURCE.domain}</span>
      <span className="block text-[13px] font-semibold leading-snug text-ld-onyx truncate">{SOURCE.title}</span>
    </span>
    <ExternalLink size={14} aria-hidden="true" className="shrink-0 ml-auto text-ld-fog" />
  </a>
);

/** Link preview of the source page: its og:image (hotlinked) + title + domain. */
const SourcePreview: React.FC<{ placement: string }> = ({ placement }) => {
  const [imageOk, setImageOk] = useState(true);
  return (
    <a
      href={SOURCE.url}
      target="_blank"
      rel="noopener"
      onClick={() => track('salary_source_clicked', { placement: `${placement}_preview` })}
      className="group block overflow-hidden rounded-lg border border-ld-frost bg-white no-underline transition-[border-color,box-shadow] hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
    >
      {imageOk && (
        <span className="flex items-center justify-center h-28 px-6 bg-ld-cloud border-0 border-b border-solid border-ld-frost">
          <img
            src={SOURCE.ogImage}
            alt={`Logo ${SOURCE.publisher}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageOk(false)}
            className="max-h-16 w-auto max-w-full object-contain"
          />
        </span>
      )}
      <span className="block px-3 py-2.5">
        <span className="flex items-center gap-1 text-[11px] text-ld-steel">
          {SOURCE.domain} <ExternalLink size={11} aria-hidden="true" />
        </span>
        <span className="block mt-0.5 text-[13px] font-semibold leading-snug text-ld-onyx group-hover:text-ld-violet">{SOURCE.title}</span>
      </span>
    </a>
  );
};

const CitationCard: React.FC<{ placement: string }> = ({ placement }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SOURCE.citation);
      setCopied(true);
      track('salary_citation_copied', { placement });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className={`${CARD} p-4`}>
      <p className="m-0 mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">Sumber data</p>
      <SourcePreview placement={placement} />
      <p className="m-0 mt-3 text-[13px] leading-relaxed text-ld-slate">
        Oleh komunitas {SOURCE.publisher}. {SOURCE.respondents} responden, {SOURCE.period}.
      </p>
      <p className="m-0 mt-3 p-3 rounded-lg bg-ld-cloud text-[12px] leading-relaxed text-ld-graphite break-words">{SOURCE.citation}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-ld-frost bg-white text-[13px] font-medium text-ld-onyx cursor-pointer hover:bg-ld-cloud"
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span aria-live="polite">{copied ? 'Tersalin' : 'Salin kutipan'}</span>
        </button>
      </div>
    </div>
  );
};

const SalaryPage: React.FC = () => {
  const [band, setBand] = useState<ExperienceKey>('3-5');
  const [stickyRef, stickyStyle] = useStickyTop<HTMLDivElement>();
  const active = EXPERIENCE_BANDS.find((b) => b.key === band)!;

  const pickBand = (k: ExperienceKey) => {
    if (k === band) return;
    setBand(k);
    track('salary_experience_selected', { experience: k });
  };

  const jumps = [
    { id: 'per-pengalaman', label: 'Per pengalaman' },
    { id: 'sebaran', label: 'Sebaran gaji' },
    { id: 'faktor', label: 'Yang memengaruhi' },
    { id: 'kenaikan', label: 'Kenaikan & benefit' },
    { id: 'tren', label: '2024 vs 2026' },
    { id: 'faq', label: 'FAQ' },
    { id: 'metodologi', label: 'Metodologi' },
  ];

  const stats = [
    { value: 'Rp8-11 jt', label: 'median take-home pay per bulan' },
    { value: `${OVERALL_ABOVE_11.value}%`, label: `menerima Rp11 juta ke atas (${OVERALL_ABOVE_11.count} dari ${OVERALL_ABOVE_11.n})` },
    { value: '6+ tahun', label: 'lompatan median terbesar: Rp11-16 juta' },
  ];

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...salarySeo()} jsonLd={salaryJsonLd()} />

      <div className="bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10">
          <Breadcrumb items={[{ label: 'Beranda', to: '/' }, { label: 'Gaji QA' }]} />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-ld-lavender bg-white/80 text-xs font-medium text-ld-violet">
            <GlassChartIcon size={16} />
            Data survey {SURVEY_YEAR}
          </span>
          <h1 className="m-0 mt-4 font-ld-display font-semibold text-[32px] sm:text-[40px] lg:text-[48px] leading-[1.06] tracking-[-0.025em] text-ld-graphite max-w-3xl lg:max-w-none lg:whitespace-nowrap">
            Gaji QA Engineer di Indonesia {SURVEY_YEAR}
          </h1>
          <p className="m-0 mt-4 text-ld-slate text-sm sm:text-base leading-relaxed max-w-2xl">
            Ringkasan data gaji dari {SOURCE.salaryRespondents} praktisi QA di{' '}
            <a href={SOURCE.url} target="_blank" rel="noopener" onClick={() => track('salary_source_clicked', { placement: 'hero' })} className="text-ld-violet underline underline-offset-2">ISQA Annual Survey {SURVEY_YEAR}</a>,
            ditambah apa artinya untuk tiap tahap karier. Angka = take-home pay per bulan, tanpa bonus dan THR.
          </p>
          <ul className="m-0 mt-7 p-0 list-none grid sm:grid-cols-3 sm:gap-3 max-w-4xl rounded-xl border border-ld-frost bg-white sm:border-0 sm:bg-transparent divide-y divide-ld-frost sm:divide-y-0">
            {stats.map((s) => (
              <li key={s.value} className="px-5 py-4 sm:rounded-xl sm:border sm:border-ld-frost sm:bg-white">
                <span className="block font-ld-display text-[26px] sm:text-[32px] font-semibold leading-none tracking-[-0.02em] text-ld-onyx">{s.value}</span>
                <span className="block mt-2 text-[13px] leading-snug text-ld-slate">{s.label}</span>
              </li>
            ))}
          </ul>
          <SourceStrip />
          <JumpNav items={jumps} />
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 pb-16 md:pb-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-14">
        <article className="min-w-0 max-w-3xl flex flex-col gap-14">
          {/* 1. Per experience: the question most readers come with */}
          <section aria-labelledby="per-pengalaman">
            <SectionHeading id="per-pengalaman" title="Gaji QA per lama pengalaman" hint="Pilih pengalamanmu untuk melihat median dan langkah berikutnya." />
            <ChipRow
              label="Lama pengalaman"
              items={EXPERIENCE_BANDS.map((b) => ({ key: b.key, label: b.label }))}
              active={band}
              onPick={(k) => k && pickBand(k)}
            />
            <div className={`${CARD} mt-4 overflow-hidden`}>
              <div className="px-5 sm:px-6 pt-5 pb-4">
                <p className="m-0 text-[13px] text-ld-slate">Median take-home pay, pengalaman {active.label}</p>
                <p className="m-0 mt-1 font-ld-display text-[32px] sm:text-[36px] font-semibold leading-none tracking-[-0.02em] text-ld-onyx">{active.median}<span className="text-base font-medium text-ld-slate"> / bulan</span></p>
                <p className="m-0 mt-2 text-[12px] text-ld-steel">
                  n={active.n} responden{active.n < 30 ? ', grup kecil, baca dengan hati-hati' : ''}
                </p>
              </div>
              <div className="px-5 sm:px-6 py-5 border-0 border-t border-solid border-ld-frost">
                <RangeChart active={band} onPick={pickBand} />
              </div>
              <div className="flex items-start gap-3 px-5 sm:px-6 py-4 bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
                <GlassBulbIcon size={26} className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">Catatan Mentor.QA</p>
                  <p className="m-0 mt-1 text-[15px] leading-relaxed text-ld-onyx">{active.focus}</p>
                  <Link
                    to={active.next.to}
                    onClick={() => trackCta(active.next.target, { experience: active.key })}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1576d6] no-underline hover:underline"
                  >
                    {active.next.label} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
            <SourceNote className="mt-2" />
          </section>

          {/* 2. Distribution */}
          <section aria-labelledby="sebaran">
            <SectionHeading id="sebaran" title="Sebaran gaji QA: median Rp8-11 juta" hint="Persentase responden per rentang take-home pay per bulan." />
            <div className={`${CARD} p-4 sm:p-6`}>
              <div className="sm:hidden">
                <BarList layout="stacked" bars={THP_DISTRIBUTION} max={30} highlight={MEDIAN_BUCKET} caption="Sebaran take-home pay QA per bulan" />
              </div>
              <div className="hidden sm:block">
                <BarList bars={THP_DISTRIBUTION} max={30} highlight={MEDIAN_BUCKET} caption="Sebaran take-home pay QA per bulan" />
              </div>
              <p className="m-0 mt-4 text-[13px] leading-relaxed text-ld-slate">
                Rentang yang ditebalkan memuat median. Lebih dari sepertiga responden (35,8%) masih di bawah Rp8 juta, sementara 12,2% sudah di atas Rp21 juta.
              </p>
            </div>
            <SourceNote n={SOURCE.salaryRespondents} className="mt-2" />
          </section>

          {/* 3. Factors */}
          <section aria-labelledby="faktor">
            <SectionHeading id="faktor" title="Apa yang berhubungan dengan gaji Rp11 juta ke atas" hint={`Persentase responden di tiap grup yang menerima Rp11 juta ke atas. Garis putus-putus = rata-rata semua responden (${OVERALL_ABOVE_11.value}%).`} />
            <div className="grid gap-4 md:grid-cols-2">
              {FACTORS.map((f) => (
                <div key={f.id} className={`${CARD} p-4 sm:p-5 flex flex-col`}>
                  <h3 className="m-0 mb-4 text-[15px] font-semibold text-ld-onyx">{f.title}</h3>
                  <BarList
                    layout="stacked"
                    bars={f.bars}
                    highlight={0}
                    reference={{ value: OVERALL_ABOVE_11.value, label: `Semua responden ${OVERALL_ABOVE_11.value}%` }}
                    caption={`${f.title}: persentase dengan gaji Rp11 juta ke atas`}
                  />
                  {f.note && <p className="m-0 mt-3 text-[12px] leading-relaxed text-ld-slate">{f.note}</p>}
                  <NNote n={f.n} className="mt-auto pt-3" />
                </div>
              ))}
              <div className="flex flex-col gap-3 p-5 rounded-xl bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
                <GlassBulbIcon size={28} />
                <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">Catatan Mentor.QA</p>
                <p className="m-0 text-[14px] leading-relaxed text-ld-onyx">
                  Ini korelasi, bukan sebab-akibat. Tapi polanya konsisten: automation, pengalaman memimpin, dan perusahaan dengan pasar luar negeri lebih sering ada di rentang atas.
                </p>
                <Link
                  to="/qa-simulator"
                  onClick={() => trackCta('practice', { placement: 'factors' })}
                  className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[#1576d6] no-underline hover:underline"
                >
                  Latihan automation & API di QA Simulator <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <SourceNote className="mt-2" />
          </section>

          {/* 4. Raises + benefits */}
          <section aria-labelledby="kenaikan">
            <SectionHeading id="kenaikan" title="Kenaikan gaji dan benefit" />
            <div className="grid gap-4 md:grid-cols-2">
              <div className={`${CARD} p-4 sm:p-5`}>
                <h3 className="m-0 mb-3 text-[15px] font-semibold text-ld-onyx">Kenaikan gaji 12 bulan terakhir</h3>
                <BarList layout="stacked" bars={RAISES} max={40} caption="Kenaikan gaji 12 bulan terakhir" />
                <NNote n={328} className="mt-3" />
              </div>
              <div className={`${CARD} p-4 sm:p-5`}>
                <h3 className="m-0 mb-3 text-[15px] font-semibold text-ld-onyx">Benefit di luar gaji pokok</h3>
                <BarList layout="stacked" bars={BENEFITS} caption="Benefit di luar gaji pokok" />
                <p className="m-0 mt-3 text-[12px] text-ld-slate">Boleh pilih lebih dari satu, jadi total bisa lebih dari 100%.</p>
                <NNote n={329} className="mt-1" />
              </div>
            </div>
            <ul className="m-0 mt-4 p-0 list-none grid gap-3 grid-cols-2 sm:grid-cols-4">
              {[
                { value: `${SATISFACTION.average}/${SATISFACTION.scale}`, label: `rata-rata kepuasan gaji & benefit (n=${SATISFACTION.n})` },
                { value: `${SATISFACTION.low}/${SATISFACTION.scale}`, label: `kepuasan dengan ${SATISFACTION.lowLabel}` },
                { value: `${SATISFACTION.high}/${SATISFACTION.scale}`, label: `kepuasan dengan ${SATISFACTION.highLabel}` },
                { value: '63%', label: 'naik kurang dari 5% atau tidak naik' },
              ].map((m) => (
                <li key={m.label} className={`${CARD} p-4`}>
                  <span className="block font-ld-display text-[24px] font-semibold leading-none text-ld-onyx">{m.value}</span>
                  <span className="block mt-2 text-[13px] leading-snug text-ld-slate">{m.label}</span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-4 text-[14px] leading-relaxed text-ld-graphite">
              Kenaikan tahunan umumnya kecil, jadi pindah kerja dan negosiasi masih jadi jalan utama untuk lompatan besar.
            </p>
            <SourceNote className="mt-2" />
          </section>

          {/* 5. Trend */}
          <section aria-labelledby="tren">
            <SectionHeading id="tren" title="2024 vs 2026" hint="Perbandingan perkiraan: kuesioner 2024 berbeda dari 2026." />
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr className="text-left text-[12px] uppercase tracking-wider text-ld-steel">
                    <th scope="col" className="px-4 sm:px-5 py-3 font-semibold">Indikator</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-right">2024</th>
                    <th scope="col" className="px-4 sm:px-5 py-3 font-semibold text-right">2026</th>
                  </tr>
                </thead>
                <tbody>
                  {TRENDS.map((t) => (
                    <tr key={t.label} className="border-0 border-t border-solid border-ld-frost">
                      <th scope="row" className="px-4 sm:px-5 py-3 text-left font-normal text-ld-graphite">{t.label}</th>
                      <td className="px-4 py-3 text-right tabular-nums text-ld-slate">{t.before}</td>
                      <td className="px-4 sm:px-5 py-3 text-right tabular-nums font-semibold text-ld-onyx">{t.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SourceNote className="mt-2" />
          </section>

          {/* 6. Market + skills */}
          <section aria-labelledby="pasar">
            <SectionHeading id="pasar" title="Pasar kerja dan skill yang dipakai" hint="Konteks di balik angka gaji." />
            <ul className="m-0 p-0 list-none grid gap-3 grid-cols-2 sm:grid-cols-3">
              {MARKET.map((m) => (
                <li key={m.label} className={`${CARD} p-4`}>
                  <span className="block font-ld-display text-[26px] font-semibold leading-none text-ld-onyx tabular-nums">{m.value}</span>
                  <span className="block mt-2 text-[13px] leading-snug text-ld-slate">{m.label}</span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-4 text-[14px] leading-relaxed text-ld-graphite">
              Pasar sedang ketat, jadi bukti kerja ikut menentukan. Siapkan jawaban untuk{' '}
              <Link to="/interview-qa" onClick={() => trackCta('interview', { placement: 'market' })} className="font-semibold text-[#1576d6]">pertanyaan interview QA</Link>{' '}
              dan tunjukkan hasil kerja lewat{' '}
              <Link to="/portfolio" onClick={() => trackCta('portfolio', { placement: 'market' })} className="font-semibold text-[#1576d6]">portfolio QA</Link>.
            </p>
            <SourceNote className="mt-2" />
          </section>

          {/* 7. FAQ */}
          <section aria-labelledby="faq">
            <SectionHeading id="faq" title="Pertanyaan umum soal gaji QA" />
            <FaqAccordion
              className="!mx-0"
              items={SALARY_FAQS.map((f) => ({ q: f.q, a: f.a }))}
              onOpen={(item) => track('faq_opened', { slug: item.q, source: 'salary_page' })}
            />
          </section>

          {/* 8. Method + citation */}
          <section aria-labelledby="metodologi" className="pt-10 border-0 border-t border-solid border-ld-frost">
            <SectionHeading id="metodologi" title="Metodologi dan sumber" />
            <ul className="m-0 pl-5 list-disc marker:text-ld-fog flex flex-col gap-2 text-[14px] leading-relaxed text-ld-graphite">
              {METHOD_NOTES.map((n) => <li key={n}>{n}</li>)}
            </ul>
            <h3 className="m-0 mt-6 mb-2 text-[15px] font-semibold text-ld-onyx">Siapa respondennya</h3>
            <ul className="m-0 pl-5 list-disc marker:text-ld-fog flex flex-col gap-2 text-[14px] leading-relaxed text-ld-graphite">
              {RESPONDENT_FACTS.map((n) => <li key={n}>{n}</li>)}
            </ul>
            <p className="m-0 mt-6 text-[12px] leading-relaxed text-ld-steel">
              Halaman ini merangkum angka agregat yang dipublikasikan ISQA dengan mencantumkan sumber. Grafik digambar ulang oleh Mentor.QA; catatan per tahap karier adalah tafsiran Mentor.QA, bukan bagian dari survey.
              Pertanyaan soal data: {SOURCE.contact}.
            </p>
          </section>
        </article>

        {/* stretches with the article; the simulator banner then stays in view (sticky) */}
        <aside className="flex flex-col gap-4">
          <CitationCard placement="sidebar" />
          {/* sticky pair; useStickyTop keeps its bottom in view on short screens */}
          <div ref={stickyRef} style={stickyStyle} className="flex flex-col gap-4 lg:sticky">
            <PracticeCard page="salary" from="index" />
            <MentorPracticeCard page="salary" from="index" />
          </div>
        </aside>
      </div>

      <ReferenceClosing page="salary" from="index" />
    </div>
  );
};

export default SalaryPage;
