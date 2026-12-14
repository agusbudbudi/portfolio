import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Check, ChevronRight, CircleAlert, ExternalLink, Lock } from 'lucide-react';
import type {
  PortfolioData, PortfolioRecord, PortfolioStatus, SkillConfig, ToolConfig,
} from '../../../../../types/portfolio';
import { isValidSlug, slugify } from '../../../../../lib/portfolioValidation';
import {
  EMPTY_PORTFOLIO_DATA, normalizePortfolioForSave, partsHaveError, portfolioChecks, withPortfolioDefaults,
} from '../../../../../lib/portfolioSections';
import { QaPortfolioIcon } from '../../../../../components/illustration/ProductIcons';
import { ADMIN_CARD, ADMIN_CARD_BODY } from '../../shared/adminCard';
import DashboardCardHeader, {
  CARD_ACTION_PRIMARY, CARD_ACTION_SECONDARY, FORM_FOOTER_STICKY_MOBILE,
} from '../../shared/DashboardCardHeader';
import StatusBadge from '../../shared/StatusBadge';
import SolidCheckIcon from '../../../../../components/common/SolidCheckIcon';
import FormField from '../../shared/FormField';
import { confirmAction } from '../../../../../store/useConfirmStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import PortfolioPartFields, { PORTFOLIO_INPUT_CLASS } from './PortfolioPartFields';
import { useSlugCheck } from './useSlugCheck';
import {
  EDITOR_BASE_PATH, EDITOR_GROUPS, EDITOR_SECTIONS, findSection, sectionPath, sectionStatus,
  type EditorSection, type SectionTone,
} from './sections';

// Member portfolio editor (/dashboard/portfolios/edit[/:section]). Instead of
// one long form, a hub shows every section as a card; a card opens a page
// that edits and saves only that section (the whole document is sent, other
// sections unchanged, status kept). A new portfolio starts with a short
// profile step; the hub opens once it is saved as a draft.

type ActionResult = { ok: boolean; reason?: string };
type WritePayload = { slug: string; status: PortfolioStatus; data: PortfolioData };

export interface PortfolioEditorProps {
  portfolio: PortfolioRecord | null;
  /** Section id from the URL; undefined = hub. */
  sectionId?: string;
  /** Slug claimed on the /portfolio landing (new portfolio only). */
  claimedSlug: string | null;
  tools: ToolConfig[];
  skills: SkillConfig[];
  onCreate: (payload: WritePayload) => Promise<ActionResult>;
  onUpdate: (payload: WritePayload) => Promise<ActionResult>;
  /** Publish / unpublish from the hub (confirm dialog lives in the dashboard). */
  onSetStatus: (next: PortfolioStatus) => void;
  publishing: boolean;
  /** Leave the editor (back to the portfolio card). */
  onExit: () => void;
}

const STATUS_TONE = { draft: 'slate', published: 'emerald' } as const;

// Section pages: the dashboard card without overflow-hidden, so in-flow
// popovers (e.g. the skill suggestions list) can hang past the card's bottom.
const EDITOR_CARD = ADMIN_CARD.replace('overflow-hidden', '').trim();

const TONE_PILL: Record<SectionTone, string> = {
  done: 'bg-emerald-50 text-emerald-700',
  count: 'bg-ld-lilac text-[#1f87e6]',
  empty: 'bg-ld-cloud text-ld-steel',
  error: 'bg-red-50 text-red-600',
};
const TONE_TEXT: Record<SectionTone, string> = {
  done: 'text-emerald-700',
  count: 'text-[#1f87e6]',
  empty: 'text-ld-steel',
  error: 'text-red-600',
};
/** Section switcher mark: filled = green check, needs a fix = red, not filled yet = dashed circle. */
const StatusMark: React.FC<{ tone: SectionTone }> = ({ tone }) => {
  if (tone === 'done' || tone === 'count') return <SolidCheckIcon size={16} aria-label="Sudah diisi" />;
  if (tone === 'error') return <CircleAlert size={16} className="shrink-0 text-red-500" aria-label="Perlu dicek" />;
  return <span className="w-4 h-4 shrink-0 rounded-full border-[1.5px] border-dashed border-ld-ash" role="img" aria-label="Belum diisi" />;
};

const SectionIcon: React.FC<{ section: EditorSection; size?: 'md' | 'lg' }> = ({ section, size = 'md' }) => {
  const Icon = section.icon;
  return <Icon size={size === 'lg' ? 44 : 40} className="shrink-0" />;
};

/* ------------------------------------------------------------------ Hub */

