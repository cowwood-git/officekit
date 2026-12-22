/**
 * 최저임금 월급 — 최저임금법 제10조 고시 금액과 시행령 제5조의 월 환산 기준시간 수.
 *
 * - 월 최저임금 적용기준 시간 수 = (1주 소정근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12 (원 단위 반올림).
 *   주 40시간(주휴 8시간)이면 209시간이다.
 * - 주 15시간 미만은 주휴를 더하지 않는다(근로기준법 제18조 제3항).
 * - 수습 3개월 이내는 요건을 갖추면 10% 감액(최저임금법 시행령 제3조).
 */
import {
  holidayHoursFor,
  MAX_WEEKLY_HOURS,
  MINIMUM_WAGE,
  type MinimumWageYear,
  WEEKS_PER_MONTH,
} from './weekly-holiday';

export { MINIMUM_WAGE, type MinimumWageYear };

export const PROBATION_RATE = 0.9;

export interface MinimumWageInput {
  year: MinimumWageYear;
  weeklyHours: number;
  /** 수습 3개월 이내 10% 감액 적용 */
  probation?: boolean;
}

export interface MinimumWageResult {
  year: MinimumWageYear;
  /** 고시된 시간급 최저임금 */
  baseHourly: number;
  /** 수습 감액까지 반영한 적용 시급 */
  hourlyMinimum: number;
  probation: boolean;
  /** 계산에 쓴 1주 소정근로시간(최대 40시간) */
  weeklyHours: number;
  capped: boolean;
  holidayHours: number;
  /** 월 최저임금 적용기준 시간 수 */
  monthlyHours: number;
  /** 월 환산 최저임금(주휴 포함) */
  monthlyPay: number;
  /** 주급(소정근로 + 주휴) */
  weeklyPay: number;
  /** 월 환산 주휴수당 */
  monthlyHolidayPay: number;
}

export interface MonthlyPayCheck {
  meets: boolean;
  /** 최저 월급과의 차이(부족액, 충족하면 0) */
  shortfall: number;
  /** 받는 월급을 월 기준시간으로 나눈 환산 시급 */
  effectiveHourly: number;
  monthlyHours: number;
  minimumMonthly: number;
}

/** 1주 소정근로시간과 주휴시간으로 월 최저임금 적용기준 시간 수를 구한다. */
export function monthlyHoursFor(weeklyHours: number): number {
  if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) return 0;
  const base = Math.min(weeklyHours, MAX_WEEKLY_HOURS);
  const holiday = holidayHoursFor(base, true);
  return Math.round((base + holiday) * WEEKS_PER_MONTH);
}

export function calculateMinimumWage(input: MinimumWageInput): MinimumWageResult {
  const baseHourly = MINIMUM_WAGE[input.year];
  const probation = Boolean(input.probation);
  const hourlyMinimum = probation ? Math.round(baseHourly * PROBATION_RATE) : baseHourly;

  const rawHours =
    Number.isFinite(input.weeklyHours) && input.weeklyHours > 0 ? input.weeklyHours : 0;
  const capped = rawHours > MAX_WEEKLY_HOURS;
  const weeklyHours = Math.min(rawHours, MAX_WEEKLY_HOURS);
  const holidayHours = holidayHoursFor(weeklyHours, true);
  const monthlyHours = Math.round((weeklyHours + holidayHours) * WEEKS_PER_MONTH);

  return {
    year: input.year,
    baseHourly,
    hourlyMinimum,
    probation,
    weeklyHours,
    capped,
    holidayHours,
    monthlyHours,
    monthlyPay: hourlyMinimum * monthlyHours,
    weeklyPay: hourlyMinimum * (weeklyHours + holidayHours),
    monthlyHolidayPay: Math.round(hourlyMinimum * holidayHours * WEEKS_PER_MONTH),
  };
}

/** 받는 월급이 최저임금 이상인지 비교한다(참고용). */
export function checkMonthlyPay(
  offeredMonthly: number,
  result: MinimumWageResult,
): MonthlyPayCheck {
  const offered = Number.isFinite(offeredMonthly) && offeredMonthly > 0 ? offeredMonthly : 0;
  return {
    meets: offered >= result.monthlyPay,
    shortfall: Math.max(0, result.monthlyPay - offered),
    effectiveHourly: result.monthlyHours > 0 ? offered / result.monthlyHours : 0,
    monthlyHours: result.monthlyHours,
    minimumMonthly: result.monthlyPay,
  };
}
