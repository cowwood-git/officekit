import {
  calculateOvertime,
  hourlyFromMonthly,
  MONTHLY_HOURS,
  type OvertimeResult,
  overtimeNotes,
} from '@/lib/overtime-pay';
import { formatNumber, formatWon, parseNumberInput } from '@/lib/percent-vat';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function formatRate(rate: number): string {
  return `${formatNumber(rate, 2).replace(/\.?0+$/, '')}배`;
}

export function initOvertimePay(): void {
  const modeSelect = byId<HTMLSelectElement>('ot-mode');
  const wageLabel = byId<HTMLElement>('ot-wage-label');
  const wageInput = byId<HTMLInputElement>('ot-wage');
  const wageHint = byId<HTMLElement>('ot-wage-hint');
  const fiveInput = byId<HTMLInputElement>('ot-five');
  const extInput = byId<HTMLInputElement>('ot-ext');
  const nightExtInput = byId<HTMLInputElement>('ot-night-ext');
  const holInput = byId<HTMLInputElement>('ot-hol');
  const nightHolInput = byId<HTMLInputElement>('ot-night-hol');
  const normalNightInput = byId<HTMLInputElement>('ot-night-normal');
  const totalOut = byId<HTMLElement>('ot-total');
  const extOut = byId<HTMLElement>('ot-ext-out');
  const holOut = byId<HTMLElement>('ot-hol-out');
  const nightOut = byId<HTMLElement>('ot-night-out');
  const body = byId<HTMLTableSectionElement>('ot-lines');
  const note = byId<HTMLElement>('ot-note');
  const error = byId<HTMLElement>('ot-error');
  const copy = byId<HTMLButtonElement>('ot-copy');
  const reset = byId<HTMLButtonElement>('ot-reset');
  const status = byId<HTMLElement>('ot-status');
  if (
    !modeSelect ||
    !wageInput ||
    !fiveInput ||
    !extInput ||
    !nightExtInput ||
    !holInput ||
    !nightHolInput ||
    !normalNightInput ||
    !totalOut ||
    !extOut ||
    !holOut ||
    !nightOut ||
    !body
  ) {
    return;
  }

  let summary = '';

  const syncMode = () => {
    const monthly = modeSelect.value === 'monthly';
    if (wageLabel) wageLabel.textContent = monthly ? '월급(세전)' : '통상시급';
    if (wageHint) {
      wageHint.textContent = monthly
        ? '월급 ÷ 209시간으로 통상시급을 환산합니다'
        : '통상임금 기준 시급 (수당 제외)';
    }
    wageInput.placeholder = monthly ? '3,000,000' : '10,320';
  };

  const clear = (message = '') => {
    for (const el of [totalOut, extOut, holOut, nightOut]) el.textContent = '-';
    body.replaceChildren();
    if (note) note.textContent = '';
    summary = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const mode = modeSelect.value === 'monthly' ? 'monthly' : 'hourly';
    const wageRaw = wageInput.value.trim();
    if (wageRaw === '') {
      clear();
      return;
    }
    const wageValue = parseNumberInput(wageRaw);
    if (wageValue === null) {
      clear(mode === 'monthly' ? '월급을 숫자로 입력해 주세요.' : '시급을 숫자로 입력해 주세요.');
      return;
    }
    if (wageValue <= 0) {
      clear('금액을 0보다 크게 입력해 주세요.');
      return;
    }
    const hourly = mode === 'monthly' ? hourlyFromMonthly(wageValue) : wageValue;

    const readHours = (input: HTMLInputElement): number | null => {
      const raw = input.value.trim();
      if (raw === '') return 0;
      const value = parseNumberInput(raw);
      if (value === null || value < 0) return null;
      return value;
    };
    const extensionHours = readHours(extInput);
    const nightDuringExtension = readHours(nightExtInput);
    const holidayHours = readHours(holInput);
    const nightDuringHoliday = readHours(nightHolInput);
    const normalNightHours = readHours(normalNightInput);
    if (
      extensionHours === null ||
      nightDuringExtension === null ||
      holidayHours === null ||
      nightDuringHoliday === null ||
      normalNightHours === null
    ) {
      clear('근로시간은 0 이상의 숫자로 입력해 주세요.');
      return;
    }
    if (nightDuringExtension > extensionHours + 1e-9) {
      clear('연장근로 중 야간 시간은 연장근로 시간보다 클 수 없습니다.');
      return;
    }
    if (nightDuringHoliday > holidayHours + 1e-9) {
      clear('휴일근로 중 야간 시간은 휴일근로 시간보다 클 수 없습니다.');
      return;
    }
    if (extensionHours === 0 && holidayHours === 0 && normalNightHours === 0) {
      clear();
      return;
    }

    const result: OvertimeResult | null = calculateOvertime({
      hourlyWage: hourly,
      extensionHours,
      nightDuringExtension,
      holidayHours,
      nightDuringHoliday,
      normalNightHours,
      fiveOrMore: fiveInput.checked,
    });
    if (!result) {
      clear('입력한 시간을 확인해 주세요. 한 항목은 168시간을 넘을 수 없습니다.');
      return;
    }
    if (error) error.hidden = true;

    totalOut.textContent = formatWon(result.total);
    extOut.textContent = formatWon(result.extensionPay);
    holOut.textContent = formatWon(result.holidayPay);
    nightOut.textContent = formatWon(result.normalNightPay);

    const rows = result.lines.map((line) => {
      const row = document.createElement('tr');
      row.dataset.line = line.key;
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = line.label;
      const hours = document.createElement('td');
      hours.className = 'num';
      hours.textContent = `${formatNumber(line.hours, line.hours % 1 === 0 ? 0 : 2).replace(/\.?0+$/, '')}시간`;
      const rate = document.createElement('td');
      rate.className = 'num';
      rate.textContent = formatRate(line.rate);
      const amount = document.createElement('td');
      amount.className = 'num';
      amount.textContent = formatWon(line.amount);
      row.append(label, hours, rate, amount);
      return row;
    });
    body.replaceChildren(...rows);

    if (note) {
      const notes = [...overtimeNotes(result)];
      if (mode === 'monthly') {
        notes.unshift(
          `월급 ${formatWon(wageValue)} ÷ ${MONTHLY_HOURS}시간 = 통상시급 ${formatWon(hourly)}으로 계산했습니다.`,
        );
      }
      note.textContent = notes.join(' ');
    }

    const notesText = note?.textContent ?? '';
    summary = [
      mode === 'monthly'
        ? `월급 ${formatWon(wageValue)} → 통상시급 ${formatWon(hourly)} (${MONTHLY_HOURS}시간 기준)`
        : `통상시급 ${formatWon(hourly)}`,
      `연장 ${formatNumber(extensionHours)}시간(야간 ${formatNumber(nightDuringExtension)}시간) · 휴일 ${formatNumber(holidayHours)}시간(야간 ${formatNumber(nightDuringHoliday)}시간) · 소정 내 야간 ${formatNumber(normalNightHours)}시간`,
      `연장근로수당 ${formatWon(result.extensionPay)} · 휴일근로수당 ${formatWon(result.holidayPay)} · 야간가산(소정 내) ${formatWon(result.normalNightPay)}`,
      `총 수당(세전) ${formatWon(result.total)}`,
      notesText,
      '근로기준법 제56조 기준 · 참고용 · officekit.kr',
    ]
      .filter(Boolean)
      .join('\n');
  };

  modeSelect.addEventListener('change', () => {
    syncMode();
    render();
  });
  wageInput.addEventListener('input', render);
  fiveInput.addEventListener('change', render);
  for (const input of [extInput, nightExtInput, holInput, nightHolInput, normalNightInput]) {
    input.addEventListener('input', render);
  }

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
    modeSelect.value = 'hourly';
    syncMode();
    wageInput.value = '10,320';
    fiveInput.checked = true;
    for (const input of [extInput, nightExtInput, holInput, nightHolInput, normalNightInput]) {
      input.value = '';
    }
    if (status) status.textContent = '';
    clear();
    render();
    wageInput.focus();
  });

  modeSelect.value = 'hourly';
  syncMode();
  wageInput.value = '10,320';
  fiveInput.checked = true;
  render();
}
