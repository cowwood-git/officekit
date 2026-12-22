import { describe, expect, it } from 'vitest';
import { calculateMinimumWage, checkMonthlyPay, monthlyHoursFor } from '../src/lib/minimum-wage';

describe('monthlyHoursFor (최저임금법 시행령 제5조)', () => {
  it('주 40시간은 주휴 8시간을 더해 209시간', () => {
    expect(monthlyHoursFor(40)).toBe(209);
  });

  it('단시간 근로자는 주휴를 더해 반올림한다', () => {
    expect(monthlyHoursFor(14)).toBe(61);
    expect(monthlyHoursFor(15)).toBe(78);
    expect(monthlyHoursFor(20)).toBe(104);
    expect(monthlyHoursFor(25)).toBe(130);
    expect(monthlyHoursFor(30)).toBe(156);
    expect(monthlyHoursFor(35)).toBe(183);
  });

  it('0 이하·NaN은 0시간', () => {
    expect(monthlyHoursFor(0)).toBe(0);
    expect(monthlyHoursFor(-5)).toBe(0);
    expect(monthlyHoursFor(Number.NaN)).toBe(0);
  });
});

describe('calculateMinimumWage', () => {
  it('2026년 최저임금 주 40시간은 월 2,156,880원', () => {
    const result = calculateMinimumWage({ year: '2026', weeklyHours: 40 });
    expect(result.baseHourly).toBe(10_320);
    expect(result.hourlyMinimum).toBe(10_320);
    expect(result.holidayHours).toBe(8);
    expect(result.monthlyHours).toBe(209);
    expect(result.monthlyPay).toBe(2_156_880);
    expect(result.weeklyPay).toBe(495_360);
    expect(result.monthlyHolidayPay).toBe(358_743);
  });

  it('2027년 최저임금 주 40시간은 월 2,236,300원', () => {
    const result = calculateMinimumWage({ year: '2027', weeklyHours: 40 });
    expect(result.hourlyMinimum).toBe(10_700);
    expect(result.monthlyPay).toBe(2_236_300);
    expect(result.weeklyPay).toBe(513_600);
    expect(result.monthlyHolidayPay).toBe(371_952);
  });

  it('주 20시간 2027년은 104시간·1,112,800원', () => {
    const result = calculateMinimumWage({ year: '2027', weeklyHours: 20 });
    expect(result.holidayHours).toBe(4);
    expect(result.monthlyHours).toBe(104);
    expect(result.monthlyPay).toBe(1_112_800);
  });

  it('주 14시간은 주휴 없이 61시간·652,700원(2027)', () => {
    const result = calculateMinimumWage({ year: '2027', weeklyHours: 14 });
    expect(result.holidayHours).toBe(0);
    expect(result.monthlyHours).toBe(61);
    expect(result.monthlyPay).toBe(652_700);
    expect(result.monthlyHolidayPay).toBe(0);
  });

  it('수습 감액 90%를 반영한다', () => {
    const r2026 = calculateMinimumWage({ year: '2026', weeklyHours: 40, probation: true });
    expect(r2026.hourlyMinimum).toBe(9_288);
    expect(r2026.monthlyPay).toBe(9_288 * 209);

    const r2027 = calculateMinimumWage({ year: '2027', weeklyHours: 40, probation: true });
    expect(r2027.probation).toBe(true);
    expect(r2027.hourlyMinimum).toBe(9_630);
    expect(r2027.monthlyPay).toBe(2_012_670);
  });

  it('주 40시간을 넘으면 40시간 기준으로 계산하고 표시한다', () => {
    const result = calculateMinimumWage({ year: '2027', weeklyHours: 50 });
    expect(result.capped).toBe(true);
    expect(result.weeklyHours).toBe(40);
    expect(result.monthlyHours).toBe(209);
    expect(result.monthlyPay).toBe(2_236_300);
  });

  it('시간이 0이거나 NaN이면 0원', () => {
    expect(calculateMinimumWage({ year: '2027', weeklyHours: 0 }).monthlyPay).toBe(0);
    expect(calculateMinimumWage({ year: '2027', weeklyHours: Number.NaN }).monthlyHours).toBe(0);
  });
});

describe('checkMonthlyPay', () => {
  const base = calculateMinimumWage({ year: '2027', weeklyHours: 40 });

  it('최저 월급과 같으면 충족', () => {
    const check = checkMonthlyPay(2_236_300, base);
    expect(check.meets).toBe(true);
    expect(check.shortfall).toBe(0);
    expect(Math.round(check.effectiveHourly)).toBe(10_700);
  });

  it('모자라면 부족액을 계산한다', () => {
    const check = checkMonthlyPay(2_200_000, base);
    expect(check.meets).toBe(false);
    expect(check.shortfall).toBe(36_300);
    expect(check.effectiveHourly).toBeCloseTo(2_200_000 / 209, 5);
  });

  it('월급이 0이나 음수면 미달로 본다', () => {
    expect(checkMonthlyPay(0, base).meets).toBe(false);
    expect(checkMonthlyPay(0, base).shortfall).toBe(2_236_300);
    expect(checkMonthlyPay(-100, base).meets).toBe(false);
  });
});
