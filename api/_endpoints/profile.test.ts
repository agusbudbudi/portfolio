// Profile endpoint + login name sync through the real handler, store and
// schema (migrate()) on a throwaway SQLite file.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'profile-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';

const { default: handler } = await import('./profile');
const { default: portfoliosHandler } = await import('./portfolios');
const { migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { upsertUserByGoogleSub } = await import('../_lib/userStore');
const { createPortfolio, readPortfolioByOwnerId, readPortfolioBySlug, updatePortfolio } = await import('../_lib/portfolioStore');
const { getClient } = await import('../_lib/turso');
const { EMPTY_PORTFOLIO_DATA } = await import('../../src/lib/portfolioSections');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any }

async function call(method: string, route: string, opts: { token?: string; body?: unknown; handler?: typeof handler } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean) },
    headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    setHeader() { return res; },
  } as unknown as VercelResponse;
  await (opts.handler ?? handler)(req, res);
  return out;
}

const login = (name: string) => upsertUserByGoogleSub({ googleSub: 'sub-rina', email: 'rina@example.com', name, avatarUrl: null });

let token = '';
let userId = '';

beforeAll(async () => {
  await migrate();
  const user = await login('Rina Pratama');
  userId = user.id;
  token = (await signSession('test-secret', user.id, user.roles)).token;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('profile', () => {
  it('needs a session', async () => {
    expect((await call('GET', '')).status).toBe(401);
    expect((await call('PATCH', 'name', { body: { name: 'X Y' } })).status).toBe(401);
  });

  it('returns the own account', async () => {
    const res = await call('GET', '', { token });
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ name: 'Rina Pratama', email: 'rina@example.com', googleName: 'Rina Pratama', nameEdited: false, roles: ['mentee'] });
  });

  it('follows Google on login while the name is not edited', async () => {
    await login('Rina P.');
    expect((await call('GET', '', { token })).json).toMatchObject({ name: 'Rina P.', nameEdited: false });
  });

  it('validates and saves an edited name', async () => {
    const bad = await call('PATCH', 'name', { token, body: { name: ' x ' } });
    expect(bad.status).toBe(400);
    expect(bad.json.error).toBe('invalid_name');

    const ok = await call('PATCH', 'name', { token, body: { name: '  Rina   Pratama, S.Kom ' } });
    expect(ok.status).toBe(200);
    expect(ok.json).toMatchObject({ name: 'Rina Pratama, S.Kom', nameEdited: true });
  });

  it('keeps the edited name on the next login but tracks the Google name', async () => {
    const user = await login('Rina Google');
    expect(user.name).toBe('Rina Pratama, S.Kom');
    expect(user.googleName).toBe('Rina Google');
  });

  it('switches back to the Google name', async () => {
    const res = await call('DELETE', 'name', { token });
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ name: 'Rina Google', nameEdited: false });
    await login('Rina Baru');
    expect((await call('GET', '', { token })).json.name).toBe('Rina Baru');
  });

  it('refuses other methods and paths', async () => {
    expect((await call('POST', '', { token })).status).toBe(405);
    expect((await call('PUT', 'name', { token })).status).toBe(405);
    expect((await call('GET', 'other', { token })).status).toBe(404);
  });
});

