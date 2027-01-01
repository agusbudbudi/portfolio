import type { VercelRequest, VercelResponse } from '@vercel/node';
import { blobPut, blobGet, blobErrorMessage } from '../_lib/blob.js';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { listMentors, readMentorByUserId } from '../_lib/mentorStore.js';
import { loadSimulatorProject } from '../_lib/simulatorProjects.js';
import { readProgress } from '../_lib/simulatorStore.js';
import {
  cancelByAdmin, cancelByMentee, confirmPayment, createReview, listAdminReviews, listMenteeReviews, listMentorQueue, mentorLoads,
  readPaymentProof, readPurchaseFacts, readReviewDetail, readReviewForViewer, readReviewSettings, reassignReview, rejectPayment, saveMentorReview,
  setActionDone, startReview, submitMentorReview, submitPayment, writeReviewSettings,
  closeWithRating, rateReview, readBadgeByCertificateCode, readBadgeByShareId, readOwnBadge, requestRevision, setBadgeHidden, submitRevisionResult,
} from '../_lib/portfolioReviewStore.js';
import { notifyReview } from '../_lib/portfolioReviewEmail.js';
import { captureServerEvent } from '../_lib/analytics.js';
import { matchesType } from '../_lib/paymentProof.js';
import { mayarConfigured, MayarError } from '../_lib/mayar.js';
import { listPaidPayments } from '../_lib/paymentStore.js';
import { openReviewCheckout, retireReviewCheckouts, startReviewCheckout, syncReviewPayments } from '../_lib/reviewPayments.js';
import { SITE_URL } from '../../src/lib/pageSeo.js';
import { SHARE_ID_PATTERN } from '../_lib/simulatorStore.js';
import { normalizeCertificateCode } from '../../src/lib/certificate.js';
import { SIMULATOR_ID_PATTERN } from '../../src/lib/qaSimulatorValidation.js';
import {
  buildReviewSnapshot, canRequestReview, isReviewSource, mentorHasCapacity, newReviewId, PAYMENT_PROOF_MAX_BYTES,
  canRequestReview as projectFinished, finalizeMentorReview, PAYMENT_PROOF_TYPES, validateRating, validateRevisionResult, REVIEW_ID_PATTERN, reviewReadiness, reviewsOpen, lowestReviewPrice, validateMenteeNote, validateMentorReview,
  validatePaymentSender, validateRejectReason, validateReviewSettings,
} from '../../src/lib/portfolioReview.js';
import type { AdminPortfolioReview, PortfolioReviewSettings, ReviewOffer } from '../../src/types/portfolioReview.js';

