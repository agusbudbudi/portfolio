// Certificates of Completion (see src/types/certificate.ts). One row per
// (user, kind, program); issuing twice returns the first certificate.
import { getClient, migrate } from './turso.js';
import type { AdminCertificate, Certificate, CertificateKind, CertificateSnapshot, PublicCertificate } from '../../src/types/certificate.js';
import { CERTIFICATE_NAME_CHANGES_MAX, newCertificateCode } from '../../src/lib/certificate.js';

type Row = Record<string, unknown>;

interface NameChange {
  from: string;
  to: string;
  changedAt: string;
}

function nameHistory(row: Row): NameChange[] {
  try {
    const parsed = JSON.parse((row.name_history as string) ?? '[]');
    return Array.isArray(parsed) ? (parsed as NameChange[]) : [];
  } catch {
    return [];
  }
}

function toCertificate(row: Row): Certificate {
  return {
    code: row.code as string,
    kind: row.kind as CertificateKind,
    programId: row.program_id as string,
    recipientName: row.recipient_name as string,
    nameChangesLeft: Math.max(0, CERTIFICATE_NAME_CHANGES_MAX - nameHistory(row).length),
    snapshot: JSON.parse(row.snapshot as string) as CertificateSnapshot,
    issuedAt: row.issued_at as string,
    updatedAt: row.updated_at as string,
    revoked: Boolean(row.revoked_at),
  };
}

export async function listCertificates(userId: string): Promise<Certificate[]> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC',
    args: [userId],
  });
  return result.rows.map((r) => toCertificate(r as Row));
}

export async function readOwnCertificate(userId: string, kind: CertificateKind, programId: string): Promise<Certificate | null> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT * FROM certificates WHERE user_id = ? AND kind = ? AND program_id = ?',
    args: [userId, kind, programId],
  });
  return result.rows[0] ? toCertificate(result.rows[0] as Row) : null;
}

export async function readUserName(userId: string): Promise<string | null> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT name FROM users WHERE id = ?', args: [userId] });
  return (result.rows[0]?.name as string | undefined) ?? null;
}

export interface IssueInput {
  userId: string;
  kind: CertificateKind;
  programId: string;
  recipientName: string;
  snapshot: CertificateSnapshot;
}

/**
 * Issue, or return the certificate already issued for this program. The
 * unique (user, kind, program) index makes concurrent issues safe: the loser's
 * insert is a no-op and both read back the same row. A code collision (≈1 in
 * a billion per issue) just retries with a fresh code.
 */
export async function issueCertificate(input: IssueInput): Promise<{ certificate: Certificate; created: boolean }> {
  await migrate();
  const db = getClient();
  const existing = await readOwnCertificate(input.userId, input.kind, input.programId);
  if (existing) return { certificate: existing, created: false };

  const now = new Date().toISOString();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const inserted = await db.execute({
        sql: `INSERT INTO certificates (id, code, user_id, kind, program_id, recipient_name, name_history, snapshot, issued_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?)
              ON CONFLICT(user_id, kind, program_id) DO NOTHING`,
        args: [
          crypto.randomUUID(), newCertificateCode(), input.userId, input.kind, input.programId,
          input.recipientName, JSON.stringify(input.snapshot), now, now,
        ],
      });
      const certificate = await readOwnCertificate(input.userId, input.kind, input.programId);
      if (!certificate) throw new Error('certificate insert vanished');
      return { certificate, created: inserted.rowsAffected > 0 };
    } catch (err) {
      if (!/UNIQUE constraint failed: certificates\.code/i.test(String((err as Error)?.message))) throw err;
    }
  }
  throw new Error('could not mint a unique certificate code');
}

export type RenameResult =
  | { ok: true; certificate: Certificate }
  | { ok: false; error: 'not_found' | 'revoked' | 'no_changes_left' | 'unchanged' };