describe('one CV for profile and portfolio', () => {
  const CV_A = 'https://store1.public.blob.vercel-storage.com/CV/rina/a-cv.pdf';
  const CV_B = 'https://store1.public.blob.vercel-storage.com/CV/rina/b-cv.pdf';
  const data = (cvUrl?: string) => ({ ...EMPTY_PORTFOLIO_DATA, profile: { ...EMPTY_PORTFOLIO_DATA.profile, name: 'Rina', cvUrl } });
  const storedJson = async (slug: string) => {
    const r = await getClient().execute({ sql: 'SELECT data FROM portfolios WHERE slug = ?', args: [slug] });
    return JSON.parse(r.rows[0].data as string);
  };

  it('refuses a CV link that is not from our Blob store', async () => {
    const res = await call('PUT', 'cv', { token, body: { url: 'https://evil.example.com/cv.pdf' } });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe('invalid_cv');
    expect((await call('POST', 'cv', { token })).status).toBe(405);
  });

  it('a CV uploaded on the portfolio shows on the profile, and is stored once', async () => {
    await createPortfolio('rina', 'published', data(CV_A), userId);
    expect((await call('GET', '', { token })).json.cvUrl).toBe(CV_A);
    expect((await readPortfolioBySlug('rina'))!.data.profile.cvUrl).toBe(CV_A);
    expect((await storedJson('rina')).profile.cvUrl).toBeUndefined();
  });

  it('a CV uploaded on the profile shows on the portfolio', async () => {
    const res = await call('PUT', 'cv', { token, body: { url: CV_B } });
    expect(res.status).toBe(200);
    expect(res.json.cvUrl).toBe(CV_B);
    expect((await readPortfolioByOwnerId(userId))!.data.profile.cvUrl).toBe(CV_B);
  });

  it('removing it in the portfolio editor removes it from the profile', async () => {
    const current = (await readPortfolioByOwnerId(userId))!;
    const saved = await updatePortfolio(current.id, current.slug, current.status, data(undefined), current.updatedAt);
    expect(saved.ok).toBe(true);
    expect((await call('GET', '', { token })).json.cvUrl).toBeNull();
  });

  it('a conflicting portfolio save does not move the CV', async () => {
    await call('PUT', 'cv', { token, body: { url: CV_A } });
    const current = (await readPortfolioByOwnerId(userId))!;
    const stale = await updatePortfolio(current.id, current.slug, current.status, data(CV_B), '2000-01-01T00:00:00.000Z');
    expect(stale.ok).toBe(false);
    expect((await call('GET', '', { token })).json.cvUrl).toBe(CV_A);
  });

  it('an old portfolio copy is a fallback only, and removing on the profile clears it', async () => {
    const current = (await readPortfolioByOwnerId(userId))!;
    // A row saved before cv_url existed: CV only in the JSON, none on the account.
    await getClient().batch([
      { sql: "UPDATE portfolios SET data = json_set(data, '$.profile.cvUrl', ?) WHERE id = ?", args: [CV_B, current.id] },
      { sql: 'UPDATE users SET cv_url = NULL WHERE id = ?', args: [userId] },
    ], 'write');
    expect((await readPortfolioByOwnerId(userId))!.data.profile.cvUrl).toBe(CV_B);
    expect((await call('GET', '', { token })).json.cvUrl).toBe(CV_B);

    const res = await call('PUT', 'cv', { token, body: { url: null } });
    expect(res.json.cvUrl).toBeNull();
    expect((await readPortfolioByOwnerId(userId))!.data.profile.cvUrl).toBeUndefined();
    expect((await storedJson('rina')).profile.cvUrl).toBeUndefined();
  });

  it('a portfolio without an owner keeps its CV in its own data', async () => {
    await createPortfolio('tanpa-akun', 'published', data(CV_A), null);
    expect((await readPortfolioBySlug('tanpa-akun'))!.data.profile.cvUrl).toBe(CV_A);
    expect((await storedJson('tanpa-akun')).profile.cvUrl).toBe(CV_A);
  });
});

describe('mentor sees a CV uploaded from Profile (no portfolio)', () => {
  const CV = 'https://store1.public.blob.vercel-storage.com/CV/dimas/cv.pdf';
  let dimas = '';
  let dimasToken = '';

  beforeAll(async () => {
    const user = await upsertUserByGoogleSub({ googleSub: 'sub-dimas', email: 'dimas@example.com', name: 'Dimas', avatarUrl: null });
    dimas = user.id;
    dimasToken = (await signSession('test-secret', user.id, user.roles)).token;
    await call('PUT', 'cv', { token: dimasToken, body: { url: CV } });
  });

  it('returns the account CV to a mentor or admin', async () => {
    // Roles come from the users row (api/_lib/auth.ts), so the mentor must exist as an account.
    const mentor = await upsertUserByGoogleSub({ googleSub: 'sub-mentor', email: 'mentor@example.com', name: 'Mentor', avatarUrl: null });
    await getClient().execute({ sql: `UPDATE users SET roles = '["mentee","mentor"]' WHERE id = ?`, args: [mentor.id] });
    const mentorToken = (await signSession('test-secret', mentor.id, ['mentee', 'mentor'])).token;
    const res = await call('GET', `by-owner/${dimas}`, { token: mentorToken, handler: portfoliosHandler });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ slug: null, cvUrl: CV });
  });

  it('keeps it hidden from other accounts', async () => {
    const res = await call('GET', `by-owner/${dimas}`, { token, handler: portfoliosHandler });
    expect(res.status).toBe(404);
  });
});