// Routes (PRD tab "Portfolio Review"):
//   GET  /api/portfolio-reviews/offer?project=<id>   login → ReviewOffer + { eligible, activeReviewId }
//   GET  /api/portfolio-reviews                      login → { items: PortfolioReview[] }
//   POST /api/portfolio-reviews { projectId, mentorId, note?, source? } login → 201 PortfolioReview
//   GET  /api/portfolio-reviews/:id                  owner|admin → PortfolioReviewDetail
//   PUT  /api/portfolio-reviews/:id/payment { methodId, filename, contentType, dataBase64, sender } owner → PortfolioReview
//   GET  /api/portfolio-reviews/:id/payment-proof    owner|admin → the file (private Blob, never a public URL)
//   POST /api/portfolio-reviews/:id/cancel           owner (before confirmation) | admin (any unfinished) → { ok }
//   GET  /api/portfolio-reviews/admin                admin → { items: AdminPortfolioReview[] }
//   GET  /api/portfolio-reviews/settings             admin → { settings, updatedAt }
//   PUT  /api/portfolio-reviews/settings { settings, expectedUpdatedAt } admin → { settings, updatedAt } | 409
//   POST /api/portfolio-reviews/:id/payment/confirm  admin → { ok }
//   POST /api/portfolio-reviews/:id/payment/reject { reason } admin → { ok }
//   POST /api/portfolio-reviews/:id/reassign { mentorId } admin → { ok } (submitted | in_review | revision_submitted; mentor listed in settings, with an account)
// Stage 2 (mentor review + result):
//   GET  /api/portfolio-reviews/queue                verified mentor → { items: MentorQueueItem[] }
//   POST /api/portfolio-reviews/:id/start            assigned mentor → PortfolioReviewDetail (submitted → in_review)
//   PUT  /api/portfolio-reviews/:id/review { review, expectedUpdatedAt } assigned mentor → { updatedAt } | 409 conflict
//   POST /api/portfolio-reviews/:id/submit { review } assigned mentor → { ok } | 400 not_ready
//   PUT  /api/portfolio-reviews/:id/actions/:actionId { done } owner → { actionsDone }
// Stage 3 (revision, rating, badge):
//   POST /api/portfolio-reviews/:id/revision          owner → { ok } (reviewed → revision_submitted, new snapshot)
//   POST /api/portfolio-reviews/:id/revision-result { actions, note } assigned mentor → { ok } (→ closed)
//   POST /api/portfolio-reviews/:id/close { rating, comment } owner → { ok } (reviewed → closed, no revision)
//   POST /api/portfolio-reviews/:id/rating { rating, comment } owner → { ok } (closed, once)
//   PUT  /api/portfolio-reviews/:id/badge { hidden }  owner → { ok }
//   GET  /api/portfolio-reviews/badge?project=<id>    login → own badge | null
//   GET  /api/portfolio-reviews/public/by-share/:shareId public → { badge: PublicReviewBadge | null }
//   GET  /api/portfolio-reviews/public/by-certificate/:code public → { badge: PublicReviewBadge | null }
//   GET  /api/portfolio-reviews/public/pricing       public → { from: number | null, items: [{ projectId, title, difficulty, price }] } (null = not open)
// Online payment (Mayar, src/lib/onlinePayment.ts + api/_lib/reviewPayments.ts):
//   POST /api/portfolio-reviews/:id/checkout          owner → { url, expiresAt } (hosted checkout; reused while still good)
//   POST /api/portfolio-reviews/:id/checkout/sync     owner → { outcome, review } (asks Mayar, settles when paid; throttled)
//   Webhook: POST /api/payments/mayar/webhook/:token (api/_endpoints/payments.ts)

