/**
 * 급여 일할계산 — 월급제 근로자가 월 중간에 입사·퇴사한 달의 세전 월급.
 *
 * 근로기준법에는 일할계산 공식이 따로 없다(근로기준법 제17조 제2항·제93조로 회사 규정이 우선).
 * 고용노동부 안내(1350 상담, 2026)를 바탕으로 세 가지 산술 방식을 비교한다.
 * 1) 역일 기준: 월급 ÷ 해당 월 역일수 × 재직 역일수 (별도 규정이 없을 때 일반적)
 * 2) 유급일 기준: 무급휴무일(주 5일제 토요일)을 뺀 유급일로 분모·분자를 맞춘다.
 * 3) 30일 기준: 월급 ÷ 30 × 재직 역일수 (실무에서 쓰는 방식)
 *
 * 관공서 공휴일·무급휴가·결근은 따로 반영하지 않는 단순 모델이다.
 */
import { parseISODate } from './date-calc';

export type Workweek = 5 | 6;

export interface ProratedPayInput {
  monthlySalary: number;
  year: number;
  month: number;
  /** 기준월 안의 입사일(또는 기간 시작일), YYYY-MM-DD */
  startDate: string;
  /** 기준월 안의 마지막 근무일, YYYY-MM-DD */
  endDate: string;
  /** 주 5일제(토요일 무급휴무·일요일 주휴) 또는 주 6일제 */
  workweek: Workweek;
}

export interface MethodBreakdown {
  key: 'calendar' | 'paid-days' | 'thirty';
  label: string;
  amount: number;
  /** 계산식에 쓰인 분자(일수) */
  numerator: number;
  /** 계산식에 쓰인 분모(일수) */
  denominator: number;
}

export interface ProratedPayResult {
  /** 기준월의 역일수(28~31) */
  monthDays: number;
  /** 재직 역일수(양 끝 포함) */
  calendarDays: number;
  /** 기준월의 유급일수(주 5일제면 토요일 제외) */
  monthPaidDays: number;
  /** 재직 기간의 유급일수 */
  paidDays: number;
  methods: MethodBreakdown[];
  /** 세 방식 중 가장 큰 금액과 가장 작은 금액의 차이 */
  maxDiff: number;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return 0;
  return new Date(year, month, 0, 12).getDate();
}

/** `YYYY-MM` → { year, month }. 형식이 어긋나면 null. */
export function parseMonth(value: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12) return null;
  return { year, month };
}

function iso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** 기준월의 1일과 말일, 역일수. */
export function monthBounds(
  year: number,
  month: number,
): { start: string; end: string; days: number } | null {
  const days = daysInMonth(year, month);
  if (!days) return null;
  return { start: iso(year, month, 1), end: iso(year, month, days), days };
}

function inMonth(date: Date, year: number, month: number): boolean {
  return date.getFullYear() === year && date.getMonth() === month - 1;
}

/** 원 미만 버림. 부동소수 오차로 1원을 잃지 않게 아주 작은 값을 더한다. */
function floorWon(value: number): number {
  return Math.floor(value + 1e-6);
}

export function calculateProratedPay(input: ProratedPayInput): ProratedPayResult | null {
  const monthDays = daysInMonth(input.year, input.month);
  if (!monthDays) return null;
  if (!Number.isFinite(input.monthlySalary) || input.monthlySalary < 0) return null;

  const start = parseISODate(input.startDate);
  const end = parseISODate(input.endDate);
  if (!start || !end) return null;
  if (!inMonth(start, input.year, input.month) || !inMonth(end, input.year, input.month)) {
    return null;
  }
  if (start.getTime() > end.getTime()) return null;

  const calendarDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  const isPaid = (date: Date) => input.workweek === 6 || date.getDay() !== 6;

  const monthBoundsInfo = monthBounds(input.year, input.month);
  if (!monthBoundsInfo) return null;

  let monthPaidDays = 0;
  for (let day = 1; day <= monthDays; day += 1) {
    if (isPaid(new Date(input.year, input.month - 1, day, 12))) monthPaidDays += 1;
  }
  let paidDays = 0;
  for (let day = start.getDate(); day <= end.getDate(); day += 1) {
    if (isPaid(new Date(input.year, input.month - 1, day, 12))) paidDays += 1;
  }

  const salary = Math.floor(input.monthlySalary);
  const fullMonth = calendarDays === monthDays;
  const amount = (numerator: number, denominator: number) => {
    // 한 달을 다 채웠으면 30일 기준(31일 달 31/30)처럼 월급을 넘지 않게 월급 전액으로 둔다.
    if (fullMonth) return salary;
    return denominator > 0 ? floorWon((salary * numerator) / denominator) : 0;
  };

  const methods: MethodBreakdown[] = [
    {
      key: 'calendar',
      label: '역일 기준',
      amount: amount(calendarDays, monthDays),
      numerator: calendarDays,
      denominator: monthDays,
    },
    {
      key: 'paid-days',
      label: '유급일 기준',
      amount: amount(paidDays, monthPaidDays),
      numerator: paidDays,
      denominator: monthPaidDays,
    },
    {
      key: 'thirty',
      label: '30일 기준',
      amount: amount(calendarDays, 30),
      numerator: calendarDays,
      denominator: 30,
    },
  ];

  const amounts = methods.map((method) => method.amount);
  return {
    monthDays,
    calendarDays,
    monthPaidDays,
    paidDays,
    methods,
    maxDiff: Math.max(...amounts) - Math.min(...amounts),
  };
}
