import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Eye, ListOrdered, Lock, ShieldCheck } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import EmptyState from '../admin/components/shared/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import EmptyInboxIllustration from '../../components/illustration/EmptyInboxIllustration';
import { KitIcon } from '../../components/illustration/ProductIcons';
import {
  GlassChatIcon, GlassChecklistIcon, GlassDocIcon, GlassLinkIcon, GlassSimulatorIcon, type GlassIconProps,
} from '../../components/illustration/GlassProgramIcons';
import { formatDateWib } from '../../lib/orders';
import { KIT_COUNT_UNITS, KIT_SECTION_LABELS } from '../../lib/kitValidation';
import { fetchKitOutline, fetchKitSection, fetchMyKits, KitLockedError } from './lib/kitsApi';
import { useKitProgress, type KitProgress } from './lib/kitProgress';
import { KitSectionBody } from './components/KitSectionViews';
import InfoButton from './components/InfoButton';
import type { KitLockedInfo, KitOutline, KitOutlineSection, KitSectionKind, KitSectionView, MyKit } from '../../types/kit';

// Kit Saya (/dashboard/kit) and the kit reader (/dashboard/kit/:slug[?bagian=<id>]).
// The reader opens on a table of contents with progress, then one section per
// page. Content comes from /api/kits one section at a time, only for the buyer
// (or an admin previewing). Name + email watermark and copy blocking are
// friction only; the protection is server side.

const BASE = '/dashboard/kit';

const KIND_ICON: Record<KitSectionKind, React.FC<GlassIconProps>> = {
  qa: GlassChatIcon,
  links: GlassLinkIcon,
  files: GlassDocIcon,
  guide: GlassChecklistIcon,
  worked_project: GlassSimulatorIcon,
};

/** The dark band at the top of kit pages: the paid, personal feel. */
const HERO = 'relative overflow-hidden bg-ld-midnight text-white bg-[radial-gradient(ellipse_80%_120%_at_100%_0%,rgba(59,158,255,0.38),transparent_60%),radial-gradient(ellipse_60%_80%_at_0%_100%,rgba(99,102,241,0.25),transparent_65%)]';

// ---- list --------------------------------------------------------------------

/** Totals per kind in a fixed order, questions first: "30 pertanyaan", "6 tugas project", … */
const STAT_UNIT: Record<KitSectionKind, string> = { qa: 'pertanyaan', worked_project: 'tugas project', guide: 'langkah panduan', links: 'template', files: 'file PDF' };
const STAT_ORDER: KitSectionKind[] = ['qa', 'worked_project', 'guide', 'links', 'files'];
function kitStats(counts: Partial<Record<KitSectionKind, number>>): string[] {
  return STAT_ORDER.filter((k) => (counts[k] ?? 0) > 0).map((k) => `${counts[k]} ${STAT_UNIT[k]}`);
}

/** ISO time → date in WIB (YYYY-MM-DD). */
const wibDay = (iso: string) => new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 10);

