import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  csvBytes,
  mergedFileName,
  mergeWorkbooks,
  sanitizeSheetName,
  sheetSummaries,
  splitWorkbook,
  splitZipName,
  uniqueSheetName,
  workbookBytes,
} from '../src/lib/xlsx-sheets';

function makeWorkbook(sheets: Record<string, unknown[][]>): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return wb;
}

function readBytes(bytes: Uint8Array): XLSX.WorkBook {
  return XLSX.read(bytes, { type: 'array' });
}

describe('시트 이름 규칙', () => {
  it('금지문자를 지우고 31자로 줄이며 빈 이름은 Sheet', () => {
    expect(sanitizeSheetName('2026/매출[확정]:1?')).toBe('2026 매출 확정 1');
    expect(sanitizeSheetName('  ')).toBe('Sheet');
    expect(sanitizeSheetName("'요약'")).toBe('요약');
    expect(sanitizeSheetName('가'.repeat(40)).length).toBe(31);
  });

  it('대소문자 구분 없이 중복을 피하고 접미사로 31자를 지킨다', () => {
    const used = new Set<string>();
    expect(uniqueSheetName('Sales', used)).toBe('Sales');
    expect(uniqueSheetName('sales', used)).toBe('sales_2');
    expect(uniqueSheetName('sales', used)).toBe('sales_3');
    const long = '가'.repeat(31);
    expect(uniqueSheetName(long, used)).toBe(long);
    const renamed = uniqueSheetName(long, used);
    expect(renamed.length).toBe(31);
    expect(renamed.endsWith('_2')).toBe(true);
  });
});

