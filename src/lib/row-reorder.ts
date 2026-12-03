/**
 * 목록 줄 순서 바꾸기 — 손잡이(⠿)를 끌거나, 손잡이에서 방향키 ↑↓.
 * 마우스·터치·펜 모두 Pointer Events 로 처리하고, 줄을 옮긴 뒤 onMove 로 알린다.
 * 손잡이 모양은 global.css 의 .drag-handle, 끄는 중인 줄은 .is-dragging.
 */

const DOTS = `<svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false"><circle cx="2.5" cy="3" r="1.4"/><circle cx="7.5" cy="3" r="1.4"/><circle cx="2.5" cy="8" r="1.4"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="2.5" cy="13" r="1.4"/><circle cx="7.5" cy="13" r="1.4"/></svg>`;

/** 줄 안에 넣을 손잡이 버튼 HTML. */
export function dragHandleHtml(label: string, className = ''): string {
  const classes = ['drag-handle', className].filter(Boolean).join(' ');
  return `<button class="${classes}" type="button" data-drag-handle aria-label="${label}" title="끌어서 순서 바꾸기 (방향키 ↑↓로도 옮길 수 있습니다)">${DOTS}</button>`;
}

export interface RowReorderOptions {
  /** 줄 요소 선택자(list 의 바로 아래 자식). */
  row: string;
  /** 옮긴 뒤 호출 — 미리보기·번호 갱신. position 은 1부터. */
  onMove: (row: HTMLElement, position: number) => void;
}

export function enableRowReorder(list: HTMLElement, options: RowReorderOptions): void {
  let drag: { row: HTMLElement; pointerId: number; moved: boolean } | null = null;

  const rowsOf = () =>
    Array.from(list.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && child.matches(options.row),
    );

  const moved = (row: HTMLElement) => options.onMove(row, rowsOf().indexOf(row) + 1);

  list.addEventListener('pointerdown', (event) => {
    const target = event.target;
    if (!(target instanceof Element) || event.button !== 0) return;
    const handle = target.closest<HTMLElement>('[data-drag-handle]');
    const row = handle?.closest<HTMLElement>(options.row);
    if (!handle || !row || row.parentElement !== list) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    row.classList.add('is-dragging');
    drag = { row, pointerId: event.pointerId, moved: false };
  });

  list.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { row } = drag;
    // 목록이 화면보다 길면 위·아래 가장자리에서 창을 따라 굴린다.
    const edge = 48;
    if (event.clientY < edge) window.scrollBy({ top: -16, behavior: 'instant' });
    else if (event.clientY > window.innerHeight - edge) {
      window.scrollBy({ top: 16, behavior: 'instant' });
    }
    // 포인터보다 아래에 가운데가 있는 첫 줄 앞으로 넣는다.
    const before = rowsOf().find((child) => {
      if (child === row) return false;
      const rect = child.getBoundingClientRect();
      return event.clientY < rect.top + rect.height / 2;
    });
    if (before) {
      if (row.nextElementSibling !== before) {
        list.insertBefore(row, before);
        drag.moved = true;
      }
    } else if (list.lastElementChild !== row) {
      list.append(row);
      drag.moved = true;
    }
  });

  const end = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { row, moved: didMove } = drag;
    drag = null;
    row.classList.remove('is-dragging');
    if (didMove) moved(row);
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);

  list.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('[data-drag-handle]')) return;
    const row = target.closest<HTMLElement>(options.row);
    if (!row || row.parentElement !== list) return;
    event.preventDefault();
    if (event.key === 'ArrowUp') {
      const previous = row.previousElementSibling;
      if (!previous) return;
      list.insertBefore(row, previous);
    } else {
      const next = row.nextElementSibling;
      if (!next) return;
      list.insertBefore(next, row);
    }
    target.focus();
    moved(row);
  });
}
