import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHmac } from 'node:crypto';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit, ipNetwork } from '../_lib/rateLimit.js';
import { deleteTestimonial, listLandingTestimonials, listTestimonials, patchTestimonial, saveTestimonial } from '../_lib/testimonialStore.js';
import { readUserById } from '../_lib/userStore.js';
import { isTestimonialStatus, validateTestimonial } from '../../src/lib/testimonialValidation.js';

// Routes:
//   GET    /api/testimonials            public: { testimonials: PublicTestimonial[] } switched on for the landing page
//   POST   /api/testimonials            guest or account: send one (an account's replaces its previous one)
//   GET    /api/testimonials/admin      admin: { testimonials: Testimonial[] }, newest first
//   PATCH  /api/testimonials/admin/:id  admin: { status?, showOnLanding?, updatedAt }, 409 when it changed meanwhile
//   DELETE /api/testimonials/admin/:id  admin: delete permanently, version in x-testimonial-updated-at, 409 like PATCH

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Guests behind one office or campus network share these.
const GUEST_PER_HOUR = 5;
const GUEST_PER_DAY = 15;
// All guests together, for a sender that keeps changing networks. Accounts are not affected.
const ALL_GUESTS_PER_HOUR = 300;

function readBody(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

/** Rate-limit key for a guest's network: a keyed hash, so the IP address itself is never stored. */
function guestKey(req: VercelRequest): string {
  const header = req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'];
  const ip = (Array.isArray(header) ? header[0] : header)?.split(',')[0].trim() || 'unknown';
  return createHmac('sha256', process.env.SESSION_SECRET ?? '').update(ipNetwork(ip)).digest('hex').slice(0, 32);
}

/** Which guest limit is used up, or null. The shared one comes last, so refused senders don't use it up. */
async function guestLimitHit(req: VercelRequest): Promise<'hour' | 'day' | 'busy' | null> {
  const key = guestKey(req);
  if (!(await checkRateLimit(`testimonial:guest:${key}`, GUEST_PER_HOUR, HOUR))) return 'hour';
  if (!(await checkRateLimit(`testimonial:guest-day:${key}`, GUEST_PER_DAY, DAY))) return 'day';
  if (!(await checkRateLimit('testimonial:guests', ALL_GUESTS_PER_HOUR, HOUR))) return 'busy';
  return null;
}

async function handleLanding(res: VercelResponse) {
  // Same edge cache as /api/faqs: a switch in the admin is live within about a minute.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({ testimonials: await listLandingTestimonials() });
}

async function handleSubmit(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');
  const body = readBody(req);

  // Hidden field only bots fill in: answer as if it worked, store nothing.
  if (typeof body.trap === 'string' && body.trap) return res.status(201).json({ ok: true });

  // A token that no longer works is a 401, not a silent guest submission.
  const guest = !req.headers.authorization;
  const session = guest ? null : await resolveSession(req, res);
  if (!guest && !session) return;

  const result = validateTestimonial(body, { guest });
  if (!result.ok) return res.status(400).json({ error: 'invalid_testimonial', fields: result.errors });

  const user = session ? await readUserById(session.userId) : null;
  if (session && !user) return res.status(401).json({ error: 'unauthorized' });

  const limit = user
    ? (await checkRateLimit(`testimonial:user:${user.id}`, 5, HOUR)) ? null : 'hour'
    : await guestLimitHit(req);
  if (limit) return res.status(429).json({ error: 'rate_limited', limit });

  await saveTestimonial(result.value, user
    ? { userId: user.id, name: user.name, email: user.email }
    : { userId: null, name: result.value.name!, email: null });
  return res.status(201).json({ ok: true });
}

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  return res.status(200).json({ testimonials: await listTestimonials() });
}

async function handleAdminItem(req: VercelRequest, res: VercelResponse, id: string) {
  if (!(await resolveAdminSession(req, res))) return;
  if (req.method === 'PATCH') {
    const { status, showOnLanding, updatedAt } = readBody(req);
    if (
      typeof updatedAt !== 'string'
      || (status === undefined && showOnLanding === undefined)
      || (status !== undefined && !isTestimonialStatus(status))
      || (showOnLanding !== undefined && typeof showOnLanding !== 'boolean')
    ) {
      return res.status(400).json({ error: 'invalid_body', errors: ['Perubahan tidak valid.'] });
    }
    const write = await patchTestimonial(id, { status, showOnLanding }, updatedAt);
    if (write.ok) return res.status(200).json(write.value);
    if (write.reason === 'conflict') return res.status(409).json({ error: 'conflict', current: write.current });
    if (write.reason === 'no_consent') {
      return res.status(400).json({ error: 'no_consent', errors: ['Pengirim tidak mengizinkan testimoni ini ditampilkan.'] });
    }
    if (write.reason === 'not_approved') {
      return res.status(400).json({ error: 'not_approved', errors: ['Setujui testimoni ini dulu sebelum ditampilkan di landing.'] });
    }
    return res.status(404).json({ error: 'not_found' });
  }
  if (req.method === 'DELETE') {
    const version = req.headers['x-testimonial-updated-at'];
    if (typeof version !== 'string') return res.status(400).json({ error: 'invalid_body', errors: ['Versi testimoni wajib.'] });
    const outcome = await deleteTestimonial(id, version);
    if (outcome === 'deleted') return res.status(204).end();
    return res.status(outcome === 'conflict' ? 409 : 404).json({ error: outcome });
  }
  return methodNotAllowed(res, 'PATCH, DELETE');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, second] = path;

  res.setHeader('Cache-Control', 'no-store');
  if (path.length === 0) return req.method === 'GET' ? handleLanding(res) : handleSubmit(req, res);
  if (first === 'admin' && path.length === 1) return handleAdminList(req, res);
  if (first === 'admin' && second && ID_RE.test(second) && path.length === 2) return handleAdminItem(req, res, second);
  return res.status(404).json({ error: 'not_found' });
}
