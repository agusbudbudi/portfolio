// Portfolio Review: a mentor reviews one finished QA Simulator project
// asynchronously. PRD: tab "Portfolio Review" in the PRD doc; mockups: Design
// canvas page "Portfolio Review". Shared by the API and the dashboard UI.

export type PortfolioReviewStatus =
  | 'awaiting_payment'
  | 'payment_submitted'
  | 'payment_rejected'
  | 'submitted'
  | 'in_review'
  | 'reviewed'
  | 'revision_submitted'
  | 'closed'
  | 'expired'
  | 'cancelled';

/** Where the learner clicked "Minta review mentor" (analytics only). */
export type PortfolioReviewSource = 'simulator' | `course:${string}`;

export interface ReviewSnapshotAssignment {
  id: string;
  title: string;
  /** Learner's answer as submitted. List items keep their order: annotations point at the index. */
  content: { text?: string; url?: string; items?: Record<string, string>[] };
  /** Field labels for list items, in display order. */
  fields?: { id: string; label: string }[];
  rubric: { id: string; label: string; weight: number }[];
  /** Rubric ids the learner ticked in self-assessment. */
  selfRubric: string[];
}

export interface ReviewSnapshotPhase {
  id: string;
  title: string;
  assignments: ReviewSnapshotAssignment[];
}

/** Frozen copy of the learner's work at submission. */
export interface ReviewSnapshot {
  projectId: string;
  projectTitle: string;
  product: string;
  phases: ReviewSnapshotPhase[];
  takenAt: string;
}

/** Legacy single account (settings saved before payment methods); read only, converted on load. */
export interface ReviewBankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export type PaymentMethodKind = 'bank' | 'ewallet' | 'qris';

/** One way to pay: a bank account, an e-wallet number, or a static QRIS image. */
export interface ReviewPaymentMethod {
  id: string;
  kind: PaymentMethodKind;
  /** "BCA", "GoPay", "QRIS Mentor.QA". */
  name: string;
  /** Bank / e-wallet only. */
  accountNumber?: string;
  accountName?: string;
  /** QRIS only: the static QR image (public Blob URL; a QRIS is meant to be scanned). */
  imageUrl?: string;
}

/**
 * How a review was paid: a snapshot of the manual method the proof says it used,
 * or `kind: 'online'` for a payment through the gateway (Mayar), `name` = the
 * channel Mayar reports ("QRIS", "BCA Virtual Account") or "Pembayaran online".
 */
export interface ReviewPaymentChoice {
  id: string;
  kind: PaymentMethodKind | 'online';
  name: string;
}

export interface ReviewMentorSlot {
  mentorId: string;
  /** Max active reviews (paid, not yet reviewed) at once. */
  quota: number;
}

/** config_documents key 'review-settings', edited by the admin. */
export interface PortfolioReviewSettings {
  /** Price in rupiah per simulator project id. A project without a price can't be reviewed. */
  prices: Record<string, number>;
  paymentMethods: ReviewPaymentMethod[];
  mentors: ReviewMentorSlot[];
  /** Offer online payment through the gateway (Mayar); confirmed automatically, no proof. */
  onlinePayment: boolean;
}

export interface ReviewMentorOption {
  id: string;
  name: string;
  avatar?: string;
  bio: string;
  /** false when the mentor's quota is full right now. */
  available: boolean;
}

/** What the request wizard needs: open mentors, price, ways to pay. */
export interface ReviewOffer {
  open: boolean;
  price: number | null;
  /** Manual transfer methods (proof upload). */
  paymentMethods: ReviewPaymentMethod[];
  /** Online payment (Mayar) is on in the settings and configured on the server. */
  onlinePayment: boolean;
  mentors: ReviewMentorOption[];
}

export interface PortfolioReview {
  id: string;
  projectId: string;
  projectTitle: string;
  product: string;
  mentorId: string;
  mentorName: string;
  mentorAvatar?: string;
  status: PortfolioReviewStatus;
  source: PortfolioReviewSource;
  menteeNote: string;
  price: number;
  hasPaymentProof: boolean;
  paymentSender: string | null;
  paymentMethod: ReviewPaymentChoice | null;
  paymentSubmittedAt: string | null;
  paymentRejectReason: string | null;
  slaDueAt: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AnnotationKind = 'praise' | 'issue' | 'suggestion';
export type PhaseVerdict = 'ready' | 'almost' | 'redo';
export type ActionPriority = 'high' | 'medium' | 'low';

export interface ReviewAnnotation {
  id: string;
  assignmentId: string;
  /** Row of a list assignment (index in the snapshot), or null for the whole assignment. */
  itemIndex: number | null;
  kind: AnnotationKind;
  body: string;
}

export interface ReviewActionItem {
  id: string;
  text: string;
  priority: ActionPriority;
  /** Optional link: a QA Library article or a simulator phase (site-relative or https). */
  link?: string;
  /** Annotation this item was made from ("Jadikan action item"); mentor screen only. */
  fromNote?: string;
}

/** The mentor's work on a review (portfolio_reviews.review). Only the assigned mentor writes it. */
export interface MentorReview {
  annotations: ReviewAnnotation[];
  /** Rubric ids the mentor ticked, per assignment. A key present (even []) = assignment assessed. */
  rubric: Record<string, string[]>;
  verdicts: Record<string, PhaseVerdict>;
  summary: string;
  actions: ReviewActionItem[];
}

export interface PortfolioReviewDetail extends PortfolioReview {
  snapshot: ReviewSnapshot;
  /** Mentor's review: always for the mentor and admins, for the learner once submitted. */
  review: MentorReview | null;
  /** Action item id → when the learner ticked it. */
  actionsDone: Record<string, string>;
  /** Learner name and profile photo, for the mentor's screen and admins. */
  menteeName?: string;
  menteeAvatar?: string;
  /** The caller's role on this review. */
  viewerRole: 'mentee' | 'mentor' | 'admin';
  /** The learner's work as resubmitted for the revision round (stage 3). */
  revisionSnapshot: ReviewSnapshot | null;
  revisionSubmittedAt: string | null;
  revisionResult: RevisionResult | null;
  rating: number | null;
  ratingComment: string | null;
  badgeHidden: boolean;
  /** Learner only: an open online checkout (Mayar link) that can still be paid. */
  onlineCheckout?: OnlineCheckout | null;
}

export interface OnlineCheckout {
  url: string;
  expiresAt: string;
}

/** Admin only: the review's online payment, when one was paid. */
export interface ReviewOnlinePayment {
  amount: number;
  paidAt: string;
  method: string | null;
  providerPaymentId: string | null;
  /** Paid after the request was cancelled or expired and couldn't be revived: refund by hand. */
  needsRefund: boolean;
}

/** The mentor's check of the revision: per action item, done or not, plus a closing note. */
export interface RevisionResult {
  actions: Record<string, boolean>;
  note: string;
}

/** Public badge on a shared simulator portfolio. */
export interface PublicReviewBadge {
  mentorName: string;
  mentorAvatar?: string;
  closedAt: string;
}

/** A review in the mentor's queue. */
export interface MentorQueueItem extends PortfolioReview {
  menteeName: string;
  menteeAvatar?: string;
}

export interface AdminPortfolioReview extends PortfolioReview {
  menteeUserId: string;
  menteeName: string;
  menteeAvatar?: string;
  menteeEmail: string;
  paymentReviewedAt: string | null;
  rating: number | null;
  ratingComment: string | null;
  onlinePayment: ReviewOnlinePayment | null;
}