function body(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

/** First bytes of each accepted proof type: the declared type has to match the file. */
async function verifiedMentorsById() {
  const mentors = await listMentors({ verifiedOnly: true });
  return new Map(mentors.map((m) => [m.id, m]));
}

/** Settings as offered: online payment counts only when the gateway is configured on this deployment. */
function offerSettings(settings: PortfolioReviewSettings): PortfolioReviewSettings {
  return { ...settings, onlinePayment: settings.onlinePayment && mayarConfigured() };
}

/** Origin for the checkout's return link: this deployment's host (previews included), else the site. */
function requestOrigin(req: VercelRequest): string {
  const raw = req.headers['x-forwarded-host'] ?? req.headers.host;
  const host = (Array.isArray(raw) ? raw[0] : raw ?? '').split(',')[0].trim();
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE_URL;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${local ? 'http' : 'https'}://${host}`;
}

/** `viewerUserId`: the learner asking; their own mentor profile is never offered (a mentor can't review themselves). */
async function buildOffer(settings: PortfolioReviewSettings, projectId: string, viewerUserId?: string): Promise<ReviewOffer> {
  const [mentors, loads] = await Promise.all([verifiedMentorsById(), mentorLoads()]);
  const effective = offerSettings(settings);
  const price = settings.prices[projectId] ?? null;
  const open = reviewsOpen(effective) && price !== null;
  return {
    open,
    price,
    onlinePayment: effective.onlinePayment,
    // Not gated on `open`: a request made before the project's price or the
    // mentor list was removed still has to be paid (creating one is gated below).
    paymentMethods: settings.paymentMethods,
    mentors: settings.mentors.flatMap((slot) => {
      const m = mentors.get(slot.mentorId);
      if (!m || (viewerUserId && m.userId === viewerUserId)) return [];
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
    ...(await buildOffer(settings, projectId, session.userId)),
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
  const offer = await buildOffer(settings, projectId, session.userId);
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
  const { settings } = await readReviewSettings();
  const method = settings.paymentMethods.find((m) => m.id === b.methodId);
  if (!method) return res.status(400).json({ error: 'invalid_method', message: 'Pilih metode pembayaran yang tersedia.' });

  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[contentType];
  let url: string;
  try {
    const blob = await blobPut(`PaymentProof/${id}/${Date.now()}.${ext}`, buffer, {
      access: 'private', token, contentType, addRandomSuffix: true,
    });
    url = blob.url;
  } catch (err) {
    const message = (await blobErrorMessage(err)) ?? 'Gagal menyimpan bukti transfer.';
    return res.status(500).json({ error: 'blob_upload_failed', message });
  }

  const updated = await submitPayment(id, session.userId, {
    path: url, contentType, sender: sender.value, method: { id: method.id, kind: method.kind, name: method.name },
  });
  if (!updated) return res.status(409).json({ error: 'invalid_status', message: 'Status review berubah. Muat ulang halaman.' });
  await captureServerEvent({
    event: 'payment_proof_submitted',
    distinctId: session.userId,
    properties: { offer: 'portfolio_review', project_id: current.projectId, method_kind: method.kind },
  });
  // Paying by transfer: an open online checkout would let the learner pay twice.
  await retireReviewCheckouts(id);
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
  const file = await blobGet(proof.path, { access: 'private', token });
  if (!file || file.statusCode !== 200) return res.status(404).json({ error: 'not_found' });
  const bytes = Buffer.from(await new Response(file.stream).arrayBuffer());
  res.setHeader('Content-Type', proof.contentType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', 'inline');
  return res.status(200).send(bytes);
}

async function handleCheckout(req: VercelRequest, res: VercelResponse, id: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');
  const { settings } = await readReviewSettings();
  if (!offerSettings(settings).onlinePayment) {
    return res.status(409).json({ error: 'online_unavailable', message: 'Pembayaran online sedang tidak tersedia. Gunakan transfer manual.' });
  }
  if (!(await checkRateLimit(`review-checkout:${session.userId}`, 20, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak percobaan. Coba lagi nanti.' });
  }
  try {
    const result = await startReviewCheckout(id, session.userId, requestOrigin(req));
    if (result.ok) return res.status(200).json(result.checkout);
    if (result.error === 'not_found') return res.status(404).json({ error: 'not_found' });
    if (result.error === 'window_closed') {
      return res.status(409).json({ error: 'window_closed', message: 'Batas waktu pembayaran hampir habis. Ajukan review baru.' });
    }
    return res.status(409).json({ error: 'invalid_status', message: 'Pengajuan ini tidak menunggu pembayaran.' });
  } catch (err) {
    console.error('review checkout failed', id, err);
    if (err instanceof MayarError) {
      return res.status(502).json({ error: 'gateway_error', message: 'Gagal membuka halaman pembayaran. Coba lagi sebentar lagi.' });
    }
    throw err;
  }
}

async function handleCheckoutSync(req: VercelRequest, res: VercelResponse, id: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');
  const current = await readReviewDetail(id, session.userId);
  if (!current) return res.status(404).json({ error: 'not_found' });
  let outcome = 'unpaid';
  try {
    outcome = await syncReviewPayments(id);
  } catch (err) {
    // The gateway is down: answer with what we know, the next poll or the webhook settles it.
    console.error('review checkout sync failed', id, err);
  }
  return res.status(200).json({ outcome, review: await readReviewDetail(id, session.userId) });
}

/** Admin list: each review's paid online payment (method, refund flag). */
async function withOnlinePayments(items: AdminPortfolioReview[]): Promise<AdminPortfolioReview[]> {
  const paid = await listPaidPayments('portfolio_review');
  if (paid.length === 0) return items;
  const byReview = new Map<string, typeof paid>();
  for (const p of paid) byReview.set(p.refId, [...(byReview.get(p.refId) ?? []), p]);
  return items.map((r) => {
    const list = byReview.get(r.id);
    if (!list) return r;
    // The one that paid for the review, else the latest (a payment that came in after it ended).
    const p = list.find((x) => x.fulfilledAt) ?? list[0];
    return {
      ...r,
      onlinePayment: {
        amount: p.amount, paidAt: p.paidAt ?? p.updatedAt, method: p.paymentMethod, providerPaymentId: p.providerPaymentId,
        needsRefund: list.some((x) => !x.fulfilledAt),
      },
    };
  });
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
    if (current.status !== 'submitted') return res.status(200).json(current);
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
  await notifyReview('review_sent', id);
  return res.status(200).json({ ok: true });
}

async function handleRevisionResult(req: VercelRequest, res: VercelResponse, id: string) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const mentorId = await mentorIdOf(session.userId);
  if (!mentorId) return res.status(403).json({ error: 'not_mentor' });
  const current = await readReviewForViewer(id, { userId: session.userId, isAdmin: false, mentorId });
  if (!current || current.viewerRole !== 'mentor' || !current.review) return res.status(404).json({ error: 'not_found' });
  if (current.status !== 'revision_submitted') return res.status(409).json({ error: 'invalid_status', message: 'Tidak ada revisi yang menunggu dicek.' });
  const check = validateRevisionResult(body(req), current.review);
  if (!check.ok) return res.status(400).json({ error: 'invalid_result', message: check.error });
  const ok = await submitRevisionResult(id, mentorId, check.result);
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Revisi ini sudah dicek.' });
  await notifyReview('revision_checked', id);
  return res.status(200).json({ ok: true });
}

async function handleMenteeStage3(req: VercelRequest, res: VercelResponse, id: string, action: 'revision' | 'close' | 'rating' | 'badge') {
  const session = await resolveSession(req, res);
  if (!session) return;
  const current = await readReviewDetail(id, session.userId);
  if (!current) return res.status(404).json({ error: 'not_found' });
  const b = body(req);

  if (action === 'revision') {
    const project = await loadSimulatorProject(current.projectId);
    const record = await readProgress(session.userId, current.projectId);
    if (!project || !record || !projectFinished(project, record.data)) {
      return res.status(409).json({ error: 'not_complete', message: 'Semua phase project harus tetap selesai sebelum revisi diajukan.' });
    }
    const ok = await requestRevision(id, session.userId, buildReviewSnapshot(project, record.data, new Date().toISOString()));
    if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Revisi tidak bisa diajukan: sudah dipakai atau lewat 14 hari.' });
    await notifyReview('revision_submitted', id);
    return res.status(200).json({ ok: true });
  }
  if (action === 'badge') {
    const ok = await setBadgeHidden(id, session.userId, b.hidden === true);
    if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Badge hanya untuk review yang sudah ditutup.' });
    return res.status(200).json({ ok: true });
  }
  const rating = validateRating(b.rating, b.comment);
  if (!rating.ok) return res.status(400).json({ error: 'invalid_rating', message: rating.error });
  const ok = action === 'close'
    ? await closeWithRating(id, session.userId, rating.rating, rating.comment)
    : await rateReview(id, session.userId, rating.rating, rating.comment);
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: action === 'close' ? 'Review ini tidak bisa ditutup.' : 'Review ini sudah diberi rating.' });
  return res.status(200).json({ ok: true });
}

async function handleSettings(req: VercelRequest, res: VercelResponse) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ...(await readReviewSettings()), onlineAvailable: mayarConfigured() });
  if (req.method !== 'PUT') return methodNotAllowed(res, 'GET, PUT');

  const b = body(req);
  const check = validateReviewSettings(b.settings);
  if (!check.ok) return res.status(400).json({ error: 'invalid_settings', errors: check.errors });
  const mentors = await verifiedMentorsById();
  const errors = check.settings.mentors.flatMap((s) => {
    const m = mentors.get(s.mentorId);
    if (!m) return [`mentors: "${s.mentorId}" bukan mentor terverifikasi.`];
    // The review screen is found through mentors.user_id: without an account the mentor could never open their queue.
    if (!m.userId) return [`mentors: ${m.name} belum terhubung ke akun login.`];
    return [];
  });
  if (errors.length > 0) return res.status(400).json({ error: 'invalid_settings', errors, message: errors[0] });
  const expected = typeof b.expectedUpdatedAt === 'string' ? b.expectedUpdatedAt : null;
  const written = await writeReviewSettings(check.settings, expected);
  if (!written.ok) return res.status(409).json({ error: 'conflict', current: { ...(await readReviewSettings()), onlineAvailable: mayarConfigured() } });
  return res.status(200).json({ settings: check.settings, updatedAt: written.updatedAt, onlineAvailable: mayarConfigured() });
}

// Once per order: confirmPayment only succeeds on the payment_submitted → submitted transition.
async function trackPurchaseConfirmed(id: string, channel: 'manual_transfer' | 'online') {
  const facts = await readPurchaseFacts(id).catch(() => null);
  if (!facts) return;
  await captureServerEvent({
    event: 'purchase_confirmed',
    distinctId: facts.menteeUserId,
    properties: { offer: 'portfolio_review', amount: facts.price, currency: 'IDR', project_id: facts.projectId, channel },
  });
}

async function handleAdminAction(req: VercelRequest, res: VercelResponse, id: string, action: string) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  let ok = false;
  if (action === 'confirm') {
    ok = await confirmPayment(id, session.userId);
    if (ok) {
      await notifyReview('payment_confirmed', id);
      await trackPurchaseConfirmed(id, 'manual_transfer');
    }
  } else if (action === 'reject') {
    const reason = validateRejectReason(body(req).reason);
    if (!reason.ok) return res.status(400).json({ error: 'invalid_reason', message: reason.error });
    ok = await rejectPayment(id, session.userId, reason.value);
    if (ok) await notifyReview('payment_rejected', id);
  } else if (action === 'reassign') {
    const mentorId = typeof body(req).mentorId === 'string' ? (body(req).mentorId as string) : '';
    const [mentors, { settings }] = await Promise.all([verifiedMentorsById(), readReviewSettings()]);
    const mentor = mentors.get(mentorId);
    if (!mentor) return res.status(400).json({ error: 'invalid_mentor', message: 'Mentor tidak ditemukan.' });
    // Same rules as the settings: the mentor finds the review through their account, and only listed mentors take reviews.
    if (!mentor.userId) return res.status(400).json({ error: 'invalid_mentor', message: `${mentor.name} belum terhubung ke akun login.` });
    if (!settings.mentors.some((m) => m.mentorId === mentorId)) {
      return res.status(400).json({ error: 'invalid_mentor', message: `${mentor.name} belum dipilih sebagai mentor review di Pengaturan.` });
    }
    ok = await reassignReview(id, mentorId, mentor.userId);
  } else if (action === 'cancel') {
    ok = await cancelByAdmin(id);
    if (ok) await retireReviewCheckouts(id);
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
    if (first === 'badge' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const session = await resolveSession(req, res);
      if (!session) return;
      const projectId = typeof req.query.project === 'string' ? req.query.project : '';
      if (!SIMULATOR_ID_PATTERN.test(projectId)) return res.status(400).json({ error: 'invalid_project' });
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ badge: await readOwnBadge(session.userId, projectId) });
    }
    if (first === 'public' && second === 'by-share' && third && path.length === 3) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const badge = SHARE_ID_PATTERN.test(third) ? await readBadgeByShareId(third) : null;
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({ badge });
    }
    if (first === 'public' && second === 'pricing' && path.length === 2) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const { settings } = await readReviewSettings();
      const effective = offerSettings(settings);
      const from = lowestReviewPrice(effective);
      // Price per project for the product page's price list (only while reviews are open).
      const items = from === null ? [] : (await Promise.all(Object.entries(effective.prices).map(async ([projectId, price]) => {
        const project = await loadSimulatorProject(projectId);
        return project ? { projectId, title: project.product, difficulty: project.difficulty, price } : null;
      }))).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => a.price - b.price);
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({ from, items });
    }
    if (first === 'public' && second === 'by-certificate' && third && path.length === 3) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const code = normalizeCertificateCode(third);
      const badge = code ? await readBadgeByCertificateCode(code) : null;
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({ badge });
    }
    if (first === 'queue' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      return await handleQueue(req, res);
    }
    if (first === 'admin' && path.length === 1) {
      if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
      const session = await resolveAdminSession(req, res);
      if (!session) return;
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ items: await withOnlinePayments(await listAdminReviews()) });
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
      if (detail.viewerRole === 'mentee' && (detail.status === 'awaiting_payment' || detail.status === 'payment_rejected')) {
        detail.onlineCheckout = await openReviewCheckout(id);
      }
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(detail);
    }
    if (second === 'payment' && path.length === 2) {
      if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
      return await handlePayment(req, res, id);
    }
    if (second === 'checkout' && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleCheckout(req, res, id);
    }
    if (second === 'checkout' && third === 'sync' && path.length === 3) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleCheckoutSync(req, res, id);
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
      await retireReviewCheckouts(id);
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
    if ((second === 'revision' || second === 'close' || second === 'rating') && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleMenteeStage3(req, res, id, second);
    }
    if (second === 'badge' && path.length === 2) {
      if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
      return await handleMenteeStage3(req, res, id, 'badge');
    }
    if (second === 'revision-result' && path.length === 2) {
      if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
      return await handleRevisionResult(req, res, id);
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
