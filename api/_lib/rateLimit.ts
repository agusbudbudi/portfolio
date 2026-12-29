// Fixed-window request counter backed by Turso — throttles scripted abuse of
// low-volume self-serve actions (e.g. mentor applications). Counting and reading
// happen in one statement, so a burst of parallel requests can't slip past the
// limit. The window starts at the first request; refused ones don't extend it.
import { isIPv4, isIPv6 } from 'node:net';
import { getClient, migrate } from './turso.js';

export async function checkRateLimit(key: string, maxAttempts: number, windowMs: number): Promise<boolean> {
  await migrate();
  const now = Date.now();
  const cutoff = new Date(now - windowMs).toISOString();
  const result = await getClient().execute({
    sql: `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
          ON CONFLICT(key) DO UPDATE SET
            count = CASE WHEN window_start < ? THEN 1 ELSE count + 1 END,
            window_start = CASE WHEN window_start < ? THEN excluded.window_start ELSE window_start END
          RETURNING count`,
    args: [key, new Date(now).toISOString(), cutoff, cutoff],
  });
  return Number(result.rows[0].count) <= maxAttempts;
}

/**
 * The network to count an address under: an IPv4 address as is, an IPv6 one by
 * its /64, since a single connection can pick any address inside that block.
 */
export function ipNetwork(ip: string): string {
  const mapped = /^::ffff:([\d.]+)$/i.exec(ip)?.[1];
  if (mapped && isIPv4(mapped)) return mapped;
  if (!isIPv6(ip)) return ip;
  const [head, tail] = ip.split('%')[0].split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    // A trailing dotted IPv4 part fills two groups.
    const after = tail ? tail.split(':') : [];
    const size = after.length + (tail.includes('.') ? 1 : 0);
    groups.push(...Array<string>(Math.max(0, 8 - groups.length - size)).fill('0'), ...after);
  }
  return `${groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':')}::/64`;
}
