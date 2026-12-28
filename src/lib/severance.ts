/**
 * 퇴직금 계산 — 근로자퇴직급여 보장법 제4조·제8조·제9조, 근로기준법 제2조.
 *
 * - 퇴직일은 마지막 근무일의 다음 날.
 * - 평균임금 = 퇴직일 이전 3개월 동안 받은 임금 총액 ÷ 그 기간의 총일수(근로기준법 제2조 ① 6호).
 *   상여금·연차수당처럼 1년 단위로 받는 돈은 실무대로 1년 치의 3/12을 더한다.
 * - 평균임금이 통상임금보다 적으면 통상임금을 쓴다(제2조 ②).
 * - 퇴직금 = 1일 평균임금 × 30 × 재직일수 ÷ 365(퇴직급여법 제8조). 원 미만은 버린다.
 * - 계속근로기간 1년 미만이면 대상이 아니다(퇴직급여법 제4조).
 * - 지급 기한은 퇴직일부터 14일 이내(제9조).
 */
import { anniversary } from './annual-leave';
import { addCalendarDays, diffCalendarDays } from './date-calc';

export interface SeveranceInput {
  hire: Date;
  /** 마지막으로 근무한 날. */
  lastDay: Date;
  /** 퇴직일 이전 3개월 동안 받은 임금 총액(세전). */
  wages3m: number;
  /** 퇴직일 이전 1년 동안 받은 상여금 총액. */
  annualBonus?: number;
  /** 퇴직일 이전 1년 동안 받은 연차수당 총액. */
  annualLeavePay?: number;
  /** 1일 통상임금(알면). */
  dailyOrdinaryWage?: number;
}

export interface SeveranceResult {
  retireDate: Date;
  periodStart: Date;
  periodEnd: Date;
  periodDays: number;
  wageTotal: number;
  /** 3개월 임금으로 구한 1일 평균임금. */
  averageDaily: number;
  /** 실제로 쓴 1일 임금(통상임금이 더 크면 통상임금). */
  dailyWage: number;
  usedOrdinary: boolean;
  serviceDays: number;
  eligible: boolean;
  severance: number;
  payBy: Date;
}

const safe = (value: number | undefined) =>
  Number.isFinite(value) && (value ?? 0) > 0 ? (value as number) : 0;

export function calculateSeverance(input: SeveranceInput): SeveranceResult | null {
  const { hire, lastDay } = input;
  if (lastDay.getTime() < hire.getTime()) return null;
  const retireDate = addCalendarDays(lastDay, 1);
  // 퇴직일 이전 3개월: 3개월 전 해당일(없으면 다음 달 1일)부터 퇴직일 전날까지.
  const periodStart = anniversary(retireDate, -3);
  const periodEnd = lastDay;
  const periodDays = diffCalendarDays(periodStart, retireDate);

  const wageTotal =
    safe(input.wages3m) + (safe(input.annualBonus) + safe(input.annualLeavePay)) * (3 / 12);
  const averageDaily = periodDays > 0 ? wageTotal / periodDays : 0;
  const ordinary = safe(input.dailyOrdinaryWage);
  const usedOrdinary = ordinary > averageDaily;
  const dailyWage = usedOrdinary ? ordinary : averageDaily;

  const serviceDays = diffCalendarDays(hire, retireDate);
  const eligible = retireDate.getTime() >= anniversary(hire, 12).getTime();
  // 2,019,999.999… 같은 부동소수 오차로 1원을 잃지 않게 아주 작은 값을 더해 버린다.
  const severance = eligible ? Math.floor((dailyWage * 30 * serviceDays) / 365 + 1e-6) : 0;

  return {
    retireDate,
    periodStart,
    periodEnd,
    periodDays,
    wageTotal,
    averageDaily,
    dailyWage,
    usedOrdinary,
    serviceDays,
    eligible,
    severance,
    payBy: addCalendarDays(retireDate, 14),
  };
}
