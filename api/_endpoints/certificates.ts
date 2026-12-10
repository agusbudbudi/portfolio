import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import {
  issueCertificate, listAllCertificates, listCertificates, readOwnCertificate, readPublicCertificate, readPublicCertificateByShareId, readUserName, renameCertificate, revokeCertificate,
} from '../_lib/certificateStore.js';
import { loadSimulatorProject, loadSimulatorProjects } from '../_lib/simulatorProjects.js';
import { SHARE_ID_PATTERN, readProgress } from '../_lib/simulatorStore.js';
import { listCompletedArticles, readQaCourseBySlug, resolveCourseArticles } from '../_lib/qaCourseStore.js';
import { courseArticleIds } from '../../src/lib/qaCourseValidation.js';
import { SIMULATOR_ID_PATTERN } from '../../src/lib/qaSimulatorValidation.js';
import { isValidSlug } from '../../src/lib/portfolioValidation.js';
import type { CertificateKind, CertificateSnapshot } from '../../src/types/certificate.js';
import type { QaCourse, QaCourseDetail } from '../../src/types/qaCourse.js';
import type { ProjectProgress } from '../../src/types/qaSimulator.js';
import {
  courseEligible, courseProjectIds, courseSnapshot, defaultRecipientName, isCertificateKind,
  normalizeCertificateCode, simulatorEligible, simulatorSnapshot, validateRecipientName,
} from '../../src/lib/certificate.js';

// Routes:
//   GET   /api/certificates                    login  → { items: Certificate[] }
//   POST  /api/certificates  { kind, programId } login → 200/201 Certificate | 409 not_complete
//         kind 'simulator': programId = project id; kind 'course': programId = course slug
//         (stored as the course id, so a renamed slug keeps the same certificate)
//   PATCH /api/certificates/:code/name { name } owner → Certificate
//   GET   /api/certificates/public/:code        public → PublicCertificate | 404
//   GET   /api/certificates/public/by-share/:shareId public → PublicCertificate | 404
//         (the active simulator certificate behind a public portfolio link)
//   GET   /api/certificates/admin                admin → { items: AdminCertificate[] }
//   POST  /api/certificates/:code/revoke { reason } admin → { ok: true }

function body(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

async function handleMine(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ items: await listCertificates(session.userId) });
}

type Eligibility =
  | { ok: true; programId: string; snapshot: CertificateSnapshot }
  | { ok: false; status: number; error: string; message: string };

async function checkSimulator(userId: string, projectId: string): Promise<Eligibility> {
  if (!SIMULATOR_ID_PATTERN.test(projectId)) return { ok: false, status: 400, error: 'invalid_program', message: 'Project tidak valid.' };
  const project = await loadSimulatorProject(projectId);
  if (!project) return { ok: false, status: 404, error: 'not_found', message: 'Project tidak ditemukan.' };
  const record = await readProgress(userId, projectId);
  if (!simulatorEligible(project, record?.data)) {
    return { ok: false, status: 409, error: 'not_complete', message: 'Selesaikan semua phase di project ini dulu.' };
  }
  return { ok: true, programId: project.id, snapshot: simulatorSnapshot(project) };
}

async function checkCourse(userId: string, course: QaCourse): Promise<Eligibility> {
  if (course.status !== 'published') return { ok: false, status: 404, error: 'not_found', message: 'Course tidak ditemukan.' };

  const detail: QaCourseDetail = { ...course, articles: await resolveCourseArticles(courseArticleIds(course)), feedbackFlows: {} };
  const projectIds = courseProjectIds(detail);
  const [projects, completedArticleIds, progressRecords] = await Promise.all([
    loadSimulatorProjects(projectIds),
    listCompletedArticles(userId, course.id),
    Promise.all(projectIds.map((id) => readProgress(userId, id))),
  ]);
  const simulatorProgress: Record<string, ProjectProgress> = {};
  progressRecords.forEach((record, i) => { if (record) simulatorProgress[projectIds[i]] = record.data; });

  if (!courseEligible({ course: detail, projects, simulatorProgress, completedArticleIds })) {
    return { ok: false, status: 409, error: 'not_complete', message: 'Selesaikan semua lesson di course ini dulu.' };
  }
  return { ok: true, programId: course.id, snapshot: courseSnapshot(detail, projects) };
}

