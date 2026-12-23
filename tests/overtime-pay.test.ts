import { describe, expect, it } from 'vitest';
import {
  calculateOvertime,
  hourlyFromMonthly,
  MONTHLY_HOURS,
  overtimeNotes,
} from '../src/lib/overtime-pay';

const base = {
  hourlyWage: 10_000,
  extensionHours: 0,
  nightDuringExtension: 0,
  holidayHours: 0,
  nightDuringHoliday: 0,
  normalNightHours: 0,
  fiveOrMore: true,
};

describe('hourlyFromMonthly', () => {
  it('월급을 209시간으로 나눈다', () => {
    expect(MONTHLY_HOURS).toBe(209);
    expect(hourlyFromMonthly(2_090_000)).toBe(10_000);
    expect(hourlyFromMonthly(3_000_000)).toBeCloseTo(3_000_000 / 209, 6);
    expect(hourlyFromMonthly(0)).toBe(0);
    expect(hourlyFromMonthly(-1)).toBe(0);
  });
});

describe('calculateOvertime (근로기준법 제56조)', () => {
  it('연장 1.5배, 연장 야간 2배, 휴일 8시간 초과 2배·야간 0.5배 중복, 소정 내 야간 0.5배', () => {
    const result = calculateOvertime({
      ...base,
      extensionHours: 2,
      nightDuringExtension: 1,
      holidayHours: 10,
      nightDuringHoliday: 2,
      normalNightHours: 1,
    });
    expect(result).not.toBeNull();
    expect(result?.lines).toEqual([
      { key: 'ext-day', label: '연장근로', hours: 1, rate: 1.5, amount: 15_000 },
      { key: 'ext-night', label: '연장근로(야간)', hours: 1, rate: 2, amount: 20_000 },
      { key: 'holiday-8', label: '휴일근로(8시간 이내)', hours: 8, rate: 1.5, amount: 120_000 },
      { key: 'holiday-over', label: '휴일근로(8시간 초과)', hours: 2, rate: 2, amount: 40_000 },
      { key: 'holiday-night', label: '휴일근로 야간가산', hours: 2, rate: 0.5, amount: 10_000 },
      { key: 'normal-night', label: '야간가산(소정 내)', hours: 1, rate: 0.5, amount: 5_000 },
    ]);
    expect(result?.extensionPay).toBe(35_000);
    expect(result?.holidayPay).toBe(170_000);
    expect(result?.normalNightPay).toBe(5_000);
    expect(result?.total).toBe(210_000);
    expect(result?.extensionOverLimit).toBe(false);
  });

  it('휴일 8시간 이내는 1.5배, 야간이 겹치면 0.5배를 더한다', () => {
    const result = calculateOvertime({
      ...base,
      holidayHours: 8,
      nightDuringHoliday: 2,
    });
    expect(result?.holidayPay).toBe(120_000 + 10_000);
    expect(result?.holidayWithin8).toBe(8);
    expect(result?.holidayOver8).toBe(0);
  });

  it('연장 야간이 전부여도 2배로 계산한다', () => {
    const result = calculateOvertime({
      ...base,
      extensionHours: 2,
      nightDuringExtension: 2,
    });
    expect(result?.extensionPay).toBe(40_000);
    expect(result?.lines.map((line) => line.key)).toEqual(['ext-night']);
  });

  it('야간 없는 연장은 1.5배', () => {
    const result = calculateOvertime({ ...base, extensionHours: 4 });
    expect(result?.extensionPay).toBe(60_000);
    expect(result?.lines).toHaveLength(1);
  });

  it('주 12시간을 넘는 연장은 한도 경고를 남긴다', () => {
    const result = calculateOvertime({ ...base, extensionHours: 13 });
    expect(result?.extensionOverLimit).toBe(true);
    expect(result ? overtimeNotes(result).join(' ') : '').toContain('주 12시간');
  });

  it('상시 5명 미만은 가산 없이 실근로분 100%만 계산한다', () => {
    const result = calculateOvertime({
      ...base,
      fiveOrMore: false,
      extensionHours: 2,
      nightDuringExtension: 2,
      holidayHours: 10,
      nightDuringHoliday: 2,
      normalNightHours: 3,
    });
    expect(result?.extensionPay).toBe(20_000);
    expect(result?.holidayPay).toBe(100_000);
    expect(result?.normalNightPay).toBe(0);
    expect(result?.total).toBe(120_000);
    expect(result?.lines).toEqual([
      { key: 'ext-day', label: '연장근로', hours: 2, rate: 1, amount: 20_000 },
      { key: 'holiday-8', label: '휴일근로', hours: 10, rate: 1, amount: 100_000 },
    ]);
    expect(result ? overtimeNotes(result).join(' ') : '').toContain('5명 미만');
  });

  it('월급에서 환산한 시급의 원 단위 반올림', () => {
    const result = calculateOvertime({
      ...base,
      hourlyWage: hourlyFromMonthly(3_000_000),
      extensionHours: 1,
    });
    expect(result?.extensionPay).toBe(21_531);
  });

  it('시간이 모두 0이면 0원과 빈 줄', () => {
    const result = calculateOvertime(base);
    expect(result?.total).toBe(0);
    expect(result?.lines).toEqual([]);
  });

  it('야간이 원래 시간보다 많거나 음수·NaN·과도한 시간이면 null', () => {
    expect(calculateOvertime({ ...base, extensionHours: 1, nightDuringExtension: 2 })).toBeNull();
    expect(calculateOvertime({ ...base, holidayHours: 4, nightDuringHoliday: 5 })).toBeNull();
    expect(calculateOvertime({ ...base, extensionHours: -1 })).toBeNull();
    expect(calculateOvertime({ ...base, holidayHours: Number.NaN })).toBeNull();
    expect(calculateOvertime({ ...base, extensionHours: 200 })).toBeNull();
    expect(calculateOvertime({ ...base, hourlyWage: -1 })).toBeNull();
  });
});
