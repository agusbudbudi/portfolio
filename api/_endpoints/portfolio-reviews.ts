import type { VercelRequest, VercelResponse } from '@vercel/node';
import { BlobError, get, put } from '@vercel/blob';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { listMentors, readMentorByUserId } from '../_lib/mentorStore.js';
import { loadSimulatorProject } from '../_lib/simulatorProjects.js';
import { readProgress } from '../_lib/simulatorStore.js';
import {
  cancelByAdmin, cancelByMentee, confirmPayment, createReview, listAdminReviews, listMenteeReviews, listMentorQueue, mentorLoads,
  readPaymentProof, readReviewDetail, readReviewForViewer, readReviewSettings, reassignReview, rejectPayment, saveMentorReview,
  setActionDone, startReview, submitMentorReview, submitPayment, writeReviewSettings,
} from '../_lib/portfolioReviewStore.js';
import { SIMULATOR_ID_PATTERN } from '../../src/lib/qaSimulatorValidation.js';
import {
  buildReviewSnapshot, canRequestReview, isReviewSource, mentorHasCapacity, newReviewId, PAYMENT_PROOF_MAX_BYTES,
  finalizeMentorReview, PAYMENT_PROOF_TYPES, REVIEW_ID_PATTERN, reviewReadiness, reviewsOpen, validateMenteeNote, validateMentorReview,
  validatePaymentSender, validateRejectReason, validateReviewSettings,
} from '../../src/lib/portfolioReview.js';
import type { PortfolioReviewSettings, ReviewOffer } from '../../src/types/portfolioReview.js';

// Routes (PRD tab "Portfolio Review"):
//   GET  /api/portfolio-reviews/offer?project=<id>   login → ReviewOffer + { eligible, activeReviewId }
//   GET  /api/portfolio-reviews                      login → { items: PortfolioReview[] }
//   POST /api/portfolio-reviews { projectId, mentorId, note?, source? } login → 201 PortfolioReview
//   GET  /api/portfolio-reviews/:id                  owner|admin → PortfolioReviewDetail
//   PUT  /api/portfolio-reviews/:id/payment { filename, contentType, dataBase64, sender } owner → PortfolioReview
//   GET  /api/portfolio-reviews/:id/payment-proof    owner|admin → the file (private Blob, never a public URL)
//   POST /api/portfolio-reviews/:id/cancel           owner (before confirmation) | admin (any unfinished) → { ok }
//   GET  /api/portfolio-reviews/admin                admin → { items: AdminPortfolioReview[] }
//   GET  /api/portfolio-reviews/settings             admin → { settings, updatedAt }
//   PUT  /api/portfolio-reviews/settings { settings, expectedUpdatedAt } admin → { settings, updatedAt } | 409
//   POST /api/portfolio-reviews/:id/payment/confirm  admin → { ok }
//   POST /api/portfolio-reviews/:id/payment/reject { reason } admin → { ok }
//   POST /api/portfolio-reviews/:id/reassign { mentorId } admin → { ok }
// Stage 2 (mentor review + result):
//   GET  /api/portfolio-reviews/queue                verified mentor → { items: MentorQueueItem[] }
//   POST /api/portfolio-reviews/:id/start            assigned mentor → PortfolioReviewDetail (submitted → in_review)
//   PUT  /api/portfolio-reviews/:id/review { review, expectedUpdatedAt } assigned mentor → { updatedAt } | 409 conflict
//   POST /api/portfolio-reviews/:id/submit { review } assigned mentor → { ok } | 400 not_ready
//   PUT  /api/portfolio-reviews/:id/actions/:actionId { done } owner → { actionsDone }