async function handleIssue(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const { kind, programId } = body(req);
  if (!isCertificateKind(kind) || typeof programId !== 'string' || !programId) {
    return res.status(400).json({ error: 'invalid_request', message: 'kind dan programId wajib diisi.' });
  }
  if (!(await checkRateLimit(`certificate-issue:${session.userId}`, 30, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  }

  // Resolve the stored program id first (a course is stored by id, not slug),
  // and return a certificate already issued as-is: content edits after issue
  // (a new lesson, a new phase) must never take a certificate away.
  let storedProgramId: string;
  let course: QaCourse | null = null;
  if (kind === 'simulator') {
    if (!SIMULATOR_ID_PATTERN.test(programId)) return res.status(400).json({ error: 'invalid_program', message: 'Project tidak valid.' });
    storedProgramId = programId;
  } else {
    if (!isValidSlug(programId)) return res.status(400).json({ error: 'invalid_program', message: 'Course tidak valid.' });
    course = await readQaCourseBySlug(programId);
    if (!course) return res.status(404).json({ error: 'not_found', message: 'Course tidak ditemukan.' });
    storedProgramId = course.id;
  }
  const existing = await readOwnCertificate(session.userId, kind, storedProgramId);
  if (existing) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(existing);
  }

  const check = kind === 'simulator' ? await checkSimulator(session.userId, programId) : await checkCourse(session.userId, course!);
  if (!check.ok) return res.status(check.status).json({ error: check.error, message: check.message });

  const { certificate, created } = await issueCertificate({
    userId: session.userId,
    kind: kind as CertificateKind,
    programId: check.programId,
    recipientName: defaultRecipientName(await readUserName(session.userId)),
    snapshot: check.snapshot,
  });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(created ? 201 : 200).json(certificate);
}

async function handleRename(req: VercelRequest, res: VercelResponse, code: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const name = validateRecipientName(body(req).name);
  if (!name.ok) return res.status(400).json({ error: 'invalid_name', message: name.error });
  if (!(await checkRateLimit(`certificate-rename:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu sering mengubah nama. Coba lagi nanti.' });
  }

  const result = await renameCertificate(session.userId, code, name.name);
  res.setHeader('Cache-Control', 'no-store');
  if (result.ok) return res.status(200).json(result.certificate);
  switch (result.error) {
    case 'not_found': return res.status(404).json({ error: 'not_found' });
    case 'revoked': return res.status(409).json({ error: 'revoked', message: 'Sertifikat ini sudah dicabut.' });
    case 'no_changes_left': return res.status(409).json({ error: 'no_changes_left', message: 'Nama sudah diubah 3 kali dan tidak bisa diubah lagi.' });
    case 'unchanged': return res.status(400).json({ error: 'unchanged', message: 'Nama sama dengan yang sekarang.' });
  }
}

async function handlePublic(req: VercelRequest, res: VercelResponse, code: string) {
  const found = await readPublicCertificate(code);
  if (!found) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(404).json({ error: 'not_found' });
  }
  // Short edge cache: a rename or revoke shows up within minutes.
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  return res.status(200).json(found);
}

async function handleRevoke(req: VercelRequest, res: VercelResponse, code: string) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  const reason = typeof body(req).reason === 'string' ? (body(req).reason as string).trim().slice(0, 500) : '';
  if (!reason) return res.status(400).json({ error: 'invalid_request', message: 'Alasan wajib diisi.' });
  const ok = await revokeCertificate(code, reason);
  if (!ok) return res.status(404).json({ error: 'not_found' });
  return res.status(200).json({ ok: true });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.path;
  const path = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? raw.split('/') : [];
  const [first, second] = path;

  try {
    if (path.length === 0) {
      if (req.method === 'GET') return await handleMine(req, res);
      if (req.method === 'POST') return await handleIssue(req, res);
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'method_not_allowed' });
    }

    if (first === 'admin' && path.length === 1) {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      const session = await resolveAdminSession(req, res);
      if (!session) return;
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ items: await listAllCertificates() });
    }

    if (first === 'public' && second === 'by-share' && path.length === 3) {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      const shareId = path[2];
      const found = SHARE_ID_PATTERN.test(shareId) ? await readPublicCertificateByShareId(shareId) : null;
      res.setHeader('Cache-Control', found ? 'public, s-maxage=300, stale-while-revalidate=600' : 'public, s-maxage=60');
      if (!found) return res.status(404).json({ error: 'not_found' });
      return res.status(200).json(found);
    }

    if (first === 'public' && second && path.length === 2) {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      const code = normalizeCertificateCode(second);
      if (!code) return res.status(404).json({ error: 'not_found' });
      return await handlePublic(req, res, code);
    }

    const code = first ? normalizeCertificateCode(first) : null;
    if (code && second === 'name' && path.length === 2) {
      if (req.method !== 'PATCH') {
        res.setHeader('Allow', 'PATCH');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      return await handleRename(req, res, code);
    }
    if (code && second === 'revoke' && path.length === 2) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      return await handleRevoke(req, res, code);
    }

    return res.status(404).json({ error: 'not_found' });
  } catch (err) {
    console.error('certificates handler failed', err);
    return res.status(500).json({ error: 'server_error', message: 'Terjadi kesalahan. Coba lagi.' });
  }
}
