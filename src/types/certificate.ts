// Certificate of Completion: one per learner per finished QA Simulator project
// or QA Course. Issued by the server after it re-checks the learner's progress;
// the public verification page lives at /c/:code.

export type CertificateKind = 'simulator' | 'course';

/**
 * What the certificate says, frozen at issue time so later content edits
 * (renamed phases, a course module added) never change an issued certificate.
 */
export interface CertificateSnapshot {
  /** Program name: the simulator product ("SplitBill") or the course title. */
  title: string;
  /** Second line: the project title, or the project a course practices on. */
  subtitle?: string;
  /** Phase titles (simulator) or module titles (course), in order. */
  items: string[];
  /** Simulator: assignments submitted. */
  assignmentCount?: number;
  /** Course: lessons (articles + missions) completed. */
  lessonCount?: number;
  /** Course: missions among those lessons. */
  missionCount?: number;
  estimatedHours?: number;
  /** Simulator project id, or the first project a course's missions use. */
  projectId?: string;
}

/** The owner's view of a certificate. */
export interface Certificate {
  code: string;
  kind: CertificateKind;
  /** Simulator project id, or the course id. */
  programId: string;
  recipientName: string;
  nameChangesLeft: number;
  snapshot: CertificateSnapshot;
  issuedAt: string;
  updatedAt: string;
  revoked: boolean;
}

/** GET /api/certificates/admin: every certificate with its owner (admin only). */
export interface AdminCertificate extends Certificate {
  userId: string;
  userName: string;
  userEmail: string;
  revokedAt: string | null;
  revokedReason: string | null;
}

/** GET /api/certificates/public/:code: what anyone with the link may see. */
export interface PublicCertificate {
  code: string;
  kind: CertificateKind;
  /** Simulator project id, or the course id. */
  programId: string;
  recipientName: string;
  snapshot: CertificateSnapshot;
  issuedAt: string;
  updatedAt: string;
  revoked: boolean;
  /** The owner's shared simulator portfolio, when they turned sharing on. */
  portfolioPath: string | null;
}
