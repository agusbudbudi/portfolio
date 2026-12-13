// Per-recipient values for the course progress variables ({{course_done}},
// {{course_progress}}, ...): how many of the course's articles each learner
// has marked done. Same article list as the `course_incomplete` segment, so
// the numbers match who was selected. Missions are not counted: their
// completion lives in simulator progress and is derived from the static
// simulator content, which the API does not read.
import type { Client } from '@libsql/client';
import type { QaCourseData } from '../../src/types/qaCourse.js';
import { courseArticleIds } from '../../src/lib/qaCourseValidation.js';
import type { CourseProgressVars } from './email/template.js';

export async function courseProgressFor(db: Client, courseId: string, userIds: string[]): Promise<Map<string, CourseProgressVars>> {
  const result = new Map<string, CourseProgressVars>();
  if (userIds.length === 0) return result;
  const course = await db.execute({ sql: 'SELECT title, modules FROM qa_courses WHERE id = ?', args: [courseId] });
  const row = course.rows[0];
  if (!row) return result;
  const title = String(row.title ?? '');
  const articleIds = courseArticleIds({ modules: JSON.parse(row.modules as string) as QaCourseData['modules'] });
  const done = new Map<string, number>();
  if (articleIds.length > 0) {
    const counts = await db.execute({
      sql: `SELECT user_id, COUNT(*) AS n FROM qa_course_progress
            WHERE course_id = ? AND article_id IN (${articleIds.map(() => '?').join(', ')})
              AND user_id IN (${userIds.map(() => '?').join(', ')})
            GROUP BY user_id`,
      args: [courseId, ...articleIds, ...userIds],
    });
    for (const r of counts.rows) done.set(r.user_id as string, Number(r.n));
  }
  for (const userId of userIds) result.set(userId, { title, done: done.get(userId) ?? 0, total: articleIds.length });
  return result;
}
