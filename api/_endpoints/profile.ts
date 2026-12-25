import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { readUserById, resetUserName, setUserCv, updateUserName, type UserRecord } from '../_lib/userStore.js';
import { readPortfolioByOwnerId } from '../_lib/portfolioStore.js';
import { validateAccountName, validateCvUrl } from '../../src/lib/accountName.js';
import type { AccountProfile } from '../../src/types/profile.js';

// Routes (all: signed-in user, own account only):
//   GET    /api/profile          → AccountProfile
//   PATCH  /api/profile/name { name } → AccountProfile (login stops overwriting it)
//   DELETE /api/profile/name     → AccountProfile (back to the Google name)
//   PUT    /api/profile/cv { url: string | null } → AccountProfile (one CV for
//          Profile and the portfolio; upload the file with /api/upload feature "cv" first)

function toProfile(user: UserRecord): AccountProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    roles: user.roles,
    createdAt: user.createdAt,
    googleName: user.googleName,
    nameEdited: user.nameEdited,
    cvUrl: user.cvUrl,
  };
}

function body(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

async function handleGet(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  const user = await readUserById(session.userId);
  if (!user) return res.status(404).json({ error: 'not_found' });
  // A portfolio saved before the account held the CV still has it in its JSON
  // (portfolioStore shows that copy as a fallback); show the same file here.
  const cvUrl = user.cvUrl ?? (await readPortfolioByOwnerId(user.id))?.data.profile?.cvUrl ?? null;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(toProfile({ ...user, cvUrl }));
}

async function handleName(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'PATCH' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'PATCH, DELETE');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const session = await resolveSession(req, res);
  if (!session) return;

  let parsedName: string | null = null;
  if (req.method === 'PATCH') {
    const parsed = validateAccountName(body(req).name);
    if (!parsed.ok) return res.status(400).json({ error: 'invalid_name', message: parsed.error });
    parsedName = parsed.name;
  }
  if (!(await checkRateLimit(`profile-name:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu sering mengubah nama. Coba lagi nanti.' });
  }

  const user = parsedName != null ? await updateUserName(session.userId, parsedName) : await resetUserName(session.userId);
  if (!user) return res.status(404).json({ error: 'not_found' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(toProfile(user));
}

async function handleCv(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'PUT') {
    res.setHeader('Allow', 'PUT');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const session = await resolveSession(req, res);
  if (!session) return;
  const parsed = validateCvUrl(body(req).url);
  if (!parsed.ok) return res.status(400).json({ error: 'invalid_cv', message: parsed.error });
  const user = await setUserCv(session.userId, parsed.url);
  if (!user) return res.status(404).json({ error: 'not_found' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(toProfile(user));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first] = path;

  try {
    if (!first) {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      return await handleGet(req, res);
    }
    if (first === 'name' && path.length === 1) return await handleName(req, res);
    if (first === 'cv' && path.length === 1) return await handleCv(req, res);
    return res.status(404).json({ error: 'not_found' });
  } catch (err) {
    console.error('[profile]', err);
    return res.status(500).json({ error: 'server_error', message: 'Gagal memproses profil.' });
  }
}
