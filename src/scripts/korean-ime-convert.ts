import { type ConversionDirection, convertHangulKeys } from '@/lib/hangul-keyboard';

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function initKoreanIme(): void {
  const direction = byId<HTMLSelectElement>('ki-direction');
  const input = byId<HTMLTextAreaElement>('ki-input');
  const output = byId<HTMLTextAreaElement>('ki-output');
  const resolved = byId<HTMLElement>('ki-resolved');
  const copy = byId<HTMLButtonElement>('ki-copy');
  const swap = byId<HTMLButtonElement>('ki-swap');
  const clear = byId<HTMLButtonElement>('ki-clear');
  const status = byId<HTMLElement>('ki-status');
  if (!direction || !input || !output) return;

  const setStatus = (message: string) => {
    if (status) status.textContent = message;
  };

  const render = () => {
    const text = input.value;
    if (!text) {
      output.value = '';
      if (resolved) resolved.textContent = '';
      return;
    }
    const result = convertHangulKeys(text, direction.value as ConversionDirection);
    output.value = result.text;
    if (resolved) {
      resolved.textContent = result.direction === 'en-ko' ? '영타 → 한타' : '한타 → 영타';
    }
  };

  input.addEventListener('input', () => {
    setStatus('');
    render();
  });
  direction.addEventListener('change', () => {
    setStatus('');
    render();
  });

  copy?.addEventListener('click', async () => {
    if (!output.value) return;
    try {
      await navigator.clipboard.writeText(output.value);
      setStatus('결과를 복사했습니다.');
    } catch {
      setStatus('복사하지 못했습니다. 직접 선택해 복사해 주세요.');
    }
  });

  swap?.addEventListener('click', () => {
    if (!output.value) return;
    input.value = output.value;
    output.value = '';
    setStatus('결과를 입력으로 옮겼습니다.');
    render();
    input.focus();
  });

  clear?.addEventListener('click', () => {
    input.value = '';
    output.value = '';
    if (resolved) resolved.textContent = '';
    setStatus('');
    render();
    input.focus();
  });

  render();
}
