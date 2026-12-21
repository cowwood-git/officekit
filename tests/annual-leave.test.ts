import { describe, expect, it } from 'vitest';
import {
  anniversary,
  formatService,
  leaveSchedule,
  serviceLength,
  summarizeLeave,
  yearlyLeaveDays,
} from '../src/lib/annual-leave';
import { parseISODate, toISODate } from '../src/lib/date-calc';

const d = (value: string) => {
  const parsed = parseISODate(value);
  if (!parsed) throw new Error(`invalid fixture: ${value}`);
  return parsed;
};

describe('anniversary (민법 제160조)', () => {
  it('해당하는 날이 있으면 그날', () => {
    expect(toISODate(anniversary(d('2026-03-15'), 1))).toBe('2026-04-15');
    expect(toISODate(anniversary(d('2026-11-10'), 3))).toBe('2027-02-10');
  });
  it('해당하는 날이 없으면 다음 달 1일', () => {
    expect(toISODate(anniversary(d('2026-01-31'), 1))).toBe('2026-03-01');
    expect(toISODate(anniversary(d('2026-01-31'), 2))).toBe('2026-03-31');
    expect(toISODate(anniversary(d('2028-02-29'), 12))).toBe('2029-03-01');
  });
});

describe('yearlyLeaveDays (제60조 ①④)', () => {
  it('1·2년 15일, 3년부터 2년마다 1일, 25일 한도', () => {
    expect([1, 2, 3, 4, 5, 10, 11, 20, 21, 30].map(yearlyLeaveDays)).toEqual([
      15, 15, 16, 16, 17, 19, 20, 24, 25, 25,
    ]);
    expect(yearlyLeaveDays(0)).toBe(0);
  });
});

describe('leaveSchedule', () => {
  it('첫해 1개월 개근마다 1일씩 11번, 최초 1년 끝에 소멸', () => {
    const monthly = leaveSchedule(d('2026-01-01'), 0);
    expect(monthly).toHaveLength(11);
    expect(toISODate(monthly[0]?.date ?? new Date())).toBe('2026-02-01');
    expect(toISODate(monthly[10]?.date ?? new Date())).toBe('2026-12-01');
    expect(monthly.every((grant) => toISODate(grant.expires) === '2026-12-31')).toBe(true);
  });
  it('연 단위 휴가는 1년 동안 쓸 수 있다', () => {
    const yearly = leaveSchedule(d('2026-01-01'), 2).filter((grant) => grant.kind === 'yearly');
    expect(
      yearly.map((grant) => [toISODate(grant.date), toISODate(grant.expires), grant.days]),
    ).toEqual([
      ['2027-01-01', '2027-12-31', 15],
      ['2028-01-01', '2028-12-31', 15],
    ]);
  });
});

describe('serviceLength', () => {
  it('양 끝을 포함해 센다', () => {
    expect(serviceLength(d('2026-01-01'), d('2026-12-31'))).toEqual({
      years: 1,
      months: 0,
      days: 0,
    });
    expect(serviceLength(d('2026-01-01'), d('2026-01-01'))).toEqual({
      years: 0,
      months: 0,
      days: 1,
    });
    expect(formatService(serviceLength(d('2024-03-02'), d('2026-12-22')))).toBe('2년 9개월 21일');
  });
  it('기준일이 입사일보다 앞이면 0', () => {
    expect(serviceLength(d('2026-05-01'), d('2026-04-30'))).toEqual({
      years: 0,
      months: 0,
      days: 0,
    });
  });
});

describe('summarizeLeave', () => {
  it('딱 1년(365일) 일하고 끝나면 11일 (대법원 2021다227100)', () => {
    const result = summarizeLeave(d('2026-01-01'), d('2026-12-31'));
    expect(result.grantedTotal).toBe(11);
    expect(result.next?.kind).toBe('yearly');
    expect(toISODate(result.next?.date ?? new Date())).toBe('2027-01-01');
  });
  it('1년 다음 날까지 재직하면 15일이 더 생긴다(첫해 11일은 소멸)', () => {
    const result = summarizeLeave(d('2026-01-01'), d('2027-01-01'));
    expect(result.grantedTotal).toBe(26);
    expect(result.activeTotal).toBe(15);
  });
  it('입사 첫 달에는 아직 없다', () => {
    const result = summarizeLeave(d('2026-12-01'), d('2026-12-22'));
    expect(result.grantedTotal).toBe(0);
    expect(toISODate(result.next?.date ?? new Date())).toBe('2027-01-01');
    expect(result.next?.kind).toBe('monthly');
  });
  it('3년째 근로를 마치면 16일', () => {
    const result = summarizeLeave(d('2023-03-02'), d('2026-12-22'));
    expect(result.active.map((grant) => [toISODate(grant.date), grant.days])).toEqual([
      ['2026-03-02', 16],
    ]);
    expect(result.grantedTotal).toBe(11 + 15 + 15 + 16);
    expect(result.next?.days).toBe(16);
  });
  it('21년 이상은 25일', () => {
    const result = summarizeLeave(d('2000-01-03'), d('2026-12-22'));
    expect(result.active[0]?.days).toBe(25);
  });
});
