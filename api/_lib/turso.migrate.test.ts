// migrate() on a database made by an older build: missing columns are added
// (one batched PRAGMA check, then ALTER), backfills run, and running it again
// in a fresh instance changes nothing.
import { afterAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createClient } from '@libsql/client';

const dir = mkdtempSync(path.join(tmpdir(), 'migrate-'));
const url = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_DATABASE_URL = url;
process.env.TURSO_AUTH_TOKEN = 'test';

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const columns = async (table: string) => {
  const db = createClient({ url });
  const rs = await db.execute(`PRAGMA table_info(${table})`);
  db.close();
  return rs.rows.map((r) => String(r.name));
};

describe('migrate', () => {
  it('upgrades an old database and is idempotent', async () => {
    const old = createClient({ url });
    await old.batch([
      `CREATE TABLE users (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
        avatar_url TEXT, roles TEXT NOT NULL DEFAULT '["mentee"]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
      `CREATE TABLE products (id TEXT PRIMARY KEY, name TEXT NOT NULL, offer TEXT NOT NULL, fulfillment TEXT NOT NULL, status TEXT NOT NULL,
        price INTEGER NOT NULL, compare_at_price INTEGER, unit TEXT, variants TEXT NOT NULL DEFAULT '[]', max_per_user INTEGER,
        sale_starts_at TEXT, sale_ends_at TEXT, preorder_until TEXT, delivery_date TEXT, content TEXT NOT NULL DEFAULT '{}',
        delivery_url TEXT, sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
      `INSERT INTO products (id, name, offer, fulfillment, status, price, created_at, updated_at)
        VALUES ('kit', 'Kit', 'kit', 'digital_delivery', 'active', 79000, '2026-12-01', '2026-12-02')`,
    ], 'write');
    old.close();

    const first = await import('./turso');
    await first.migrate();
    expect(await columns('users')).toEqual(expect.arrayContaining(['onboarding_status', 'google_name', 'name_edited_at', 'cv_url']));
    expect(await columns('products')).toEqual(expect.arrayContaining(['slug', 'seo_title', 'published_at', 'kit_id']));
    const { rows: [kit] } = await first.getClient().execute("SELECT slug, published_at FROM products WHERE id = 'kit'");
    expect(kit).toMatchObject({ slug: 'kit', published_at: '2026-12-02' });

    vi.resetModules();
    const second = await import('./turso');
    await expect(second.migrate()).resolves.toBeUndefined();
  });
});
