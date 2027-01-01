import { describe, expect, it } from 'vitest';
import { dedupeInFlight, markStale, type InFlightHolder } from './dedupeInFlight';

function deferredLoader() {
  let calls = 0;
  const resolvers: (() => void)[] = [];
  const fn = () => {
    calls += 1;
    return new Promise<void>((resolve) => resolvers.push(resolve));
  };
  return { fn, calls: () => calls, resolveNext: () => resolvers.shift()?.() };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('dedupeInFlight', () => {
  it('lets overlapping calls join one request', async () => {
    const holder: InFlightHolder<void> = { promise: null, rerun: false };
    const l = deferredLoader();
    const a = dedupeInFlight(holder, l.fn);
    const b = dedupeInFlight(holder, l.fn);
    expect(b).toBe(a);
    l.resolveNext();
    await a;
    expect(l.calls()).toBe(1);
    expect(holder.promise).toBeNull();
  });

  it('runs once more after a write marked the in-flight data stale', async () => {
    const holder: InFlightHolder<void> = { promise: null, rerun: false };
    const l = deferredLoader();
    const first = dedupeInFlight(holder, l.fn);
    markStale(holder);
    const refresh = dedupeInFlight(holder, l.fn);
    l.resolveNext();
    await flush();
    expect(l.calls()).toBe(2);
    l.resolveNext();
    await Promise.all([first, refresh]);
    expect(holder.promise).toBeNull();
  });

  it('markStale with nothing in flight leaves the next call a single request', async () => {
    const holder: InFlightHolder<void> = { promise: null, rerun: false };
    const l = deferredLoader();
    markStale(holder);
    const p = dedupeInFlight(holder, l.fn);
    l.resolveNext();
    await p;
    expect(l.calls()).toBe(1);
  });

  it('clears the holder after a failure so the next call retries', async () => {
    const holder: InFlightHolder<void> = { promise: null, rerun: false };
    await expect(dedupeInFlight(holder, () => Promise.reject(new Error('x')))).rejects.toThrow('x');
    expect(holder.promise).toBeNull();
  });
});
