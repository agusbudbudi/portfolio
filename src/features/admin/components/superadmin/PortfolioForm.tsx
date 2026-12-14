import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, BadgeCheck, ExternalLink,
  UserCircle2, Briefcase, GraduationCap, Award, FolderKanban, Sparkles, FileCheck2, Quote, Newspaper, Share2, MousePointerClick, Github, FolderGit2, ListOrdered, CalendarClock, FlaskConical,
  type LucideIcon,
} from 'lucide-react';
import type {
  PortfolioData, PortfolioRecord, PortfolioStatus, SkillConfig, ToolConfig,
} from '../../../../types/portfolio';
import { slugify, isValidSlug } from '../../../../lib/portfolioValidation';
import {
  EMPTY_PORTFOLIO_DATA, normalizePortfolioForSave, partHasError, withPortfolioDefaults, type PortfolioPart,
} from '../../../../lib/portfolioSections';
import AccordionSection from '../shared/AccordionSection';
import PortfolioPartFields from '../mentee/portfolio-editor/PortfolioPartFields';
import { useSlugCheck } from '../mentee/portfolio-editor/useSlugCheck';
import {
  ADMIN_CARD, ADMIN_CARD_HEADER, ADMIN_CARD_BODY, ADMIN_FORM_FOOTER, ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY,
} from '../shared/adminCard';
import StatusBadge, { type StatusBadgeTone } from '../shared/StatusBadge';
import { useConfirmStore } from '../../../../store/useConfirmStore';

// Superadmin portfolio editor: every part as an accordion, one save for the
// whole document. Members edit their own portfolio section by section in
// mentee/portfolio-editor/PortfolioEditor instead; both render the same
// fields (PortfolioPartFields).

interface PortfolioFormProps {
  onClose: () => void;
  onSubmit: (payload: { slug: string; status: PortfolioStatus; data: PortfolioData }) => Promise<{ ok: boolean; reason?: string }>;
  record: PortfolioRecord | null; // null = create
  tools: ToolConfig[];
  skills: SkillConfig[];
  canVerify?: boolean; // admin-only; server also enforces this, see api/portfolios/[slug].ts
}

const STATUS_TONE: Record<PortfolioStatus, StatusBadgeTone> = {
  draft: 'slate',
  published: 'emerald',
};

const PARTS: { part: PortfolioPart; title: string; icon: LucideIcon; badge?: (d: PortfolioData) => number }[] = [
  { part: 'profile', title: 'Profile', icon: UserCircle2 },
  { part: 'availability', title: 'Availability & Work Preference', icon: CalendarClock },
  { part: 'experience', title: 'Experience', icon: Briefcase, badge: (d) => d.experience.length },
  { part: 'education', title: 'Education', icon: GraduationCap, badge: (d) => d.education.length },
  { part: 'projects', title: 'Project', icon: FolderKanban, badge: (d) => d.projects.length },
  { part: 'qaDeliverables', title: 'QA Documentation & Deliverables', icon: FileCheck2, badge: (d) => d.qaDeliverables.items.length },
  { part: 'qaSimulator', title: 'QA Simulator', icon: FlaskConical, badge: (d) => d.qaSimulator?.projectIds.length ?? 0 },
  { part: 'skills', title: 'Skills', icon: Sparkles, badge: (d) => d.skillEntries.length },
  { part: 'endorsements', title: 'Endorsement', icon: Quote, badge: (d) => d.endorsements.length },
  { part: 'certifications', title: 'Certification', icon: Award, badge: (d) => d.certifications.length },
  { part: 'articles', title: 'Article', icon: Newspaper, badge: (d) => d.articles.length },
  { part: 'socials', title: 'Social Media', icon: Share2 },
  { part: 'githubActivity', title: 'GitHub Activity', icon: Github },
  { part: 'githubRepos', title: 'GitHub Repos', icon: FolderGit2, badge: (d) => d.githubRepos.length },
  { part: 'cta', title: 'CTA', icon: MousePointerClick },
  { part: 'order', title: 'Configuration Order', icon: ListOrdered },
];

