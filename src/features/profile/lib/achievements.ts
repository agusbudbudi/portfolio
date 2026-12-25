import type { Certificate } from '../../../types/certificate';
import type { PortfolioReview, PortfolioReviewStatus } from '../../../types/portfolioReview';

// What the Profile page counts as a verified achievement. Only things the
// platform itself vouches for: active (not revoked) certificates, and mentor
// reviews that were actually sent. Shaped as plain data so the same block can
// later render on a public page.

/** A review counts once the mentor sent it (round 1 done), revision or not. */
export const SENT_REVIEW_STATUSES: readonly PortfolioReviewStatus[] = ['reviewed', 'revision_submitted', 'closed'];

export interface ReviewBadge {
  reviewId: string;
  projectId: string;
  projectTitle: string;
  mentorName: string;
  /** ISO time the mentor sent the review. */
  reviewedAt: string;
}

export interface Achievements {
  coursesCompleted: number;
  simulatorsCompleted: number;
  certificates: Certificate[];
  reviews: ReviewBadge[];
  total: number;
}

export function buildAchievements(certificates: readonly Certificate[], reviews: readonly PortfolioReview[]): Achievements {
  const active = certificates
    .filter((c) => !c.revoked)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));

  // One badge per project: the latest sent review.
  const byProject = new Map<string, ReviewBadge>();
  for (const r of reviews) {
    if (!SENT_REVIEW_STATUSES.includes(r.status) || !r.reviewedAt) continue;
    const prev = byProject.get(r.projectId);
    if (prev && prev.reviewedAt >= r.reviewedAt) continue;
    byProject.set(r.projectId, {
      reviewId: r.id, projectId: r.projectId, projectTitle: r.product || r.projectTitle, mentorName: r.mentorName, reviewedAt: r.reviewedAt,
    });
  }
  const badges = [...byProject.values()].sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));

  return {
    coursesCompleted: active.filter((c) => c.kind === 'course').length,
    simulatorsCompleted: active.filter((c) => c.kind === 'simulator').length,
    certificates: active,
    reviews: badges,
    total: active.length + badges.length,
  };
}

/** "Okt 2026" in WIB, for "Bergabung sejak" and review badges. */
export function formatMonthYear(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', { month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
}

/** "12 Des 2026" in WIB. */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
}

/** Two initials for the avatar fallback ("Rina Pratama" → "RP"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((p) => [...p][0] ?? '').join('').toUpperCase() || '?';
}

/**
 * Google profile photos come as `…=s96-c` (96px), soft on a retina 72px
 * avatar. Ask for `size` px instead; other URLs are returned as they are.
 */
export function sharpGoogleAvatar(url: string, size = 192): string {
  if (!/^https:\/\/lh\d\.googleusercontent\.com\//.test(url)) return url;
  return /=s\d+(-c)?$/.test(url) ? url.replace(/=s\d+(-c)?$/, `=s${size}-c`) : `${url}=s${size}-c`;
}

// ---- "Lengkapi profil" checklist ----

export type ProfileStepId = 'cv' | 'portfolio' | 'publish' | 'certificate';

export interface ProfileStep {
  id: ProfileStepId;
  label: string;
  done: boolean;
}

export interface ProfileChecklistInput {
  hasCv: boolean;
  portfolioStatus: 'draft' | 'published' | null;
  certificates: number;
}

/** What makes the profile ready for recruiters (the future public page). */
export function profileChecklist({ hasCv, portfolioStatus, certificates }: ProfileChecklistInput): ProfileStep[] {
  return [
    { id: 'cv', label: 'Unggah CV', done: hasCv },
    { id: 'portfolio', label: 'Buat portfolio', done: portfolioStatus !== null },
    { id: 'publish', label: 'Publish portfolio', done: portfolioStatus === 'published' },
    { id: 'certificate', label: 'Dapatkan sertifikat pertama', done: certificates > 0 },
  ];
}
