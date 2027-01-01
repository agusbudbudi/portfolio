// Kits API (src/types/kit.ts). Kit content only ever leaves through here, after
// the access check in _lib/kitAccess.ts; every response is private, no-store.
//
// Buyer (login):
//   GET  /api/kits/mine                              { kits: MyKit[] } (Kit Saya)
//   GET  /api/kits/:slug                             KitOutline | 403 KitLockedInfo
//   GET  /api/kits/:slug/sections/:sectionId         KitSectionView (one section at a time)
//   POST /api/kits/:slug/files/:fileId/link          { url } signed, 5 minutes, this user only
//   GET  /api/kits/file?t=<token>                    the PDF, stamped with the buyer's name and email
// Admin:
//   GET    /api/kits/admin                           { kits: KitSummary[] }
//   POST   /api/kits/admin                           KitEdit → 201 Kit | 409 slug_taken
//   GET    /api/kits/admin/:id                       Kit
//   PUT    /api/kits/admin/:id                       KitEdit, CAS x-kit-updated-at → Kit | 409 conflict (current)
//   DELETE /api/kits/admin/:id                       409 in_use when a product points at it
//   POST   /api/kits/admin/:id/files                 { name, dataBase64 } PDF → { path, size }
//   GET    /api/kits/admin/:id/readers               { readers: KitReaderStats[] }
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { blobPut, blobGet, blobErrorMessage } from '../_lib/blob.js';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { captureServerEvent } from '../_lib/analytics.js';
import {
  createKit, deleteKit, kitReaderStats, listKitSummaries, logKitAccess, readKit, readKitBySlug, updateKit,
} from '../_lib/kitStore.js';
import {
  FILE_LINK_TTL_MS, listMyKits, readLicensee, resolveKitAccess, signFileToken, stampPdf, verifyFileToken,
} from '../_lib/kitAccess.js';
import { loadSimulatorProject } from '../_lib/simulatorProjects.js';
import { loadAnswerKeys } from '../_lib/answerKeys.js';
import { readUserById } from '../_lib/userStore.js';
import { KIT_ID_RE, KIT_ITEM_ID_RE, KIT_LIMITS, kitSectionCount, newKitId, validateKitEdit } from '../../src/lib/kitValidation.js';
import { isProductSlug } from '../../src/lib/productValidation.js';
import type { Kit, KitOutline, KitSection, KitSectionView, KitWorkedProject, MyKit } from '../../src/types/kit.js';

const body = (req: VercelRequest) => (typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {});

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

function clientIp(req: VercelRequest): string | null {
  const header = req.headers['x-real-ip'] ?? req.headers['x-forwarded-for'];
  return (Array.isArray(header) ? header[0] : header)?.split(',')[0].trim() || null;
}
const userAgent = (req: VercelRequest) => (typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null);

// ---- buyer ------------------------------------------------------------------

/** Session + kit + access, or the response already written. */
async function openKit(req: VercelRequest, res: VercelResponse, slug: string) {
  const session = await resolveSession(req, res);
  if (!session) return null;
  if (!(await checkRateLimit(`kit-read:${session.userId}`, 240, 10 * 60_000))) {
    res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.' });
    return null;
  }
  const kit = isProductSlug(slug) ? await readKitBySlug(slug) : null;
  const isAdmin = session.roles.includes('admin');
  if (!kit || (kit.status === 'draft' && !isAdmin)) {
    res.status(404).json({ error: 'not_found', message: 'Kit tidak ditemukan.' });
    return null;
  }
  const access = await resolveKitAccess(kit, session.userId, isAdmin);
  if (!access.ok) {
    if (access.reason === 'not_yet') {
      res.status(403).json({ error: 'not_yet', message: 'Kit ini dibuka pada tanggal pengiriman.', availableFrom: access.availableFrom });
    } else {
      res.status(403).json({ error: 'not_owned', message: 'Kit ini hanya untuk pembeli.', productSlug: access.productSlug });
    }
    return null;
  }
  return { session, kit, access };
}