const PortfolioForm: React.FC<PortfolioFormProps> = ({ onClose, onSubmit, record, tools, skills, canVerify = false }) => {
  const isEdit = record !== null;
  const [data, setData] = useState<PortfolioData>(record ? withPortfolioDefaults(record.data) : EMPTY_PORTFOLIO_DATA);
  const [slug, setSlug] = useState(record?.slug ?? '');
  // Status is chosen by which footer button saves (Simpan draft / Simpan & publish).
  const currentStatus: PortfolioStatus = record?.status ?? 'draft';
  const [savingAs, setSavingAs] = useState<PortfolioStatus | null>(null);
  // Edit mode: don't auto-overwrite the slug from the name.
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const { status: slugStatus, hint: slugHint } = useSlugCheck(slug, record?.slug, record?.id);
  const [error, setError] = useState<string | null>(null);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const submitted = submitAttempt > 0;
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const openConfirm = useConfirmStore((st) => st.open);

  // Auto-derive the slug from the name until the admin edits it manually.
  useEffect(() => {
    if (slugTouched) return;
    setSlug(slugify(data.profile.name));
  }, [data.profile.name, slugTouched]);

  const hasError = (part: PortfolioPart) =>
    partHasError(part, data, slug) || (part === 'profile' && slugStatus === 'taken');
  const anyError = PARTS.some(({ part }) => hasError(part));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // The clicked footer button says which status to save; Enter keeps the current one.
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status: PortfolioStatus = submitter?.value === 'published' || submitter?.value === 'draft' ? submitter.value : currentStatus;
    setSubmitAttempt((n) => n + 1);
    if (anyError || !isValidSlug(slug)) return;
    setError(null);
    // First publish goes live for everyone: confirm it first.
    if (status === 'published' && currentStatus !== 'published') {
      openConfirm({
        mode: 'cta',
        variant: 'info',
        icon: 'info',
        confirmLabel: 'Ya, publish sekarang',
        title: 'Publish portfolio ini?',
        description: <>Setelah dipublish, portfolio langsung live di <strong className="font-semibold text-ld-onyx break-all">{window.location.host}/portfolio/{slug}</strong> dan bisa dibuka siapa saja, termasuk recruiter. Bisa dijadikan draft lagi kapan saja.</>,
        onConfirm: () => save(status),
      });
      return;
    }
    await save(status);
  };

  const save = async (status: PortfolioStatus) => {
    setSaving(true);
    setSavingAs(status);
    const result = await onSubmit({ slug, status, data: normalizePortfolioForSave(data) });
    setSaving(false);
    setSavingAs(null);
    if (!result.ok) {
      setError(result.reason ?? 'Gagal menyimpan portfolio.');
      return;
    }
    onClose();
  };

  // On a failed submit, force open every section with an invalid field and
  // scroll to the topmost one — double rAF so this runs after the accordion
  // sections above have re-rendered open (their own effect fires first, but
  // the resulting DOM isn't painted until the next frame).
  useEffect(() => {
    if (submitAttempt === 0 || !anyError) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const firstInvalid = formRef.current?.querySelector('[data-field-error="true"]');
        firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitAttempt]);

  return (
    <div className={ADMIN_CARD}>
      <div className={ADMIN_CARD_HEADER}>
        <button
          onClick={onClose}
          className="p-1.5 -ml-1 rounded-lg text-ld-fog hover:text-ld-graphite hover:bg-ld-cloud cursor-pointer border-none bg-transparent transition-colors"
          aria-label="Kembali ke daftar portfolio"
        >
          <ArrowLeft size={17} />
        </button>
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-ld-onyx m-0">{isEdit ? 'Edit Portfolio' : 'Tambah Portfolio'}</h2>
          {isEdit && <p className="text-sm font-semibold text-ld-onyx m-0 truncate">{record.data.profile.name}</p>}
          {isEdit && data.profile.isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-widest shrink-0 bg-blue-50 text-blue-600">
              <BadgeCheck size={11} /> Verified
            </span>
          )}
        </div>
        {isEdit && (
          <div className="ml-auto flex items-center gap-2 shrink-0">
            <StatusBadge tone={STATUS_TONE[record.status]} className="shrink-0">{record.status}</StatusBadge>
            {canVerify && !data.profile.isVerified && (
              <button
                type="button"
                onClick={() => setData({ ...data, profile: { ...data.profile, isVerified: true } })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-blue-500 hover:text-blue-600 cursor-pointer"
              >
                <BadgeCheck size={13} /> Verifikasi Mentee
              </button>
            )}
            {record.status === 'published' && (
              <a
                href={`/portfolio/${record.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite hover:border-ld-violet hover:text-ld-violet no-underline shrink-0"
              >
                <ExternalLink size={13} /> Lihat Profile
              </a>
            )}
          </div>
        )}
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        // Enter in a text field would "click" the first submit button (Jadikan draft):
        // only the footer buttons save, so the status change is always deliberate.
        onKeyDown={(e) => {
          const t = e.target as HTMLElement;
          if (e.key === 'Enter' && t instanceof HTMLInputElement && !['checkbox', 'radio', 'submit', 'button'].includes(t.type)) e.preventDefault();
        }}
        className={`${ADMIN_CARD_BODY} w-full space-y-3`}>
        {PARTS.map(({ part, title, icon, badge }) => (
          <AccordionSection
            key={part}
            title={title}
            icon={icon}
            badge={badge?.(data)}
            hasError={submitted && hasError(part)}
            errorSignal={submitAttempt}
            defaultOpen={part === 'profile'}
          >
            <PortfolioPartFields
              part={part}
              data={data}
              onChange={setData}
              submitted={submitted}
              tools={tools}
              skills={skills}
              ownerId={record?.ownerId ?? null}
              slug={slug}
              onSlugChange={(s) => { setSlug(s); setSlugTouched(true); }}
              slugHint={slugHint}
            />
          </AccordionSection>
        ))}

        {error && <p className="text-sm text-red-500 m-0">{error}</p>}

        <div className={ADMIN_FORM_FOOTER}>
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Batal
          </button>
          {/* Secondary keeps or makes it a draft; primary publishes (or keeps it published). */}
          <button
            type="submit"
            name="status"
            value="draft"
            disabled={saving}
            className={ADMIN_BTN_SECONDARY}
            title={currentStatus === 'published' ? 'Simpan dan sembunyikan dari publik' : undefined}
          >
            {savingAs === 'draft' ? 'Menyimpan…' : currentStatus === 'published' ? 'Jadikan draft' : 'Simpan draft'}
          </button>
          <button
            type="submit"
            name="status"
            value="published"
            disabled={saving}
            className={ADMIN_BTN_PRIMARY}
          >
            {savingAs === 'published' ? 'Menyimpan…' : currentStatus === 'published' ? 'Simpan perubahan' : 'Simpan & publish'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PortfolioForm;
