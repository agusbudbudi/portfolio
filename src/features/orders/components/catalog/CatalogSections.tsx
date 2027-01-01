import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, LayoutGrid, ListChecks, Target, Timer } from 'lucide-react';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { GlassBookIcon, GlassChartIcon } from '../../../../components/illustration/GlassProgramIcons';
import { QaCourseIcon, QaSimulatorIcon } from '../../../../components/illustration/ProductIcons';
import { adminWhatsAppUrl } from '../../../../lib/contact';
import { formatRupiah } from '../../../../lib/portfolioReview';
import { catalogFromPrice, type CatalogGroup } from '../../../../lib/productCatalog';
import { CATALOG_FINAL, CATALOG_FREE, CATALOG_GROUP_COPY } from '../../data/catalogContent';
import { trackCatalogCta } from './catalogAnalytics';
import { OFFER_ICON } from './offerIcons';

// The smaller /produk sections, in page order: fact rail, comparison, how
// buying works, free path, closing band. Copy lives in data/catalogContent.ts.

// ---- Fact rail -------------------------------------------------------------

/** Real numbers only: what the catalog holds and the service rules it states. */
export const CatalogFactRail: React.FC<{ groups: CatalogGroup[] }> = ({ groups }) => {
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const from = catalogFromPrice(groups);
  const has = (offer: CatalogGroup['offer']) => groups.some((g) => g.offer === offer);
  const facts = [
    { big: String(count), small: 'produk untuk persiapan kerja QA' },
    ...(from !== null ? [{ big: formatRupiah(from).replace(/\.000$/, 'rb'), small: 'harga mulai dari produk termurah' }] : []),
    ...(has('portfolio_review') ? [{ big: '3 hari', small: 'kerja, review portfolio dikirim mentor' }] : []),
    ...(has('mentoring') ? [{ big: '60 mnt', small: 'per sesi 1-on-1 lewat video call' }] : []),
  ];
  if (count === 0) return null;
  return (
    <section aria-label="Fakta produk" className="border-b border-ld-frost bg-ld-canvas font-ld-sans">
      <ul className={`m-0 mx-auto grid max-w-[1200px] list-none grid-cols-2 gap-x-6 gap-y-5 px-4 py-6 sm:px-6 lg:py-8 ${facts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {facts.map((f) => (
          <li key={f.small} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="whitespace-nowrap text-3xl font-semibold leading-none tracking-[-0.03em] text-ld-onyx tabular-nums sm:text-[40px]">{f.big}</span>
            <span className="text-[13px] leading-snug text-ld-slate sm:text-sm">{f.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

// ---- Comparison ------------------------------------------------------------

const COMPARE_ROWS = [
  { label: 'Format', key: 'format', Icon: LayoutGrid },
  { label: 'Hasil', key: 'time', Icon: Timer },
  { label: 'Syarat', key: 'needs', Icon: ListChecks },
  { label: 'Cocok kalau', key: 'bestFor', Icon: Target },
] as const;

/** "Tidak ada" reads as a plus here: a green chip instead of plain text. */
const CompareValue: React.FC<{ value: string }> = ({ value }) => (
  value === 'Tidak ada'
    ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[13px] font-semibold text-emerald-700 ring-1 ring-emerald-200"><Check size={14} strokeWidth={2.5} aria-hidden="true" />Tanpa syarat</span>
    : <>{value}</>
);

const compareCta = 'inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white text-sm font-semibold text-ld-graphite no-underline ring-1 ring-ld-ash transition-colors hover:text-ld-violet hover:ring-ld-violet/50';

/** "Mana yang cocok?": one column per group on the page. Table on md+, cards on phones. */
export const CatalogCompareSection: React.FC<{ groups: CatalogGroup[] }> = ({ groups }) => {
  if (groups.length < 2) return null;
  return (
    <section id="bandingkan" aria-labelledby="bandingkan-title" className="scroll-mt-16 bg-ld-cloud py-12 font-ld-sans md:py-24">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="mb-8 text-center sm:mb-12">
          <h2 id="bandingkan-title" className="mb-4 text-3xl font-semibold tracking-[-0.02em] text-ld-graphite sm:text-4xl">Mana yang Cocok?</h2>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-ld-slate">Formatnya beda-beda. Bandingkan dulu sebelum memilih.</p>
        </div>

        {/* md+: table */}
        <div className="hidden overflow-hidden rounded-3xl bg-white ring-1 ring-ld-frost md:block">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="bg-gradient-to-b from-ld-lilac/50 to-white">
                <th scope="col" className="w-[19%] p-6 align-bottom">
                  <span className="text-sm font-medium text-ld-steel">Bandingkan</span>
                </th>
                {groups.map((g) => {
                  const copy = CATALOG_GROUP_COPY[g.offer];
                  const Icon = OFFER_ICON[g.offer];
                  return (
                    <th key={g.offer} scope="col" className="border-l border-ld-frost p-6 align-top font-normal">
                      <Icon size={40} />
                      <span className="mt-3 block text-lg font-semibold tracking-[-0.01em] text-ld-onyx">{copy.compare.label}</span>
                      <span className="block text-sm text-ld-slate">{copy.title}</span>
                      <span className="mt-4 block text-xs text-ld-steel">Mulai dari</span>
                      <span className="block text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ld-onyx tabular-nums">{formatRupiah(g.fromPrice)}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map(({ label, key, Icon }) => (
                <tr key={key} className="border-t border-ld-frost">
                  <th scope="row" className="p-6 align-top">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-ld-graphite">
                      <Icon size={16} aria-hidden="true" className="text-ld-steel" />
                      {label}
                    </span>
                  </th>
                  {groups.map((g) => (
                    <td key={g.offer} className="border-l border-ld-frost p-6 align-top text-[15px] leading-relaxed text-ld-graphite">
                      <CompareValue value={CATALOG_GROUP_COPY[g.offer].compare[key]} />
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-ld-frost">
                <td className="p-6" />
                {groups.map((g) => (
                  <td key={g.offer} className="border-l border-ld-frost p-6">
                    <a href={`#${CATALOG_GROUP_COPY[g.offer].anchor}`} onClick={() => trackCatalogCta('compare', 'group', { offer: g.offer })} className={compareCta}>
                      Lihat pilihan <ArrowRight size={15} aria-hidden="true" />
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* phones: one card per group */}
        <ul className="m-0 flex list-none flex-col gap-4 p-0 md:hidden">
          {groups.map((g) => {
            const copy = CATALOG_GROUP_COPY[g.offer];
            const Icon = OFFER_ICON[g.offer];
            return (
              <li key={g.offer} className="overflow-hidden rounded-2xl bg-white ring-1 ring-ld-frost">
                <div className="flex items-center gap-3 bg-gradient-to-b from-ld-lilac/50 to-white p-5 pb-4">
                  <Icon size={40} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-ld-onyx">{copy.compare.label}</span>
                    <span className="block text-[13px] text-ld-slate">{copy.title}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[11px] text-ld-steel">Mulai dari</span>
                    <span className="block text-xl font-semibold tracking-[-0.02em] text-ld-onyx tabular-nums">{formatRupiah(g.fromPrice)}</span>
                  </span>
                </div>
                <dl className="m-0 flex flex-col gap-3 px-5 pb-5 text-sm">
                  {COMPARE_ROWS.map(({ label, key, Icon: RowIcon }) => (
                    <div key={key} className="grid grid-cols-[112px_minmax(0,1fr)] gap-3">
                      <dt className="flex items-center gap-1.5 self-start text-ld-steel">
                        <RowIcon size={14} aria-hidden="true" />
                        {label}
                      </dt>
                      <dd className="m-0 leading-relaxed text-ld-graphite"><CompareValue value={copy.compare[key]} /></dd>
                    </div>
                  ))}
                </dl>
                <div className="px-5 pb-5">
                  <a href={`#${copy.anchor}`} onClick={() => trackCatalogCta('compare', 'group', { offer: g.offer })} className={compareCta}>
                    Lihat pilihan <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

// ---- Free path -------------------------------------------------------------

const FREE_ART = {
  course: { Icon: QaCourseIcon, band: 'bg-[linear-gradient(140deg,#1576d6_0%,#3b9eff_60%,#6fbaff_100%)]' },
  simulator: { Icon: QaSimulatorIcon, band: 'bg-[linear-gradient(140deg,#272835_0%,#2f3550_60%,#3b5b8f_100%)]' },
};
const FREE_TARGET = { course: 'qa_course', simulator: 'qa_simulator' } as const;

/** Two program tiles (Belajar → Praktik) on the light canvas, unlike the dark closing band. */
export const CatalogFreeBand: React.FC = () => (
  <section aria-labelledby="gratis-title" className="bg-ld-canvas py-12 font-ld-sans md:py-24">
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 sm:mb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Gratis selamanya</span>
          <h2 id="gratis-title" className="m-0 mt-3 text-3xl font-semibold tracking-[-0.02em] text-ld-graphite sm:text-4xl">{CATALOG_FREE.title}</h2>
        </div>
        <p className="m-0 max-w-md text-base leading-relaxed text-ld-slate">{CATALOG_FREE.description}</p>
      </div>

      <ol className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 lg:gap-6">
        {CATALOG_FREE.items.map((item, i) => {
          const art = FREE_ART[item.key];
          return (
            <li key={item.key} className="min-w-0">
              <Link
                to={item.to}
                onClick={() => trackCatalogCta('free', FREE_TARGET[item.key])}
                className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white no-underline ring-1 ring-ld-frost transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgba(30,27,75,0.3)] motion-reduce:hover:translate-y-0"
              >
                <div className={`relative flex items-center justify-between gap-4 overflow-hidden px-6 py-6 sm:px-7 ${art.band}`}>
                  <PixelMosaic variant="white" className="pointer-events-none absolute -right-6 -top-4 opacity-20" style={{ width: 220 }} />
                  <span className="relative text-sm font-medium text-white/80">Langkah {i + 1} · {item.step}</span>
                  <span className="relative rounded-2xl bg-white p-2 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)]">
                    <art.Icon size={44} />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <h3 className="m-0 text-xl font-semibold tracking-[-0.01em] text-ld-onyx">{item.title}</h3>
                  <p className="m-0 mt-1.5 text-[15px] leading-relaxed text-ld-slate">{item.description}</p>
                  <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
                    {item.facts.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-ld-graphite">
                        <Check size={16} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-ld-violet">
                    {item.cta}
                    <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  </section>
);

// ---- FAQ header (LandingFaqSection, /kerjasama layout) --------------------

export const CatalogFaqHeader: React.FC = () => (
  <div className="lg:sticky lg:top-24">
    <h2 className="mb-4 text-3xl font-semibold tracking-[-0.02em] text-ld-graphite sm:text-4xl">Pertanyaan Seputar Pembelian</h2>
    <p className="m-0 max-w-md text-base leading-relaxed text-ld-slate">Pembayaran, akses, pembatalan, dan refund.</p>
    <div className="mt-8 max-w-md rounded-xl bg-ld-cloud p-5">
      <p className="m-0 text-sm font-semibold text-ld-onyx">Pertanyaanmu belum terjawab?</p>
      <p className="m-0 mt-1 text-sm leading-relaxed text-ld-slate">Tanya langsung, kami balas secepatnya.</p>
      <a
        href={adminWhatsAppUrl(CATALOG_FINAL.whatsappText)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackCatalogCta('faq', 'whatsapp')}
        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-ld-ash bg-white px-4 text-sm font-medium text-ld-graphite no-underline transition-colors hover:border-ld-steel hover:text-ld-onyx"
      >
        <WhatsAppIcon size={16} />
        Chat via WhatsApp
      </a>
    </div>
  </div>
);

// ---- Closing band ----------------------------------------------------------

/** Copy on the left, a shortcut card rising from the band's bottom edge (like /kerjasama's). */
export const CatalogFinalCta: React.FC<{ hasCompare: boolean }> = ({ hasCompare }) => {
  const sc = CATALOG_FINAL.shortcuts;
  const row = 'group flex items-center gap-4 py-4 no-underline';
  const arrow = <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-ld-fog transition-colors group-hover:text-ld-violet" />;
  const text = (t: { title: string; description: string }) => (
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-ld-onyx">{t.title}</span>
      <span className="block text-[13px] text-ld-slate">{t.description}</span>
    </span>
  );
  return (
    <section className="relative overflow-hidden bg-ld-midnight pt-16 font-ld-sans md:pt-24">
      <PixelMosaic variant="white" className="pointer-events-none absolute right-4 top-8 opacity-30 sm:right-10" style={{ width: 'min(46vw, 420px)' }} />
      <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-end gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16">
        <div className="lg:self-center lg:pb-24">
          <h2 className="m-0 mb-4 text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.025em] text-white sm:text-4xl lg:text-5xl">{CATALOG_FINAL.title}</h2>
          <p className="m-0 mb-8 max-w-lg text-base leading-relaxed text-ld-fog sm:text-lg">{CATALOG_FINAL.description}</p>
          <a
            href={adminWhatsAppUrl(CATALOG_FINAL.whatsappText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackCatalogCta('final', 'whatsapp')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-ld-violet px-6 py-3.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#1f87e6]"
          >
            <WhatsAppIcon size={18} />
            Tanya via WhatsApp
          </a>
        </div>

        <div className="mx-auto w-full max-w-[440px] rounded-t-3xl bg-white p-6 pb-8 shadow-[0_-20px_60px_-30px_rgba(59,158,255,0.6)] sm:p-7 lg:mx-0">
          <p className="m-0 text-sm font-medium text-ld-steel">{CATALOG_FINAL.cardTitle}</p>
          <ul className="m-0 mt-2 list-none divide-y divide-ld-frost p-0">
            {hasCompare && (
              <li>
                <a href="#bandingkan" onClick={() => trackCatalogCta('final', 'compare')} className={row}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ld-cloud"><GlassChartIcon size={30} /></span>
                  {text(sc.compare)}
                  {arrow}
                </a>
              </li>
            )}
            <li>
              <a href={adminWhatsAppUrl(CATALOG_FINAL.whatsappText)} target="_blank" rel="noopener noreferrer" onClick={() => trackCatalogCta('final', 'whatsapp')} className={row}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#25D366] text-white"><WhatsAppIcon size={22} /></span>
                {text(sc.whatsapp)}
                {arrow}
              </a>
            </li>
            <li>
              <Link to="/faq#produk" onClick={() => trackCatalogCta('final', 'faq')} className={row}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ld-cloud"><GlassBookIcon size={30} /></span>
                {text(sc.faq)}
                {arrow}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
