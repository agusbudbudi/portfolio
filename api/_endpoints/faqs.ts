import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession } from '../_lib/auth.js';
import {
  createFaq, deleteFaq, listFaqs, listPublishedFaqs, patchFaq, readFaq, reorderFaqs, updateFaq, type FaqWriteResult,
} from '../_lib/faqStore.js';
import { validateFaq, validateFaqPatch } from '../../src/lib/faqValidation.js';
import { FAQ_CATEGORIES, type FaqCategory } from '../../src/types/faq.js';

// Routes:
//   GET    /api/faqs                    public: { faqs: PublicFaq[] } published only, display order
//   GET    /api/faqs/admin              admin: { faqs: Faq[] } including drafts
//   POST   /api/faqs/admin              admin: create (goes last in its category)
//   PUT    /api/faqs/admin/order        admin: { category, ids } sets the order of one category
//   PUT    /api/faqs/admin/:id          admin: replace, CAS via x-faq-updated-at
//   PATCH  /api/faqs/admin/:id          admin: { status?, landings? }, CAS via x-faq-updated-at
//   DELETE /api/faqs/admin/:id          admin: delete permanently

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const UPDATED_AT_HEADER = 'x-faq-updated-at';

function readBody(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

function expectedVersion(req: VercelRequest, fallback: string): string {
  const header = req.headers[UPDATED_AT_HEADER];
  return typeof header === 'string' ? header : fallback;
}

function sendWrite(res: VercelResponse, write: FaqWriteResult, okStatus = 200) {
  if (write.ok) return res.status(okStatus).json(write.value);
  if (write.reason === 'not_found') return res.status(404).json({ error: 'not_found' });
  // 400, not 409: 409 on these routes always means a CAS version conflict to the admin client.
  if (write.reason === 'duplicate') return res.status(400).json({ error: 'duplicate', message: write.message, errors: [write.message] });
  return res.status(409).json({ error: 'conflict', current: write.current });
}

async function handlePublic(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  // Same edge cache as /api/config: an admin edit is live within about a minute.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({ faqs: await listPublishedFaqs() });
}

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ faqs: await listFaqs() });
  if (req.method === 'POST') {
    const result = validateFaq(readBody(req));
    if (!result.ok) return res.status(400).json({ error: 'invalid_faq', errors: result.errors });
    return sendWrite(res, await createFaq(result.faq), 201);
  }
  return methodNotAllowed(res, 'GET, POST');
}

async function handleOrder(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
  const body = readBody(req);
  const category = body.category as FaqCategory;
  const ids = body.ids;
  if (!(FAQ_CATEGORIES as readonly string[]).includes(category as string) || !Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && ID_RE.test(id))) {
    return res.status(400).json({ error: 'invalid_order', errors: ['Kategori atau urutan tidak valid.'] });
  }
  if (!(await reorderFaqs(category, ids as string[]))) {
    return res.status(409).json({ error: 'stale_order', message: 'Daftar FAQ berubah di tempat lain. Muat ulang lalu coba lagi.' });
  }
  return res.status(200).json({ faqs: await listFaqs() });
}

async function handleAdminItem(req: VercelRequest, res: VercelResponse, id: string) {
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  const existing = await readFaq(id);
  if (!existing) return res.status(404).json({ error: 'not_found' });

  if (req.method === 'PUT') {
    const result = validateFaq(readBody(req));
    if (!result.ok) return res.status(400).json({ error: 'invalid_faq', errors: result.errors });
    return sendWrite(res, await updateFaq(id, result.faq, expectedVersion(req, existing.updatedAt)));
  }
  if (req.method === 'PATCH') {
    const result = validateFaqPatch(readBody(req));
    if (!result.ok) return res.status(400).json({ error: 'invalid_faq', errors: result.errors });
    return sendWrite(res, await patchFaq(id, result.patch, expectedVersion(req, existing.updatedAt)));
  }
  if (req.method === 'DELETE') {
    await deleteFaq(id);
    return res.status(204).end();
  }
  return methodNotAllowed(res, 'PUT, PATCH, DELETE');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, second] = path;

  if (path.length === 0) return handlePublic(req, res);
  if (first === 'admin' && path.length === 1) return handleAdminList(req, res);
  if (first === 'admin' && second === 'order' && path.length === 2) return handleOrder(req, res);
  if (first === 'admin' && second && ID_RE.test(second) && path.length === 2) return handleAdminItem(req, res, second);
  return res.status(404).json({ error: 'not_found' });
}