async function handleMine(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const session = await resolveSession(req, res);
  if (!session) return;
  const rows = await listMyKits(session.userId);
  const kits: MyKit[] = await Promise.all(rows.map(async ({ kitId, ...row }) => {
    const kit = await readKit(kitId);
    const sections = kit ? await Promise.all(kit.sections.map(outlineSection)) : [];
    const counts: MyKit['counts'] = {};
    for (const sec of sections) counts[sec.kind] = (counts[sec.kind] ?? 0) + sec.count;
    return { ...row, counts, sectionCount: sections.length };
  }));
  return res.status(200).json({ kits });
}

async function workedProject(projectId: string): Promise<KitWorkedProject | null> {
  const [project, keys] = await Promise.all([loadSimulatorProject(projectId), loadAnswerKeys(projectId)]);
  if (!project) return null;
  return {
    projectId,
    title: project.title,
    product: project.product,
    summary: project.summary,
    prd: project.prd ?? null,
    phases: project.phases.map((phase) => ({
      id: phase.id,
      title: phase.title,
      summary: phase.summary,
      ...(phase.prdAddendum ? { prdAddendum: phase.prdAddendum } : {}),
      assignments: phase.assignments.map((a) => ({
        id: a.id, title: a.title, instructions: a.instructions, expectedOutput: a.expectedOutput ?? [],
        answerKey: keys?.[a.id] ?? null,
      })),
    })),
  };
}

async function outlineSection(s: KitSection): Promise<KitOutline['sections'][number]> {
  const base = { id: s.id, kind: s.kind, title: s.title, ...(s.intro ? { intro: s.intro } : {}) };
  if (s.kind === 'worked_project') {
    const project = await loadSimulatorProject(s.projectId);
    const ids = project?.phases.flatMap((p) => p.assignments.map((a) => a.id)) ?? [];
    return { ...base, count: ids.length, itemIds: ids, phases: project?.phases.length ?? 0 };
  }
  if (s.kind === 'qa') return { ...base, count: s.items.length, itemIds: s.items.map((i) => i.id) };
  if (s.kind === 'guide') return { ...base, count: s.steps.length, itemIds: s.steps.map((i) => i.id) };
  return { ...base, count: kitSectionCount(s), itemIds: [] };
}

async function handleOutline(req: VercelRequest, res: VercelResponse, slug: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const opened = await openKit(req, res, slug);
  if (!opened) return;
  const { session, kit, access } = opened;
  const outline: KitOutline = {
    id: kit.id,
    slug: kit.slug,
    title: kit.title,
    description: kit.description,
    sections: await Promise.all(kit.sections.map(outlineSection)),
    licensee: await readLicensee(session.userId, access.orderId),
    preview: access.preview,
  };
  if (!access.preview) {
    await logKitAccess({ kitId: kit.id, userId: session.userId, action: 'open', ip: clientIp(req), userAgent: userAgent(req) });
    await captureServerEvent({ event: 'kit_opened', distinctId: session.userId, properties: { kit_id: kit.id } });
  }
  return res.status(200).json(outline);
}

async function handleSection(req: VercelRequest, res: VercelResponse, slug: string, sectionId: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const opened = await openKit(req, res, slug);
  if (!opened) return;
  const { session, kit, access } = opened;
  const section = kit.sections.find((s) => s.id === sectionId);
  if (!section) return res.status(404).json({ error: 'not_found' });
  let view: KitSectionView;
  if (section.kind === 'files') {
    view = { ...section, items: section.items.map(({ id, label, size, note, coverUrl }) => ({ id, label, size, ...(note ? { note } : {}), ...(coverUrl ? { coverUrl } : {}) })) };
  } else if (section.kind === 'worked_project') {
    view = { ...section, project: await workedProject(section.projectId) };
  } else {
    view = section;
  }
  if (!access.preview) await logKitAccess({ kitId: kit.id, userId: session.userId, action: 'section', itemId: section.id, ip: clientIp(req), userAgent: userAgent(req) });
  return res.status(200).json(view);
}

function findFile(kit: Kit, fileId: string) {
  for (const s of kit.sections) {
    if (s.kind !== 'files') continue;
    const item = s.items.find((i) => i.id === fileId);
    if (item) return item;
  }
  return null;
}

