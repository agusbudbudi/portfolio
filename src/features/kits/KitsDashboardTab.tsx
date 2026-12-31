import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Download, ExternalLink, Lock } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../store/useSnackbarStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import EmptyState from '../admin/components/shared/EmptyState';
import StatusBadge from '../admin/components/shared/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyInboxIllustration from '../../components/illustration/EmptyInboxIllustration';
import { KitIcon } from '../../components/illustration/ProductIcons';
import Markdown from '../qa-simulator/components/Markdown';
import { track } from '../../lib/analytics';
import { formatDateWib } from '../../lib/orders';
import { formatFileSize, KIT_SECTION_LABELS } from '../../lib/kitValidation';
import { fetchKitFileLink, fetchKitOutline, fetchKitSection, fetchMyKits, KitLockedError } from './lib/kitsApi';
import type { KitLockedInfo, KitOutline, KitSectionView, KitWorkedProject, MyKit } from '../../types/kit';

// Kit Saya (/dashboard/kit) and the kit reader (/dashboard/kit/:slug).
// Content comes from /api/kits one section at a time, only for the buyer (or
// an admin previewing). The page carries the buyer's name and email as a faint
// watermark and blocks casual copying; the real protection is server side.

const BASE = '/dashboard/kit';

const LEVEL_LABEL = { junior: 'Junior', mid: 'Mid', senior: 'Senior' } as const;

// ---- list --------------------------------------------------------------------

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
        <ul className="m-0 p-0 list-none grid gap-3 md:grid-cols-2">
          {kits.map((k) => (
            <li key={k.slug}>
              <Link to={`${BASE}/${k.slug}`} className="group flex h-full items-start gap-3 rounded-xl border border-ld-frost bg-white p-4 no-underline hover:border-ld-ash transition-colors">
                <KitIcon size={40} className="shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold text-ld-onyx">{k.title}</span>
                  {k.description && <span className="mt-0.5 block text-sm text-ld-slate line-clamp-2">{k.description}</span>}
                  <span className={`mt-2 block text-[13px] ${k.availableFrom ? 'text-ld-graphite' : 'font-semibold text-ld-violet'}`}>
                    {k.availableFrom ? `Dibuka ${formatDateWib(k.availableFrom)}` : 'Buka kit'}
                  </span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-ld-fog group-hover:text-ld-graphite" aria-hidden="true" />
              </Link>
            </li>
          ))}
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
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200"><text x="20" y="120" transform="rotate(-24 180 100)" font-family="Inter, sans-serif" font-size="13" fill="rgba(36,41,51,0.07)">${safe}</text></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }, [text]);
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 print:hidden" style={{ backgroundImage: url, backgroundRepeat: 'repeat' }} />;
};

// ---- sections ----------------------------------------------------------------

