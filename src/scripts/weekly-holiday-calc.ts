import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';
import { calculateWeeklyHoliday, MINIMUM_WAGE, type MinimumWageYear } from '@/lib/weekly-holiday';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function formatHours(value: number): string {
  if (!Number.isFinite(value)) return '-';
  if (Number.isInteger(value)) return formatNumber(value);
  return formatNumber(value, 2).replace(/0+$/, '').replace(/\.$/, '');
}

export function initWeeklyHoliday(): void {
  const wageInput = byId<HTMLInputElement>('wh-wage');
  const yearSelect = byId<HTMLSelectElement>('wh-year');
  const hoursInput = byId<HTMLInputElement>('wh-hours');
  const attendedInput = byId<HTMLInputElement>('wh-attended');
  const weekly = byId<HTMLElement>('wh-weekly');
  const hoursOut = byId<HTMLElement>('wh-hours-out');
  const monthly = byId<HTMLElement>('wh-monthly');
  const total = byId<HTMLElement>('wh-total');
  const note = byId<HTMLElement>('wh-note');
  const error = byId<HTMLElement>('wh-error');
  const copy = byId<HTMLButtonElement>('wh-copy');
  const reset = byId<HTMLButtonElement>('wh-reset');
  const status = byId<HTMLElement>('wh-status');
  if (
    !wageInput ||
    !yearSelect ||
    !hoursInput ||
    !attendedInput ||
    !weekly ||
    !hoursOut ||
    !monthly ||
    !total
  ) {
    return;
  }

  const defaultYear: MinimumWageYear = new Date().getFullYear() >= 2027 ? '2027' : '2026';
  let summary = '';

  const applyYear = (year: MinimumWageYear) => {
    yearSelect.value = year;
    wageInput.value = formatNumber(MINIMUM_WAGE[year]);
  };

  const clear = (message = '') => {
    for (const el of [weekly, hoursOut, monthly, total]) el.textContent = '-';
    if (note) note.textContent = '';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const wage = parseNumberInput(wageInput.value);
    const rawHours = parseNumberInput(hoursInput.value);

    if (wage === MINIMUM_WAGE['2026']) yearSelect.value = '2026';
    else if (wage === MINIMUM_WAGE['2027']) yearSelect.value = '2027';
    else if (wage !== null) yearSelect.value = 'custom';

    if (wage === null && rawHours === null) {
      clear();
      return;
    }
    if (wage === null || wage <= 0) {
      clear('시급을 0보다 큰 금액으로 입력해 주세요.');
      return;
    }
    if (rawHours === null) {
      clear();
      return;
    }
    if (rawHours < 0) {
      clear('소정근로시간은 0시간 이상으로 입력해 주세요.');
      return;
    }
    if (rawHours > 168) {
      clear('1주는 168시간이므로 그보다 클 수 없습니다. 시간을 확인해 주세요.');
      return;
    }
    if (error) error.hidden = true;

    const result = calculateWeeklyHoliday({
      hourlyWage: wage,
      weeklyHours: rawHours,
      attended: attendedInput.checked,
    });

    weekly.textContent = formatWon(result.weeklyHolidayPay);
    hoursOut.textContent = `${formatHours(result.holidayHours)}시간`;
    monthly.textContent = formatWon(result.monthlyHolidayPay);
    total.textContent = formatWon(result.weeklyTotal);

    if (note) {
      if (result.reason === 'short-hours') {
        note.textContent =
          '4주 평균 1주 소정근로시간이 15시간 미만이면 주휴수당이 없습니다. 계약서에 정한 시간을 확인해 보세요.';
      } else if (result.reason === 'absent') {
        note.textContent =
          '소정근로일을 개근하지 않으면 그 주의 주휴수당은 생기지 않습니다. 실제 결근이 아니라 계약상 근무일 기준입니다.';
      } else if (result.capped) {
        note.textContent =
          '주 40시간을 넘는 시간은 연장근로로 보고, 주휴수당은 최대 8시간(40시간 기준)까지만 계산했습니다.';
      } else {
        note.textContent = `주 ${formatHours(rawHours)}시간 ÷ 5 = ${formatHours(result.holidayHours)}시간분 · 시급 ${formatWon(wage)} 기준입니다.`;
      }
    }

    const yearLabel =
      yearSelect.value === 'custom'
        ? '직접 입력한 시급'
        : `${yearSelect.value}년 최저임금 ${formatWon(MINIMUM_WAGE[yearSelect.value as MinimumWageYear])}`;
    summary = [
      `시급 ${formatWon(wage)} (${yearLabel})`,
      `1주 소정근로시간 ${formatHours(rawHours)}시간 · ${attendedInput.checked ? '개근' : '결근'}`,
      `주휴 인정 시간 ${formatHours(result.holidayHours)}시간`,
      `주휴수당 ${formatWon(result.weeklyHolidayPay)} (월 환산 ${formatWon(result.monthlyHolidayPay)})`,
      `주휴 포함 주급 ${formatWon(result.weeklyTotal)}`,
      '근로기준법 제55조·제18조·시행령 제30조 기준 · officekit.kr',
    ].join('\n');
  };

  yearSelect.addEventListener('change', () => {
    const value = yearSelect.value;
    if (value === '2026' || value === '2027') {
      applyYear(value);
      render();
    }
  });
  wageInput.addEventListener('input', render);
  hoursInput.addEventListener('input', render);
  attendedInput.addEventListener('change', render);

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
    applyYear(defaultYear);
    hoursInput.value = '20';
    attendedInput.checked = true;
    if (status) status.textContent = '';
    clear();
    render();
    wageInput.focus();
  });

  applyYear(defaultYear);
  render();
}
