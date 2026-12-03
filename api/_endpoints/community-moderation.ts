import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession } from '../_lib/auth.js';
import { purgeDeletedBodies, softDeleteMessage } from '../_lib/communityMessageStore.js';
import { closeReports, listOpenReports, purgeReportSnapshots, readOpenReport } from '../_lib/communityReportStore.js';
import { publishCommunityChange } from '../_lib/communityRealtime.js';
import { PURGE_AFTER_MS } from '../../src/lib/community.js';

// Routes:
//   GET   /api/community/reports      open reports (admin)
//   PATCH /api/community/reports      { reportId, action: 'delete' | 'dismiss' } (admin)
//   GET   /api/community/cron/purge   erase text deleted 30+ days ago (Vercel Cron)

export async function handleReports(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'PATCH') {
    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const session = await resolveAdminSession(req, res);
  if (!session) return;

  if (req.method === 'PATCH') {
    const input = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
    const { reportId, action } = input;
    if (typeof reportId !== 'number' || (action !== 'delete' && action !== 'dismiss')) {
      return res.status(400).json({ error: 'invalid_action' });
    }
    const report = await readOpenReport(reportId);
    if (!report) return res.status(409).json({ error: 'status_changed', message: 'Report sudah ditangani. Muat ulang halaman.' });
    if (action === 'delete') {
      await softDeleteMessage(report.messageId, session.userId);
      await closeReports({ messageId: report.messageId }, 'resolved', session.userId);
      await publishCommunityChange();
    } else {
      await closeReports({ id: reportId }, 'dismissed', session.userId);
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ reports: await listOpenReports() });
}

// Vercel sends "Authorization: Bearer $CRON_SECRET". Without the env var the
// route stays closed rather than open to anyone.
export async function handlePurge(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'unauthorized' });
  const cutoff = new Date(Date.now() - PURGE_AFTER_MS).toISOString();
  const purged = await purgeDeletedBodies(cutoff);
  await purgeReportSnapshots(cutoff);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ purged });
}
