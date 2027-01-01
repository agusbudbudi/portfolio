// Kits (`kits`) and their access log (`kit_access`). A kit is one JSON document
// of sections, saved whole with compare-and-swap on updated_at (Admin › Produk ›
// Kit). Who may read it is decided in kitAccess.ts, not here.
import { createHash } from 'node:crypto';
import { getClient, migrate } from './turso.js';
import type { Kit, KitEdit, KitSection, KitStatus, KitSummary } from '../../src/types/kit.js';

type Row = Record<string, unknown>;

function parseSections(v: unknown): KitSection[] {
  if (typeof v !== 'string') return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? (parsed as KitSection[]) : [];
  } catch {
    return [];
  }
}

function toKit(row: Row): Kit {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    description: (row.description as string) ?? '',
    status: row.status as KitStatus,
    sections: parseSections(row.sections),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export async function readKit(id: string): Promise<Kit | null> {
  await migrate();
  const r = await getClient().execute({ sql: 'SELECT * FROM kits WHERE id = ?', args: [id] });
  const row = r.rows[0] as Row | undefined;
  return row ? toKit(row) : null;
}

export async function readKitBySlug(slug: string): Promise<Kit | null> {
  await migrate();
  const r = await getClient().execute({ sql: 'SELECT * FROM kits WHERE slug = ?', args: [slug] });
  const row = r.rows[0] as Row | undefined;
  return row ? toKit(row) : null;
}

export async function listKitSummaries(): Promise<KitSummary[]> {
  await migrate();
  const [kits, products] = await getClient().batch([
    'SELECT * FROM kits ORDER BY updated_at DESC',
    "SELECT id, name, status, kit_id FROM products WHERE kit_id IS NOT NULL AND status <> 'archived'",
  ], 'read');
  const byKit = new Map<string, KitSummary['products']>();
  for (const r of products.rows as Row[]) {
    const list = byKit.get(r.kit_id as string) ?? [];
    list.push({ id: r.id as string, name: r.name as string, status: r.status as string });
    byKit.set(r.kit_id as string, list);
  }
  return (kits.rows as Row[]).map((row) => {
    const kit = toKit(row);
    return {
      id: kit.id, slug: kit.slug, title: kit.title, status: kit.status, sectionCount: kit.sections.length,
      products: byKit.get(kit.id) ?? [], updatedAt: kit.updatedAt,
    };
  });
}

/** False when the id or slug is taken. */
export async function createKit(id: string, edit: KitEdit, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  try {
    await getClient().execute({
      sql: `INSERT INTO kits (id, slug, title, description, status, sections, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, edit.slug, edit.title, edit.description, edit.status, JSON.stringify(edit.sections), nowIso, nowIso],
    });
    return true;
  } catch (err) {
    if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) return false;
    throw err;
  }
}

export type KitWrite = { ok: true; kit: Kit } | { ok: false; reason: 'not_found' | 'conflict' | 'slug_taken'; current?: Kit };

export async function updateKit(id: string, edit: KitEdit, expectedUpdatedAt: string): Promise<KitWrite> {
  await migrate();
  const now = new Date().toISOString();
  try {
    const r = await getClient().execute({
      sql: `UPDATE kits SET slug = ?, title = ?, description = ?, status = ?, sections = ?, updated_at = ?
            WHERE id = ? AND updated_at = ?`,
      args: [edit.slug, edit.title, edit.description, edit.status, JSON.stringify(edit.sections), now, id, expectedUpdatedAt],
    });
    const current = await readKit(id);
    if (!current) return { ok: false, reason: 'not_found' };
    if (r.rowsAffected === 0) return { ok: false, reason: 'conflict', current };
    return { ok: true, kit: current };
  } catch (err) {
    if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) return { ok: false, reason: 'slug_taken' };
    throw err;
  }
}

/** A kit linked to a product can't be deleted (archive it instead). */
export async function deleteKit(id: string): Promise<'deleted' | 'in_use' | 'not_found'> {
  await migrate();
  const used = await getClient().execute({ sql: 'SELECT 1 FROM products WHERE kit_id = ? LIMIT 1', args: [id] });
  if (used.rows.length) return 'in_use';
  const r = await getClient().execute({ sql: 'DELETE FROM kits WHERE id = ?', args: [id] });
  return r.rowsAffected ? 'deleted' : 'not_found';
}

// ---- access log ------------------------------------------------------------

const hash = (v: string, secret: string) => createHash('sha256').update(`${secret}:${v}`).digest('hex').slice(0, 16);

export async function logKitAccess(input: {
  kitId: string; userId: string; action: 'open' | 'section' | 'file'; itemId?: string | null; ip?: string | null; userAgent?: string | null;
}): Promise<void> {
  await migrate();
  // Hashed with the session secret: enough to count distinct IPs/devices, not to recover them.
  const secret = process.env.SESSION_SECRET ?? 'kit';
  try {
    await getClient().execute({
      sql: `INSERT INTO kit_access (kit_id, user_id, action, item_id, ip_hash, ua_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        input.kitId, input.userId, input.action, input.itemId ?? null,
        input.ip ? hash(input.ip, secret) : null, input.userAgent ? hash(input.userAgent, secret) : null,
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error('kit access log failed', err); // never blocks reading
  }
}

export interface KitReaderStats {
  userId: string;
  name: string | null;
  email: string | null;
  opens: number;
  downloads: number;
  ips30d: number;
  devices30d: number;
  lastAt: string;
}

/** Readers of a kit, most active first, with distinct IPs/devices in the last 30 days. */
export async function kitReaderStats(kitId: string, nowMs = Date.now()): Promise<KitReaderStats[]> {
  await migrate();
  const since = new Date(nowMs - 30 * 86_400_000).toISOString();
  const r = await getClient().execute({
    sql: `SELECT a.user_id, u.name, u.email,
                 SUM(CASE WHEN a.action = 'open' THEN 1 ELSE 0 END) AS opens,
                 SUM(CASE WHEN a.action = 'file' THEN 1 ELSE 0 END) AS downloads,
                 COUNT(DISTINCT CASE WHEN a.created_at >= ? THEN a.ip_hash END) AS ips,
                 COUNT(DISTINCT CASE WHEN a.created_at >= ? THEN a.ua_hash END) AS devices,
                 MAX(a.created_at) AS last_at
          FROM kit_access a LEFT JOIN users u ON u.id = a.user_id
          WHERE a.kit_id = ?
          GROUP BY a.user_id ORDER BY ips DESC, last_at DESC LIMIT 500`,
    args: [since, since, kitId],
  });
  return (r.rows as Row[]).map((row) => ({
    userId: row.user_id as string,
    name: (row.name as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    opens: Number(row.opens) || 0,
    downloads: Number(row.downloads) || 0,
    ips30d: Number(row.ips) || 0,
    devices30d: Number(row.devices) || 0,
    lastAt: row.last_at as string,
  }));
}
