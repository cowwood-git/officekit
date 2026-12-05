import { describe, expect, it } from 'vitest';
import { clampCount, kstDayKey } from '../functions/_lib/visits';
import { pickPageViews } from '../src/lib/visits';

describe('site visits', () => {
  it('counts days in Korea time, not UTC', () => {
    expect(kstDayKey(new Date('2026-12-04T14:59:59Z'))).toBe('2026-12-04');
    expect(kstDayKey(new Date('2026-12-04T15:00:00Z'))).toBe('2026-12-05');
  });

  it('never exposes a negative or fractional count', () => {
    expect(clampCount(12)).toBe(12);
    expect(clampCount(-3)).toBe(0);
    expect(clampCount(2.9)).toBe(2);
    expect(clampCount('2')).toBe(0);
    expect(clampCount(Number.NaN)).toBe(0);
  });
});

describe('pickPageViews', () => {
  it('reads today and total page views from site-stats', () => {
    expect(pickPageViews({ today: { pageViews: 2608.4 }, totals: { pageViews: 130761 } })).toEqual({
      today: 2608,
      total: 130761,
    });
  });

  it('returns null when stats are missing or not configured', () => {
    expect(pickPageViews({ error: 'not-configured' })).toBeNull();
    expect(pickPageViews(null)).toBeNull();
    expect(pickPageViews({ today: { pageViews: '1' }, totals: { pageViews: 2 } })).toBeNull();
  });
});
