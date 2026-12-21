/**
 * 연차 유급휴가 계산 — 근로기준법 제60조(입사일 기준).
 *
 * - 1년 미만(②): 1개월 개근마다 1일, 최대 11일. 최초 1년이 끝나면 소멸(⑦, 2020. 3. 31. 개정).
 * - 1년간 80% 이상 출근(①): 15일.
 * - 3년 이상(④): 최초 1년을 넘는 계속근로 2년마다 1일 가산, 총 25일 한도.
 * - 휴가는 근로를 마친 "다음 날"에 생기고, 그날 근로관계가 있어야 한다
 *   (대법원 2021. 10. 14. 선고 2021다227100, 고용노동부 2021. 12. 16. 해석 변경).
 *   그래서 기준일(재직 중인 마지막 날)까지 생긴 것만 센다.
 *
 * 날짜는 date-calc 와 같이 현지 정오(12시) Date 로 다룬다.
 */

export const MONTHLY_MAX = 11;
export const YEARLY_BASE = 15;
export const YEARLY_MAX = 25;

export type LeaveKind = 'monthly' | 'yearly';

export interface LeaveGrant {
  /** 휴가가 생기는 날(이날 재직 중이어야 한다). */
  date: Date;
  kind: LeaveKind;
  /** monthly: 몇 번째 달 개근(1~11), yearly: 몇 년째 근로를 마쳤는지(1~). */
  seq: number;
  days: number;
  /** 이날까지 쓰지 않으면 소멸(사용자 귀책 사유는 예외). */
  expires: Date;
}

export interface ServiceLength {
  years: number;
  months: number;
  days: number;
}

export interface LeaveSummary {
  service: ServiceLength;
  /** 기준일까지 생긴 휴가. */
  granted: LeaveGrant[];
  grantedTotal: number;
  /** 기준일에 아직 소멸되지 않은 휴가(사용 일수는 빼지 않은 값). */
  active: LeaveGrant[];
  activeTotal: number;
  /** 기준일 다음에 처음 생기는 휴가. */
  next: LeaveGrant | null;
}

function noon(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, day, 12);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0, 12).getDate();
}

function sameOrBefore(a: Date, b: Date): boolean {
  return a.getTime() <= b.getTime();
}

function dayBefore(date: Date): Date {
  return noon(date.getFullYear(), date.getMonth(), date.getDate() - 1);
}

/**
 * 입사일에서 months 개월이 지난 "다음 날"(= 그 기간을 채운 뒤 휴가가 생기는 날).
 * 민법 제160조: 기간은 기산일에 해당하는 날의 전날로 끝나고,
 * 마지막 달에 해당하는 날이 없으면 그 달 말일로 끝난다 → 다음 날은 다음 달 1일.
 */
export function anniversary(hire: Date, months: number): Date {
  const total = hire.getMonth() + months;
  const year = hire.getFullYear() + Math.floor(total / 12);
  const monthIndex = ((total % 12) + 12) % 12;
  const day = hire.getDate();
  if (day > daysInMonth(year, monthIndex)) return noon(year, monthIndex + 1, 1);
  return noon(year, monthIndex, day);
}

/** years 년째 근로를 마치고 생기는 연차 일수(years ≥ 1). */
export function yearlyLeaveDays(years: number): number {
  if (!Number.isInteger(years) || years < 1) return 0;
  return Math.min(YEARLY_MAX, YEARLY_BASE + Math.floor((years - 1) / 2));
}

/** 입사일부터 기준일까지(양 끝 포함) 계속근로기간. */
export function serviceLength(hire: Date, reference: Date): ServiceLength {
  const end = noon(reference.getFullYear(), reference.getMonth(), reference.getDate() + 1);
  if (!sameOrBefore(hire, reference)) return { years: 0, months: 0, days: 0 };
  let months = 0;
  while (sameOrBefore(anniversary(hire, months + 1), end)) months += 1;
  const from = anniversary(hire, months);
  const days = Math.round((end.getTime() - from.getTime()) / 86_400_000);
  return { years: Math.floor(months / 12), months: months % 12, days };
}

/** 입사일부터 yearsAhead 년째까지의 발생 일정(기준일과 무관한 전체 표). */
export function leaveSchedule(hire: Date, throughYears: number): LeaveGrant[] {
  const grants: LeaveGrant[] = [];
  const firstYearEnd = dayBefore(anniversary(hire, 12));
  for (let month = 1; month <= MONTHLY_MAX; month += 1) {
    grants.push({
      date: anniversary(hire, month),
      kind: 'monthly',
      seq: month,
      days: 1,
      expires: firstYearEnd,
    });
  }
  for (let year = 1; year <= throughYears; year += 1) {
    const date = anniversary(hire, year * 12);
    grants.push({
      date,
      kind: 'yearly',
      seq: year,
      days: yearlyLeaveDays(year),
      expires: dayBefore(anniversary(hire, (year + 1) * 12)),
    });
  }
  return grants;
}

/** reference = 오늘 또는 재직 중인 마지막 날(퇴사일 전날까지 근무했다면 그 마지막 근무일). */
export function summarizeLeave(hire: Date, reference: Date): LeaveSummary {
  const service = serviceLength(hire, reference);
  const schedule = leaveSchedule(hire, service.years + 2);
  const granted = schedule.filter((grant) => sameOrBefore(grant.date, reference));
  const active = granted.filter((grant) => sameOrBefore(reference, grant.expires));
  const next = schedule.find((grant) => !sameOrBefore(grant.date, reference)) ?? null;
  const sum = (list: LeaveGrant[]) => list.reduce((total, grant) => total + grant.days, 0);
  return {
    service,
    granted,
    grantedTotal: sum(granted),
    active,
    activeTotal: sum(active),
    next,
  };
}

export function formatService(service: ServiceLength): string {
  const parts: string[] = [];
  if (service.years) parts.push(`${service.years}년`);
  if (service.months) parts.push(`${service.months}개월`);
  if (service.days || parts.length === 0) parts.push(`${service.days}일`);
  return parts.join(' ');
}

export function grantLabel(grant: LeaveGrant): string {
  return grant.kind === 'monthly' ? `1년 미만 · ${grant.seq}개월 개근` : `${grant.seq}년 근로`;
}
