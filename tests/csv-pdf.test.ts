import { describe, expect, it } from 'vitest';
import {
  groupColumns,
  layoutTable,
  type PdfTableOptions,
  pdfTableFileName,
  shareWidths,
  wrapCell,
} from '../src/lib/csv-pdf';

const measure = (char: string) => (char.charCodeAt(0) > 0x2000 ? 1 : 0.55);
const options: PdfTableOptions = {
  pageWidth: 842,
  pageHeight: 595,
  margin: 32,
  fontSize: 9,
  header: true,
  title: '거래처',
};
const heights = (page: { rows: { height: number }[] }) =>
  page.rows.reduce((sum, row) => sum + row.height, 0);

describe('wrapCell', () => {
  it('띄어쓰기에서 줄을 바꾸고 긴 낱말은 글자에서 나눈다', () => {
    expect(wrapCell('서울시 강남구 역삼동', 80, 10, measure)).toEqual(['서울시 강남구', '역삼동']);
    expect(wrapCell('가나다라마바사', 30, 10, measure)).toEqual(['가나다', '라마바', '사']);
    expect(wrapCell('첫줄\n둘째', 100, 10, measure)).toEqual(['첫줄', '둘째']);
    expect(wrapCell('', 100, 10, measure)).toEqual(['']);
  });
});

describe('shareWidths', () => {
  it('짧은 열은 그대로 두고 긴 열이 남은 폭을 나눈다', () => {
    expect(shareWidths([20, 500, 300], 420)).toEqual([20, 200, 200]);
  });
  it('자리가 남으면 비율대로 채운다', () => {
    expect(shareWidths([10, 30], 80)).toEqual([20, 60]);
  });
});

describe('groupColumns', () => {
  it('다 들어가면 한 묶음', () => {
    expect(groupColumns([10, 10], 30)).toEqual([[0, 1]]);
  });
  it('넘치면 나누고 첫 열을 되풀이한다', () => {
    expect(groupColumns([10, 10, 10, 10, 10], 30)).toEqual([
      [0, 1, 2],
      [0, 3, 4],
    ]);
  });
});

describe('layoutTable', () => {
  it('열이 많아도 모든 칸이 어느 쪽엔가 있고 용지를 넘지 않는다', () => {
    const rows = Array.from({ length: 80 }, (_, r) =>
      Array.from({ length: 45 }, (_, c) => `${r}행${c}열`),
    );
    const layout = layoutTable(rows, options, measure);
    expect(layout.columnGroups).toBeGreaterThan(1);
    const seen = new Set<string>();
    for (const page of layout.pages) {
      expect(page.widths.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(842 - 64 + 0.01);
      expect(heights(page)).toBeLessThanOrEqual(595 - 64 - 18 + 0.01);
      for (const row of page.rows) for (const cell of row.cells) seen.add(cell.join(''));
    }
    for (const cell of rows.flat()) expect(seen.has(cell)).toBe(true);
  });

  it('긴 칸은 줄을 바꾸고, 한 쪽보다 길면 다음 쪽으로 잇는다', () => {
    const long = '가나다라마바사아자차'.repeat(900);
    const layout = layoutTable(
      [
        ['제목', '내용'],
        ['1', long],
        ['2', '끝'],
      ],
      options,
      measure,
    );
    expect(layout.pages.length).toBeGreaterThan(2);
    const text = layout.pages
      .flatMap((page) => page.rows.filter((row) => !row.header).map((row) => row.cells[1]))
      .flat()
      .join('');
    expect(text).toBe(`${long}끝`);
    for (const page of layout.pages) {
      expect(page.rows[0]?.header).toBe(true);
      expect(heights(page)).toBeLessThanOrEqual(595 - 64 - 18 + 0.01);
    }
  });

  it('빈 표는 쪽이 없다', () => {
    expect(layoutTable([], options, measure).pages).toEqual([]);
  });
});

describe('pdfTableFileName', () => {
  it('확장자를 pdf로 바꾼다', () => {
    expect(pdfTableFileName('거래처.csv')).toBe('거래처.pdf');
    expect(pdfTableFileName('.csv')).toBe('table.pdf');
  });
});
