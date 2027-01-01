// Transfer proof upload checks shared by Portfolio Review and orders: allowed
// types, 2 MB cap and the file's magic bytes (a renamed file is refused).
import { PAYMENT_PROOF_MAX_BYTES, PAYMENT_PROOF_TYPES } from '../../src/lib/portfolioReview.js';

export const PROOF_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf',
};

export function matchesType(buffer: Buffer, contentType: string): boolean {
  const head = buffer.subarray(0, 12);
  switch (contentType) {
    case 'image/jpeg': return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case 'image/png': return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp': return head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP';
    case 'application/pdf': return head.subarray(0, 5).toString('latin1') === '%PDF-';
    default: return false;
  }
}

export type ProofCheck =
  | { ok: true; buffer: Buffer; contentType: string; ext: string }
  | { ok: false; status: 400 | 413; error: string; message?: string };

/** Validates `{ contentType, dataBase64 }` from a request body. */
export function checkProofUpload(body: Record<string, unknown>): ProofCheck {
  const contentType = typeof body.contentType === 'string' ? body.contentType : '';
  if (!PAYMENT_PROOF_TYPES.includes(contentType)) {
    return { ok: false, status: 400, error: 'invalid_content_type', message: 'Bukti harus JPG, PNG, WebP atau PDF.' };
  }
  if (typeof body.dataBase64 !== 'string' || !body.dataBase64) return { ok: false, status: 400, error: 'invalid_data' };
  const buffer = Buffer.from(body.dataBase64, 'base64');
  if (buffer.byteLength > PAYMENT_PROOF_MAX_BYTES) return { ok: false, status: 413, error: 'file_too_large', message: 'Ukuran file maksimal 2 MB.' };
  if (!matchesType(buffer, contentType)) return { ok: false, status: 400, error: 'invalid_file', message: 'Isi file tidak sesuai dengan tipenya.' };
  return { ok: true, buffer, contentType, ext: PROOF_EXTENSIONS[contentType] };
}
