import type { PortfolioData } from '../types/portfolio';
import { DEFAULT_SECTION_ORDER, QA_DELIVERABLES_DEFAULT_SUBTITLE, QA_DELIVERABLES_DEFAULT_TITLE } from '../types/portfolio';
import { GITHUB_REPO_URL_RE, GITHUB_USERNAME_RE, isValidSlug, normalizeSectionOrder } from './portfolioValidation';

// Client-side checks for the portfolio editors, one per form part. The admin
// accordion form checks every part on submit; the member editor saves one
// section (a few parts) at a time and only checks those. The server still
// runs validatePortfolioData on the whole document.

export type PortfolioPart =
  | 'profile' | 'availability' | 'experience' | 'education' | 'projects' | 'qaDeliverables'
  | 'qaSimulator' | 'skills' | 'endorsements' | 'certifications' | 'articles'
  | 'socials' | 'githubActivity' | 'githubRepos' | 'cta' | 'order';

export const URL_RE = /^https?:\/\/\S+$/;

const blank = (v: string | undefined | null) => !v?.trim();
const badUrl = (v: string | undefined | null) => Boolean(v?.trim() && !URL_RE.test(v.trim()));

/** True when the part has a field the form would flag. `slug` only matters for 'profile'. */
export function partHasError(part: PortfolioPart, data: PortfolioData, slug = ''): boolean {
  switch (part) {
    case 'profile':
      return blank(data.profile.name) || blank(data.profile.bio) || blank(slug) || !isValidSlug(slug);
    case 'experience':
      return data.experience.some((e) =>
        blank(e.company) || blank(e.position) || blank(e.jobDesc) || blank(e.startDate) || (!e.isCurrent && blank(e.endDate)));
    case 'education':
      return data.education.some((e) =>
        blank(e.institution) || blank(e.degree) || blank(e.startDate) || (!e.isCurrent && blank(e.endDate)));
    case 'projects':
      return data.projects.some((p) =>
        blank(p.name) || blank(p.description) || badUrl(p.projectUrl) || Boolean(p.platforms?.some((pl) => badUrl(pl.url))));
    case 'endorsements':
      return data.endorsements.some((e) => blank(e.name) || blank(e.relation) || blank(e.message) || badUrl(e.linkedinUrl));
    case 'certifications':
      return data.certifications.some((c) => blank(c.name) || blank(c.issuer) || blank(c.issueDate) || badUrl(c.credentialUrl));
    case 'articles':
      return data.articles.some((a) => blank(a.title) || !URL_RE.test(a.url.trim()));
    case 'qaDeliverables':
      return blank(data.qaDeliverables.title) || blank(data.qaDeliverables.subtitle) ||
        data.qaDeliverables.items.some((d) => blank(d.title) || !URL_RE.test(d.url.trim()));
    case 'cta': {
      const active = data.cta.showViewCv || data.cta.showConnectLinkedin;
      return active && (blank(data.cta.title) || blank(data.cta.description));
    }
    case 'socials':
      return data.cta.showConnectLinkedin && blank(data.socials.linkedin);
    case 'githubActivity':
      return data.githubActivity.showActivity && !GITHUB_USERNAME_RE.test(data.githubActivity.username.trim());
    case 'githubRepos':
      return data.githubRepos.some((r) => !GITHUB_REPO_URL_RE.test(r.url.trim()));
    case 'availability':
    case 'qaSimulator':
    case 'skills':
    case 'order':
      return false;
  }
}

export function partsHaveError(parts: readonly PortfolioPart[], data: PortfolioData, slug = ''): boolean {
  return parts.some((p) => partHasError(p, data, slug));
}

/** Member-editor section a completeness check points to (see portfolio-editor/sections.tsx). */
export type PortfolioCheckSection =
  'profile' | 'experience' | 'education' | 'projects' | 'endorsements' | 'certifications' | 'articles' | 'contact';

export interface PortfolioCheck {
  label: string;
  section: PortfolioCheckSection;
  done: boolean;
}

// A check counts as done once every field it covers is filled; list sections
// (experience/education/...) have no fixed fields, so one entry is enough.
// Drives the dashboard completeness bar and the editor's progress.
export function portfolioChecks(data: PortfolioData): PortfolioCheck[] {
  return [
    { label: 'Profil', section: 'profile', done: Boolean(data.profile.name && data.profile.bio && data.profile.role && data.profile.photo && data.profile.cvUrl) },
    { label: 'Pengalaman', section: 'experience', done: data.experience.length > 0 },
    { label: 'Pendidikan', section: 'education', done: data.education.length > 0 },
    { label: 'Project', section: 'projects', done: data.projects.length > 0 },
    { label: 'Endorsement', section: 'endorsements', done: data.endorsements.length > 0 },
    { label: 'Sertifikasi', section: 'certifications', done: data.certifications.length > 0 },
    { label: 'Artikel', section: 'articles', done: data.articles.length > 0 },
    { label: 'Sosial media', section: 'contact', done: Boolean(data.socials.linkedin && data.socials.github && data.socials.whatsapp && data.socials.email && data.socials.portfolioUrl) },
    { label: 'Call to action', section: 'contact', done: Boolean(data.cta.title && data.cta.description) },
  ];
}

export const EMPTY_PORTFOLIO_DATA: PortfolioData = {
  profile: { photo: '', name: '', bio: '', role: '', yearsOfExperience: undefined },
  availability: { showOpenToWork: false, showPreferences: false, noticePeriod: '', employmentTypes: [], workArrangements: [], location: '' },
  experience: [],
  education: [],
  projects: [],
  skillEntries: [],
  qaDeliverables: { title: QA_DELIVERABLES_DEFAULT_TITLE, subtitle: QA_DELIVERABLES_DEFAULT_SUBTITLE, items: [] },
  endorsements: [],
  certifications: [],
  articles: [],
  socials: { linkedin: '', github: '', whatsapp: '', email: '', portfolioUrl: '' },
  cta: { title: '', description: '', showViewCv: false, showConnectLinkedin: false },
  githubActivity: { username: '', showActivity: false },
  githubRepos: [],
  sectionOrder: [...DEFAULT_SECTION_ORDER],
};

/** A stored document with every field the editors expect (older rows miss newer sections). */
export function withPortfolioDefaults(data: PortfolioData): PortfolioData {
  const e = EMPTY_PORTFOLIO_DATA;
  return {
    ...e,
    ...data,
    availability: data.availability ?? e.availability,
    education: data.education ?? [],
    skillEntries: data.skillEntries ?? [],
    qaDeliverables: data.qaDeliverables ?? e.qaDeliverables,
    certifications: data.certifications ?? [],
    articles: data.articles ?? [],
    cta: data.cta ?? e.cta,
    githubActivity: data.githubActivity ?? e.githubActivity,
    githubRepos: data.githubRepos ?? [],
    sectionOrder: normalizeSectionOrder(data.sectionOrder),
  };
}

/** Trims the optional profile fields to undefined and the GitHub username, as the API expects. */
export function normalizePortfolioForSave(data: PortfolioData): PortfolioData {
  return {
    ...data,
    profile: {
      ...data.profile,
      photo: data.profile.photo?.trim() || undefined,
      role: data.profile.role?.trim() || undefined,
      cvUrl: data.profile.cvUrl?.trim() || undefined,
    },
    githubActivity: { ...data.githubActivity, username: data.githubActivity.username.trim() },
  };
}