function body(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

/** First bytes of each accepted proof type: the declared type has to match the file. */
function matchesType(buffer: Buffer, contentType: string): boolean {
  const head = buffer.subarray(0, 12);
  switch (contentType) {
    case 'image/jpeg': return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case 'image/png': return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp': return head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP';
    case 'application/pdf': return head.subarray(0, 5).toString('latin1') === '%PDF-';
    default: return false;
  }
}

async function verifiedMentorsById() {
  const mentors = await listMentors({ verifiedOnly: true });
  return new Map(mentors.map((m) => [m.id, m]));
}

async function buildOffer(settings: PortfolioReviewSettings, projectId: string): Promise<ReviewOffer> {
  const [mentors, loads] = await Promise.all([verifiedMentorsById(), mentorLoads()]);
  const price = settings.prices[projectId] ?? null;
  const open = reviewsOpen(settings) && price !== null;
  return {
    open,
    price,
    bank: open ? settings.bank : null,
    mentors: settings.mentors.flatMap((slot) => {
      const m = mentors.get(slot.mentorId);
      if (!m) return [];
      return [{
        id: m.id, name: m.name, avatar: m.avatar, bio: m.bio,
        available: mentorHasCapacity(loads[m.id] ?? 0, slot.quota),
      }];
    }),
  };
}

async function handleOffer(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const projectId = typeof req.query.project === 'string' ? req.query.project : '';
  if (!SIMULATOR_ID_PATTERN.test(projectId)) return res.status(400).json({ error: 'invalid_project', message: 'Project tidak valid.' });
  const project = await loadSimulatorProject(projectId);
  if (!project) return res.status(404).json({ error: 'not_found', message: 'Project tidak ditemukan.' });

  const [{ settings }, record, mine] = await Promise.all([
    readReviewSettings(), readProgress(session.userId, projectId), listMenteeReviews(session.userId),
  ]);
  const active = mine.find((r) => r.projectId === projectId && !['closed', 'expired', 'cancelled'].includes(r.status));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ...(await buildOffer(settings, projectId)),
    projectTitle: project.title,
    product: project.product,
    eligible: canRequestReview(project, record?.data),
    activeReviewId: active?.id ?? null,
  });
}