const PortfolioHub: React.FC<Pick<PortfolioEditorProps, 'onSetStatus' | 'publishing' | 'onExit'> & { portfolio: PortfolioRecord }> = ({
  portfolio, onSetStatus, publishing, onExit,
}) => {
  const navigate = useNavigate();
  const data = useMemo(() => withPortfolioDefaults(portfolio.data), [portfolio.data]);
  const checks = portfolioChecks(data);
  const done = checks.filter((c) => c.done).length;
  const percent = Math.round((done / checks.length) * 100);
  const published = portfolio.status === 'published';
  const statuses = EDITOR_SECTIONS.map((s) => ({ section: s, status: sectionStatus(s, data, portfolio.slug) }));
  const broken = statuses.filter((s) => s.status.tone === 'error');

  return (
    <div className={ADMIN_CARD}>
      <DashboardCardHeader
        onBack={onExit}
        backLabel="Kembali ke portfolio"
        icon={<QaPortfolioIcon size={44} />}
        eyebrow="Edit portfolio"
        title={data.profile.name || 'Portfolio tanpa nama'}
        badge={(
          <>
            <StatusBadge tone={STATUS_TONE[portfolio.status]}>{portfolio.status}</StatusBadge>
            {data.profile.isVerified && (
              <StatusBadge tone="sky" className="inline-flex items-center gap-1"><BadgeCheck size={11} /> Verified</StatusBadge>
            )}
          </>
        )}
        actions={(
          <>
            {published && (
              <a href={`/portfolio/${portfolio.slug}`} target="_blank" rel="noopener noreferrer" className={CARD_ACTION_SECONDARY}>
                <ExternalLink size={16} /> Lihat
              </a>
            )}
            <button
              type="button"
              disabled={publishing}
              onClick={() => onSetStatus(published ? 'draft' : 'published')}
              className={published ? CARD_ACTION_SECONDARY : CARD_ACTION_PRIMARY}
            >
              {publishing ? 'Menyimpan…' : published ? 'Jadikan draft' : 'Publish'}
            </button>
          </>
        )}
      />

      <div className={`${ADMIN_CARD_BODY} flex flex-col gap-6`}>
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 rounded-lg bg-ld-cloud/60 px-4 py-3.5">
          <div className="flex-1 min-w-0">
            <p className="m-0 mb-2 flex justify-between gap-3 text-sm text-ld-graphite">
              <span><strong className="font-semibold text-ld-onyx">{done} dari {checks.length} bagian</strong> sudah terisi</span>
              <span className="text-ld-steel tabular-nums">{percent}%</span>
            </p>
            <div className="h-2 rounded-full bg-ld-frost overflow-hidden" role="progressbar" aria-label="Kelengkapan portfolio" aria-valuenow={done} aria-valuemin={0} aria-valuemax={checks.length}>
              <div className={`h-full rounded-full transition-[width] ${done === checks.length ? 'bg-emerald-500' : 'bg-ld-violet'}`} style={{ width: `${percent}%` }} />
            </div>
          </div>
          <p className="m-0 md:max-w-[300px] text-xs leading-relaxed text-ld-slate">
            Pilih satu bagian untuk diisi. Setiap bagian disimpan sendiri, jadi kamu bisa mencicil.
          </p>
        </div>

        {broken.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <CircleAlert size={16} className="shrink-0 mt-0.5" />
            <span>
              Ada isian yang perlu dicek di bagian <strong className="font-semibold">{broken.map((b) => b.section.title).join(', ')}</strong>. Buka bagiannya untuk memperbaiki.
            </span>
          </div>
        )}

        {EDITOR_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`pe-group-${group.id}`}>
            <h3 id={`pe-group-${group.id}`} className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-ld-steel">{group.label}</h3>
            <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
              {statuses.filter((s) => s.section.group === group.id).map(({ section, status }) => (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => navigate(sectionPath(section.id))}
                    className={`group w-full h-full flex sm:flex-col items-center sm:items-stretch gap-3 rounded-xl border bg-white p-3.5 sm:p-4 text-left cursor-pointer transition-[border-color,box-shadow] hover:border-ld-violet/50 hover:shadow-[0_6px_18px_-10px_rgba(59,158,255,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ld-lilac ${
                      status.tone === 'error' ? 'border-red-200' : status.tone === 'done' ? 'border-emerald-200' : 'border-ld-frost'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <SectionIcon section={section} />
                      <span className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${TONE_PILL[status.tone]}`}>
                        {status.tone === 'done' && <Check size={12} strokeWidth={2.5} />}
                        {status.tone === 'error' && <CircleAlert size={12} />}
                        {status.label}
                      </span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-ld-onyx group-hover:text-ld-violet transition-colors">{section.title}</span>
                      <span className={`block sm:hidden mt-0.5 text-xs ${TONE_TEXT[status.tone]}`}>{status.label}</span>
                      <span className="hidden sm:block mt-1 text-xs leading-relaxed text-ld-slate">{section.description}</span>
                    </span>
                    <ChevronRight size={16} className="sm:hidden shrink-0 text-ld-ash" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------- Section editor */

const SectionPage: React.FC<Omit<PortfolioEditorProps, 'sectionId' | 'claimedSlug' | 'onCreate' | 'onSetStatus' | 'publishing' | 'onExit'> & {
  portfolio: PortfolioRecord;
  section: EditorSection;
}> = ({ portfolio, section, tools, skills, onUpdate }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const initial = useMemo(() => withPortfolioDefaults(portfolio.data), [portfolio.data]);
  const [data, setData] = useState<PortfolioData>(initial);
  const [slug, setSlug] = useState(portfolio.slug);
  const { status: slugStatus, hint: slugHint } = useSlugCheck(slug, portfolio.slug, portfolio.id);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const parts = section.parts.map((p) => p.part);
  const isProfile = parts.includes('profile');
  const dirty = slug !== portfolio.slug || JSON.stringify(data) !== JSON.stringify(initial);
  const published = portfolio.status === 'published';

  // A new section starts at the top of the page.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [section.id]);

  // Closing the tab with unsaved edits asks first.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // After a failed save, scroll to the first field with an error.
  useEffect(() => {
    if (submitAttempt === 0) return;
    requestAnimationFrame(() => {
      bodyRef.current?.querySelector('[data-field-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [submitAttempt]);

  const leaveTo = async (path: string) => {
    if (dirty && !(await confirmAction({
      title: 'Buang perubahan di bagian ini?',
      description: 'Perubahan yang belum disimpan akan hilang.',
      confirmLabel: 'Buang perubahan',
      variant: 'warning',
      icon: 'alert',
    }))) return;
    navigate(path);
  };

  const save = async () => {
    setSubmitAttempt((n) => n + 1);
    if (partsHaveError(parts, data, slug) || (isProfile && (slugStatus === 'taken' || slugStatus === 'checking'))) return;
    setSaving(true);
    setError(null);
    const result = await onUpdate({ slug, status: portfolio.status, data: normalizePortfolioForSave(data) });
    setSaving(false);
    if (!result.ok) {
      setError(result.reason ?? 'Gagal menyimpan. Coba lagi.');
      return;
    }
    showSnackbar(`${section.title} tersimpan.${published ? ' Perubahan sudah tampil di link publik.' : ''}`, 'success');
    navigate(EDITOR_BASE_PATH);
  };

  const submitted = submitAttempt > 0;
  const group = EDITOR_GROUPS.find((g) => g.id === section.group);

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div className={`${EDITOR_CARD} flex-1 min-w-0 w-full`}>
        <DashboardCardHeader
          onBack={() => leaveTo(EDITOR_BASE_PATH)}
          backLabel="Kembali ke semua bagian"
          icon={<SectionIcon section={section} size="lg" />}
          eyebrow={group?.label}
          title={section.title}
        />
        <form
          onSubmit={(e) => { e.preventDefault(); save(); }}
          // Enter in a text field must not save the section by accident.
          onKeyDown={(e) => {
            const t = e.target as HTMLElement;
            if (e.key === 'Enter' && t instanceof HTMLInputElement && !['checkbox', 'radio', 'submit', 'button'].includes(t.type)) e.preventDefault();
          }}
          className={`${ADMIN_CARD_BODY} max-md:pb-24`}
        >
          <div ref={bodyRef} className="flex flex-col gap-5">
            <p className="m-0 text-sm leading-relaxed text-ld-slate">{section.intro}</p>
            {section.parts.map(({ part, heading }, i) => (
              <div key={part} className={`flex flex-col gap-3 ${i > 0 ? 'pt-5 border-t border-ld-frost' : ''}`}>
                {heading && <h3 className="m-0 text-[15px] font-semibold text-ld-onyx">{heading}</h3>}
                <PortfolioPartFields
                  part={part}
                  data={data}
                  onChange={setData}
                  submitted={submitted}
                  tools={tools}
                  skills={skills}
                  ownerId={portfolio.ownerId ?? null}
                  slug={slug}
                  onSlugChange={setSlug}
                  slugHint={slugHint}
                />
              </div>
            ))}
            {isProfile && slug !== portfolio.slug && published && (
              <p className="m-0 text-xs text-amber-700">Link publik lama tidak bisa dibuka lagi setelah slug diganti.</p>
            )}
            {error && <p className="m-0 text-sm text-red-500">{error}</p>}
          </div>

          <div className={`${FORM_FOOTER_STICKY_MOBILE} mt-6 md:items-center`}>
            {dirty && (
              <span className="hidden md:inline-flex items-center gap-2 mr-auto text-xs text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Ada perubahan yang belum disimpan
              </span>
            )}
            <button type="button" onClick={() => leaveTo(EDITOR_BASE_PATH)} className={CARD_ACTION_SECONDARY}>Batal</button>
            <button type="submit" disabled={saving} className={CARD_ACTION_PRIMARY}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
          </div>
        </form>
      </div>

      <aside className="hidden lg:flex flex-col gap-3 w-[260px] shrink-0 sticky top-24">
        <nav aria-label="Pindah bagian" className={`${ADMIN_CARD} p-3`}>
          <p className="m-0 mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-widest text-ld-steel">Bagian lain</p>
          <ul className="m-0 p-0 list-none space-y-0.5">
            {EDITOR_SECTIONS.map((s) => {
              const current = s.id === section.id;
              const tone = sectionStatus(s, initial, portfolio.slug).tone;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-current={current ? 'page' : undefined}
                    onClick={() => { if (!current) leaveTo(sectionPath(s.id)); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border-none text-left text-[13px] cursor-pointer transition-colors ${
                      current ? 'bg-ld-lilac text-[#1f87e6] font-semibold' : 'bg-transparent text-ld-graphite hover:bg-ld-cloud'
                    }`}
                  >
                    <StatusMark tone={tone} />
                    <span className="flex-1 min-w-0 truncate">{s.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className={`${ADMIN_CARD} p-4 text-[13px] leading-relaxed text-ld-slate`}>
          <p className="m-0 mb-1 font-semibold text-ld-onyx">{published ? 'Langsung tampil' : 'Masih draft'}</p>
          {published
            ? 'Portfolio kamu sudah publish. Perubahan bagian ini langsung terlihat di link publik setelah kamu klik Simpan.'
            : 'Belum terlihat publik sampai kamu publish.'}
        </div>
      </aside>
    </div>
  );
};

/* ---------------------------------------------------------- Create step */

const CreateStep: React.FC<Pick<PortfolioEditorProps, 'claimedSlug' | 'onCreate' | 'onExit'>> = ({ claimedSlug, onCreate, onExit }) => {
  const navigate = useNavigate();
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  // The link follows the name until it is edited (or was claimed on the landing).
  const [slugInput, setSlugInput] = useState<string | null>(claimedSlug);
  const slug = slugInput ?? slugify(name);
  const { status: slugStatus, hint: slugHint } = useSlugCheck(slug);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const host = typeof window === 'undefined' ? '' : window.location.host;

  const save = async () => {
    setSubmitted(true);
    if (!name.trim() || !bio.trim() || !isValidSlug(slug) || slugStatus === 'taken' || slugStatus === 'checking') return;
    setSaving(true);
    setError(null);
    const data = normalizePortfolioForSave({ ...EMPTY_PORTFOLIO_DATA, profile: { ...EMPTY_PORTFOLIO_DATA.profile, name: name.trim(), bio: bio.trim() } });
    const result = await onCreate({ slug, status: 'draft', data });
    setSaving(false);
    if (!result.ok) {
      setError(result.reason ?? 'Gagal membuat portfolio. Coba lagi.');
      return;
    }
    showSnackbar('Portfolio dibuat sebagai draft. Lengkapi bagian lainnya kapan saja.', 'success');
    navigate(EDITOR_BASE_PATH);
  };

  const preview = EDITOR_SECTIONS.filter((s) => s.id !== 'profile');

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div className={`${EDITOR_CARD} flex-1 min-w-0 w-full`}>
        <DashboardCardHeader
          onBack={onExit}
          icon={<QaPortfolioIcon size={44} />}
          eyebrow="Langkah 1 dari 2"
          title="Mulai dari profil kamu"
        />
        <form
          onSubmit={(e) => { e.preventDefault(); save(); }}
          onKeyDown={(e) => {
            const t = e.target as HTMLElement;
            if (e.key === 'Enter' && t instanceof HTMLInputElement) e.preventDefault();
          }}
          className={`${ADMIN_CARD_BODY} max-md:pb-24`}
        >
          <div className="flex flex-col gap-4">
            <p className="m-0 text-sm leading-relaxed text-ld-slate">Cukup 3 hal ini untuk membuat portfolio. Bagian lain bisa kamu isi pelan-pelan setelahnya.</p>
            <FormField label="Nama lengkap" required error={submitted && !name.trim() ? 'Nama wajib diisi.' : null}>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={PORTFOLIO_INPUT_CLASS} />
            </FormField>
            <FormField
              label="Link portfolio"
              required
              hint={<span className="block text-[11px] mt-1">{slugHint}</span>}
              error={submitted && !slug.trim() ? 'Link wajib diisi.' : null}
            >
              <div className="flex items-stretch rounded-lg border border-ld-frost bg-white overflow-hidden focus-within:border-ld-violet focus-within:ring-2 focus-within:ring-ld-lilac">
                <span className="hidden sm:flex items-center px-3 bg-ld-cloud border-r border-ld-frost text-sm text-ld-steel whitespace-nowrap">{host}/portfolio/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlugInput(e.target.value)}
                  placeholder="nama-kamu"
                  aria-label="Link portfolio"
                  className="flex-1 min-w-0 px-3.5 py-2.5 border-none bg-transparent text-sm text-ld-onyx focus:outline-none"
                />
              </div>
            </FormField>
            <FormField
              label="Bio singkat"
              required
              hint={<span className="block text-[11px] mt-1 text-ld-fog">2 sampai 3 kalimat: siapa kamu dan fokus QA kamu.</span>}
              error={submitted && !bio.trim() ? 'Bio wajib diisi.' : null}
            >
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className={PORTFOLIO_INPUT_CLASS} />
            </FormField>
            <p className="m-0 text-xs text-ld-steel">Foto, headline, dan CV bisa ditambahkan nanti di bagian Profil.</p>
            {error && <p className="m-0 text-sm text-red-500">{error}</p>}
          </div>
          <div className={`${FORM_FOOTER_STICKY_MOBILE} mt-6`}>
            <button type="button" onClick={onExit} className={CARD_ACTION_SECONDARY}>Batal</button>
            <button type="submit" disabled={saving} className={CARD_ACTION_PRIMARY}>
              {saving ? 'Menyimpan…' : <>Simpan &amp; lanjut <ArrowRight size={16} /></>}
            </button>
          </div>
        </form>
      </div>

      <aside className={`${ADMIN_CARD} w-full lg:w-[300px] shrink-0 p-4`}>
        <p className="m-0 text-[11px] font-semibold uppercase tracking-widest text-ld-steel">Langkah 2</p>
        <p className="m-0 mt-1 text-[15px] font-semibold text-ld-onyx">Lengkapi bagian lain</p>
        <p className="m-0 mt-1 mb-3 text-[13px] leading-relaxed text-ld-slate">Terbuka setelah profil disimpan. Portfolio tetap draft sampai kamu publish.</p>
        <ul className="m-0 p-0 list-none space-y-2">
          {preview.slice(0, 4).map((s) => (
            <li key={s.id} className="flex items-center gap-2.5 rounded-lg border border-dashed border-ld-ash bg-ld-cloud/40 px-3 py-2.5 text-[13px] text-ld-fog">
              <Lock size={14} /> {s.title}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-2 text-xs text-ld-fog">dan {preview.length - 4} bagian lainnya</p>
      </aside>
    </div>
  );
};

/* ---------------------------------------------------------------- Root */

const PortfolioEditor: React.FC<PortfolioEditorProps> = (props) => {
  const { portfolio, sectionId } = props;
  const navigate = useNavigate();
  const section = findSection(sectionId);

  // Unknown section in the URL: back to the hub.
  useEffect(() => {
    if (portfolio && sectionId && !section) navigate(EDITOR_BASE_PATH, { replace: true });
  }, [portfolio, sectionId, section, navigate]);

  if (!portfolio) return <CreateStep claimedSlug={props.claimedSlug} onCreate={props.onCreate} onExit={props.onExit} />;
  if (section) {
    // key: a fresh draft per section (a save navigates back to the hub).
    return <SectionPage key={section.id} portfolio={portfolio} section={section} tools={props.tools} skills={props.skills} onUpdate={props.onUpdate} />;
  }
  return <PortfolioHub portfolio={portfolio} onSetStatus={props.onSetStatus} publishing={props.publishing} onExit={props.onExit} />;
};

export default PortfolioEditor;