const QaSectionView: React.FC<{ section: Extract<KitSectionView, { kind: 'qa' }> }> = ({ section }) => {
  const [open, setOpen] = useState<string | null>(section.items[0]?.id ?? null);
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-2.5">
      {section.items.map((q, i) => {
        const isOpen = open === q.id;
        return (
          <li key={q.id} className="rounded-xl border border-ld-frost bg-white">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : q.id)}
              className="w-full flex items-start gap-3 px-4 py-3.5 text-left cursor-pointer border-none bg-transparent"
            >
              <span className="mt-0.5 shrink-0 text-xs font-semibold tabular-nums text-ld-steel w-6">{i + 1}.</span>
              <span className="flex-1 text-[15px] font-semibold text-ld-onyx">{q.question}</span>
              {q.level && <StatusBadge tone="slate">{LEVEL_LABEL[q.level]}</StatusBadge>}
              <ChevronDown size={18} className={`mt-0.5 shrink-0 text-ld-fog transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 pl-[52px] flex flex-col gap-3">
                <Markdown>{q.answer}</Markdown>
                {q.why && (
                  <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-slate"><span className="font-semibold text-ld-graphite">Kenapa ditanya: </span>{q.why}</p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};

const LinksSectionView: React.FC<{ section: Extract<KitSectionView, { kind: 'links' }> }> = ({ section }) => (
  <ul className="m-0 p-0 list-none grid gap-2.5 sm:grid-cols-2">
    {section.items.map((l) => (
      <li key={l.id}>
        <a href={l.url} target="_blank" rel="noopener noreferrer" className="group flex h-full items-start gap-3 rounded-xl border border-ld-frost bg-white p-4 no-underline hover:border-ld-ash">
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-ld-onyx">{l.label}</span>
            {l.note && <span className="mt-0.5 block text-sm text-ld-slate">{l.note}</span>}
          </span>
          <ExternalLink size={16} className="mt-0.5 shrink-0 text-ld-fog group-hover:text-ld-violet" aria-hidden="true" />
        </a>
      </li>
    ))}
  </ul>
);

const FilesSectionView: React.FC<{ slug: string; section: Extract<KitSectionView, { kind: 'files' }>; token: string }> = ({ slug, section, token }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [busy, setBusy] = useState<string | null>(null);
  const download = async (fileId: string, label: string) => {
    setBusy(fileId);
    try {
      const url = await fetchKitFileLink(slug, fileId, token);
      window.location.assign(url); // same origin, served as an attachment
      track('kit_file_downloaded', { kit: slug, file: fileId });
      showSnackbar(`${label} sedang diunduh. File berisi nama dan email akunmu.`, 'success');
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Unduhan gagal.', 'error');
    } finally {
      setBusy(null);
    }
  };
  return (
    <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
      {section.items.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ld-frost bg-white p-4">
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-ld-onyx">{f.label}</span>
            <span className="mt-0.5 block text-sm text-ld-slate">PDF · {formatFileSize(f.size)}{f.note ? ` · ${f.note}` : ''}</span>
          </span>
          <button
            type="button"
            disabled={busy === f.id}
            onClick={() => download(f.id, f.label)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ld-violet px-3.5 py-2 text-sm font-medium text-white cursor-pointer border-none hover:bg-[#1f87e6] disabled:opacity-60"
          >
            <Download size={15} aria-hidden="true" /> {busy === f.id ? 'Menyiapkan…' : 'Unduh PDF'}
          </button>
        </li>
      ))}
    </ul>
  );
};

const GuideSectionView: React.FC<{ section: Extract<KitSectionView, { kind: 'guide' }> }> = ({ section }) => (
  <ol className="m-0 p-0 list-none flex flex-col gap-4">
    {section.steps.map((s, i) => (
      <li key={s.id} className="flex gap-3.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ld-violet text-[13px] font-semibold text-white">{i + 1}</span>
        <div className="flex-1 min-w-0">
          <p className="m-0 text-[15px] font-semibold text-ld-onyx">{s.title}</p>
          <Markdown className="mt-1.5">{s.body}</Markdown>
        </div>
      </li>
    ))}
  </ol>
);

const WorkedProjectView: React.FC<{ project: KitWorkedProject | null }> = ({ project }) => {
  const [prdOpen, setPrdOpen] = useState(false);
  if (!project) return <p className="m-0 text-sm text-ld-slate">Project ini belum tersedia.</p>;
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl border border-ld-frost bg-ld-cloud/60 p-4">
        <p className="m-0 text-[15px] font-semibold text-ld-onyx">{project.title} · {project.product}</p>
        <p className="m-0 mt-1 text-sm text-ld-slate">{project.summary}</p>
        {project.prd && (
          <>
            <button type="button" onClick={() => setPrdOpen((v) => !v)} aria-expanded={prdOpen} className="mt-3 inline-flex items-center gap-1 p-0 text-sm font-medium text-ld-violet cursor-pointer border-none bg-transparent">
              {prdOpen ? 'Tutup PRD' : `Baca PRD (${project.prd.version})`} <ChevronDown size={15} className={prdOpen ? 'rotate-180' : ''} aria-hidden="true" />
            </button>
            {prdOpen && <Markdown className="mt-3 rounded-lg bg-white p-4">{project.prd.markdown}</Markdown>}
          </>
        )}
      </div>
      {project.phases.map((phase, pi) => (
        <section key={phase.id} className="flex flex-col gap-3">
          <div>
            <p className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-violet">Phase {pi + 1}</p>
            <h4 className="m-0 mt-0.5 text-base font-semibold text-ld-onyx">{phase.title}</h4>
            <p className="m-0 mt-1 text-sm text-ld-slate">{phase.summary}</p>
          </div>
          {phase.assignments.map((a) => (
            <details key={a.id} className="group rounded-xl border border-ld-frost bg-white">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 text-[15px] font-semibold text-ld-onyx">
                <span className="flex-1">{a.title}</span>
                <ChevronDown size={18} className="text-ld-fog transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="flex flex-col gap-4 px-4 pb-4">
                <div>
                  <p className="m-0 mb-1 text-xs font-semibold uppercase tracking-wider text-ld-steel">Tugas</p>
                  <Markdown>{a.instructions}</Markdown>
                </div>
                {a.answerKey && (
                  <div>
                    <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-ld-steel">Jawaban lengkap</p>
                    {a.answerKey.intro && <Markdown className="mb-2">{a.answerKey.intro}</Markdown>}
                    <ol className="m-0 p-0 list-none flex flex-col gap-2">
                      {a.answerKey.items.map((item, ii) => (
                        <li key={ii} className="rounded-lg border border-ld-frost px-3.5 py-3">
                          <p className="m-0 flex flex-wrap items-center gap-2 text-sm font-semibold text-ld-onyx">
                            <span className="tabular-nums text-ld-steel">{ii + 1}.</span> {item.title}
                            {item.tag && <StatusBadge tone="slate">{item.tag}</StatusBadge>}
                          </p>
                          <Markdown className="mt-1">{item.detail}</Markdown>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
};

const SectionBody: React.FC<{ slug: string; section: KitSectionView; token: string }> = ({ slug, section, token }) => {
  switch (section.kind) {
    case 'qa': return <QaSectionView section={section} />;
    case 'links': return <LinksSectionView section={section} />;
    case 'files': return <FilesSectionView slug={slug} section={section} token={token} />;
    case 'guide': return <GuideSectionView section={section} />;
    case 'worked_project': return <WorkedProjectView project={section.project} />;
  }
};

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

const KitReader: React.FC<{ slug: string; token: string }> = ({ slug, token }) => {
  const navigate = useNavigate();
  const [outline, setOutline] = useState<KitOutline | null>(null);
  const [locked, setLocked] = useState<KitLockedInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sections, setSections] = useState<Record<string, KitSectionView | 'error'>>({});

  useEffect(() => {
    let cancelled = false;
    fetchKitOutline(slug, token)
      .then((o) => { if (!cancelled) { setOutline(o); setActiveId(o.sections[0]?.id ?? null); } })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof KitLockedError) setLocked(err.info);
        else setError(err instanceof Error ? err.message : 'Gagal memuat kit.');
      });
    return () => { cancelled = true; };
  }, [slug, token]);

  const active = activeId ? sections[activeId] : undefined;
  useEffect(() => {
    if (!activeId || sections[activeId]) return;
    let cancelled = false;
    fetchKitSection(slug, activeId, token)
      .then((s) => { if (!cancelled) setSections((m) => ({ ...m, [activeId]: s })); })
      .catch(() => { if (!cancelled) setSections((m) => ({ ...m, [activeId]: 'error' })); });
    return () => { cancelled = true; };
  }, [activeId, sections, slug, token]);

  const back = () => navigate(BASE);
  if (locked) return <DashboardCard onBack={back} icon={<KitIcon size={44} />} title="Kit"><LockedView info={locked} /></DashboardCard>;
  if (error) return <DashboardCard onBack={back} title="Kit"><p className="m-0 text-sm text-red-600">{error}</p></DashboardCard>;
  if (!outline) return <LoadingState label="Memuat kit…" />;

  const who = [outline.licensee.name, outline.licensee.email].filter(Boolean).join(' · ');
  const current = outline.sections.find((s) => s.id === activeId) ?? null;
  const block = (e: React.SyntheticEvent) => e.preventDefault();
  return (
    <DashboardCard
      onBack={back}
      icon={<KitIcon size={44} />}
      eyebrow="Kit"
      title={outline.title}
      badge={outline.preview ? <StatusBadge tone="amber">Pratinjau admin</StatusBadge> : undefined}
    >
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Isi kit" className="lg:sticky lg:top-24 self-start">
          <ul className="m-0 p-0 list-none flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
            {outline.sections.map((s) => (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={s.id === activeId ? 'true' : undefined}
                  onClick={() => setActiveId(s.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm cursor-pointer border-none transition-colors ${s.id === activeId ? 'bg-ld-lilac font-semibold text-ld-violet' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'}`}
                >
                  <span className="block">{s.title}</span>
                  <span className="block text-xs font-normal text-ld-steel">{KIT_SECTION_LABELS[s.kind]} · {s.count}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-4 hidden lg:flex items-start gap-1.5 text-xs text-ld-steel">
            <Lock size={13} className="mt-0.5 shrink-0" aria-hidden="true" /> Lisensi pribadi untuk {who || 'akunmu'}. Jangan dibagikan.
          </p>
        </nav>

        <div
          className="relative min-w-0 select-none print:hidden"
          onCopy={block}
          onCut={block}
          onContextMenu={block}
          onDragStart={block}
        >
          <Watermark text={`${who}${outline.licensee.orderCode ? ` · ${outline.licensee.orderCode}` : ''}`} />
          {current && (
            <div className="mb-4">
              <h3 className="m-0 text-lg font-semibold text-ld-onyx">{current.title}</h3>
              {current.intro && <p className="m-0 mt-1 text-sm text-ld-slate">{current.intro}</p>}
            </div>
          )}
          {!active && <LoadingState label="Memuat…" />}
          {active === 'error' && <p className="m-0 text-sm text-red-600">Bagian ini gagal dimuat. Muat ulang halaman.</p>}
          {active && active !== 'error' && <SectionBody slug={slug} section={active} token={token} />}
        </div>
      </div>
    </DashboardCard>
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
