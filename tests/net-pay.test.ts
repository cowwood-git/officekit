import { describe, expect, it } from 'vitest';
import { calculateNetPay, childCredit, insurance, wageTax } from '@/lib/net-pay';

describe('wageTax — 근로소득 간이세액표(2026. 2. 27. 개정)', () => {
  it('표의 칸을 그대로 찾는다', () => {
    expect(wageTax(3_000_000, 1)).toBe(74_350);
    expect(wageTax(3_019_999, 2)).toBe(56_850);
    expect(wageTax(5_000_000, 1)).toBe(335_470);
    expect(wageTax(1_060_000, 1)).toBe(1_040);
    expect(wageTax(1_060_000, 2)).toBe(0);
  });

  it('770천원 미만은 세액이 없다', () => {
    expect(wageTax(769_999, 1)).toBe(0);
  });

  it('10,000천원과 그 초과는 별표의 계산식으로', () => {
    expect(wageTax(10_000_000, 1)).toBe(1_507_400);
    // 1,507,400 + 25,000 + 2,000,000 × 98% × 35%
    expect(wageTax(12_000_000, 1)).toBe(2_218_400);
    // 1,507,400 + 1,397,000 + 1,000,000 × 98% × 38%
    expect(wageTax(15_000_000, 1)).toBe(3_276_800);
  });

  it('8~20세 자녀 공제를 빼고 음수면 0', () => {
    expect(childCredit(1)).toBe(20_830);
    expect(childCredit(2)).toBe(45_830);
    expect(childCredit(3)).toBe(79_160);
    expect(wageTax(3_000_000, 3, 1)).toBe(31_940 - 20_830);
    expect(wageTax(2_000_000, 3, 2)).toBe(0);
  });

  it('11명 초과는 11명 세액에서 (10명 − 11명) × 초과 인원을 뺀다', () => {
    expect(wageTax(5_000_000, 12)).toBe(87_850 - (106_600 - 87_850));
  });

  it('원천징수 비율 80·120%', () => {
    expect(wageTax(3_000_000, 1, 0, 80)).toBe(59_480);
    expect(wageTax(3_000_000, 1, 0, 120)).toBe(89_220);
  });
});

describe('insurance — 근로자 몫', () => {
  it('2027년 월 300만 원', () => {
    expect(insurance(3_000_000, 2027)).toEqual({
      pension: 150_000,
      health: 107_850,
      care: 14_990,
      employment: 27_000,
      total: 299_840,
    });
  });

  it('2026년 월 300만 원', () => {
    const ins = insurance(3_000_000, 2026);
    expect([ins.pension, ins.care]).toEqual([142_500, 14_170]);
  });

  it('국민연금은 기준소득월액 상한·하한 안에서', () => {
    expect(insurance(8_000_000, 2027).pension).toBe(329_500);
    expect(insurance(300_000, 2027).pension).toBe(20_500);
  });
});

describe('calculateNetPay', () => {
  it('월 300만 원, 1인 → 2,618,380원', () => {
    const result = calculateNetPay({ gross: 3_000_000 });
    expect(result?.incomeTax).toBe(74_350);
    expect(result?.localTax).toBe(7_430);
    expect(result?.net).toBe(2_618_380);
  });

  it('비과세는 보험료·세금 기준에서 뺀다', () => {
    const result = calculateNetPay({ gross: 3_200_000, nonTaxable: 200_000 });
    expect(result?.taxable).toBe(3_000_000);
    expect(result?.net).toBe(2_818_380);
  });

  it('잘못된 입력은 null', () => {
    expect(calculateNetPay({ gross: 0 })).toBeNull();
    expect(calculateNetPay({ gross: 100, nonTaxable: 200 })).toBeNull();
    expect(calculateNetPay({ gross: 3_000_000, family: 1, children: 1 })).toBeNull();
  });
});
