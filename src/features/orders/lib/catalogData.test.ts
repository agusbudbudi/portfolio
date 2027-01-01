import { describe, expect, it } from 'vitest';
import { CATALOG_SNAPSHOT_MAX_AGE_MS, usableSnapshot } from './catalogData';

const NOW = Date.parse('2027-01-10T00:00:00Z');

describe('usableSnapshot', () => {
  it('accepts a recent, well-formed snapshot', () => {
    const s = { products: [], reviewFrom: 49000, at: NOW - 1000 };
    expect(usableSnapshot(s, NOW)).toEqual(s);
    expect(usableSnapshot({ ...s, reviewFrom: null }, NOW)?.reviewFrom).toBeNull();
  });
  it('drops old, future-dated or malformed data', () => {
    expect(usableSnapshot({ products: [], reviewFrom: null, at: NOW - CATALOG_SNAPSHOT_MAX_AGE_MS - 1 }, NOW)).toBeNull();
    expect(usableSnapshot({ products: [], reviewFrom: null, at: NOW + 3_600_000 }, NOW)).toBeNull();
    expect(usableSnapshot({ products: 'x', reviewFrom: null, at: NOW }, NOW)).toBeNull();
    expect(usableSnapshot({ products: [], reviewFrom: '49000', at: NOW }, NOW)).toBeNull();
    expect(usableSnapshot(null, NOW)).toBeNull();
  });
});
