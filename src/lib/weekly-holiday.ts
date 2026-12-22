/**
 * 주휴수당 — 근로기준법 제55조(휴일), 제18조 제3항·시행령 제30조(단시간 근로자).
 *
 * - 4주 평균 1주 소정근로시간이 15시간 이상이고 소정근로일을 개근한 주에 발생한다.
 * - 주휴시간 = 1주 소정근로시간 ÷ 40 × 8 (주 40시간 이상은 8시간으로 상한).
 * - 주휴수당 = 주휴시간 × 시급.
 * - 한 달 평균 주 수(365 ÷ 7 ÷ 12)로 월 환산값을 참고용으로 보여 준다.
 */

export const MIN_WEEKLY_HOURS = 15;
export const MAX_WEEKLY_HOURS = 40;
export const MAX_HOLIDAY_HOURS = 8;
export const WEEKS_PER_MONTH = 365 / 7 / 12;

export const MINIMUM_WAGE = {
  '2026': 10_320,
  '2027': 10_700,
} as const;

export type MinimumWageYear = keyof typeof MINIMUM_WAGE;

export type IneligibleReason = 'short-hours' | 'absent';

export interface WeeklyHolidayInput {
  hourlyWage: number;
  weeklyHours: number;
  /** 소정근로일을 모두 개근했는지 */
  attended: boolean;
}

export interface WeeklyHolidayResult {
  eligible: boolean;
  reason: IneligibleReason | null;
  /** 주휴 계산에 쓰는 1주 소정근로시간(최대 40시간) */
  baseHours: number;
  /** 주휴 인정 시간(최대 8시간) */
  holidayHours: number;
  /** 주휴수당(주, 원 단위 반올림) */
  weeklyHolidayPay: number;
  /** 월 환산 주휴수당(월 평균 4.345주) */
  monthlyHolidayPay: number;
  /** 주휴를 포함한 주급(소정근로 임금 + 주휴수당, 연장수당 제외) */
  weeklyTotal: number;
  /** 1주 소정근로시간이 40시간을 넘어 상한을 적용했는지 */
  capped: boolean;
}

/** 주휴 인정 시간. 15시간 미만·결근이면 0. */
export function holidayHoursFor(weeklyHours: number, attended = true): number {
  if (!attended || !Number.isFinite(weeklyHours) || weeklyHours < MIN_WEEKLY_HOURS) return 0;
  const base = Math.min(weeklyHours, MAX_WEEKLY_HOURS);
  return Math.min(MAX_HOLIDAY_HOURS, Math.round((base / 5) * 100) / 100);
}

export function calculateWeeklyHoliday(input: WeeklyHolidayInput): WeeklyHolidayResult {
  const wage = Number.isFinite(input.hourlyWage) && input.hourlyWage > 0 ? input.hourlyWage : 0;
  const rawHours =
    Number.isFinite(input.weeklyHours) && input.weeklyHours > 0 ? input.weeklyHours : 0;
  const baseHours = Math.min(rawHours, MAX_WEEKLY_HOURS);
  const capped = rawHours > MAX_WEEKLY_HOURS;

  const reason: IneligibleReason | null = !input.attended
    ? 'absent'
    : rawHours < MIN_WEEKLY_HOURS
      ? 'short-hours'
      : null;
  const eligible = reason === null;

  const holidayHours = eligible ? holidayHoursFor(rawHours, true) : 0;
  const weeklyHolidayPay = Math.round(holidayHours * wage);
  const weeklyWorkPay = Math.round(baseHours * wage);

  return {
    eligible,
    reason,
    baseHours,
    holidayHours,
    weeklyHolidayPay,
    monthlyHolidayPay: Math.round(weeklyHolidayPay * WEEKS_PER_MONTH),
    weeklyTotal: weeklyWorkPay + weeklyHolidayPay,
    capped,
  };
}
