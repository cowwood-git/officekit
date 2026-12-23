import { type BizCheck, parseBizNumbers } from '@/lib/biz-number';
import { formatNumber } from '@/lib/percent-vat';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function statusLabel(item: BizCheck): string {
  return item.valid ? '정상' : '오류';
}

function statusMessage(item: BizCheck): string {
  if (item.status === 'valid') return '형식과 검증번호가 맞습니다.';
  if (item.status === 'zero') return '모두 0으로 채운 번호는 사용할 수 없습니다.';
  if (item.status === 'checksum') {
    return item.expectedCheckDigit === null
      ? '검증번호가 맞지 않습니다.'
      : `검증번호가 맞지 않습니다. 앞 9자리 기준 마지막 숫자는 ${item.expectedCheckDigit}입니다.`;
  }
  if (item.digits.length === 9 && item.expectedCheckDigit !== null) {
    return `9자리만 입력됐습니다. 마지막 검증번호는 ${item.expectedCheckDigit}입니다.`;
  }
  return item.digits.length === 0
    ? '숫자가 없습니다.'
    : `숫자 ${formatNumber(item.digits.length)}자리 — 10자리여야 합니다.`;
}

export function initBizNumberCheck(): void {
  const input = byId<HTMLTextAreaElement>('bz-input');
  const total = byId<HTMLElement>('bz-total');
  const validOut = byId<HTMLElement>('bz-valid');
  const invalidOut = byId<HTMLElement>('bz-invalid');
  const body = byId<HTMLTableSectionElement>('bz-rows');
  const copy = byId<HTMLButtonElement>('bz-copy');
  const clear = byId<HTMLButtonElement>('bz-clear');
  const status = byId<HTMLElement>('bz-status');
  if (!input || !total || !validOut || !invalidOut || !body) return;

  let summary = '';

  const clearOutput = () => {
    total.textContent = '-';
    validOut.textContent = '-';
    invalidOut.textContent = '-';
    body.replaceChildren();
    summary = '';
  };

  const render = () => {
    const results = parseBizNumbers(input.value);
    if (results.length === 0) {
      clearOutput();
      return;
    }
    const validCount = results.filter((item) => item.valid).length;
    const invalidCount = results.length - validCount;
    total.textContent = `${formatNumber(results.length)}개`;
    validOut.textContent = `${formatNumber(validCount)}개`;
    invalidOut.textContent = `${formatNumber(invalidCount)}개`;

    const rows = results.map((item) => {
      const row = document.createElement('tr');
      row.dataset.valid = String(item.valid);
      const rawCell = document.createElement('td');
      rawCell.textContent = item.raw;
      const formattedCell = document.createElement('td');
      formattedCell.textContent = item.formatted || '-';
      const statusCell = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = item.valid ? 'bz-badge bz-badge-ok' : 'bz-badge bz-badge-bad';
      badge.textContent = statusLabel(item);
      statusCell.append(badge);
      const messageCell = document.createElement('td');
      messageCell.textContent = statusMessage(item);
      row.append(rawCell, formattedCell, statusCell, messageCell);
      return row;
    });
    body.replaceChildren(...rows);

    summary = results
      .map((item) => {
        const label = item.formatted || item.raw;
        return `${label} — ${statusLabel(item)}${item.valid ? '' : `: ${statusMessage(item)}`}`;
      })
      .join('\n');
  };

  input.addEventListener('input', () => {
    if (status) status.textContent = '';
    render();
  });

  copy?.addEventListener('click', async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      if (status) status.textContent = '결과를 복사했습니다.';
    } catch {
      if (status) status.textContent = '복사하지 못했습니다. 직접 선택해 복사해 주세요.';
    }
  });

  clear?.addEventListener('click', () => {
    input.value = '';
    if (status) status.textContent = '';
    clearOutput();
    input.focus();
  });

  render();
}
