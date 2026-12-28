import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { coerceScalar, uniqueHeaders } from '../src/lib/csv-json';
import { BLANK_LABEL, pivotTable } from '../src/lib/csv-pivot';
import { parseNumber } from '../src/lib/csv-stats';
import { readTableFile } from '../src/lib/table-file';

function workbook(): File {
  const serial = 46_027; // 2026-01-05
  const sheet = XLSX.utils.aoa_to_sheet([
    ['바코드', '날짜', '시각', '금액'],
    [8_801_234_567_890, serial, serial + 0.5625, 1_234_567.891],
  ]);
  if (sheet.B2) sheet.B2.z = 'm/d/yy';
  if (sheet.C2) sheet.C2.z = 'm/d/yy h:mm';
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, '상품');
  return new File([XLSX.write(book, { type: 'array', bookType: 'xlsx' })], '상품.xlsx');
}

describe('엑셀 칸을 읽을 때', () => {
  it('긴 번호는 모든 자릿수로, 기본 날짜는 연-월-일로 읽는다', async () => {
    const { rows } = await readTableFile(workbook());
    expect(rows[1]).toEqual(['8801234567890', '2026-01-05', '2026-01-05 13:30', '1234567.891']);
  });

  it('글자로 저장된 긴 번호는 JSON에서도 그대로 둔다', () => {
    expect(coerceScalar('1234567890123456789')).toBe('1234567890123456789');
    expect(coerceScalar('8801234567890')).toBe(8_801_234_567_890);
  });

  it('이름이 겹치는 열을 잃지 않는다', () => {
    expect(new Set(uniqueHeaders(['a', 'a_2', 'a'])).size).toBe(3);
  });
});

describe('피벗', () => {
  const options = {
    rowColumn: 0,
    columnColumn: 1,
    valueColumn: 2,
    aggregate: 'max' as const,
    includeTotals: true,
  };

  it('이십만 줄도 멈추지 않는다', () => {
    const rows = [
      ['지역', '품목', '값'],
      ...Array.from({ length: 200_000 }, () => ['가', '나', '3']),
    ];
    expect(pivotTable(rows, options).rows[0]).toEqual(['가', '3', '3']);
  });

  it('이름이 빈 줄도 합계에 넣고, 괄호 음수를 읽는다', () => {
    const rows = [
      ['지역', '품목', '값'],
      ['서울', 'A', '1,000원'],
      ['', 'A', '(300)'],
    ];
    const result = pivotTable(rows, { ...options, aggregate: 'sum' });
    expect(result.rowLabels).toContain(BLANK_LABEL);
    expect(result.rows.at(-1)).toEqual(['합계', '700', '700']);
    expect(parseNumber('1,200원')).toBe(1200);
  });
});
