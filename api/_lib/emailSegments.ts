// Turns an EmailSegment into a WHERE clause over `users u`, plus the
// exclusions every broadcast shares (opted out, suppressed address). Takes
// the db client as a parameter so tests can run it on an in-memory database.
import type { Client, InValue } from '@libsql/client';
import type { EmailSegment } from '../../src/types/emailCampaign.js';
import type { QaCourseData } from '../../src/types/qaCourse.js';
import { courseArticleIds } from '../../src/lib/qaCourseValidation.js';

export interface SqlFragment {
  sql: string;
  args: InValue[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();

/** Users who opted out of broadcasts or whose address bounced / complained. */
export const SENDABLE_SQL = `NOT EXISTS (SELECT 1 FROM email_preferences ep WHERE ep.user_id = u.id AND ep.marketing_opt_out_at IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM email_suppressions es WHERE es.email = lower(u.email))`;

async function courseIncompleteWhere(
  db: Client,
  segment: Extract<EmailSegment, { kind: 'course_incomplete' }>,
  now: Date
): Promise<SqlFragment> {
  const courses = await db.execute({
    sql: `SELECT id, modules FROM qa_courses WHERE status = 'published'${segment.courseId ? ' AND id = ?' : ''}`,
    args: segment.courseId ? [segment.courseId] : [],
  });
  const parts: string[] = [];
  const args: InValue[] = [];
  for (const row of courses.rows) {
    const modules = JSON.parse(row.modules as string) as QaCourseData['modules'];
    const articleIds = courseArticleIds({ modules });
    if (articleIds.length === 0) continue;
    const marks = articleIds.map(() => '?').join(', ');
    const courseId = row.id as string;
    // Started = marked any article of this course; finished = marked all of
    // its current articles. Inactive = newest mark older than the cutoff.
    let part = `(EXISTS (SELECT 1 FROM qa_course_progress p WHERE p.user_id = u.id AND p.course_id = ? AND p.article_id IN (${marks}))
      AND (SELECT COUNT(*) FROM qa_course_progress p WHERE p.user_id = u.id AND p.course_id = ? AND p.article_id IN (${marks})) < ?`;
    args.push(courseId, ...articleIds, courseId, ...articleIds, articleIds.length);
    if (segment.inactiveDays) {
      part += `
      AND (SELECT MAX(p.completed_at) FROM qa_course_progress p WHERE p.user_id = u.id AND p.course_id = ?) <= ?`;
      args.push(courseId, daysAgo(now, segment.inactiveDays));
    }
    parts.push(`${part})`);
  }
  if (parts.length === 0) return { sql: '0', args: [] };
  return { sql: parts.join('\n  OR '), args };
}

export async function segmentWhere(db: Client, segment: EmailSegment, now = new Date()): Promise<SqlFragment> {
  switch (segment.kind) {
    case 'all':
      return { sql: '1', args: [] };
    case 'no_simulator':
      return { sql: 'NOT EXISTS (SELECT 1 FROM qa_simulator_progress s WHERE s.user_id = u.id)', args: [] };
    case 'no_course':
      return { sql: 'NOT EXISTS (SELECT 1 FROM qa_course_progress p WHERE p.user_id = u.id)', args: [] };
    case 'course_incomplete':
      return courseIncompleteWhere(db, segment, now);
    case 'graduated_no_order':
      // Same rule as the Insights "Calon pembeli" count (src/lib/adminStats.ts).
      return {
        sql: `EXISTS (SELECT 1 FROM certificates c WHERE c.user_id = u.id AND c.revoked_at IS NULL)
  AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id)`,
        args: [],
      };
    case 'registered_recent':
      return { sql: 'u.created_at >= ?', args: [daysAgo(now, segment.days)] };
    case 'manual':
      return { sql: `lower(u.email) IN (${segment.emails.map(() => '?').join(', ')})`, args: segment.emails };
  }
}

/** Full WHERE for "who would receive this now": segment and sendable. */
export async function recipientWhere(db: Client, segment: EmailSegment, now = new Date()): Promise<SqlFragment> {
  const seg = await segmentWhere(db, segment, now);
  return { sql: `(${seg.sql})\n  AND ${SENDABLE_SQL}`, args: seg.args };
}

export async function countRecipients(db: Client, segment: EmailSegment, now = new Date()): Promise<number> {
  const where = await recipientWhere(db, segment, now);
  const result = await db.execute({ sql: `SELECT COUNT(*) AS n FROM users u WHERE ${where.sql}`, args: where.args });
  return Number(result.rows[0]?.n ?? 0);
}

export interface ManualBreakdown {
  /** Not a registered user: never mailed. */
  unknown: string[];
  /** Registered but unsubscribed, or the address bounced / complained. */
  excluded: string[];
}

/** Which typed addresses won't be mailed, and why. */
export async function manualBreakdown(db: Client, emails: string[]): Promise<ManualBreakdown> {
  if (emails.length === 0) return { unknown: [], excluded: [] };
  const rows = await db.execute({
    sql: `SELECT lower(u.email) AS email, CASE WHEN ${SENDABLE_SQL} THEN 1 ELSE 0 END AS sendable
          FROM users u WHERE lower(u.email) IN (${emails.map(() => '?').join(', ')})`,
    args: emails,
  });
  const found = new Map(rows.rows.map((r) => [r.email as string, Number(r.sendable) === 1]));
  return {
    unknown: emails.filter((e) => !found.has(e)),
    excluded: emails.filter((e) => found.get(e) === false),
  };
}
