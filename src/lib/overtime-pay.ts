/**
 * 연장·야간·휴일근로 가산수당 — 근로기준법 제56조(시행 2026. 12. 10.).
 *
 * - 연장근로: 통상임금 100% + 50% 이상 가산(1.5배)
 * - 야간근로(22시~다음 날 6시): 100% + 50% 이상 가산(연장·휴일과 겹치면 가산 중복)
 * - 휴일근로: 8시간 이내 1.5배, 8시간 초과 2배. 휴일 야간은 야간 0.5배를 더한다.
 * - 상시 5명 미만 사업장에는 제56조가 적용되지 않아 가산이 없다(실근로분 100%만).
 * - 월급을 시급으로 바꿀 때는 주 40시간 기준 월 소정근로 209시간으로 나눈다.
 */

export const MONTHLY_HOURS = 209;
export const WEEKLY_OVERTIME_LIMIT = 12;
export const HOLIDAY_STANDARD_HOURS = 8;

export interface OvertimeInput {
  /** 통상시급(원). 월급에서 환산할 때는 hourlyFromMonthly 를 쓴다. */
  hourlyWage: number;
  /** 연장근로 시간(휴일 제외) */
  extensionHours: number;
  /** 연장근로 중 야간(22~06) 시간 */
  nightDuringExtension: number;
  /** 휴일근로 시간(1일 합계) */
  holidayHours: number;
  /** 휴일근로 중 야간(22~06) 시간 */
  nightDuringHoliday: number;
  /** 소정근로시간 안의 야간근로 시간(가산 0.5배만 추가) */
  normalNightHours: number;
  /** 상시 5명 이상 사업장인지 */
  fiveOrMore: boolean;
}

export interface OvertimeLine {
  key: string;
  label: string;
  hours: number;
  /** 지급 배율(1.5 = 150%) */
  rate: number;
  amount: number;
}

export interface OvertimeResult {
  hourlyWage: number;
  fiveOrMore: boolean;
  extensionPay: number;
  holidayPay: number;
  normalNightPay: number;
  total: number;
  lines: OvertimeLine[];
  /** 연장근로가 주 12시간 한도를 넘었는지 */
  extensionOverLimit: boolean;
  holidayWithin8: number;
  holidayOver8: number;
}

export function hourlyFromMonthly(monthlySalary: number): number {
  if (!Number.isFinite(monthlySalary) || monthlySalary <= 0) return 0;
  return monthlySalary / MONTHLY_HOURS;
}

function won(value: number): number {
  return Math.round(value + 1e-9);
}

function cleanHours(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function validHours(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 168;
}

export function calculateOvertime(input: OvertimeInput): OvertimeResult | null {
  if (!Number.isFinite(input.hourlyWage) || input.hourlyWage < 0) return null;
  const values = [
    input.extensionHours,
    input.nightDuringExtension,
    input.holidayHours,
    input.nightDuringHoliday,
    input.normalNightHours,
  ];
  if (!values.every(validHours)) return null;
  if (input.nightDuringExtension > input.extensionHours + 1e-9) return null;
  if (input.nightDuringHoliday > input.holidayHours + 1e-9) return null;

  const hourly = input.hourlyWage;
  const extension = cleanHours(input.extensionHours);
  const nightExt = cleanHours(input.nightDuringExtension);
  const holiday = cleanHours(input.holidayHours);
  const nightHol = cleanHours(input.nightDuringHoliday);
  const normalNight = cleanHours(input.normalNightHours);
  const holidayWithin8 = Math.min(holiday, HOLIDAY_STANDARD_HOURS);
  const holidayOver8 = Math.max(0, holiday - HOLIDAY_STANDARD_HOURS);
  const extensionOverLimit = extension > WEEKLY_OVERTIME_LIMIT;

  const lines: OvertimeLine[] = [];
  let extensionPay = 0;
  let holidayPay = 0;
  let normalNightPay = 0;

  const push = (key: string, label: string, hours: number, rate: number) => {
    if (hours <= 0) return;
    const amount = won(hourly * rate * hours);
    lines.push({ key, label, hours, rate, amount });
    return amount;
  };

  if (input.fiveOrMore) {
    const extDay = extension - nightExt;
    extensionPay += push('ext-day', '연장근로', extDay, 1.5) ?? 0;
    extensionPay += push('ext-night', '연장근로(야간)', nightExt, 2) ?? 0;
    holidayPay += push('holiday-8', '휴일근로(8시간 이내)', holidayWithin8, 1.5) ?? 0;
    holidayPay += push('holiday-over', '휴일근로(8시간 초과)', holidayOver8, 2) ?? 0;
    holidayPay += push('holiday-night', '휴일근로 야간가산', nightHol, 0.5) ?? 0;
    normalNightPay += push('normal-night', '야간가산(소정 내)', normalNight, 0.5) ?? 0;
  } else {
    extensionPay += push('ext-day', '연장근로', extension, 1) ?? 0;
    holidayPay += push('holiday-8', '휴일근로', holiday, 1) ?? 0;
  }

  return {
    hourlyWage: hourly,
    fiveOrMore: input.fiveOrMore,
    extensionPay,
    holidayPay,
    normalNightPay,
    total: extensionPay + holidayPay + normalNightPay,
    lines,
    extensionOverLimit,
    holidayWithin8,
    holidayOver8,
  };
}

/** 계산 결과에 붙일 안내 문구(화면·복사 공용). */
export function overtimeNotes(result: OvertimeResult): string[] {
  const notes: string[] = [];
  if (!result.fiveOrMore) {
    notes.push(
      '상시 5명 미만 사업장은 근로기준법 제56조가 적용되지 않아 가산수당 없이 실근로 시간분(100%)만 계산했습니다.',
    );
  }
  if (result.extensionOverLimit) {
    notes.push(
      '연장근로가 주 12시간을 넘습니다. 연장 한도는 원칙적으로 1주 12시간(1주 총 근로 40시간 초과 기준)이고, 상시 30명 미만은 서면합의로 8시간을 더할 수 있습니다.',
    );
  }
  if (result.holidayOver8 > 0) {
    notes.push('휴일근로 8시간 초과분은 2배(휴일가산 100%)로 계산했습니다.');
  }
  if (result.holidayOver8 === 0 && result.holidayWithin8 > 0) {
    notes.push('휴일근로 8시간 이내는 1.5배(휴일가산 50%)로 계산했습니다.');
  }
  notes.push(
    '휴게시간을 뺀 실제 근로시간 기준입니다. 소정 내 야간가산은 월급에 이미 포함된 100% 위에 0.5배만 더한 금액입니다.',
  );
  return notes;
}
