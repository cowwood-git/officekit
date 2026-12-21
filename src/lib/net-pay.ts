/**
 * 월급 실수령액 — 근로자 몫 4대보험료와 근로소득 간이세액(소득세법 시행령 별표2)을 뺀다.
 * 표는 법령정보센터 별표2 PDF(개정 2026. 2. 27.)에서 옮긴 src/data/wage-tax-table.json.
 */
import table from '@/data/wage-tax-table.json';

export type RateYear = 2026 | 2027;

export interface InsuranceRates {
  /** 국민연금 근로자 몫 */
  pension: number;
  /** 기준소득월액 하한·상한 (2026. 7. ~ 2027. 6.) */
  pensionMin: number;
  pensionMax: number;
  /** 건강보험 근로자 몫 */
  health: number;
  /** 장기요양보험료율 ÷ 건강보험료율 — 건강보험료에 곱한다 */
  careRatio: number;
  /** 고용보험(실업급여) 근로자 몫 */
  employment: number;
}

export const RATES: Record<RateYear, InsuranceRates> = {
  2026: {
    pension: 0.0475,
    pensionMin: 410_000,
    pensionMax: 6_590_000,
    health: 0.03595,
    careRatio: 0.9448 / 7.19,
    employment: 0.009,
  },
  2027: {
    pension: 0.05,
    pensionMin: 410_000,
    pensionMax: 6_590_000,
    health: 0.03595,
    careRatio: 0.9994 / 7.19,
    // 보험료징수법 시행령 제12조 실업급여 1천분의 18(근로자 절반). 1천분의 20 개정이 확정되면 0.01 로.
    employment: 0.009,
  },
};

// 26,999.999… 같은 부동소수 오차로 10원을 잃지 않게 아주 작은 값을 더해 버린다.
const floor10 = (value: number) => Math.floor((value + 1e-6) / 10) * 10;

export interface Insurance {
  pension: number;
  health: number;
  care: number;
  employment: number;
  total: number;
}

/** 근로자 몫 4대보험료(10원 미만 버림). taxable 은 비과세를 뺀 월 급여. */
export function insurance(taxable: number, year: RateYear = 2027): Insurance {
  const rates = RATES[year];
  const pay = Math.max(0, taxable);
  const pensionBase = Math.min(
    rates.pensionMax,
    Math.max(rates.pensionMin, Math.floor(pay / 1000) * 1000),
  );
  const pension = pay > 0 ? floor10(pensionBase * rates.pension) : 0;
  const health = floor10(pay * rates.health);
  const care = floor10(health * rates.careRatio);
  const employment = floor10(pay * rates.employment);
  return { pension, health, care, employment, total: pension + health + care + employment };
}

const BRACKETS_OVER_10M: { from: number; add: number; rate: number }[] = [
  { from: 10_000_000, add: 25_000, rate: 0.98 * 0.35 },
  { from: 14_000_000, add: 1_397_000, rate: 0.98 * 0.38 },
  { from: 28_000_000, add: 6_610_600, rate: 0.98 * 0.4 },
  { from: 30_000_000, add: 7_394_600, rate: 0.4 },
  { from: 45_000_000, add: 13_394_600, rate: 0.42 },
  { from: 87_000_000, add: 31_034_600, rate: 0.45 },
];

/** 공제대상가족 1~11명 열의 표 세액. */
function columnTax(taxable: number, family: number): number {
  const col = family - 1;
  const lows = table.lows;
  if (taxable < (lows[0] ?? 0) * 1000) return 0;
  if (taxable < table.end * 1000) {
    const k = taxable / 1000;
    let lo = 0;
    let hi = lows.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if ((lows[mid] ?? 0) <= k) lo = mid;
      else hi = mid - 1;
    }
    return table.taxes[lo]?.[col] ?? 0;
  }
  const base = table.at10000[col] ?? 0;
  if (taxable === 10_000_000) return base;
  const bracket = [...BRACKETS_OVER_10M].reverse().find((b) => taxable > b.from);
  if (!bracket) return base;
  return floor10(base + bracket.add + (taxable - bracket.from) * bracket.rate);
}

/** 8세 이상 20세 이하 자녀 공제액(별표2 제3호). */
export function childCredit(children: number): number {
  if (children <= 0) return 0;
  if (children === 1) return 20_830;
  return 45_830 + 33_330 * (children - 2);
}

/**
 * 간이세액표 소득세(월).
 * family 는 본인 포함 공제대상가족 수, children 은 그중 8~20세 자녀 수,
 * ratio 는 근로자가 고른 원천징수 비율(80·100·120%).
 */
export function wageTax(taxable: number, family: number, children = 0, ratio = 100): number {
  const people = Math.max(1, Math.floor(family));
  let tax: number;
  if (people <= 11) tax = columnTax(taxable, people);
  else {
    const t11 = columnTax(taxable, 11);
    const t10 = columnTax(taxable, 10);
    tax = t11 - (t10 - t11) * (people - 11);
  }
  tax = Math.max(0, tax - childCredit(Math.max(0, Math.floor(children))));
  return floor10((tax * ratio) / 100);
}

export interface NetPayInput {
  /** 세전 월 급여 합계(비과세 포함) */
  gross: number;
  /** 비과세 금액(식대 등) */
  nonTaxable?: number;
  family?: number;
  children?: number;
  ratio?: 80 | 100 | 120;
  year?: RateYear;
}

export interface NetPayResult {
  taxable: number;
  insurance: Insurance;
  incomeTax: number;
  localTax: number;
  deductions: number;
  net: number;
}

export function calculateNetPay(input: NetPayInput): NetPayResult | null {
  const gross = Math.max(0, input.gross);
  const nonTaxable = Math.max(0, input.nonTaxable ?? 0);
  if (gross <= 0) return null;
  if (nonTaxable > gross) return null;
  const family = input.family ?? 1;
  const children = input.children ?? 0;
  if (children > family - 1) return null;
  const taxable = gross - nonTaxable;
  const ins = insurance(taxable, input.year ?? 2027);
  const incomeTax = wageTax(taxable, family, children, input.ratio ?? 100);
  const localTax = floor10(incomeTax * 0.1);
  const deductions = ins.total + incomeTax + localTax;
  return { taxable, insurance: ins, incomeTax, localTax, deductions, net: gross - deductions };
}
