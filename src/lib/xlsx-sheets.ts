/**
 * 엑셀 시트 나누기·합치기 — SheetJS(Community)로 브라우저에서만 처리한다.
 *
 * - 나누기: 선택한 시트를 각각 CSV(UTF-8 BOM) 또는 XLSX 파일로 만든다.
 * - 합치기(copy): 여러 통합문서의 시트를 한 통합문서로 모은다. 시트 이름 규칙(31자, 금지문자)에 맞춰
 *   중복 이름은 _2, _3 … 으로 바꾼다.
 * - 합치기(append): 각 파일의 첫 시트 데이터를 이어 붙이고, 옵션에 따라 첫 행(헤더)을 한 번만 둔다.
 *
 * SheetJS Community는 셀 값·병합 같은 기본 구조를 다루고, 매크로·차트·스타일 일부는 보존하지 않는다.
 */
import { safeFileName } from './files';
import { sheetFileName } from './sheet';

type XlsxModule = typeof import('xlsx');
type WorkBook = import('xlsx').WorkBook;
type WorkSheet = import('xlsx').WorkSheet;
type CellObject = import('xlsx').CellObject;

export type SplitFormat = 'csv' | 'xlsx';
export type MergeMode = 'copy' | 'append';

export interface SheetSummary {
  name: string;
  rows: number;
  columns: number;
}

export interface OutputFile {
  name: string;
  mime: string;
  bytes: Uint8Array;
}

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;
export const MAX_SHEET_NAME = 31;

/** 엑셀 시트 이름 제한에 맞게 다듬는다(금지문자 제거, 31자, 앞뒤 따옴표 제거). */
export function sanitizeSheetName(name: string): string {
  const cleaned = name
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '')
    .trim()
    .slice(0, MAX_SHEET_NAME);
  return cleaned || 'Sheet';
}

/** 대소문자 구분 없이 겹치지 않는 시트 이름을 만든다(겹치면 _2, _3 …). */
export function uniqueSheetName(name: string, used: Set<string>): string {
  const base = sanitizeSheetName(name);
  if (!used.has(base.toLowerCase())) {
    used.add(base.toLowerCase());
    return base;
  }
  for (let index = 2; index < 10_000; index += 1) {
    const suffix = `_${index}`;
    const candidate = `${base.slice(0, MAX_SHEET_NAME - suffix.length)}${suffix}`;
    if (!used.has(candidate.toLowerCase())) {
      used.add(candidate.toLowerCase());
      return candidate;
    }
  }
  throw new Error('시트 이름을 만들지 못했습니다.');
}

export function sheetSummaries(xlsx: XlsxModule, workbook: WorkBook): SheetSummary[] {
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    if (!sheet || !sheet['!ref']) return { name, rows: 0, columns: 0 };
    const range = xlsx.utils.decode_range(sheet['!ref']);
    return {
      name,
      rows: Math.max(0, range.e.r - range.s.r + 1),
      columns: Math.max(0, range.e.c - range.s.c + 1),
    };
  });
}

export function csvBytes(text: string, bom = true): Uint8Array {
  const encoded = new TextEncoder().encode(text);
  if (!bom) return encoded;
  const bytes = new Uint8Array(encoded.length + UTF8_BOM.length);
  bytes.set(UTF8_BOM, 0);
  bytes.set(encoded, UTF8_BOM.length);
  return bytes;
}

export function workbookBytes(xlsx: XlsxModule, workbook: WorkBook): Uint8Array {
  const data = xlsx.write(workbook, { type: 'array', bookType: 'xlsx' });
  return data instanceof Uint8Array ? data : new Uint8Array(data as ArrayBuffer);
}

