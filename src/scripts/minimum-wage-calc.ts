import { calculateMinimumWage, checkMonthlyPay, type MinimumWageYear } from '@/lib/minimum-wage';
import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function initMinimumWage(): void {
  const yearSelect = byId<HTMLSelectElement>('mw-year');
  const hoursInput = byId<HTMLInputElement>('mw-hours');
  const probationInput = byId<HTMLInputElement>('mw-probation');
  const offeredInput = byId<HTMLInputElement>('mw-offered');
  const hourly = byId<HTMLElement>('mw-hourly');
  const monthly = byId<HTMLElement>('mw-monthly');
  const hoursOut = byId<HTMLElement>('mw-hours-out');
  const holiday = byId<HTMLElement>('mw-holiday');
  const check = byId<HTMLElement>('mw-check');
  const note = byId<HTMLElement>('mw-note');
  const error = byId<HTMLElement>('mw-error');
  const copy = byId<HTMLButtonElement>('mw-copy');
  const reset = byId<HTMLButtonElement>('mw-reset');
  const status = byId<HTMLElement>('mw-status');
  if (
    !yearSelect ||
    !hoursInput ||
    !probationInput ||
    !hourly ||
    !monthly ||
    !hoursOut ||
    !holiday ||
    !check
  ) {
    return;
  }

  const defaultYear: MinimumWageYear = new Date().getFullYear() >= 2027 ? '2027' : '2026';
  let summary = '';

  const clear = (message = '') => {
    for (const el of [hourly, monthly, hoursOut, holiday]) el.textContent = '-';
    check.textContent = '';
    check.className = 'mw-check';
    if (note) note.textContent = '';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const rawHours = parseNumberInput(hoursInput.value);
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

    const year = (yearSelect.value === '2027' ? '2027' : '2026') as MinimumWageYear;
    const result = calculateMinimumWage({
      year,
      weeklyHours: rawHours,
      probation: probationInput.checked,
    });

    hourly.textContent = formatWon(result.hourlyMinimum);
    monthly.textContent = formatWon(result.monthlyPay);
    hoursOut.textContent = `${formatNumber(result.monthlyHours)}시간`;
    holiday.textContent = formatWon(result.monthlyHolidayPay);

    if (note) {
      const parts: string[] = [];
      if (result.capped) {
        parts.push(
          '주 40시간을 넘는 소정근로시간은 주 40시간 기준으로 계산했습니다(주 40시간이 법정 소정근로시간 상한).',
        );
      }
      if (result.probation) {
        parts.push(
          `수습 3개월 이내 10% 감액(90%)을 적용해 ${formatWon(result.hourlyMinimum)}입니다. 1년 이상 근로계약, 단순노무 직종 제외 요건을 확인하세요.`,
        );
      }
      if (result.monthlyHours > 0) {
        parts.push(
          result.holidayHours > 0
            ? `월 ${formatNumber(result.monthlyHours)}시간은 주 ${formatNumber(result.weeklyHours)}시간 + 주휴 ${formatNumber(result.holidayHours)}시간을 한 달 평균 주 수로 환산한 값입니다.`
            : `주 15시간 미만이라 주휴를 더하지 않고 ${formatNumber(result.monthlyHours)}시간으로 계산했습니다.`,
        );
      }
      note.textContent = parts.join(' ');
    }

    // 받는 월급이 입력되면 최저임금 충족 여부를 비교한다.
    const offeredRaw = offeredInput?.value.trim() ?? '';
    const offered = offeredRaw === '' ? null : parseNumberInput(offeredRaw);
    if (offeredRaw === '') {
      check.textContent = '';
      check.className = 'mw-check';
    } else if (offered === null || offered < 0) {
      check.textContent = '받는 월급을 숫자로 입력해 주세요.';
      check.className = 'mw-check mw-warn';
    } else if (result.monthlyHours === 0 || result.monthlyPay === 0) {
      check.textContent = '소정근로시간을 1시간 이상 입력하면 최저임금과 비교할 수 있습니다.';
      check.className = 'mw-check mw-warn';
    } else {
      const comparison = checkMonthlyPay(offered, result);
      if (comparison.meets) {
        const extra = offered - result.monthlyPay;
        check.textContent =
          extra > 0
            ? `충족합니다. 최저 월급보다 ${formatWon(extra)} 많고, 환산 시급은 약 ${formatWon(comparison.effectiveHourly)}입니다.`
            : `충족합니다. 최저 월급과 같고, 환산 시급은 ${formatWon(result.hourlyMinimum)}입니다.`;
        check.className = 'mw-check mw-ok';
      } else {
        check.textContent = `미달합니다. 최저 월급보다 ${formatWon(comparison.shortfall)} 부족하고, 환산 시급은 약 ${formatWon(comparison.effectiveHourly)}입니다.`;
        check.className = 'mw-check mw-warn';
      }
    }

    summary = [
      `${year}년 최저임금 ${formatWon(result.baseHourly)}${result.probation ? ` (수습 감액 적용 ${formatWon(result.hourlyMinimum)})` : ''}`,
      `1주 소정근로 ${formatNumber(result.weeklyHours)}시간 · 주휴 ${formatNumber(result.holidayHours)}시간`,
      `월 기준시간 ${formatNumber(result.monthlyHours)}시간`,
      `월 환산 최저임금 ${formatWon(result.monthlyPay)} (월 주휴수당 ${formatWon(result.monthlyHolidayPay)})`,
      check.textContent ? `받는 월급 비교: ${check.textContent}` : '',
      `${year}년 최저임금 고시·최저임금법 시행령 제5조 기준 · officekit.kr`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  yearSelect.addEventListener('change', render);
  hoursInput.addEventListener('input', render);
  probationInput.addEventListener('change', render);
  offeredInput?.addEventListener('input', render);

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
    yearSelect.value = defaultYear;
    hoursInput.value = '40';
    probationInput.checked = false;
    if (offeredInput) offeredInput.value = '';
    if (status) status.textContent = '';
    clear();
    render();
    hoursInput.focus();
  });

  yearSelect.value = defaultYear;
  hoursInput.value = '40';
  probationInput.checked = false;
  render();
}
