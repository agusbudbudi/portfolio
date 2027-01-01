// Kits: paid content (interview kit and later ones) managed in Admin › Produk ›
// Kit and read by buyers on /dashboard/kit/:slug. A product points at a kit
// (`products.kit_id`); an active entitlement `product:<id>` of such a product
// opens it. Content is only ever served by /api/kits after that check.
// Shared by the API and the app: keep it free of browser imports.
import type { FullAnswerKey } from './qaSimulator.js';

export type KitStatus = 'draft' | 'active' | 'archived';

export type KitSectionKind = 'qa' | 'links' | 'files' | 'guide' | 'worked_project';

export type KitQaLevel = 'junior' | 'mid' | 'senior';

export interface KitQaItem {
  id: string;
  question: string;
  /** Markdown. */
  answer: string;
  /** Why interviewers ask it (optional). */
  why?: string;
  level?: KitQaLevel;
}

export interface KitLinkItem {
  id: string;
  label: string;
  url: string;
  note?: string;
}

export interface KitFileItem {
  id: string;
  label: string;
  /** Private Blob URL. Never sent to buyers. */
  path: string;
  size: number;
  note?: string;
  /** Public Blob image of the PDF's first page, shown to buyers as the thumbnail. */
  coverUrl?: string;
}

export interface KitGuideStep {
  id: string;
  title: string;
  /** Markdown. */
  body: string;
}

interface SectionBase {
  id: string;
  title: string;
  /** Short line under the section title. */
  intro?: string;
}

export interface KitQaSection extends SectionBase { kind: 'qa'; items: KitQaItem[] }
export interface KitLinksSection extends SectionBase { kind: 'links'; items: KitLinkItem[] }
export interface KitFilesSection extends SectionBase { kind: 'files'; items: KitFileItem[] }
export interface KitGuideSection extends SectionBase { kind: 'guide'; steps: KitGuideStep[] }
/** A QA Simulator project shown worked through: every phase and assignment with its full answer key. */
export interface KitWorkedProjectSection extends SectionBase { kind: 'worked_project'; projectId: string }

export type KitSection = KitQaSection | KitLinksSection | KitFilesSection | KitGuideSection | KitWorkedProjectSection;

export interface Kit {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: KitStatus;
  sections: KitSection[];
  createdAt: string;
  updatedAt: string;
}

/** What admin saves (the whole document, CAS on updated_at). */
export type KitEdit = Pick<Kit, 'slug' | 'title' | 'description' | 'status' | 'sections'>;

/** Admin list row. */
export interface KitSummary {
  id: string;
  slug: string;
  title: string;
  status: KitStatus;
  sectionCount: number;
  /** Products that open this kit. */
  products: { id: string; name: string; status: string }[];
  updatedAt: string;
}

// ---- Buyer side ------------------------------------------------------------

/** One section in the outline (no content: each section is fetched on its own). */
export interface KitOutlineSection {
  id: string;
  kind: KitSectionKind;
  title: string;
  intro?: string;
  /** Items, steps, or assignments for a worked project. */
  count: number;
  /** Ids only (no content), so the reader can show progress before a section loads. Empty for links/files. */
  itemIds: string[];
  /** Worked project: phase count. */
  phases?: number;
}

export interface KitOutline {
  id: string;
  slug: string;
  title: string;
  description: string;
  sections: KitOutlineSection[];
  /** Watermark text: who this copy belongs to. */
  licensee: { name: string; email: string; orderCode: string | null };
  /** True when an admin opens it without owning it (preview). */
  preview: boolean;
}

/** A file as the buyer sees it: no storage path. */
export interface KitFileView { id: string; label: string; size: number; note?: string; coverUrl?: string }

export interface KitWorkedAssignment {
  id: string;
  title: string;
  /** Markdown. */
  instructions: string;
  expectedOutput: string[];
  answerKey: FullAnswerKey | null;
}

export interface KitWorkedPhase {
  id: string;
  title: string;
  summary: string;
  /** PRD revision unlocked from this phase on (e.g. v1.1 answers to the clarification questions). */
  prdAddendum?: { version: string; markdown: string };
  assignments: KitWorkedAssignment[];
}

export interface KitWorkedProject {
  projectId: string;
  title: string;
  product: string;
  summary: string;
  prd: { title: string; version: string; markdown: string } | null;
  phases: KitWorkedPhase[];
}

export type KitSectionView =
  | (Omit<KitQaSection, never>)
  | KitLinksSection
  | (Omit<KitFilesSection, 'items'> & { items: KitFileView[] })
  | KitGuideSection
  | (KitWorkedProjectSection & { project: KitWorkedProject | null });

/** A kit in "Kit Saya". */
export interface MyKit {
  slug: string;
  title: string;
  description: string;
  productName: string;
  /** YYYY-MM-DD when a pre-order kit opens; null = open now. */
  availableFrom: string | null;
  /** When the buyer got access (first entitlement). */
  purchasedAt: string;
  /** Totals per section kind, e.g. { qa: 30, worked_project: 6 } (counts only, no content). */
  counts: Partial<Record<KitSectionKind, number>>;
  sectionCount: number;
}

/** 403 body of a kit the caller can't open. */
export interface KitLockedInfo {
  error: 'not_owned' | 'not_yet';
  message: string;
  /** Product page to buy it (not_owned). */
  productSlug?: string | null;
  /** YYYY-MM-DD (not_yet). */
  availableFrom?: string;
}
