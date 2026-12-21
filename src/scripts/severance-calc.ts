import { formatKoreanDate, parseISODate } from '@/lib/date-calc';
import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';
import { calculateSeverance } from '@/lib/severance';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function shortDate(date: Date): string {
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
}

export function initSeveranceCalc(): void {
  const hire = byId<HTMLInputElement>('sv-hire');
  const last = byId<HTMLInputElement>('sv-last');
  const wages = byId<HTMLInputElement>('sv-wages');
  const monthly = byId<HTMLInputElement>('sv-monthly');
  const fill = byId<HTMLButtonElement>('sv-fill');
  const bonus = byId<HTMLInputElement>('sv-bonus');
  const leavePay = byId<HTMLInputElement>('sv-leave');
  const ordinary = byId<HTMLInputElement>('sv-ordinary');
  const amount = byId<HTMLElement>('sv-amount');
  const daily = byId<HTMLElement>('sv-daily');
  const service = byId<HTMLElement>('sv-service');
  const payBy = byId<HTMLElement>('sv-payby');
  const steps = byId<HTMLOListElement>('sv-steps');
  const note = byId<HTMLElement>('sv-note');
  const error = byId<HTMLElement>('sv-error');
  const copy = byId<HTMLButtonElement>('sv-copy');
  const reset = byId<HTMLButtonElement>('sv-reset');
  const status = byId<HTMLElement>('sv-status');
  if (!hire || !last || !wages || !amount || !daily || !service || !payBy || !steps || !note)
    return;

  let summary = '';
  const num = (input: HTMLInputElement | null) => parseNumberInput(input?.value ?? '') ?? 0;

  const clear = (message = '') => {
    for (const el of [amount, daily, service, payBy]) el.textContent = '-';
    steps.replaceChildren();
    note.textContent = '';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const hireDate = parseISODate(hire.value);
    const lastDate = parseISODate(last.value);
    if (!hireDate || !lastDate) return clear();
    const result = calculateSeverance({
      hire: hireDate,
      lastDay: lastDate,
      wages3m: num(wages),
      annualBonus: num(bonus),
      annualLeavePay: num(leavePay),
      dailyOrdinaryWage: num(ordinary),
    });
    if (!result) return clear('마지막 근무일이 입사일보다 앞입니다. 날짜를 확인해 주세요.');
    if (error) error.hidden = true;

    service.textContent = `${formatNumber(result.serviceDays)}일`;
    daily.textContent = result.wageTotal > 0 ? formatWon(result.dailyWage) : '-';
    payBy.textContent = shortDate(result.payBy);

    if (!result.eligible) {
      amount.textContent = '대상 아님';
      note.textContent =
        '계속근로기간이 1년 미만이라 퇴직금 대상이 아닙니다(근로자퇴직급여 보장법 제4조). 마지막 근무일을 다시 확인해 보세요.';
    } else if (result.wageTotal <= 0) {
      amount.textContent = '-';
      note.textContent = '최근 3개월 임금 총액을 넣으면 퇴직금이 나옵니다.';
    } else {
      amount.textContent = formatWon(result.severance);
      note.textContent = result.usedOrdinary
        ? '평균임금이 통상임금보다 적어 통상임금으로 계산했습니다(근로기준법 제2조 제2항).'
        : '';
    }

    const items = [
      `퇴직일 ${formatKoreanDate(result.retireDate)} — 마지막 근무일 다음 날`,
      `평균임금 기간 ${shortDate(result.periodStart)} ~ ${shortDate(result.periodEnd)} (${result.periodDays}일)`,
      `임금 총액 ${formatWon(result.wageTotal)} — 3개월 임금 + 1년 상여·연차수당의 3/12`,
      `1일 평균임금 ${formatWon(result.averageDaily)} = ${formatWon(result.wageTotal)} ÷ ${result.periodDays}일`,
      `퇴직금 = ${formatWon(result.dailyWage)} × 30 × ${formatNumber(result.serviceDays)} ÷ 365`,
    ];
    steps.replaceChildren(
      ...items.map((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }),
    );

    summary = [
      `입사일 ${formatKoreanDate(hireDate)}, 퇴직일 ${formatKoreanDate(result.retireDate)}`,
      `재직일수 ${formatNumber(result.serviceDays)}일`,
      `1일 평균임금 ${formatWon(result.dailyWage)}`,
      `퇴직금(세전) ${result.eligible ? formatWon(result.severance) : '대상 아님'}`,
      `지급 기한 ${formatKoreanDate(result.payBy)}`,
      '근로자퇴직급여 보장법 제8조 기준 · officekit.kr',
    ].join('\n');
  };

  for (const input of [hire, last, wages, bonus, leavePay, ordinary])
    input?.addEventListener('input', render);
  fill?.addEventListener('click', () => {
    const value = num(monthly);
    if (value <= 0) return monthly?.focus();
    wages.value = formatNumber(value * 3);
    render();
  });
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
    for (const input of [hire, last, wages, monthly, bonus, leavePay, ordinary])
      if (input) input.value = '';
    if (status) status.textContent = '';
    clear();
    hire.focus();
  });

  render();
}