export async function renameCertificate(userId: string, code: string, name: string): Promise<RenameResult> {
  await migrate();
  const db = getClient();
  const found = await db.execute({ sql: 'SELECT * FROM certificates WHERE code = ? AND user_id = ?', args: [code, userId] });
  const row = found.rows[0] as Row | undefined;
  if (!row) return { ok: false, error: 'not_found' };
  if (row.revoked_at) return { ok: false, error: 'revoked' };
  if (row.recipient_name === name) return { ok: false, error: 'unchanged' };
  const history = nameHistory(row);
  if (history.length >= CERTIFICATE_NAME_CHANGES_MAX) return { ok: false, error: 'no_changes_left' };

  const now = new Date().toISOString();
  const next = [...history, { from: row.recipient_name as string, to: name, changedAt: now }];
  // Compare-and-swap on updated_at: two renames racing can't both spend the
  // same remaining change.
  const updated = await db.execute({
    sql: `UPDATE certificates SET recipient_name = ?, name_history = ?, updated_at = ?
          WHERE code = ? AND user_id = ? AND updated_at = ?`,
    args: [name, JSON.stringify(next), now, code, userId, row.updated_at as string],
  });
  if (updated.rowsAffected === 0) return renameCertificate(userId, code, name);
  const fresh = await db.execute({ sql: 'SELECT * FROM certificates WHERE code = ?', args: [code] });
  return { ok: true, certificate: toCertificate(fresh.rows[0] as Row) };
}

export async function readPublicCertificate(code: string): Promise<PublicCertificate | null> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT c.*, p.share_id AS share_id
          FROM certificates c
          LEFT JOIN qa_simulator_progress p
            ON p.user_id = c.user_id AND p.project_id = json_extract(c.snapshot, '$.projectId')
          WHERE c.code = ?`,
    args: [code],
  });
  const row = result.rows[0] as Row | undefined;
  if (!row) return null;
  const cert = toCertificate(row);
  const shareId = row.share_id as string | null;
  if (cert.revoked) {
    // A revoked certificate only says so: no name, no link to the work.
    return {
      code: cert.code, kind: cert.kind, programId: cert.programId, recipientName: '', snapshot: cert.snapshot,
      issuedAt: cert.issuedAt, updatedAt: cert.updatedAt, revoked: true, portfolioPath: null,
    };
  }
  return {
    code: cert.code,
    kind: cert.kind,
    programId: cert.programId,
    recipientName: cert.recipientName,
    snapshot: cert.snapshot,
    issuedAt: cert.issuedAt,
    updatedAt: cert.updatedAt,
    revoked: false,
    portfolioPath: shareId && cert.snapshot.projectId ? `/qa-simulator/${cert.snapshot.projectId}/portfolio/${shareId}` : null,
  };
}

/** Admin list: every certificate, newest first, with its owner's name and email. */
export async function listAllCertificates(): Promise<AdminCertificate[]> {
  await migrate();
  const result = await getClient().execute(
    `SELECT c.*, u.name AS user_name, u.email AS user_email
     FROM certificates c LEFT JOIN users u ON u.id = c.user_id
     ORDER BY c.issued_at DESC`
  );
  return result.rows.map((r) => {
    const row = r as Row;
    return {
      ...toCertificate(row),
      userId: row.user_id as string,
      userName: (row.user_name as string | null) ?? '(akun dihapus)',
      userEmail: (row.user_email as string | null) ?? '',
      revokedAt: (row.revoked_at as string | null) ?? null,
      revokedReason: (row.revoked_reason as string | null) ?? null,
    };
  });
}

/**
 * The active certificates behind a public portfolio share link: the share
 * owner's simulator certificate for that project, plus their certificates for
 * courses with a mission on that project (what the portfolio's QA Course tab
 * shows). Nothing else of theirs is exposed. Empty when the link is off.
 */
export async function listPublicCertificatesByShareId(shareId: string): Promise<PublicCertificate[]> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT c.code FROM certificates c
          JOIN qa_simulator_progress p ON p.user_id = c.user_id
          WHERE p.share_id = ? AND c.revoked_at IS NULL AND (
            (c.kind = 'simulator' AND c.program_id = p.project_id)
            OR (c.kind = 'course' AND EXISTS (
              SELECT 1 FROM qa_courses q, json_each(q.modules) m, json_each(m.value, '$.items') i
              WHERE q.id = c.program_id
                AND json_extract(i.value, '$.kind') = 'mission'
                AND json_extract(i.value, '$.projectId') = p.project_id
            ))
          )
          ORDER BY c.kind DESC, c.issued_at ASC`,
    args: [shareId],
  });
  const found = await Promise.all(result.rows.map((r) => readPublicCertificate(r.code as string)));
  return found.filter((c): c is PublicCertificate => c !== null && !c.revoked);
}

export async function revokeCertificate(code: string, reason: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: 'UPDATE certificates SET revoked_at = ?, revoked_reason = ?, updated_at = ? WHERE code = ? AND revoked_at IS NULL',
    args: [now, reason, now, code],
  });
  return result.rowsAffected > 0;
}