async function handleCreate(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const b = body(req);
  const projectId = typeof b.projectId === 'string' ? b.projectId : '';
  const mentorId = typeof b.mentorId === 'string' ? b.mentorId : '';
  const source = b.source === undefined ? 'simulator' : b.source;
  if (!SIMULATOR_ID_PATTERN.test(projectId) || !mentorId) {
    return res.status(400).json({ error: 'invalid_request', message: 'Project dan mentor wajib diisi.' });
  }
  if (!isReviewSource(source)) return res.status(400).json({ error: 'invalid_request', message: 'Sumber tidak valid.' });
  const note = validateMenteeNote(b.note);
  if (!note.ok) return res.status(400).json({ error: 'invalid_note', message: note.error });
  if (!(await checkRateLimit(`review-create:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  }

  const project = await loadSimulatorProject(projectId);
  if (!project) return res.status(404).json({ error: 'not_found', message: 'Project tidak ditemukan.' });
  const record = await readProgress(session.userId, projectId);
  if (!record || !canRequestReview(project, record.data)) {
    return res.status(409).json({ error: 'not_complete', message: 'Selesaikan semua phase di project ini dulu.' });
  }

  const { settings } = await readReviewSettings();
  const offer = await buildOffer(settings, projectId);
  if (!offer.open || offer.price === null) {
    return res.status(409).json({ error: 'not_open', message: 'Review portfolio untuk project ini belum dibuka.' });
  }
  const mentor = offer.mentors.find((m) => m.id === mentorId);
  if (!mentor) return res.status(400).json({ error: 'invalid_mentor', message: 'Mentor ini tidak menerima review.' });
  if (!mentor.available) return res.status(409).json({ error: 'mentor_full', message: 'Kuota mentor ini sedang penuh. Pilih mentor lain.' });

  const now = new Date().toISOString();
  const result = await createReview({
    id: newReviewId(),
    menteeUserId: session.userId,
    mentorId,
    projectId,
    source,
    snapshot: buildReviewSnapshot(project, record.data, now),
    menteeNote: note.value,
    price: offer.price,
  });
  if (!result.ok) {
    return res.status(409).json({ error: 'active_exists', message: 'Kamu sudah punya review aktif untuk project ini.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json(result.review);
}

async function handlePayment(req: VercelRequest, res: VercelResponse, id: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const token = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!token) {
    return res.status(500).json({ error: 'server_not_configured', message: 'BLOB_PRIVATE_READ_WRITE_TOKEN env var is not set.' });
  }
  if (!(await checkRateLimit(`review-payment:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak upload. Coba lagi nanti.' });
  }

  const b = body(req);
  const sender = validatePaymentSender(b.sender);
  if (!sender.ok) return res.status(400).json({ error: 'invalid_sender', message: sender.error });
  const contentType = typeof b.contentType === 'string' ? b.contentType : '';
  if (!PAYMENT_PROOF_TYPES.includes(contentType)) {
    return res.status(400).json({ error: 'invalid_content_type', message: 'Bukti harus JPG, PNG, WebP atau PDF.' });
  }
  if (typeof b.dataBase64 !== 'string' || !b.dataBase64) return res.status(400).json({ error: 'invalid_data' });
  const buffer = Buffer.from(b.dataBase64, 'base64');
  if (buffer.byteLength > PAYMENT_PROOF_MAX_BYTES) {
    return res.status(413).json({ error: 'file_too_large', message: 'Ukuran file maksimal 2 MB.' });
  }
  if (!matchesType(buffer, contentType)) {
    return res.status(400).json({ error: 'invalid_file', message: 'Isi file tidak sesuai dengan tipenya.' });
  }

  const current = await readReviewDetail(id, session.userId);
  if (!current) return res.status(404).json({ error: 'not_found' });
  if (current.status !== 'awaiting_payment' && current.status !== 'payment_rejected') {
    return res.status(409).json({ error: 'invalid_status', message: 'Bukti transfer tidak bisa diunggah di status ini.' });
  }

  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[contentType];
  let url: string;
  try {
    const blob = await put(`PaymentProof/${id}/${Date.now()}.${ext}`, buffer, {
      access: 'private', token, contentType, addRandomSuffix: true,
    });
    url = blob.url;
  } catch (err) {
    const message = err instanceof BlobError ? err.message : 'Gagal menyimpan bukti transfer.';
    return res.status(500).json({ error: 'blob_upload_failed', message });
  }

  const updated = await submitPayment(id, session.userId, { path: url, contentType, sender: sender.value });
  if (!updated) return res.status(409).json({ error: 'invalid_status', message: 'Status review berubah. Muat ulang halaman.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(updated);
}

async function handleProof(req: VercelRequest, res: VercelResponse, id: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const token = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!token) return res.status(500).json({ error: 'server_not_configured' });
  const proof = await readPaymentProof(id);
  if (!proof) return res.status(404).json({ error: 'not_found' });
  // Mentors never see the proof: only its owner and admins.
  if (proof.menteeUserId !== session.userId && !session.roles.includes('admin')) {
    return res.status(404).json({ error: 'not_found' });
  }
  const file = await get(proof.path, { access: 'private', token });
  if (!file || file.statusCode !== 200) return res.status(404).json({ error: 'not_found' });
  const bytes = Buffer.from(await new Response(file.stream).arrayBuffer());
  res.setHeader('Content-Type', proof.contentType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', 'inline');
  return res.status(200).send(bytes);
}

/** The caller's mentor id when they are a verified mentor, else null. */
async function mentorIdOf(userId: string): Promise<string | null> {
  const mentor = await readMentorByUserId(userId);
  return mentor && mentor.verificationStatus === 'verified' ? mentor.id : null;
}

async function handleQueue(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const mentorId = await mentorIdOf(session.userId);
  if (!mentorId) return res.status(403).json({ error: 'not_mentor' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ items: await listMentorQueue(mentorId) });
}

async function handleMentorAction(req: VercelRequest, res: VercelResponse, id: string, action: 'start' | 'review' | 'submit') {
  const session = await resolveSession(req, res);
  if (!session) return;
  const mentorId = await mentorIdOf(session.userId);
  if (!mentorId) return res.status(403).json({ error: 'not_mentor' });
  const current = await readReviewForViewer(id, { userId: session.userId, isAdmin: false, mentorId });
  if (!current || current.viewerRole !== 'mentor') return res.status(404).json({ error: 'not_found' });
  res.setHeader('Cache-Control', 'no-store');

  if (action === 'start') {
    if (current.status !== 'submitted' && current.status !== 'in_review') return res.status(200).json(current);
    await startReview(id, mentorId);
    return res.status(200).json(await readReviewForViewer(id, { userId: session.userId, isAdmin: false, mentorId }));
  }

  const b = body(req);
  const check = validateMentorReview(b.review, current.snapshot);
  if (!check.ok) return res.status(400).json({ error: 'invalid_review', errors: check.errors, message: check.errors[0] });

  if (action === 'review') {
    const expected = typeof b.expectedUpdatedAt === 'string' ? b.expectedUpdatedAt : '';
    const saved = await saveMentorReview(id, mentorId, check.review, expected);
    if (saved.ok) return res.status(200).json({ updatedAt: saved.updatedAt });
    if (saved.error === 'conflict') {
      return res.status(409).json({ error: 'conflict', current: await readReviewForViewer(id, { userId: session.userId, isAdmin: false, mentorId }) });
    }
    return res.status(409).json({ error: 'invalid_status', message: 'Review ini tidak bisa diubah lagi.' });
  }

  const final = finalizeMentorReview(check.review);
  const readiness = reviewReadiness(final, current.snapshot);
  if (!readiness.ready) {
    return res.status(400).json({ error: 'not_ready', message: `Belum lengkap: ${readiness.missing.join(', ')}.`, errors: readiness.missing });
  }
  const ok = await submitMentorReview(id, mentorId, final);
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Review ini sudah dikirim atau dialihkan.' });
  return res.status(200).json({ ok: true });
}

async function handleSettings(req: VercelRequest, res: VercelResponse) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json(await readReviewSettings());
  if (req.method !== 'PUT') return methodNotAllowed(res, 'GET, PUT');

  const b = body(req);
  const check = validateReviewSettings(b.settings);
  if (!check.ok) return res.status(400).json({ error: 'invalid_settings', errors: check.errors });
  const mentors = await verifiedMentorsById();
  const unknown = check.settings.mentors.filter((s) => !mentors.has(s.mentorId)).map((s) => s.mentorId);
  if (unknown.length > 0) {
    return res.status(400).json({ error: 'invalid_settings', errors: unknown.map((id) => `mentors: "${id}" bukan mentor terverifikasi.`) });
  }
  const expected = typeof b.expectedUpdatedAt === 'string' ? b.expectedUpdatedAt : null;
  const written = await writeReviewSettings(check.settings, expected);
  if (!written.ok) return res.status(409).json({ error: 'conflict', current: await readReviewSettings() });
  return res.status(200).json({ settings: check.settings, updatedAt: written.updatedAt });
}

async function handleAdminAction(req: VercelRequest, res: VercelResponse, id: string, action: string) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  let ok = false;
  if (action === 'confirm') {
    ok = await confirmPayment(id, session.userId);
  } else if (action === 'reject') {
    const reason = validateRejectReason(body(req).reason);
    if (!reason.ok) return res.status(400).json({ error: 'invalid_reason', message: reason.error });
    ok = await rejectPayment(id, session.userId, reason.value);
  } else if (action === 'reassign') {
    const mentorId = typeof body(req).mentorId === 'string' ? (body(req).mentorId as string) : '';
    const mentors = await verifiedMentorsById();
    if (!mentors.has(mentorId)) return res.status(400).json({ error: 'invalid_mentor', message: 'Mentor tidak ditemukan.' });
    ok = await reassignReview(id, mentorId);
  } else if (action === 'cancel') {
    ok = await cancelByAdmin(id);
  }
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Status review sudah berubah. Muat ulang daftar.' });
  return res.status(200).json({ ok: true });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.path;
  const path = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? raw.split('/') : [];
  const [first, second, third] = path;

  try {
    if (path.length === 0) {
      if (req.method === 'GET') {
        const session = await resolveSession(req, res);
        if (!session) return;
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json({ items: await listMenteeReviews(session.userId) });
      }
      if (req.method === 'POST') return await handleCreate(req, res);
      return methodNotAllowed(res, 'GET, POST');
    }

    if (first === 'offer' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      return await handleOffer(req, res);
    }
    if (first === 'settings' && path.length === 1) return await handleSettings(req, res);
    if (first === 'queue' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      return await handleQueue(req, res);
    }
    if (first === 'admin' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const session = await resolveAdminSession(req, res);
      if (!session) return;
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ items: await listAdminReviews() });
    }

    if (!first || !REVIEW_ID_PATTERN.test(first)) return res.status(404).json({ error: 'not_found' });
    const id = first;

    if (path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const session = await resolveSession(req, res);
      if (!session) return;
      const detail = await readReviewForViewer(id, {
        userId: session.userId, isAdmin: session.roles.includes('admin'), mentorId: await mentorIdOf(session.userId),
      });
      if (!detail) return res.status(404).json({ error: 'not_found' });
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(detail);
    }
    if (second === 'payment' && path.length === 2) {
      if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
      return await handlePayment(req, res, id);
    }
    if (second === 'payment-proof' && path.length === 2) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      return await handleProof(req, res, id);
    }
    if (second === 'cancel' && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      const session = await resolveSession(req, res);
      if (!session) return;
      if (session.roles.includes('admin') && body(req).asAdmin === true) return await handleAdminAction(req, res, id, 'cancel');
      const ok = await cancelByMentee(id, session.userId);
      if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Review ini tidak bisa dibatalkan lagi.' });
      return res.status(200).json({ ok: true });
    }
    if (second === 'payment' && (third === 'confirm' || third === 'reject') && path.length === 3) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleAdminAction(req, res, id, third);
    }
    if ((second === 'start' || second === 'submit') && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleMentorAction(req, res, id, second);
    }
    if (second === 'review' && path.length === 2) {
      if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
      return await handleMentorAction(req, res, id, 'review');
    }
    if (second === 'actions' && third && path.length === 3) {
      if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
      const session = await resolveSession(req, res);
      if (!session) return;
      const actionsDone = await setActionDone(id, session.userId, third, body(req).done === true);
      if (!actionsDone) return res.status(404).json({ error: 'not_found' });
      return res.status(200).json({ actionsDone });
    }
    if (second === 'reassign' && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleAdminAction(req, res, id, 'reassign');
    }
    return res.status(404).json({ error: 'not_found' });
  } catch (err) {
    console.error('portfolio-reviews handler failed', err);
    return res.status(500).json({ error: 'server_error', message: 'Terjadi kesalahan. Coba lagi.' });
  }
}
