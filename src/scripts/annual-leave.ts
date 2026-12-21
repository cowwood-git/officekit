import {
  formatService,
  grantLabel,
  type LeaveGrant,
  leaveSchedule,
  summarizeLeave,
  yearlyLeaveDays,
} from '@/lib/annual-leave';
import { formatKoreanDate, parseISODate, todayAtNoon, toISODate } from '@/lib/date-calc';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function shortDate(date: Date): string {
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
}

function grantRow(grant: LeaveGrant, reference: Date): HTMLTableRowElement {
  const row = document.createElement('tr');
  const state =
    grant.date.getTime() > reference.getTime()
      ? '예정'
      : reference.getTime() > grant.expires.getTime()
        ? '소멸'
        : '사용 가능';
  row.dataset.state = state;
  for (const [text, numeric] of [
    [shortDate(grant.date), false],
    [grantLabel(grant), false],
    [`${grant.days}일`, true],
    [`${shortDate(grant.expires)}까지`, false],
    [state, false],
  ] as const) {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (numeric) cell.className = 'num';
    row.append(cell);
  }
  return row;
}

export function initAnnualLeave(): void {
  const hireInput = byId<HTMLInputElement>('al-hire');
  const refInput = byId<HTMLInputElement>('al-ref');
  const service = byId<HTMLElement>('al-service');
  const active = byId<HTMLElement>('al-active');
  const total = byId<HTMLElement>('al-total');
  const next = byId<HTMLElement>('al-next');
  const note = byId<HTMLElement>('al-note');
  const body = byId<HTMLTableSectionElement>('al-rows');
  const copy = byId<HTMLButtonElement>('al-copy');
  const reset = byId<HTMLButtonElement>('al-reset');
  const status = byId<HTMLElement>('al-status');
  const error = byId<HTMLElement>('al-error');
  if (!hireInput || !refInput || !service || !active || !total || !next || !note || !body) return;

  let summaryText = '';

  const clear = (message: string) => {
    service.textContent = '-';
    active.textContent = '-';
    total.textContent = '-';
    next.textContent = '-';
    note.textContent = '';
    body.replaceChildren();
    summaryText = '';
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };

  const render = () => {
    const hire = parseISODate(hireInput.value);
    const reference = parseISODate(refInput.value);
    if (!hire || !reference) {
      clear('');
      return;
    }
    if (reference.getTime() < hire.getTime()) {
      clear('기준일이 입사일보다 앞입니다. 날짜를 확인해 주세요.');
      return;
    }
    if (error) error.hidden = true;

    const result = summarizeLeave(hire, reference);
    service.textContent = formatService(result.service);
    active.textContent = `${result.activeTotal}일`;
    total.textContent = `${result.grantedTotal}일`;
    next.textContent = result.next ? `${shortDate(result.next.date)} +${result.next.days}일` : '-';

    const yearly = result.service.years;
    note.textContent =
      yearly < 1
        ? `입사 첫해입니다. 1개월 개근마다 1일씩 최대 11일이 생기고, 1년을 다 채우고 다음 날에도 재직하면 15일이 생깁니다.`
        : `${yearly}년째 근로를 마쳤습니다. 지금 쓰는 연차는 ${yearlyLeaveDays(yearly)}일, 다음 해는 ${yearlyLeaveDays(yearly + 1)}일입니다.`;

    const rows = leaveSchedule(hire, Math.max(yearly + 3, 3));
    // 첫해 월 단위 휴가는 2년째까지만 보여 준다(그 뒤에는 이미 소멸해 표만 길어진다).
    const visible = rows.filter((grant) => grant.kind === 'yearly' || yearly < 2);
    body.replaceChildren(...visible.map((grant) => grantRow(grant, reference)));

    summaryText = [
      `입사일 ${formatKoreanDate(hire)}, 기준일 ${formatKoreanDate(reference)}`,
      `근속 ${formatService(result.service)}`,
      `기준일에 쓸 수 있는 연차(사용분 차감 전) ${result.activeTotal}일`,
      `입사 후 생긴 연차 합계 ${result.grantedTotal}일`,
      result.next ? `다음 발생 ${formatKoreanDate(result.next.date)} ${result.next.days}일` : '',
      '근로기준법 제60조, 입사일 기준 · officekit.kr',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const setToday = () => {
    refInput.value = toISODate(todayAtNoon());
  };

  hireInput.addEventListener('input', render);
  refInput.addEventListener('input', render);
  copy?.addEventListener('click', async () => {
    if (!summaryText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      if (status) status.textContent = '복사했습니다.';
    } catch {
      if (status) status.textContent = '복사하지 못했습니다. 직접 선택해 복사해 주세요.';
    }
  });
  reset?.addEventListener('click', () => {
    hireInput.value = '';
    setToday();
    if (status) status.textContent = '';
    render();
    hireInput.focus();
  });

  setToday();
  render();
}
