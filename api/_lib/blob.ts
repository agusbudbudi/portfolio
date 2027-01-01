// @vercel/blob loaded on first use, not at cold start: every /api route shares
// one function (api/[...path].ts), and only uploads and private file reads
// need the Blob SDK (~150 ms to load). Tests' vi.mock('@vercel/blob') still
// applies to this dynamic import.
type BlobSdk = typeof import('@vercel/blob');

let sdk: Promise<BlobSdk> | null = null;
const loadBlob = (): Promise<BlobSdk> => (sdk ??= import('@vercel/blob'));

export const blobPut = async (...args: Parameters<BlobSdk['put']>) => (await loadBlob()).put(...args);
export const blobGet = async (...args: Parameters<BlobSdk['get']>) => (await loadBlob()).get(...args);
export const blobDel = async (...args: Parameters<BlobSdk['del']>) => (await loadBlob()).del(...args);

/** The SDK's own error (its message is safe to show); anything else gets a generic message. */
export async function blobErrorMessage(err: unknown): Promise<string | null> {
  return err instanceof (await loadBlob()).BlobError ? err.message : null;
}
