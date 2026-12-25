// Account display name rules (Profile → "Ubah nama"). Shared by the API
// (`PATCH /api/profile/name`) and the edit modal, so keep it free of
// browser-only imports.
//
// Looser than certificate recipient names (`validateRecipientName` in
// certificate.ts): any script is fine here, only control characters are
// refused. A certificate issued later falls back to a placeholder when the
// account name isn't Latin (`defaultRecipientName`).

export const ACCOUNT_NAME_MIN = 2;
export const ACCOUNT_NAME_MAX = 60;

export type AccountNameResult = { ok: true; name: string } | { ok: false; error: string };

// C0/C1 control characters plus zero-width / bidi formatting marks, which
// can make a name render differently from what it stores.
// eslint-disable-next-line no-control-regex
const FORBIDDEN = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;

/** Trims, collapses inner whitespace and NFC-normalizes before checking. */
export function normalizeAccountName(input: string): string {
  return input.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function validateAccountName(input: unknown): AccountNameResult {
  if (typeof input !== 'string') return { ok: false, error: 'Nama wajib diisi.' };
  if (FORBIDDEN.test(input.replace(/[\t\n\r]/g, ' '))) {
    return { ok: false, error: 'Nama mengandung karakter yang tidak didukung.' };
  }
  const name = normalizeAccountName(input);
  const length = [...name].length;
  if (length < ACCOUNT_NAME_MIN) return { ok: false, error: `Nama minimal ${ACCOUNT_NAME_MIN} karakter.` };
  if (length > ACCOUNT_NAME_MAX) return { ok: false, error: `Nama maksimal ${ACCOUNT_NAME_MAX} karakter.` };
  return { ok: true, name };
}

// ---- Account CV ----

export type CvUrlResult = { ok: true; url: string | null } | { ok: false; error: string };

/**
 * CV link saved on the account (PUT /api/profile/cv). Only a file from our
 * public Blob store (what /api/upload feature "cv" returns; that upload already
 * checks it is a PDF) or null to
 * remove it, so the account never points at an arbitrary site.
 */
export function validateCvUrl(input: unknown): CvUrlResult {
  if (input === null) return { ok: true, url: null };
  if (typeof input !== 'string' || input.length > 1000) return { ok: false, error: 'Link CV tidak valid.' };
  let url: URL;
  try { url = new URL(input); } catch { return { ok: false, error: 'Link CV tidak valid.' }; }
  if (url.protocol !== 'https:' || !/^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname)) {
    return { ok: false, error: 'CV harus diunggah lewat Mentor.QA.' };
  }
  return { ok: true, url: url.toString() };
}