/** 고른 시트들을 각각 CSV 또는 XLSX 파일로 나눈다. */
export function splitWorkbook(
  xlsx: XlsxModule,
  workbook: WorkBook,
  originalName: string,
  sheetNames: readonly string[],
  format: SplitFormat,
  csvBom = true,
): OutputFile[] {
  const files: OutputFile[] = [];
  const selected = workbook.SheetNames.filter((name) => sheetNames.includes(name));
  if (selected.length === 0) throw new Error('나눌 시트를 하나 이상 골라 주세요.');

  for (const name of selected) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    if (format === 'csv') {
      const text = xlsx.utils.sheet_to_csv(sheet, { blankrows: false });
      files.push({
        name: sheetFileName(originalName, name, 'csv'),
        mime: 'text/csv',
        bytes: csvBytes(text, csvBom),
      });
    } else {
      const single = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(single, sheet, sanitizeSheetName(name));
      files.push({
        name: sheetFileName(originalName, name, 'xlsx'),
        mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        bytes: workbookBytes(xlsx, single),
      });
    }
  }
  return files;
}

export interface MergeEntry {
  fileName: string;
  workbook: WorkBook;
}

/** 여러 통합문서를 하나로 합친다. copy=시트 그대로, append=첫 시트 데이터를 이어 붙이기. */
export function mergeWorkbooks(
  xlsx: XlsxModule,
  entries: readonly MergeEntry[],
  mode: MergeMode,
  headerOnce = true,
): WorkBook {
  if (entries.length === 0) throw new Error('합칠 엑셀 파일을 넣어 주세요.');
  const out = xlsx.utils.book_new();

  if (mode === 'copy') {
    const used = new Set<string>();
    for (const entry of entries) {
      for (const name of entry.workbook.SheetNames) {
        const sheet = entry.workbook.Sheets[name];
        if (!sheet) continue;
        xlsx.utils.book_append_sheet(out, sheet, uniqueSheetName(name, used));
      }
    }
    if (out.SheetNames.length === 0) throw new Error('합칠 시트가 없습니다.');
    return out;
  }

  // 값만 옮기면 날짜가 46385 같은 숫자로, 앞자리 0이 있는 번호가 보통 숫자로 바뀐다. 표시 형식까지 칸째 옮긴다.
  const merged: WorkSheet = {};
  let outRow = 0;
  let width = 0;
  let tables = 0;
  for (const entry of entries) {
    const first = entry.workbook.SheetNames[0];
    const sheet = first ? entry.workbook.Sheets[first] : undefined;
    const ref = sheet?.['!ref'];
    if (!sheet || !ref) continue;
    const { s: from, e: to } = xlsx.utils.decode_range(ref);
    let skipHeader = tables > 0 && headerOnce;
    let used = false;
    for (let r = from.r; r <= to.r; r += 1) {
      const cells: [number, CellObject][] = [];
      for (let c = from.c; c <= to.c; c += 1) {
        const cell = sheet[xlsx.utils.encode_cell({ r, c })] as CellObject | undefined;
        if (cell && cell.v !== undefined && cell.v !== '') cells.push([c - from.c, cell]);
      }
      if (cells.length === 0) continue;
      used = true;
      if (skipHeader) {
        skipHeader = false;
        continue;
      }
      for (const [c, cell] of cells) {
        const copy: CellObject = { t: cell.t, v: cell.v };
        if (cell.z !== undefined) copy.z = cell.z;
        merged[xlsx.utils.encode_cell({ r: outRow, c })] = copy;
        width = Math.max(width, c + 1);
      }
      outRow += 1;
    }
    if (used) tables += 1;
  }
  if (outRow === 0) throw new Error('이어 붙일 데이터가 없습니다.');
  merged['!ref'] = xlsx.utils.encode_range({ r: 0, c: 0 }, { r: outRow - 1, c: width - 1 });
  xlsx.utils.book_append_sheet(out, merged, '합친표');
  return out;
}

export function splitZipName(originalName: string): string {
  const base = safeFileName(originalName.replace(/\.[^.]+$/, '')) || 'sheets';
  return `${base}-시트분리.zip`;
}

export function mergedFileName(): string {
  return '합친시트.xlsx';
}
