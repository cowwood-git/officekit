import { describe, expect, it } from 'vitest';
import { parseISODate, toISODate } from '../src/lib/date-calc';
import { calculateSeverance } from '../src/lib/severance';

const d = (value: string) => {
  const parsed = parseISODate(value);
  if (!parsed) throw new Error(`invalid fixture: ${value}`);
  return parsed;
};

describe('calculateSeverance', () => {
  it('퇴직금 가이드 예시와 같다(2023-03-02 입사, 2026-02-28 마지막 근무)', () => {
    const result = calculateSeverance({
      hire: d('2023-03-02'),
      lastDay: d('2026-02-28'),
      wages3m: 9_000_000,
      annualBonus: 3_600_000,
    });
    expect(result).not.toBeNull();
    if (!result) return;
    expect(toISODate(result.retireDate)).toBe('2026-03-01');
    expect(toISODate(result.periodStart)).toBe('2025-12-01');
    expect(result.periodDays).toBe(90);
    expect(result.wageTotal).toBe(9_900_000);
    expect(result.averageDaily).toBe(110_000);
    expect(result.serviceDays).toBe(1095);
    expect(result.severance).toBe(9_900_000);
    expect(toISODate(result.payBy)).toBe('2026-03-15');
  });

  it('3개월 전 해당일이 없으면 다음 달 1일부터 센다', () => {
    const result = calculateSeverance({
      hire: d('2020-01-01'),
      lastDay: d('2026-05-30'),
      wages3m: 9_000_000,
    });
    // 퇴직일 5/31 → 3개월 전 2/31 없음 → 3/1부터 5/30까지 91일
    expect(toISODate(result?.periodStart ?? new Date())).toBe('2026-03-01');
    expect(result?.periodDays).toBe(91);
  });

  it('1년을 채우지 못하면 대상이 아니다', () => {
    const short = calculateSeverance({
      hire: d('2026-01-02'),
      lastDay: d('2026-12-31'),
      wages3m: 9_000_000,
    });
    expect(short?.eligible).toBe(false);
    expect(short?.severance).toBe(0);
    const full = calculateSeverance({
      hire: d('2026-01-01'),
      lastDay: d('2026-12-31'),
      wages3m: 9_000_000,
    });
    expect(full?.eligible).toBe(true);
    expect(full?.serviceDays).toBe(365);
  });

  it('평균임금이 통상임금보다 적으면 통상임금을 쓴다', () => {
    const result = calculateSeverance({
      hire: d('2023-03-02'),
      lastDay: d('2026-02-28'),
      wages3m: 6_300_000,
      dailyOrdinaryWage: 100_000,
    });
    expect(result?.averageDaily).toBe(70_000);
    expect(result?.usedOrdinary).toBe(true);
    expect(result?.severance).toBe(9_000_000);
  });

  it('연차수당도 3/12을 더하고, 원 미만은 버린다', () => {
    const result = calculateSeverance({
      hire: d('2024-07-15'),
      lastDay: d('2026-12-20'),
      wages3m: 10_000_000,
      annualLeavePay: 1_200_000,
    });
    expect(result?.wageTotal).toBe(10_300_000);
    expect(Number.isInteger(result?.severance)).toBe(true);
  });

  it('마지막 근무일이 입사일보다 앞이면 null', () => {
    expect(
      calculateSeverance({ hire: d('2026-05-01'), lastDay: d('2026-04-30'), wages3m: 1 }),
    ).toBeNull();
  });

  it('나누어떨어지는 금액에서 1원을 잃지 않는다', () => {
    const result = calculateSeverance({
      hire: d('2025-03-01'),
      lastDay: d('2026-02-28'),
      wages3m: 6_060_000,
    });
    expect(result?.serviceDays).toBe(365);
    expect(result?.periodDays).toBe(90);
    expect(result?.severance).toBe(2_020_000);
  });
});
