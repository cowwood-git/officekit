import { calculateNetPay, type RateYear } from '@/lib/net-pay';
import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function initNetPay(): void {
  const gross = byId<HTMLInputElement>('np-gross');
  const nonTaxable = byId<HTMLInputElement>('np-nontax');
  const family = byId<HTMLInputElement>('np-family');
  const children = byId<HTMLInputElement>('np-children');
  const ratio = byId<HTMLSelectElement>('np-ratio');
  const year = byId<HTMLSelectElement>('np-year');
  const net = byId<HTMLElement>('np-net');
  const deductions = byId<HTMLElement>('np-deductions');
  const insuranceTotal = byId<HTMLElement>('np-insurance');
  const taxTotal = byId<HTMLElement>('np-tax');
  const lines = byId<HTMLElement>('np-lines');
  const error = byId<HTMLElement>('np-error');
  const copy = byId<HTMLButtonElement>('np-copy');
  const reset = byId<HTMLButtonElement>('np-reset');
  const status = byId<HTMLElement>('np-status');
  if (!gross || !net || !deductions || !insuranceTotal || !taxTotal || !lines) return;

  // 이번 해 요율을 기본으로(표에 있는 2026·2027 사이에서).
  const thisYear = String(Math.min(2027, Math.max(2026, new Date().getFullYear())));
  if (year) year.value = thisYear;

  let summary = '';
  const num = (input: HTMLInputElement | null) => parseNumberInput(input?.value ?? '') ?? 0;

  const clear = (message = '') => {
    for (const el of [net, deductions, insuranceTotal, taxTotal]) el.textContent = '-';
    for (const cell of lines.querySelectorAll('[data-line]')) cell.textContent = '-';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const grossPay = num(gross);
    if (grossPay <= 0) return clear();
    const familyCount = Math.max(1, Math.floor(num(family) || 1));
    const childCount = Math.max(0, Math.floor(num(children)));
    const rateYear = (Number(year?.value) || 2027) as RateYear;
    const result = calculateNetPay({
      gross: grossPay,
      nonTaxable: num(nonTaxable),
      family: familyCount,
      children: childCount,
      ratio: (Number(ratio?.value) || 100) as 80 | 100 | 120,
      year: rateYear,
    });
    if (!result) {
      if (num(nonTaxable) > grossPay) return clear('비과세 금액이 월 급여보다 큽니다.');
      return clear('8~20세 자녀 수는 본인을 뺀 공제대상가족 수보다 많을 수 없습니다.');
    }
    if (error) error.hidden = true;

    const { insurance: ins } = result;
    net.textContent = formatWon(result.net);
    deductions.textContent = formatWon(result.deductions);
    insuranceTotal.textContent = formatWon(ins.total);
    taxTotal.textContent = formatWon(result.incomeTax + result.localTax);
    const values: Record<string, number> = {
      pension: ins.pension,
      health: ins.health,
      care: ins.care,
      employment: ins.employment,
      income: result.incomeTax,
      local: result.localTax,
    };
    for (const cell of lines.querySelectorAll<HTMLElement>('[data-line]')) {
      cell.textContent = formatWon(values[cell.dataset.line ?? ''] ?? 0);
    }

    summary = [
      `월 급여 ${formatWon(grossPay)} (비과세 ${formatWon(grossPay - result.taxable)})`,
      `공제대상가족 ${formatNumber(familyCount)}명, 8~20세 자녀 ${formatNumber(childCount)}명`,
      `국민연금 ${formatWon(ins.pension)} · 건강보험 ${formatWon(ins.health)} · 장기요양 ${formatWon(ins.care)} · 고용보험 ${formatWon(ins.employment)}`,
      `소득세 ${formatWon(result.incomeTax)} · 지방소득세 ${formatWon(result.localTax)}`,
      `공제 합계 ${formatWon(result.deductions)}`,
      `실수령액 ${formatWon(result.net)}`,
      `${rateYear}년 요율·근로소득 간이세액표 기준 · officekit.kr`,
    ].join('\n');
  };

  for (const input of [gross, nonTaxable, family, children])
    input?.addEventListener('input', render);
  for (const select of [ratio, year]) select?.addEventListener('change', render);
  copy?.addEventListener('click', async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      if (status) status.textContent = '복사했습니다.';
    } catch {
      if (status) status.textContent = '복사하지 못했습니다. 직접 선택해 복사해 주세요.';
    }
  });
  reset?.addEventListener('click', () => {
    gross.value = '';
    if (nonTaxable) nonTaxable.value = '';
    if (family) family.value = '1';
    if (children) children.value = '0';
    if (ratio) ratio.value = '100';
    if (year) year.value = thisYear;
    if (status) status.textContent = '';
    clear();
    gross.focus();
  });

  render();
}
