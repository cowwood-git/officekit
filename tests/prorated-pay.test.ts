import { describe, expect, it } from 'vitest';
import {
  calculateProratedPay,
  daysInMonth,
  monthBounds,
  parseMonth,
} from '../src/lib/prorated-pay';

describe('날짜 도우미', () => {
  it('월마다 일수를 계산한다(윤년 포함)', () => {
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 13)).toBe(0);
  });

  it('YYYY-MM을 읽고 1일·말일을 만든다', () => {
    expect(parseMonth('2026-12')).toEqual({ year: 2026, month: 12 });
    expect(parseMonth('2026-13')).toBeNull();
    expect(parseMonth('202612')).toBeNull();
    expect(monthBounds(2026, 12)).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      days: 31,
    });
    expect(monthBounds(2028, 2)).toEqual({
      start: '2028-02-01',
      end: '2028-02-29',
      days: 29,
    });
  });
});

describe('calculateProratedPay (역일·유급일·30일 기준)', () => {
  it('한 달 전체를 재직하면 세 방식 모두 월급 전액', () => {
    const result = calculateProratedPay({
      monthlySalary: 3_000_000,
      year: 2026,
      month: 12,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      workweek: 5,
    });
    expect(result).not.toBeNull();
    for (const method of result?.methods ?? []) expect(method.amount).toBe(3_000_000);
    expect(result?.calendarDays).toBe(31);
    expect(result?.maxDiff).toBe(0);
  });

  it('2026년 12월 15일 입사·주 5일제: 역일 17/31일', () => {
    const result = calculateProratedPay({
      monthlySalary: 3_000_000,
      year: 2026,
      month: 12,
      startDate: '2026-12-15',
      endDate: '2026-12-31',
      workweek: 5,
    });
    expect(result?.calendarDays).toBe(17);
    expect(result?.monthDays).toBe(31);
    // 12월 토요일은 4일(5·12·19·26) → 유급일 27일, 재직 17일 중 토요일 2일 제외해 15일
    expect(result?.monthPaidDays).toBe(27);
    expect(result?.paidDays).toBe(15);
    expect(result?.methods).toEqual([
      { key: 'calendar', label: '역일 기준', amount: 1_645_161, numerator: 17, denominator: 31 },
      {
        key: 'paid-days',
        label: '유급일 기준',
        amount: 1_666_666,
        numerator: 15,
        denominator: 27,
      },
      { key: 'thirty', label: '30일 기준', amount: 1_700_000, numerator: 17, denominator: 30 },
    ]);
    expect(result?.maxDiff).toBe(1_700_000 - 1_645_161);
  });

  it('중도 퇴사(2026년 12월 9일까지): 9/31일', () => {
    const result = calculateProratedPay({
      monthlySalary: 3_000_000,
      year: 2026,
      month: 12,
      startDate: '2026-12-01',
      endDate: '2026-12-09',
      workweek: 5,
    });
    const calendar = result?.methods.find((m) => m.key === 'calendar');
    expect(calendar?.amount).toBe(870_967);
    expect(result?.calendarDays).toBe(9);
  });

  it('주 6일제는 모든 날이 유급이라 역일 기준과 같다', () => {
    const result = calculateProratedPay({
      monthlySalary: 2_500_000,
      year: 2026,
      month: 11,
      startDate: '2026-11-17',
      endDate: '2026-11-30',
      workweek: 6,
    });
    const calendar = result?.methods.find((m) => m.key === 'calendar');
    const paid = result?.methods.find((m) => m.key === 'paid-days');
    expect(result?.monthPaidDays).toBe(30);
    expect(result?.paidDays).toBe(14);
    expect(paid?.amount).toBe(calendar?.amount);
    expect(calendar?.amount).toBe(1_166_666);
  });

  it('주 5일제 2026년 11월 17일 입사: 유급일 12/26일 1,153,846원', () => {
    const result = calculateProratedPay({
      monthlySalary: 2_500_000,
      year: 2026,
      month: 11,
      startDate: '2026-11-17',
      endDate: '2026-11-30',
      workweek: 5,
    });
    expect(result?.monthPaidDays).toBe(26);
    expect(result?.paidDays).toBe(12);
    expect(result?.methods.find((m) => m.key === 'calendar')?.amount).toBe(1_166_666);
    expect(result?.methods.find((m) => m.key === 'paid-days')?.amount).toBe(1_153_846);
  });

  it('2월·윤년과 하루 재직도 계산한다', () => {
    const feb = calculateProratedPay({
      monthlySalary: 3_000_000,
      year: 2028,
      month: 2,
      startDate: '2028-02-29',
      endDate: '2028-02-29',
      workweek: 5,
    });
    expect(feb?.monthDays).toBe(29);
    expect(feb?.calendarDays).toBe(1);
    expect(feb?.methods.find((m) => m.key === 'calendar')?.amount).toBe(103_448);
  });

  it('잘못된 날짜·월·음수 월급은 null', () => {
    const base = {
      monthlySalary: 3_000_000,
      year: 2026,
      month: 12,
      startDate: '2026-12-15',
      endDate: '2026-12-31',
      workweek: 5 as const,
    };
    expect(
      calculateProratedPay({ ...base, startDate: '2026-12-31', endDate: '2026-12-15' }),
    ).toBeNull();
    expect(calculateProratedPay({ ...base, startDate: '2026-11-30' })).toBeNull();
    expect(calculateProratedPay({ ...base, endDate: '2027-01-01' })).toBeNull();
    expect(calculateProratedPay({ ...base, month: 13 })).toBeNull();
    expect(calculateProratedPay({ ...base, monthlySalary: -1 })).toBeNull();
    expect(calculateProratedPay({ ...base, monthlySalary: Number.NaN })).toBeNull();
  });

  it('월급이 0이면 세 방식 모두 0원', () => {
    const result = calculateProratedPay({
      monthlySalary: 0,
      year: 2026,
      month: 12,
      startDate: '2026-12-15',
      endDate: '2026-12-31',
      workweek: 5,
    });
    for (const method of result?.methods ?? []) expect(method.amount).toBe(0);
  });
});
