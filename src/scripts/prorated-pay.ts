import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';
import { calculateProratedPay, monthBounds, parseMonth, type Workweek } from '@/lib/prorated-pay';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function currentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function initProratedPay(): void {
  const salaryInput = byId<HTMLInputElement>('pp-salary');
  const monthInput = byId<HTMLInputElement>('pp-month');
  const startInput = byId<HTMLInputElement>('pp-start');
  const endInput = byId<HTMLInputElement>('pp-end');
  const workweekSelect = byId<HTMLSelectElement>('pp-workweek');
  const amountOut = byId<HTMLElement>('pp-amount');
  const daysOut = byId<HTMLElement>('pp-days');
  const paidOut = byId<HTMLElement>('pp-paid-days');
  const diffOut = byId<HTMLElement>('pp-diff');
  const body = byId<HTMLTableSectionElement>('pp-methods');
  const note = byId<HTMLElement>('pp-note');
  const error = byId<HTMLElement>('pp-error');
  const copy = byId<HTMLButtonElement>('pp-copy');
  const reset = byId<HTMLButtonElement>('pp-reset');
  const status = byId<HTMLElement>('pp-status');
  if (
    !salaryInput ||
    !monthInput ||
    !startInput ||
    !endInput ||
    !workweekSelect ||
    !amountOut ||
    !daysOut ||
    !paidOut ||
    !diffOut ||
    !body
  ) {
    return;
  }

  const defaultMonth = currentMonthValue();
  let summary = '';

  const setMonthDates = (monthValue: string) => {
    const parsed = parseMonth(monthValue);
    if (!parsed) return;
    const bounds = monthBounds(parsed.year, parsed.month);
    if (!bounds) return;
    startInput.value = bounds.start;
    endInput.value = bounds.end;
  };

  const clear = (message = '') => {
    for (const el of [amountOut, daysOut, paidOut, diffOut]) el.textContent = '-';
    body.replaceChildren();
    if (note) note.textContent = '';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const salaryRaw = salaryInput.value.trim();
    if (salaryRaw === '') {
      clear();
      return;
    }
    const salary = parseNumberInput(salaryRaw);
    if (salary === null) {
      clear('월급을 숫자로 입력해 주세요.');
      return;
    }
    if (salary <= 0) {
      clear('월급을 0보다 큰 금액으로 입력해 주세요.');
      return;
    }
    const month = parseMonth(monthInput.value);
    if (!month) {
      clear('기준월을 선택해 주세요.');
      return;
    }
    if (!startInput.value || !endInput.value) {
      clear('입사일과 마지막 근무일을 입력해 주세요.');
      return;
    }
    const workweek: Workweek = workweekSelect.value === '6' ? 6 : 5;
    const result = calculateProratedPay({
      monthlySalary: salary,
      year: month.year,
      month: month.month,
      startDate: startInput.value,
      endDate: endInput.value,
      workweek,
    });
    if (!result) {
      const start = startInput.value;
      const end = endInput.value;
      if (start > end) {
        clear('입사일이 마지막 근무일보다 뒤입니다. 날짜를 확인해 주세요.');
      } else {
        clear(
          '입사일과 마지막 근무일은 기준월 안의 날짜여야 합니다. 기준월을 바꾸면 기간이 자동으로 채워집니다.',
        );
      }
      return;
    }
    if (error) error.hidden = true;

    const [calendar, paidDays, thirty] = result.methods;
    if (!calendar || !paidDays || !thirty) return;

    amountOut.textContent = formatWon(calendar.amount);
    daysOut.textContent = `${formatNumber(result.calendarDays)}일 / ${formatNumber(result.monthDays)}일`;
    paidOut.textContent = `${formatNumber(result.paidDays)}일 / ${formatNumber(result.monthPaidDays)}일`;
    diffOut.textContent = formatWon(result.maxDiff);

    const rows = result.methods.map((method) => {
      const row = document.createElement('tr');
      row.dataset.method = method.key;
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = method.label;
      const formula = document.createElement('td');
      formula.textContent = `${formatWon(salary)} ÷ ${formatNumber(method.denominator)}일 × ${formatNumber(method.numerator)}일`;
      const amount = document.createElement('td');
      amount.className = 'num';
      amount.textContent = formatWon(method.amount);
      row.append(name, formula, amount);
      return row;
    });
    body.replaceChildren(...rows);

    if (note) {
      const parts: string[] = [];
      if (result.calendarDays === result.monthDays) {
        parts.push('기준월 전체를 재직해 세 방식 모두 월급 전액입니다.');
      } else {
        parts.push(
          `재직 ${formatNumber(result.calendarDays)}일 중 유급일은 ${formatNumber(result.paidDays)}일이고, 기준월 유급일은 ${formatNumber(result.monthPaidDays)}일입니다.`,
        );
      }
      parts.push(
        workweek === 5
          ? '주 5일제(토요일 무급휴무, 일요일 주휴)로 보고 토요일을 유급일에서 뺐습니다. 관공서 공휴일·무급휴가·결근은 반영하지 않았습니다.'
          : '주 6일제(일요일 주휴)로 보고 모든 날을 유급일로 계산했습니다. 관공서 공휴일·무급휴가·결근은 반영하지 않았습니다.',
      );
      parts.push('회사 취업규칙·근로계약에 정한 일할 방식이 있으면 그 방식을 따릅니다.');
      note.textContent = parts.join(' ');
    }

    summary = [
      `월급 ${formatWon(salary)} · ${month.year}년 ${month.month}월`,
      `재직 ${formatNumber(result.calendarDays)}일(유급 ${formatNumber(result.paidDays)}일 / 월 유급 ${formatNumber(result.monthPaidDays)}일)`,
      `역일 기준 ${formatWon(calendar.amount)}`,
      `유급일 기준 ${formatWon(paidDays.amount)}`,
      `30일 기준 ${formatWon(thirty.amount)}`,
      `방식별 최대 차이 ${formatWon(result.maxDiff)}`,
      '고용노동부 일할계산 안내 기준 · 참고용 · officekit.kr',
    ].join('\n');
  };

  monthInput.addEventListener('change', () => {
    setMonthDates(monthInput.value);
    render();
  });
  for (const input of [salaryInput, startInput, endInput]) {
    input.addEventListener('input', render);
  }
  workweekSelect.addEventListener('change', render);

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
    salaryInput.value = '';
    monthInput.value = defaultMonth;
    setMonthDates(defaultMonth);
    workweekSelect.value = '5';
    if (status) status.textContent = '';
    clear();
    render();
    salaryInput.focus();
  });

  monthInput.value = defaultMonth;
  setMonthDates(defaultMonth);
  workweekSelect.value = '5';
  render();
}
