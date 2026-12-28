import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'rate-limit-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';

const { checkRateLimit, ipNetwork } = await import('./rateLimit');

afterEach(() => { vi.useRealTimers(); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('checkRateLimit', () => {
  it('lets exactly the limit through when requests arrive together', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => checkRateLimit('burst', 5, 1000)));
    expect(results.filter(Boolean)).toHaveLength(5);
  });

  it('opens again after the window, which refused requests do not extend', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-01T00:00:00Z') });
    expect(await checkRateLimit('window', 1, 1000)).toBe(true);
    vi.setSystemTime(new Date('2026-01-01T00:00:00.900Z'));
    expect(await checkRateLimit('window', 1, 1000)).toBe(false);
    vi.setSystemTime(new Date('2026-01-01T00:00:01.001Z'));
    expect(await checkRateLimit('window', 1, 1000)).toBe(true);
    expect(await checkRateLimit('window', 1, 1000)).toBe(false);
  });
});

describe('ipNetwork', () => {
  it.each([
    ['203.0.113.9', '203.0.113.9'],
    ['::ffff:203.0.113.9', '203.0.113.9'],
    ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:db8:1:2::/64'],
    ['2001:0DB8:1:2::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['unknown', 'unknown'],
  ])('%s -> %s', (ip, network) => { expect(ipNetwork(ip)).toBe(network); });
});
