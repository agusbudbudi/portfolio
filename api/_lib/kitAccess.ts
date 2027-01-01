// Who may read a kit, signed PDF links, and per-buyer PDF stamping.
// A buyer may read a kit when they hold an active entitlement `product:<id>`
// of a product whose kit_id is that kit, the kit is not a draft, and the
// product's delivery date (pre-order) has come. Admins may read any kit
// (preview). Every check runs on every request: a refund revokes the
// entitlement, so the next request is refused.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getClient, migrate } from './turso.js';
import { kitAvailableFrom } from '../../src/lib/kitValidation.js';
import { orderCode } from '../../src/lib/orders.js';
import type { Kit, MyKit } from '../../src/types/kit.js';

type Row = Record<string, unknown>;

export type KitAccess =
  | { ok: true; preview: boolean; orderId: string | null; productName: string | null }
  | { ok: false; reason: 'not_owned'; productSlug: string | null }
  | { ok: false; reason: 'not_yet'; availableFrom: string };

export async function resolveKitAccess(kit: Kit, userId: string, isAdmin: boolean, nowMs = Date.now()): Promise<KitAccess> {
  await migrate();
  const owned = await getClient().execute({
    sql: `SELECT p.name, p.delivery_date, e.order_id
          FROM products p
          JOIN entitlements e ON e.kind = 'product:' || p.id AND e.user_id = ? AND e.revoked_at IS NULL
          WHERE p.kit_id = ?
          ORDER BY e.granted_at`,
    args: [userId, kit.id],
  });
  const rows = owned.rows as Row[];
  if (rows.length > 0 && kit.status !== 'draft') {
    // Several products may open one kit: any one that is already open is enough.
    let earliest: string | null = null;
    for (const row of rows) {
      const from = kitAvailableFrom((row.delivery_date as string | null) ?? null, nowMs);
      if (!from || isAdmin) return { ok: true, preview: false, orderId: row.order_id as string, productName: row.name as string };
      if (!earliest || from < earliest) earliest = from;
    }
    return { ok: false, reason: 'not_yet', availableFrom: earliest as string };
  }
  if (isAdmin) return { ok: true, preview: true, orderId: null, productName: null };
  const product = await getClient().execute({
    sql: "SELECT slug FROM products WHERE kit_id = ? AND status = 'active' ORDER BY sort_order LIMIT 1",
    args: [kit.id],
  });
  return { ok: false, reason: 'not_owned', productSlug: (product.rows[0]?.slug as string | undefined) ?? null };
}

/** "Kit Saya": kits the user holds through an active entitlement (drafts left out). `kitId` is internal (the endpoint adds the section counts) and is not sent. */
export async function listMyKits(userId: string, nowMs = Date.now()): Promise<(Omit<MyKit, 'counts' | 'sectionCount'> & { kitId: string })[]> {
  await migrate();
  const r = await getClient().execute({
    sql: `SELECT k.id AS kit_id, k.slug, k.title, k.description, p.name AS product_name, p.delivery_date, MIN(e.granted_at) AS granted_at
          FROM entitlements e
          JOIN products p ON e.kind = 'product:' || p.id
          JOIN kits k ON k.id = p.kit_id
          WHERE e.user_id = ? AND e.revoked_at IS NULL AND k.status <> 'draft'
          GROUP BY k.id ORDER BY granted_at DESC`,
    args: [userId],
  });
  return (r.rows as Row[]).map((row) => ({
    slug: row.slug as string,
    title: row.title as string,
    description: (row.description as string) ?? '',
    productName: row.product_name as string,
    availableFrom: kitAvailableFrom((row.delivery_date as string | null) ?? null, nowMs),
    purchasedAt: row.granted_at as string,
    kitId: row.kit_id as string,
  }));
}

/** Watermark line: whose copy this is. */
export async function readLicensee(userId: string, orderId: string | null): Promise<{ name: string; email: string; orderCode: string | null }> {
  await migrate();
  const r = await getClient().execute({ sql: 'SELECT name, email FROM users WHERE id = ?', args: [userId] });
  const row = r.rows[0] as Row | undefined;
  return {
    name: (row?.name as string | undefined) ?? '',
    email: (row?.email as string | undefined) ?? '',
    orderCode: orderId ? orderCode(orderId) : null,
  };
}

// ---- signed PDF links ------------------------------------------------------

export const FILE_LINK_TTL_MS = 5 * 60_000;

const b64url = (buf: Buffer) => buf.toString('base64url');

/** `<payload>.<sig>`: payload = base64url JSON {u, k, f, e}. Bound to one user, kit, file and expiry. */
export function signFileToken(secret: string, input: { userId: string; kitId: string; fileId: string; expMs: number }): string {
  const payload = b64url(Buffer.from(JSON.stringify({ u: input.userId, k: input.kitId, f: input.fileId, e: input.expMs })));
  const sig = b64url(createHmac('sha256', `kit-file:${secret}`).update(payload).digest());
  return `${payload}.${sig}`;
}

export function verifyFileToken(secret: string, token: string, nowMs = Date.now()): { userId: string; kitId: string; fileId: string } | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', `kit-file:${secret}`).update(payload).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { u?: unknown; k?: unknown; f?: unknown; e?: unknown };
    if (typeof data.u !== 'string' || typeof data.k !== 'string' || typeof data.f !== 'string' || typeof data.e !== 'number') return null;
    if (data.e < nowMs) return null;
    return { userId: data.u, kitId: data.k, fileId: data.f };
  } catch {
    return null;
  }
}

// ---- PDF stamping ----------------------------------------------------------

/** Helvetica (WinAnsi) can't draw every script: keep printable Latin-1, drop the rest. */
export function pdfSafe(text: string): string {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '').trim();
}

/**
 * The buyer's copy: a footer line on every page and a faint diagonal stamp in
 * the middle, plus the licensee in the document metadata. The original file
 * in the private store never leaves the server.
 */
export async function stampPdf(bytes: Uint8Array, licensee: { name: string; email: string; orderCode: string | null }, title: string): Promise<Uint8Array> {
  // Loaded here, not at cold start: every /api route shares one function and only PDF downloads need it.
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const who = pdfSafe([licensee.name, licensee.email].filter(Boolean).join(' · ')) || 'Pembeli Mentor.QA';
  const footer = pdfSafe(`Lisensi pribadi untuk ${who}${licensee.orderCode ? ` · ${licensee.orderCode}` : ''} · Dilarang dibagikan · Mentor.QA`);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(6, Math.min(8, width / 80));
    page.drawText(footer, { x: 24, y: 14, size, font, color: rgb(0.45, 0.47, 0.52), maxWidth: width - 48 });
    const stamp = who;
    const stampSize = Math.min(28, width / 18);
    const stampWidth = font.widthOfTextAtSize(stamp, stampSize);
    page.drawText(stamp, {
      x: width / 2 - (stampWidth / 2) * Math.cos(Math.PI / 6),
      y: height / 2 - (stampWidth / 2) * Math.sin(Math.PI / 6),
      size: stampSize, font, rotate: degrees(30), color: rgb(0.23, 0.62, 1), opacity: 0.08,
    });
  }
  pdf.setTitle(pdfSafe(title) || 'Mentor.QA');
  pdf.setSubject(footer);
  pdf.setProducer('Mentor.QA');
  return pdf.save();
}
