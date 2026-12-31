import { describe, expect, it } from 'vitest';
import { scheduleRangeLabel } from './scheduleLabel';

describe('scheduleRangeLabel', () => {
  it('ends one session after the last slot', () => {
    expect(scheduleRangeLabel(['14:00'])).toBe('14:00 - 15:00 WIB');
    expect(scheduleRangeLabel(['21:00', '19:00', '20:00', '19:00'])).toBe('19:00 - 22:00 WIB');
  });

  it('uses the configured session length', () => {
    expect(scheduleRangeLabel(['09:00', '10:00'], 90)).toBe('09:00 - 11:30 WIB');
  });

  it('sorts by time, not text, and skips bad values', () => {
    expect(scheduleRangeLabel(['9:00', '10:00', 'pagi'])).toBe('09:00 - 11:00 WIB');
    expect(scheduleRangeLabel([])).toBeNull();
  });
});
