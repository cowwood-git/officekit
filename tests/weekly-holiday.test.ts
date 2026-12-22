import { describe, expect, it } from 'vitest';
import { calculateWeeklyHoliday, holidayHoursFor, MINIMUM_WAGE } from '../src/lib/weekly-holiday';

describe('holidayHoursFor (근로기준법 제18조·시행령 제30조)', () => {
  it('주 15시간 미만은 0시간', () => {
    expect(holidayHoursFor(0)).toBe(0);
    expect(holidayHoursFor(14)).toBe(0);
    expect(holidayHoursFor(14.9)).toBe(0);
  });

  it('15~40시간은 1/5씩 비례한다', () => {
    expect(holidayHoursFor(15)).toBe(3);
    expect(holidayHoursFor(17)).toBe(3.4);
    expect(holidayHoursFor(20)).toBe(4);
    expect(holidayHoursFor(25)).toBe(5);
    expect(holidayHoursFor(30)).toBe(6);
    expect(holidayHoursFor(40)).toBe(8);
  });

  it('40시간을 넘으면 8시간으로 상한', () => {
    expect(holidayHoursFor(45)).toBe(8);
    expect(holidayHoursFor(68)).toBe(8);
  });

  it('개근하지 않으면 0시간', () => {
    expect(holidayHoursFor(20, false)).toBe(0);
    expect(holidayHoursFor(40, false)).toBe(0);
  });

  it('숫자가 아니면 0시간', () => {
    expect(holidayHoursFor(Number.NaN)).toBe(0);
    expect(holidayHoursFor(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('calculateWeeklyHoliday', () => {
  it('2026·2027년 최저임금으로 주 15시간을 계산한다', () => {
    const r2026 = calculateWeeklyHoliday({
      hourlyWage: MINIMUM_WAGE['2026'],
      weeklyHours: 15,
      attended: true,
    });
    expect(r2026.weeklyHolidayPay).toBe(30_960);
    expect(r2026.monthlyHolidayPay).toBe(134_529);

    const r2027 = calculateWeeklyHoliday({
      hourlyWage: MINIMUM_WAGE['2027'],
      weeklyHours: 15,
      attended: true,
    });
    expect(r2027.weeklyHolidayPay).toBe(32_100);
    expect(r2027.monthlyHolidayPay).toBe(139_482);
  });

  it('주 20시간·시급 10,700원은 주휴 4시간·42,800원', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_700,
      weeklyHours: 20,
      attended: true,
    });
    expect(result.eligible).toBe(true);
    expect(result.reason).toBeNull();
    expect(result.baseHours).toBe(20);
    expect(result.holidayHours).toBe(4);
    expect(result.weeklyHolidayPay).toBe(42_800);
    expect(result.monthlyHolidayPay).toBe(185_976);
    expect(result.weeklyTotal).toBe(214_000 + 42_800);
    expect(result.capped).toBe(false);
  });

  it('주 40시간·시급 10,700원은 8시간·85,600원과 월 371,952원', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_700,
      weeklyHours: 40,
      attended: true,
    });
    expect(result.holidayHours).toBe(8);
    expect(result.weeklyHolidayPay).toBe(85_600);
    expect(result.monthlyHolidayPay).toBe(371_952);
    expect(result.weeklyTotal).toBe(428_000 + 85_600);
  });

  it('주 15시간 미만은 이유를 남기고 0원', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_700,
      weeklyHours: 14,
      attended: true,
    });
    expect(result.eligible).toBe(false);
    expect(result.reason).toBe('short-hours');
    expect(result.holidayHours).toBe(0);
    expect(result.weeklyHolidayPay).toBe(0);
    expect(result.monthlyHolidayPay).toBe(0);
    expect(result.weeklyTotal).toBe(Math.round(14 * 10_700));
  });

  it('결근하면 이유를 남기고 주휴수당 0원', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_700,
      weeklyHours: 20,
      attended: false,
    });
    expect(result.eligible).toBe(false);
    expect(result.reason).toBe('absent');
    expect(result.weeklyHolidayPay).toBe(0);
    expect(result.monthlyHolidayPay).toBe(0);
    expect(result.weeklyTotal).toBe(214_000);
  });

  it('주 45시간은 40시간 기준 상한으로 계산한다', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_700,
      weeklyHours: 45,
      attended: true,
    });
    expect(result.capped).toBe(true);
    expect(result.baseHours).toBe(40);
    expect(result.holidayHours).toBe(8);
    expect(result.weeklyHolidayPay).toBe(85_600);
    expect(result.weeklyTotal).toBe(428_000 + 85_600);
  });

  it('시급이 다르면 그대로 곱한다 (시급 10,000원·20시간)', () => {
    const result = calculateWeeklyHoliday({
      hourlyWage: 10_000,
      weeklyHours: 20,
      attended: true,
    });
    expect(result.weeklyHolidayPay).toBe(40_000);
    expect(result.monthlyHolidayPay).toBe(173_810);
  });

  it('시급이나 시간이 0·음수·NaN이면 0원으로 둔다', () => {
    expect(
      calculateWeeklyHoliday({ hourlyWage: 0, weeklyHours: 20, attended: true }).weeklyHolidayPay,
    ).toBe(0);
    expect(
      calculateWeeklyHoliday({ hourlyWage: -100, weeklyHours: 20, attended: true })
        .weeklyHolidayPay,
    ).toBe(0);
    expect(
      calculateWeeklyHoliday({ hourlyWage: 10_700, weeklyHours: -5, attended: true })
        .weeklyHolidayPay,
    ).toBe(0);
    expect(
      calculateWeeklyHoliday({
        hourlyWage: Number.NaN,
        weeklyHours: Number.NaN,
        attended: true,
      }).weeklyHolidayPay,
    ).toBe(0);
  });
});
