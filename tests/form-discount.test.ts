import { describe, expect, it } from 'vitest';
import { corporateCardReport } from '../src/data/forms/corporate-card-report';
import { deliveryConfirmation } from '../src/data/forms/delivery-confirmation';
import { purchaseOrder } from '../src/data/forms/purchase-order';
import { standardReceipt } from '../src/data/forms/standard-receipt';
import { supplyContract } from '../src/data/forms/supply-contract';
import { transactionSpec } from '../src/data/forms/transaction-spec';
import { transactionStatement } from '../src/data/forms/transaction-statement';
import type { FormRows, FormTemplate } from '../src/lib/doc/types';
import { DISCOUNT_TOO_BIG, discountError, sumItems, validateQuote } from '../src/lib/quote';

const withDiscount: FormRows = {
  items: [
    { name: '복사용지', spec: 'A4', quantity: '2', unitPrice: '50,000' },
    { name: '할인', spec: '', quantity: '1', unitPrice: '-10,000' },
  ],
};
const tooBig: FormRows = {
  items: [
    { name: '복사용지', spec: 'A4', quantity: '1', unitPrice: '10,000' },
    { name: '할인', spec: '', quantity: '1', unitPrice: '-20,000' },
  ],
};

const itemForms: [string, FormTemplate][] = [
  ['발주서', purchaseOrder],
  ['납품확인서', deliveryConfirmation],
  ['물품공급계약서', supplyContract],
  ['거래명세표', transactionStatement],
  ['거래명세서', transactionSpec],
  ['영수증', standardReceipt],
];

describe('품목 양식의 할인(음수 단가) 줄', () => {
  it.each(itemForms)('%s: 단가 열이 음수를 받는다', (_name, form) => {
    const column = form.groups?.[0]?.columns.find((c) => c.id === 'unitPrice');
    expect(column?.signed).toBe(true);
    expect(form.groups?.[0]?.help).toContain('-60,000');
  });

  it.each(itemForms)('%s: 할인이 합계에서 빠지고 검증을 통과한다', (_name, form) => {
    const computed = form.compute?.({ vatMode: '부가세 별도' }, withDiscount) ?? {};
    const labels = Object.values(computed).join(' ');
    // 100,000 - 10,000 = 90,000 (공급가액 또는 공급대가 합계)
    expect(labels).toMatch(/90,000원|99,000원/);
    const row = form.groups?.[0]?.computeRow?.(withDiscount.items?.[1] ?? {});
    if (row) expect(Object.values(row)).toContain('-10,000원');
    expect(form.validate?.({}, withDiscount) ?? []).not.toContain(DISCOUNT_TOO_BIG);
  });

  it.each(itemForms)('%s: 할인이 품목보다 크면 막는다', (_name, form) => {
    expect(form.validate?.({}, tooBig) ?? []).toContain(DISCOUNT_TOO_BIG);
  });
});

describe('법인카드 사용내역서 승인취소', () => {
  const rows: FormRows = {
    items: [
      { usedAt: '2026-11-03', merchant: '식당', description: '회의', amount: '45,000' },
      { usedAt: '2026-11-04', merchant: '식당', description: '승인취소', amount: '-45,000' },
      { usedAt: '2026-11-05', merchant: '문구점', description: '사무용품', amount: '12,000' },
    ],
  };

  it('취소 금액을 빼서 합계를 낸다', () => {
    expect(corporateCardReport.groups?.[0]?.columns.find((c) => c.id === 'amount')?.signed).toBe(
      true,
    );
    expect(corporateCardReport.compute?.({}, rows).totalLabel).toBe('12,000원');
    expect(corporateCardReport.validate?.({}, rows)).toEqual([]);
  });

  it('취소가 사용보다 크면 막는다', () => {
    const errors = corporateCardReport.validate?.(
      {},
      {
        items: [{ usedAt: '2026-11-04', merchant: '식당', description: '취소', amount: '-1,000' }],
      },
    );
    expect(errors).toContain('승인취소 금액이 사용 금액 합계보다 큽니다.');
  });
});

describe('할인 공통 계산', () => {
  const item = (unitPrice: number) => ({ name: 'x', quantity: 1, unitPrice });
  it('합계는 0원 아래로 내려가지 않는다', () => {
    expect(sumItems([item(10_000), item(-3_000)])).toBe(7_000);
    expect(sumItems([item(10_000), item(-30_000)])).toBe(0);
    expect(discountError([item(10_000), item(-30_000)])).toBe(DISCOUNT_TOO_BIG);
    expect(discountError([item(10_000), item(-3_000)])).toBeNull();
  });

  it('견적서 만들기 도구 검증도 할인 줄을 허용한다', () => {
    const base = {
      type: 'quote' as const,
      number: 'Q-1',
      date: '2026-12-03',
      validUntil: '',
      supplier: { company: '가', businessNumber: '', representative: '', address: '', contact: '' },
      buyer: { company: '나', businessNumber: '', representative: '', address: '', contact: '' },
      vatMode: 'excluded' as const,
      note: '',
    };
    expect(validateQuote({ ...base, items: [item(10_000), item(-3_000)] })).toEqual([]);
    expect(validateQuote({ ...base, items: [item(10_000), item(-30_000)] })).toContain(
      DISCOUNT_TOO_BIG,
    );
  });
});
