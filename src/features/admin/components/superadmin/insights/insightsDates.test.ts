import { describe, expect, it } from 'vitest';
import { daysUntil } from './insightsDates';

describe('daysUntil', () => {
  // 2027-01-01 23:30 WIB = 16:30 UTC: still 1 January in WIB.
  const now = Date.parse('2027-01-01T16:30:00.000Z');

  it('counts whole WIB days', () => {
    expect(daysUntil('2027-02-01', now)).toBe(31);
    expect(daysUntil('2027-01-01', now)).toBe(0);
    expect(daysUntil('2026-12-31', now)).toBe(-1);
  });

  it('rolls over at WIB midnight, not UTC', () => {
    const afterMidnightWib = Date.parse('2027-01-01T17:05:00.000Z'); // 2 Jan 00:05 WIB
    expect(daysUntil('2027-02-01', afterMidnightWib)).toBe(30);
  });

  it('accepts a full ISO date', () => {
    expect(daysUntil('2027-01-31T16:59:59.000Z', now)).toBe(30);
  });
});