const KitCard: React.FC<{ kit: MyKit }> = ({ kit }) => {
  const locked = !!kit.availableFrom;
  const stats = kitStats(kit.counts);
  return (
    <Link
      to={`${BASE}/${kit.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-ld-frost bg-white no-underline shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgba(30,27,75,0.22)] focus-visible:outline-2 focus-visible:outline-ld-violet"
    >
      <div className={`${HERO} p-5`}>
        <div className="flex items-start justify-between gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${locked ? 'border border-white/20 bg-white/10 text-white/90 backdrop-blur' : 'bg-emerald-500 text-white'}`}>
            {locked ? <><Lock size={12} aria-hidden="true" /> Dibuka {formatDateWib(kit.availableFrom!)}</> : <><Check size={12} aria-hidden="true" /> Siap dibaca</>}
          </span>
          <KitIcon size={44} />
        </div>
        <p className="m-0 mt-5 text-xs font-medium text-white/60">Kit digital · {kit.sectionCount} bagian</p>
        <h3 className="m-0 mt-1 text-lg font-semibold leading-snug tracking-[-0.01em] text-white">{kit.title}</h3>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {kit.description && <p className="m-0 text-sm leading-relaxed text-ld-slate line-clamp-2">{kit.description}</p>}
        {stats.length > 0 && (
          <ul className="m-0 mt-4 p-0 list-none flex flex-wrap gap-1.5" aria-label="Isi kit">
            {stats.map((st) => <li key={st} className="rounded-md bg-ld-cloud px-2 py-1 text-xs font-medium text-ld-graphite">{st}</li>)}
          </ul>
        )}
        <div className="mt-auto pt-5" />
        <div className="flex items-center justify-between gap-3 border-t border-ld-frost pt-4">
          <span className="text-xs text-ld-slate">Dibeli {formatDateWib(wibDay(kit.purchasedAt))}</span>
          {locked ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-ld-frost px-3.5 py-2 text-sm font-semibold text-ld-graphite transition-colors group-hover:bg-ld-cloud">Lihat detail <ChevronRight size={15} aria-hidden="true" /></span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-ld-midnight px-3.5 py-2 text-sm font-semibold text-white transition-colors group-hover:bg-ld-onyx">
              Buka kit <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const KitList: React.FC<{ token: string }> = ({ token }) => {
  const [kits, setKits] = useState<MyKit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchMyKits(token)
      .then((list) => { if (!cancelled) setKits(list); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat kit.'); });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <DashboardCard icon={<KitIcon size={44} />} title="Kit Saya">
      {!kits && !error && <LoadingState label="Memuat kit…" />}
      {error && <p className="m-0 text-sm text-red-600">{error}</p>}
      {kits && kits.length === 0 && (
        <EmptyState
          illustration={<EmptyInboxIllustration />}
          title="Belum ada kit"
          description={<>Kit yang kamu beli akan muncul di sini. <Link to="/produk/interview-kit" className="font-medium text-ld-violet">Lihat QA Interview Kit</Link></>}
        />
      )}
      {kits && kits.length > 0 && (
        <ul className="m-0 p-0 list-none grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kits.map((k) => <li key={k.slug}><KitCard kit={k} /></li>)}
        </ul>
      )}
    </DashboardCard>
  );
};

// ---- watermark ---------------------------------------------------------------

/** Tiled, rotated name + email over the content; does not block clicks. */
const Watermark: React.FC<{ text: string }> = ({ text }) => {
  const url = useMemo(() => {
    const safe = text.replace(/[<>&"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="260"><text x="20" y="150" transform="rotate(-24 220 130)" font-family="Inter, sans-serif" font-size="12" fill="rgba(36,41,51,0.035)">${safe}</text></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }, [text]);
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 print:hidden" style={{ backgroundImage: url, backgroundRepeat: 'repeat' }} />;
};

// ---- progress helpers ----------------------------------------------------------

const PREFIX: Partial<Record<KitSectionKind, string>> = { qa: 'qa', worked_project: 'wp', guide: 'guide' };

function sectionProgress(s: KitOutlineSection, progress: KitProgress): { done: number; total: number } {
  const prefix = PREFIX[s.kind];
  if (!prefix || s.itemIds.length === 0) return { done: progress.has(`sec:${s.id}`) ? 1 : 0, total: 1 };
  return { done: progress.count(s.itemIds.map((id) => `${prefix}:${id}`)), total: s.itemIds.length };
}

const ProgressBar: React.FC<{ value: number; tone?: 'light' | 'dark' }> = ({ value, tone = 'light' }) => (
  <div className={`h-1.5 overflow-hidden rounded-full ${tone === 'dark' ? 'bg-white/15' : 'bg-ld-frost'}`} aria-hidden="true">
    <div className={`h-full rounded-full transition-[width] duration-500 ${value >= 1 ? 'bg-emerald-400' : tone === 'dark' ? 'bg-white' : 'bg-ld-violet'}`} style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} />
  </div>
);

// ---- reader ------------------------------------------------------------------

const LockedView: React.FC<{ info: KitLockedInfo }> = ({ info }) => (
  <EmptyState
    illustration={<EmptyInboxIllustration />}
    title={info.error === 'not_yet' ? 'Kit belum dibuka' : 'Kit ini khusus pembeli'}
    description={info.error === 'not_yet'
      ? <>Kit pre-order ini bisa dibuka mulai {formatDateWib(info.availableFrom ?? '')}. Kami juga kirim email saat sudah siap.</>
      : <>Hanya akun yang membeli kit ini yang bisa membukanya.{info.productSlug && <> <Link to={`/produk/${info.productSlug}`} className="font-medium text-ld-violet">Lihat produknya</Link></>}</>}
  />
);

/** In a section the banner carries that section's title, with the kit's name small above it. */
interface HeroSection { index: number; total: number; kind: KitSectionKind; title: string; intro?: string }

const KitHero: React.FC<{ outline: KitOutline; progress: KitProgress; onBack: () => void; section?: HeroSection | null }> = ({ outline, progress, onBack, section }) => {
  const compact = !!section;
  const parts = outline.sections.map((s) => sectionProgress(s, progress));
  const done = parts.reduce((n, p) => n + p.done, 0);
  const total = parts.reduce((n, p) => n + p.total, 0) || 1;
  // Added up per kind: "30 pertanyaan · 6 tugas · 20 langkah panduan · 2 template".
  const totals = new Map<KitSectionKind, number>();
  outline.sections.forEach((s) => totals.set(s.kind, (totals.get(s.kind) ?? 0) + s.count));
  const stats = kitStats(Object.fromEntries(totals));
  const who = [outline.licensee.name, outline.licensee.email].filter(Boolean).join(' · ');
  return (
    // Flush under the dashboard header, full width of the main column (cancels main's p-3 md:p-4, like DashboardBanner).
    <header className={`${HERO} -mx-3 md:-mx-4 -mt-3 md:-mt-4 px-4 md:px-8 ${compact ? 'py-4 md:py-5' : 'py-6 md:py-9'}`}>
      <div className="flex items-start gap-3">
        <button type="button" onClick={onBack} aria-label="Kembali" className="-ml-1 mt-0.5 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer border-none bg-transparent">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          {section ? (
            <>
              <p className="m-0 text-[13px] font-medium text-white/60">{outline.title}</p>
              <h2 className="m-0 mt-1 flex items-center gap-2 text-xl md:text-2xl font-semibold leading-snug tracking-[-0.02em] text-white">
                {section.title}
                {section.intro && <span className="text-white/70 [&_button]:text-white/60 [&_button:hover]:bg-white/10 [&_button:hover]:text-white"><InfoButton title={section.title} body={section.intro} /></span>}
              </h2>
              <p className="m-0 mt-1 text-[13px] text-white/60">Bagian {section.index + 1} dari {section.total} · {KIT_SECTION_LABELS[section.kind]}</p>
            </>
          ) : (
            <h2 className="m-0 text-2xl md:text-[32px] leading-tight font-semibold tracking-[-0.02em] text-white">{outline.title}</h2>
          )}
          {!compact && outline.description && <p className="m-0 mt-2 max-w-2xl text-[15px] leading-relaxed text-white/75">{outline.description}</p>}
          {!compact && (
            <p className="m-0 mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/80">
              {stats.map((s) => <span key={s} className="inline-flex items-center gap-1.5"><Check size={14} className="text-emerald-300" aria-hidden="true" /> {s}</span>)}
            </p>
          )}
        </div>
        {section
          ? React.createElement(KIND_ICON[section.kind], { size: 48, className: 'hidden sm:block shrink-0' })
          : <KitIcon size={56} className="hidden sm:block shrink-0" />}
      </div>
      {/* Indented to line up with the title (back button width + gap). */}
      <div className={`${compact ? 'mt-3' : 'mt-6'} pl-[38px] flex flex-wrap items-center gap-x-6 gap-y-3`}>
        <div className="flex-1 min-w-[200px]">
          <div className="mb-1.5 flex items-baseline justify-between text-xs text-white/70">
            <span>Progres belajar</span>
            <span className="font-semibold text-white">{Math.round((done / total) * 100)}%</span>
          </div>
          <ProgressBar value={done / total} tone="dark" />
        </div>
        <p className="m-0 inline-flex items-center gap-1.5 text-xs text-white/60">
          <ShieldCheck size={13} aria-hidden="true" /> Lisensi pribadi untuk {who || 'akunmu'}
        </p>
      </div>
    </header>
  );
};

/** Table of contents: one card per section with its progress. */
const KitOverview: React.FC<{ outline: KitOutline; progress: KitProgress; onOpen: (id: string) => void }> = ({ outline, progress, onOpen }) => {
  const firstUnfinished = outline.sections.find((s) => { const p = sectionProgress(s, progress); return p.done < p.total; });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="m-0 flex items-center gap-1.5 text-xl font-semibold tracking-[-0.01em] text-ld-onyx">
            Isi kit
            <InfoButton title="Cara memakai kit" body={'Kerjakan bagian secara berurutan, atau buka dulu yang paling kamu butuhkan.\n\nTandai yang sudah kamu pelajari. Progres tersimpan di browser ini, jadi di perangkat lain progres mulai dari awal.'} />
          </h3>
        </div>
        {firstUnfinished && (
          <button type="button" onClick={() => onOpen(firstUnfinished.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-ld-violet px-4 py-2.5 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6]">
            Lanjutkan: {firstUnfinished.title} <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <ol className="m-0 p-0 list-none grid gap-3 md:grid-cols-2">
        {outline.sections.map((s, i) => {
          const Icon = KIND_ICON[s.kind];
          const p = sectionProgress(s, progress);
          const complete = p.done >= p.total;
          const cta = complete ? 'Buka lagi' : p.done > 0 ? 'Lanjutkan' : 'Mulai';
          return (
            <li key={s.id}>
              <button type="button" onClick={() => onOpen(s.id)} className="group flex h-full w-full flex-col gap-5 rounded-xl border border-ld-frost bg-white p-5 md:p-6 text-left cursor-pointer transition-shadow hover:shadow-[0_12px_32px_rgba(30,27,75,0.08)]">
                <div className="flex items-start gap-3.5">
                  <Icon size={48} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="m-0 text-[13px] font-medium text-ld-steel">Bagian {i + 1} · {KIT_SECTION_LABELS[s.kind]}</p>
                    <p className="m-0 mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ld-onyx">{s.title}</p>
                    {s.intro && <p className="m-0 mt-1 text-sm leading-relaxed text-ld-slate line-clamp-2">{s.intro}</p>}
                  </div>
                  {complete && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={15} strokeWidth={3} aria-label="Selesai" /></span>}
                </div>
                <div className="mt-auto flex items-center gap-3">
                  <div className="flex-1"><ProgressBar value={p.done / p.total} /></div>
                  <span className="text-xs tabular-nums text-ld-slate">
                    {PREFIX[s.kind] && s.itemIds.length ? `${p.done}/${p.total} ${KIT_COUNT_UNITS[s.kind]}` : `${s.count} ${KIT_COUNT_UNITS[s.kind]}`}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-ld-violet">{cta}<ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

const KitReader: React.FC<{ slug: string; token: string }> = ({ slug, token }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const activeId = params.get('bagian');
  const [outline, setOutline] = useState<KitOutline | null>(null);
  const [locked, setLocked] = useState<KitLockedInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sections, setSections] = useState<Record<string, KitSectionView | 'error'>>({});

  useEffect(() => {
    let cancelled = false;
    fetchKitOutline(slug, token)
      .then((o) => { if (!cancelled) setOutline(o); })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof KitLockedError) setLocked(err.info);
        else setError(err instanceof Error ? err.message : 'Gagal memuat kit.');
      });
    return () => { cancelled = true; };
  }, [slug, token]);

  useEffect(() => {
    if (!activeId || sections[activeId]) return;
    let cancelled = false;
    fetchKitSection(slug, activeId, token)
      .then((s) => { if (!cancelled) setSections((m) => ({ ...m, [activeId]: s })); })
      .catch(() => { if (!cancelled) setSections((m) => ({ ...m, [activeId]: 'error' })); });
    return () => { cancelled = true; };
  }, [activeId, sections, slug, token]);

  if (locked) return <DashboardCard onBack={() => navigate(BASE)} icon={<KitIcon size={44} />} title="Kit"><LockedView info={locked} /></DashboardCard>;
  if (error) return <DashboardCard onBack={() => navigate(BASE)} title="Kit"><p className="m-0 text-sm text-red-600">{error}</p></DashboardCard>;
  if (!outline) return <LoadingState label="Memuat kit…" />;
  return <KitReaderBody slug={slug} token={token} outline={outline} activeId={activeId} sections={sections} setParams={setParams} />;
};

const KitReaderBody: React.FC<{
  slug: string; token: string; outline: KitOutline; activeId: string | null;
  sections: Record<string, KitSectionView | 'error'>; setParams: ReturnType<typeof useSearchParams>[1];
}> = ({ slug, token, outline, activeId, sections, setParams }) => {
  const navigate = useNavigate();
  const progress = useKitProgress(outline.id, outline.licensee.email || 'me');
  const open = (id: string | null) => {
    setParams(id ? { bagian: id } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const idx = outline.sections.findIndex((s) => s.id === activeId);
  const current = idx >= 0 ? outline.sections[idx] : null;
  const view = current ? sections[current.id] : undefined;
  const watermark = [outline.licensee.name, outline.licensee.email, outline.licensee.orderCode].filter(Boolean).join(' · ');
  const block = (e: React.SyntheticEvent) => e.preventDefault();

  return (
    <div className="flex flex-col gap-4">
      <KitHero
        outline={outline}
        progress={progress}
        onBack={() => (current ? open(null) : navigate(BASE))}
        section={current ? { index: idx, total: outline.sections.length, kind: current.kind, title: current.title, intro: current.intro } : null}
      />

      {!current && <KitOverview outline={outline} progress={progress} onOpen={open} />}

      {/* Admin preview: a floating note, so the page itself looks exactly like the buyer's. */}
      {outline.preview && (
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 print:hidden">
          <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-ld-onyx/90 px-4 py-2 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(15,23,42,0.25)] backdrop-blur">
            <Eye size={14} aria-hidden="true" /> Pratinjau admin · tampilan sama seperti pembeli, akses tidak dicatat
          </span>
        </div>
      )}

      {current && (
        <section className="flex flex-col gap-4">
          {/* Section switcher */}
          <nav aria-label="Bagian kit" className="sticky top-16 z-20 -mx-3 md:-mx-4 -mt-5 flex items-stretch overflow-x-auto border-b border-ld-frost/70 bg-white/95 px-3 md:px-6 backdrop-blur">
            <button type="button" onClick={() => open(null)} className="shrink-0 inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm font-medium text-ld-slate cursor-pointer bg-transparent hover:text-ld-onyx">
              <ListOrdered size={16} aria-hidden="true" /> Daftar isi
            </button>
            <span aria-hidden="true" className="my-3 mx-1 w-px shrink-0 bg-ld-frost" />
            {outline.sections.map((s, i) => {
              const p = sectionProgress(s, progress);
              const active = s.id === current.id;
              const complete = p.done >= p.total;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  onClick={() => open(s.id)}
                  className={`shrink-0 inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm cursor-pointer bg-transparent transition-colors ${active ? 'border-ld-violet font-semibold text-ld-onyx' : 'border-transparent text-ld-slate hover:text-ld-onyx'}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${complete ? 'bg-emerald-500 text-white' : active ? 'bg-ld-violet text-white' : 'bg-ld-cloud text-ld-steel'}`}>
                    {complete ? <Check size={12} strokeWidth={3} aria-label="Selesai" /> : i + 1}
                  </span>
                  <span className="whitespace-nowrap">{s.title}</span>
                  {!complete && p.done > 0 && <span className="text-xs font-normal tabular-nums text-ld-steel">{p.done}/{p.total}</span>}
                </button>
              );
            })}
          </nav>

          <div className="relative min-w-0 select-none print:hidden" onCopy={block} onCut={block} onContextMenu={block} onDragStart={block}>
            <Watermark text={watermark} />
            {!view && <LoadingState label="Memuat…" />}
            {view === 'error' && <p className="m-0 text-sm text-red-600">Bagian ini gagal dimuat. Muat ulang halaman.</p>}
            {view && view !== 'error' && <KitSectionBody slug={slug} section={view} token={token} progress={progress} />}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-ld-frost pt-5">
            {idx > 0 && (
              <button type="button" onClick={() => open(outline.sections[idx - 1].id)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-3.5 py-2 text-sm text-ld-graphite cursor-pointer">
                <ArrowLeft size={15} aria-hidden="true" /> {outline.sections[idx - 1].title}
              </button>
            )}
            <span className="flex-1" />
            {idx < outline.sections.length - 1 ? (
              <button type="button" onClick={() => open(outline.sections[idx + 1].id)} className="inline-flex items-center gap-1.5 rounded-lg bg-ld-violet px-4 py-2.5 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6]">
                Bagian berikutnya: {outline.sections[idx + 1].title} <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={() => open(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-ld-frost bg-white px-4 py-2.5 text-sm font-medium text-ld-graphite cursor-pointer">
                Kembali ke daftar isi
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

const KitsDashboardTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const slug = location.pathname.replace(/^\/dashboard\/kit\/?/, '').split('/')[0] || null;
  if (!token) return null;
  return slug ? <KitReader key={slug} slug={slug} token={token} /> : <KitList token={token} />;
};

export default KitsDashboardTab;