describe('summary·bytes', () => {
  it('시트별 행·열 수를 센다', () => {
    const wb = makeWorkbook({
      매출: [
        ['날짜', '금액'],
        ['1월', 100],
        ['2월', 200],
      ],
      빈시트: [],
    });
    const summaries = sheetSummaries(XLSX, wb);
    expect(summaries[0]).toEqual({ name: '매출', rows: 3, columns: 2 });
    expect(summaries[1]).toEqual({ name: '빈시트', rows: 0, columns: 0 });
  });

  it('CSV 바이트는 기본으로 UTF-8 BOM을 붙인다', () => {
    const withBom = csvBytes('가,나\n');
    expect(Array.from(withBom.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(withBom.slice(3))).toBe('가,나\n');
    const plain = csvBytes('가,나\n', false);
    expect(Array.from(plain.slice(0, 2))).toEqual([0xea, 0xb0]);
  });

  it('통합문서 바이트를 다시 읽을 수 있다', () => {
    const wb = makeWorkbook({ 시트1: [['이름'], ['홍길동']] });
    const back = readBytes(workbookBytes(XLSX, wb));
    expect(back.SheetNames).toEqual(['시트1']);
  });
});

describe('splitWorkbook', () => {
  const wb = makeWorkbook({
    매출: [
      ['날짜', '금액'],
      ['1월', 100],
    ],
    재고: [
      ['품목', '수량'],
      ['펜', 5],
    ],
  });

  it('CSV로 나누면 시트마다 BOM 있는 UTF-8 파일이 생긴다', () => {
    const files = splitWorkbook(XLSX, wb, '장부.xlsx', ['매출', '재고'], 'csv');
    expect(files.map((file) => file.name)).toEqual(['장부-매출.csv', '장부-재고.csv']);
    expect(files[0]?.mime).toBe('text/csv');
    const decode = (bytes: Uint8Array | undefined) =>
      new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
    const text = decode(files[0]?.bytes);
    expect(text.startsWith('\uFEFF')).toBe(true);
    expect(Array.from(files[0]?.bytes.slice(0, 3) ?? [])).toEqual([0xef, 0xbb, 0xbf]);
    expect(text).toContain('날짜,금액');
    expect(text).toContain('1월,100');
  });

  it('CSV BOM을 끌 수 있다', () => {
    const files = splitWorkbook(XLSX, wb, '장부.xlsx', ['매출'], 'csv', false);
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(files[0]?.bytes);
    expect(text.startsWith('\uFEFF')).toBe(false);
  });

  it('XLSX로 나누면 선택한 시트만 담긴 통합문서가 생긴다', () => {
    const files = splitWorkbook(XLSX, wb, '장부.xlsx', ['재고'], 'xlsx');
    expect(files).toHaveLength(1);
    expect(files[0]?.name).toBe('장부-재고.xlsx');
    const back = readBytes(files[0]?.bytes ?? new Uint8Array());
    expect(back.SheetNames).toEqual(['재고']);
    const rows = XLSX.utils.sheet_to_json<string[]>(back.Sheets['재고'] ?? {}, { header: 1 });
    expect(rows[0]).toEqual(['품목', '수량']);
  });

  it('아무 시트도 고르지 않으면 오류', () => {
    expect(() => splitWorkbook(XLSX, wb, '장부.xlsx', ['없는시트'], 'csv')).toThrow();
  });
});

describe('mergeWorkbooks', () => {
  it('copy 모드는 모든 시트를 모으고 중복 이름을 바꾼다', () => {
    const a = makeWorkbook({
      매출: [
        ['날짜', '금액'],
        ['1월', 100],
      ],
      공통: [['a'], [1]],
    });
    const b = makeWorkbook({
      매출: [
        ['날짜', '금액'],
        ['2월', 200],
      ],
      비고: [['메모'], ['확인']],
    });
    const merged = mergeWorkbooks(
      XLSX,
      [
        { fileName: 'a.xlsx', workbook: a },
        { fileName: 'b.xlsx', workbook: b },
      ],
      'copy',
    );
    expect(merged.SheetNames).toEqual(['매출', '공통', '매출_2', '비고']);
    const rows = XLSX.utils.sheet_to_json<string[]>(merged.Sheets['매출_2'] ?? {}, { header: 1 });
    expect(rows[1]?.[0]).toBe('2월');
  });

  it('append 모드는 첫 시트 데이터를 이어 붙이고 헤더를 한 번만 둔다', () => {
    const a = makeWorkbook({
      시트1: [
        ['이름', '점수'],
        ['가', 1],
      ],
    });
    const b = makeWorkbook({
      시트1: [
        ['이름', '점수'],
        ['나', 2],
      ],
    });
    const merged = mergeWorkbooks(
      XLSX,
      [
        { fileName: 'a.xlsx', workbook: a },
        { fileName: 'b.xlsx', workbook: b },
      ],
      'append',
      true,
    );
    expect(merged.SheetNames).toEqual(['합친표']);
    const rows = XLSX.utils.sheet_to_json<string[]>(merged.Sheets['합친표'] ?? {}, { header: 1 });
    expect(rows).toEqual([
      ['이름', '점수'],
      ['가', 1],
      ['나', 2],
    ]);
  });

  it('append 모드에서 헤더 옵션을 끄면 모든 행을 이어 붙인다', () => {
    const a = makeWorkbook({ 시트1: [['이름'], ['가']] });
    const b = makeWorkbook({ 시트1: [['이름'], ['나']] });
    const merged = mergeWorkbooks(
      XLSX,
      [
        { fileName: 'a.xlsx', workbook: a },
        { fileName: 'b.xlsx', workbook: b },
      ],
      'append',
      false,
    );
    const rows = XLSX.utils.sheet_to_json<string[]>(merged.Sheets['합친표'] ?? {}, { header: 1 });
    expect(rows).toEqual([['이름'], ['가'], ['이름'], ['나']]);
  });

  it('이어 붙여도 날짜와 앞자리 0이 보이던 그대로다', () => {
    const make = () => {
      const book = makeWorkbook({
        시트1: [
          ['날짜', '번호'],
          [0, 0],
        ],
      });
      const sheet = book.Sheets.시트1 as XLSX.WorkSheet;
      sheet.A2 = { t: 'n', v: 46385, z: 'yyyy-mm-dd' };
      sheet.B2 = { t: 'n', v: 12, z: '0000' };
      return XLSX.read(XLSX.write(book, { type: 'array', bookType: 'xlsx' }), {
        type: 'array',
        cellNF: true,
      });
    };
    const merged = mergeWorkbooks(
      XLSX,
      [
        { fileName: 'a.xlsx', workbook: make() },
        { fileName: 'b.xlsx', workbook: make() },
      ],
      'append',
    );
    const saved = XLSX.read(XLSX.write(merged, { type: 'array', bookType: 'xlsx' }), {
      type: 'array',
    });
    const rows = XLSX.utils.sheet_to_json(saved.Sheets.합친표 ?? {}, { header: 1, raw: false });
    expect(rows).toEqual([
      ['날짜', '번호'],
      ['2026-12-29', '0012'],
      ['2026-12-29', '0012'],
    ]);
  });

  it('합칠 파일이나 데이터가 없으면 오류', () => {
    expect(() => mergeWorkbooks(XLSX, [], 'copy')).toThrow();
    const empty = makeWorkbook({ 빈시트: [] });
    expect(() =>
      mergeWorkbooks(XLSX, [{ fileName: 'empty.xlsx', workbook: empty }], 'append'),
    ).toThrow();
  });

  it('파일명을 만든다', () => {
    expect(splitZipName('장부 2026.xlsx')).toBe('장부 2026-시트분리.zip');
    expect(mergedFileName()).toBe('합친시트.xlsx');
  });
});
