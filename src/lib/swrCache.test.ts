import { describe, expect, it } from 'vitest';
import { createSwrCache } from './swrCache';

describe('swrCache.refresh', () => {
  it('does not reuse a request that started before the write', async () => {
    const cache = createSwrCache<number>(60_000);
    let resolveOld: (v: number) => void = () => {};
    const old = new Promise<number>((r) => { resolveOld = r; });
    let calls = 0;

    cache.prefetch('k', () => { calls += 1; return old; }, 'err');
    // A write happens here; refresh must fetch again once the old request settles.
    const done = cache.refresh('k', () => { calls += 1; return Promise.resolve(2); }, 'err');
    resolveOld(1);
    await done;

    expect(calls).toBe(2);
    expect(cache.get('k').value).toBe(2);
  });

  it('loads at once when nothing is in flight', async () => {
    const cache = createSwrCache<number>(60_000);
    await cache.refresh('k', () => Promise.resolve(5), 'err');
    expect(cache.get('k').value).toBe(5);
  });
});