async function handleFileLink(req: VercelRequest, res: VercelResponse, slug: string, fileId: string) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const opened = await openKit(req, res, slug);
  if (!opened) return;
  const { session, kit } = opened;
  if (!findFile(kit, fileId)) return res.status(404).json({ error: 'not_found' });
  // Never sign with a missing secret (the HMAC key would be guessable).
  const secret = process.env.SESSION_SECRET;
  if (!secret) return res.status(500).json({ error: 'server_not_configured' });
  if (!(await checkRateLimit(`kit-file:${session.userId}`, 30, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Batas unduhan per jam tercapai. Coba lagi nanti.' });
  }
  const token = signFileToken(secret, { userId: session.userId, kitId: kit.id, fileId, expMs: Date.now() + FILE_LINK_TTL_MS });
  return res.status(200).json({ url: `/api/kits/file?t=${encodeURIComponent(token)}` });
}

async function handleFile(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const secret = process.env.SESSION_SECRET;
  const blobToken = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!secret || !blobToken) return res.status(500).json({ error: 'server_not_configured' });
  const t = typeof req.query.t === 'string' ? req.query.t : '';
  const claim = t ? verifyFileToken(secret, t) : null;
  if (!claim) return res.status(403).json({ error: 'link_expired', message: 'Link unduhan sudah kedaluwarsa. Buka kit lalu klik unduh lagi.' });
  // A link works for 5 minutes and may be opened again; every open stamps a fresh copy, so cap opens per user too.
  if (!(await checkRateLimit(`kit-file-open:${claim.userId}`, 60, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Batas unduhan per jam tercapai. Coba lagi nanti.' });
  }
  // The link is only a pass for 5 minutes: ownership is checked again now.
  const kit = await readKit(claim.kitId);
  if (!kit) return res.status(404).json({ error: 'not_found' });
  const user = await readUserById(claim.userId);
  if (!user) return res.status(403).json({ error: 'not_owned' });
  const access = await resolveKitAccess(kit, claim.userId, user.roles.includes('admin'));
  if (!access.ok) return res.status(403).json({ error: 'not_owned', message: 'Kit ini hanya untuk pembeli.' });
  const file = findFile(kit, claim.fileId);
  if (!file) return res.status(404).json({ error: 'not_found' });

  const blob = await blobGet(file.path, { access: 'private', token: blobToken });
  if (!blob || blob.statusCode !== 200) return res.status(404).json({ error: 'not_found' });
  const original = new Uint8Array(await new Response(blob.stream).arrayBuffer());
  const licensee = await readLicensee(claim.userId, access.orderId);
  let stamped: Uint8Array;
  try {
    stamped = await stampPdf(original, licensee, `${kit.title}: ${file.label}`);
  } catch (err) {
    console.error('kit pdf stamp failed', err);
    return res.status(500).json({ error: 'stamp_failed', message: 'File belum bisa disiapkan. Coba lagi nanti.' });
  }
  if (!access.preview) {
    await logKitAccess({ kitId: kit.id, userId: claim.userId, action: 'file', itemId: file.id, ip: clientIp(req), userAgent: userAgent(req) });
  }
  const name = `${file.label}`.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'kit';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${name}.pdf"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).send(Buffer.from(stamped));
}

// ---- admin ------------------------------------------------------------------

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;
  if (req.method === 'GET') return res.status(200).json({ kits: await listKitSummaries() });
  if (req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');
  const result = validateKitEdit(req.body);
  if (!result.ok) return res.status(400).json({ error: 'invalid', errors: result.errors, message: result.errors[0] });
  const id = newKitId();
  if (!(await createKit(id, result.value))) return res.status(409).json({ error: 'slug_taken', message: 'Slug sudah dipakai kit lain.' });
  return res.status(201).json(await readKit(id));
}

async function handleAdminKit(req: VercelRequest, res: VercelResponse, id: string) {
  if (!(await resolveAdminSession(req, res))) return;
  if (req.method === 'GET') {
    const kit = await readKit(id);
    return kit ? res.status(200).json(kit) : res.status(404).json({ error: 'not_found' });
  }
  if (req.method === 'PUT') {
    const expected = req.headers['x-kit-updated-at'];
    if (typeof expected !== 'string' || !expected) return res.status(428).json({ error: 'missing_version', message: 'Muat ulang kit dulu.' });
    const result = validateKitEdit(req.body);
    if (!result.ok) return res.status(400).json({ error: 'invalid', errors: result.errors, message: result.errors[0] });
    const write = await updateKit(id, result.value, expected);
    if (write.ok) return res.status(200).json(write.kit);
    if (write.reason === 'not_found') return res.status(404).json({ error: 'not_found' });
    if (write.reason === 'slug_taken') return res.status(409).json({ error: 'slug_taken', message: 'Slug sudah dipakai kit lain.' });
    return res.status(409).json({ error: 'conflict', message: 'Kit ini baru diubah di tab lain. Muat ulang dulu.', current: write.current });
  }
  if (req.method === 'DELETE') {
    const result = await deleteKit(id);
    if (result === 'in_use') return res.status(409).json({ error: 'in_use', message: 'Kit masih dipakai produk. Lepas dari produk atau arsipkan saja.' });
    if (result === 'not_found') return res.status(404).json({ error: 'not_found' });
    return res.status(204).end();
  }
  return methodNotAllowed(res, 'GET, PUT, DELETE');
}

async function handleAdminUpload(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (!(await resolveAdminSession(req, res))) return;
  const token = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!token) return res.status(500).json({ error: 'server_not_configured', message: 'BLOB_PRIVATE_READ_WRITE_TOKEN env var is not set.' });
  if (!(await readKit(id))) return res.status(404).json({ error: 'not_found' });
  const b = body(req);
  const data = typeof b.dataBase64 === 'string' ? b.dataBase64 : '';
  const buffer = Buffer.from(data, 'base64');
  if (!buffer.byteLength) return res.status(400).json({ error: 'invalid_file', message: 'Pilih file PDF.' });
  if (buffer.byteLength > KIT_LIMITS.fileBytes) return res.status(413).json({ error: 'file_too_large', message: 'Ukuran PDF maksimal 3 MB.' });
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') return res.status(400).json({ error: 'invalid_file', message: 'File harus PDF.' });
  try {
    const blob = await blobPut(`Kit/${id}/${Date.now()}.pdf`, buffer, { access: 'private', token, contentType: 'application/pdf', addRandomSuffix: true });
    return res.status(200).json({ path: blob.url, size: buffer.byteLength });
  } catch (err) {
    console.error('kit upload failed', err);
    return res.status(502).json({ error: 'upload_failed', message: (await blobErrorMessage(err)) ?? 'Upload gagal. Coba lagi.' });
  }
}

async function handleAdminReaders(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  if (!(await resolveAdminSession(req, res))) return;
  return res.status(200).json({ readers: await kitReaderStats(id) });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, second, third, fourth] = path;
  // Kit content must never be kept by the CDN, the browser cache or a search engine.
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (first === 'mine' && path.length === 1) return handleMine(req, res);
  if (first === 'file' && path.length === 1) return handleFile(req, res);
  if (first === 'admin') {
    if (path.length === 1) return handleAdminList(req, res);
    if (second && KIT_ID_RE.test(second)) {
      if (path.length === 2) return handleAdminKit(req, res, second);
      if (third === 'files' && path.length === 3) return handleAdminUpload(req, res, second);
      if (third === 'readers' && path.length === 3) return handleAdminReaders(req, res, second);
    }
    return res.status(404).json({ error: 'not_found' });
  }
  if (first && isProductSlug(first)) {
    if (path.length === 1) return handleOutline(req, res, first);
    if (second === 'sections' && third && KIT_ITEM_ID_RE.test(third) && path.length === 3) return handleSection(req, res, first, third);
    if (second === 'files' && third && KIT_ITEM_ID_RE.test(third) && fourth === 'link' && path.length === 4) return handleFileLink(req, res, first, third);
  }
  return res.status(404).json({ error: 'not_found' });
}
