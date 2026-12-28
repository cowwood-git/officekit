import type { CellObject, WorkBook, WorkSheet } from 'xlsx';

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

/** 엑셀 파일을 읽을 때 쓰는 옵션. 칸 서식(z)이 있어야 readableCells 가 글자를 바로잡는다. */
export const SHEET_READ = { type: 'array', cellNF: true } as const;

/**
 * 엑셀 칸의 «보이는 글자»(w)를 사람이 기대하는 값으로 바로잡는다. 값(v)과 서식(z)은 그대로 둔다.
 * - 서식 없는 12자리 이상 번호(바코드·전화번호·주문번호)는 8.8E+12 가 아니라 모든 자릿수로.
 * - 엑셀 기본 날짜(서식 14·22)는 미국식 1/5/26 이 아니라 2026-01-05 로.
 */
export function readableCells(xlsx: typeof import('xlsx'), workbook: WorkBook): WorkBook {
  const date1904 = workbook.Workbook?.WBProps?.date1904 ?? false;
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    for (const [address, cell] of Object.entries(sheet) as [string, CellObject][]) {
      if (address.startsWith('!') || (cell.t !== 'n' && cell.t !== 'd')) continue;
      if (cell.z === 'm/d/yy' || cell.z === 'm/d/yy h:mm') {
        const format = cell.z === 'm/d/yy' ? 'yyyy-mm-dd' : 'yyyy-mm-dd hh:mm';
        if (cell.v instanceof Date) {
          cell.w = cell.v.toISOString().slice(0, format.length).replace('T', ' ');
        } else {
          cell.w = xlsx.SSF.format(format, cell.v, { date1904 });
        }
      } else if (
        typeof cell.v === 'number' &&
        Number.isInteger(cell.v) &&
        /E\+/i.test(cell.w ?? '') &&
        (!cell.z || cell.z === 'General' || cell.z === '@') &&
        Math.abs(cell.v) < 1e21
      ) {
        cell.w = String(cell.v);
      }
    }
  }
  return workbook;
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

const PLAIN_NUMBER = /^-?(?:(?:0|[1-9]\d{0,10})|[1-9]\d{0,2}(?:,\d{3})+)(?:\.(\d{1,10}))?$/;

/** 글자 그대로의 모양으로 엑셀 숫자 칸을 만든다. 숫자로 바꾸면 달라지는 값이면 null. */
function numberCell(text: string): CellObject | null {
  const match = PLAIN_NUMBER.exec(text);
  if (!match || text.replace(/\D/g, '').length > 15) return null;
  const value = Number(text.replace(/,/g, ''));
  if (value === 0 && text.startsWith('-')) return null;
  const whole = text.includes(',') ? '#,##0' : '0';
  const decimals = match[1] ? `.${'0'.repeat(match[1].length)}` : '';
  const cell: CellObject = { t: 'n', v: value };
  if (whole !== '0' || decimals) cell.z = whole + decimals;
  return cell;
}

/**
 * 글자로 된 표를 엑셀 시트로 만든다. 글자로만 넣으면 엑셀에서 합계(SUM)가 0이 되므로,
 * 값이 전부 숫자인 열만 숫자 칸으로 넣는다. 001 같은 코드나 12자리 이상 번호, 글자가 하나라도
 * 섞인 열은 통째로 글자로 둔다. 보이는 모양(1,200 · 1.50)은 그대로다.
 */
export function tableSheet(
  xlsx: typeof import('xlsx'),
  rows: readonly (readonly string[])[],
): WorkSheet {
  const [header = [], ...body] = rows;
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const numeric = Array.from({ length: width }, (_, column) => {
    let found = false;
    for (const row of body) {
      const text = row[column] ?? '';
      if (text === '') continue;
      if (!numberCell(text)) return false;
      found = true;
    }
    return found;
  });
  return xlsx.utils.aoa_to_sheet([
    [...header],
    ...body.map((row) => row.map((text, column) => (numeric[column] && numberCell(text)) || text)),
  ]);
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
