import type { CellObject, WorkSheet } from 'xlsx';

import { safeFileName } from './files';

/** 0 → A, 25 → Z, 26 → AA */
export function columnLabel(index: number): string {
  let value = Math.max(0, Math.floor(index));
  let label = '';
  do {
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return label;
}

export interface Pagination {
  page: number;
  pageCount: number;
  /** 0-based, inclusive */
  start: number;
  /** 0-based, exclusive */
  end: number;
}

export function paginate(total: number, pageSize: number, page: number): Pagination {
  const safeTotal = Math.max(0, Math.floor(total));
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(safeTotal / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * size;
  const end = Math.min(safeTotal, start + size);
  return { page: current, pageCount, start, end };
}

/**
 * SheetJS의 날짜 칸은 적힌 날짜·시각을 표준시로 담는다. 그대로 JSON으로 바꾸면 이 컴퓨터 시간대로
 * 옮겨져 한국에서는 하루 앞 날짜가 되므로, 적힌 그대로의 글자로 만든다. 자정이면 날짜만 쓴다.
 */
export function cellDateText(value: Date): string {
  return value.toISOString().slice(0, 19).replace('T00:00:00', '');
}

/**
 * JSON으로 내보낼 시트. 날짜는 보이는 날짜 글자로, 숫자로 읽으면 달라지는 값(앞자리 0, 16자리 넘는 번호)은
 * 원래 글자로 둔다. 원본 시트는 바꾸지 않는다.
 */
export function sheetForJson(sheet: WorkSheet): WorkSheet {
  const out: WorkSheet = { ...sheet };
  for (const [address, cell] of Object.entries(sheet) as [string, CellObject][]) {
    if (address.startsWith('!')) continue;
    if (cell.v instanceof Date) out[address] = { t: 's', v: cellDateText(cell.v) };
    else if (
      cell.t === 'n' &&
      cell.w &&
      (/^0\d/.test(cell.w) || (/^\d+$/.test(cell.w) && !Number.isSafeInteger(cell.v)))
    ) {
      out[address] = { t: 's', v: cell.w };
    }
  }
  return out;
}

export function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

const NUMERIC = /^-?[\d,]+(\.\d+)?%?$/;

export function isNumericCell(text: string): boolean {
  return NUMERIC.test(text.trim());
}

export function sheetFileName(originalName: string, sheetName: string, extension: string): string {
  const base = safeFileName(originalName.replace(/\.[^.]+$/, '')) || 'sheet';
  const sheet = safeFileName(sheetName) || 'sheet';
  const ext = extension.startsWith('.') ? extension : `.${extension}`;
  return `${base}-${sheet}${ext}`;
}
