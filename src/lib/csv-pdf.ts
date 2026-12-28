export interface PdfTableOptions {
  pageWidth: number;
  pageHeight: number;
  margin: number;
  fontSize: number;
  header: boolean;
  /** 첫 줄에 넣을 제목. 비면 자리를 두지 않는다. */
  title?: string;
}

export interface PdfTableRow {
  /** 칸마다 줄바꿈한 글. */
  cells: string[][];
  height: number;
  header: boolean;
  stripe: boolean;
}

export interface PdfTablePage {
  widths: number[];
  rows: PdfTableRow[];
}

export interface PdfTableLayout {
  pages: PdfTablePage[];
  /** 열이 많아 나눈 묶음 수. 1이면 한 쪽 폭에 모든 열이 들어간다. */
  columnGroups: number;
}

/** 글자 크기 1일 때의 폭. 화면에서는 canvas, 테스트에서는 어림값을 넣는다. */
export type MeasureChar = (char: string) => number;

export const CELL_PAD_X = 4;
const LINE_HEIGHT = 1.3;
const ROW_PAD = 0.4;

export const lineHeight = (fontSize: number): number => fontSize * LINE_HEIGHT;
export const titleHeight = (options: PdfTableOptions): number =>
  options.title?.trim() ? options.fontSize * 2 : 0;

const cleanLines = (value: string): string[] => value.replace(/\t/g, ' ').split(/\r\n|\r|\n/);

/** 폭을 넘으면 띄어쓰기에서, 한 낱말이 길면 글자에서 줄을 바꾼다. 글자는 버리지 않는다. */
export function wrapCell(
  value: string,
  width: number,
  fontSize: number,
  measure: MeasureChar,
): string[] {
  const out: string[] = [];
  for (const line of cleanLines(value)) {
    let current = '';
    let used = 0;
    let breakAt = -1;
    for (const char of line) {
      const size = measure(char) * fontSize;
      if (current && used + size > width) {
        if (char === ' ') {
          out.push(current);
          current = '';
          used = 0;
          breakAt = -1;
          continue;
        }
        const rest = breakAt > 0 ? current.slice(breakAt) : '';
        out.push(breakAt > 0 ? current.slice(0, breakAt).trimEnd() : current);
        current = rest;
        used = 0;
        for (const kept of rest) used += measure(kept) * fontSize;
        breakAt = -1;
      }
      current += char;
      used += size;
      if (char === ' ') breakAt = current.length;
    }
    out.push(current);
  }
  return out;
}

/**
 * 열 너비를 나눈다. 짧은 열은 필요한 만큼 주고, 남는 폭을 긴 열이 나눠 갖는다.
 */
export function shareWidths(natural: readonly number[], total: number): number[] {
  const sum = natural.reduce((acc, width) => acc + width, 0);
  if (sum <= total) return natural.map((width) => (sum > 0 ? (width / sum) * total : width));
  const widths = natural.map(() => 0);
  let rest = total;
  const order = natural
    .map((_, index) => index)
    .sort((a, b) => (natural[a] ?? 0) - (natural[b] ?? 0));
  order.forEach((column, position) => {
    const fair = rest / (order.length - position);
    const width = Math.min(natural[column] ?? 0, fair);
    widths[column] = width;
    rest -= width;
  });
  return widths;
}

/** 한 쪽 폭에 다 못 들어가는 열을 묶음으로 나눈다. 뒤 묶음에도 첫 열을 다시 넣는다. */
export function groupColumns(minimum: readonly number[], total: number): number[][] {
  if (minimum.reduce((acc, width) => acc + width, 0) <= total) {
    return [minimum.map((_, index) => index)];
  }
  const groups: number[][] = [];
  const first = minimum[0] ?? 0;
  let current: number[] = [];
  let used = 0;
  minimum.forEach((width, column) => {
    if (current.length > (groups.length > 0 ? 1 : 0) && used + width > total) {
      groups.push(current);
      current = [0];
      used = first;
    }
    current.push(column);
    used += width;
  });
  groups.push(current);
  return groups;
}

export function layoutTable(
  rows: readonly (readonly string[])[],
  options: PdfTableOptions,
  measure: MeasureChar,
): PdfTableLayout {
  const { fontSize } = options;
  let columns = 0;
  for (const row of rows) columns = Math.max(columns, row.length);
  if (columns === 0) return { pages: [], columnGroups: 0 };

  const cache = new Map<string, number>();
  const cached: MeasureChar = (char) => {
    let width = cache.get(char);
    if (width === undefined) {
      width = measure(char);
      cache.set(char, width);
    }
    return width;
  };

  const total = options.pageWidth - options.margin * 2;
  const pad = CELL_PAD_X * 2;
  // canvas가 글자를 이어 그릴 때 생기는 작은 차이를 넉넉히 받는다.
  const slack = fontSize * 0.2;
  const natural = Array.from({ length: columns }, () => fontSize * 2 + pad);
  for (const row of rows) {
    for (let column = 0; column < row.length; column += 1) {
      for (const line of cleanLines(row[column] ?? '')) {
        let width = pad + slack;
        for (const char of line) width += cached(char) * fontSize;
        if (width > (natural[column] ?? 0)) natural[column] = Math.min(width, total);
      }
    }
  }
  const minimum = natural.map((width) => Math.min(width, fontSize * 5 + pad));
  const groups = groupColumns(minimum, total);

  const perLine = lineHeight(fontSize);
  const rowPad = fontSize * ROW_PAD;
  const pageRoom = options.pageHeight - options.margin * 2 - titleHeight(options);
  const heightOf = (cells: string[][]) =>
    Math.max(1, ...cells.map((lines) => lines.length)) * perLine + rowPad;

  const pages: PdfTablePage[] = [];
  for (const group of groups) {
    const widths = shareWidths(
      group.map((column) => natural[column] ?? 0),
      total,
    );
    const wrapRow = (row: readonly string[]) =>
      group.map((column, index) =>
        wrapCell(row[column] ?? '', (widths[index] ?? 0) - pad, fontSize, cached),
      );

    let headerRow: PdfTableRow | null = null;
    if (options.header && rows[0]) {
      const cells = wrapRow(rows[0]);
      headerRow = { cells, height: heightOf(cells), header: true, stripe: false };
      // 머리글이 쪽의 절반을 넘으면 첫 쪽에만 본문처럼 싣는다.
      if (headerRow.height > pageRoom / 2) headerRow = null;
    }
    const body = headerRow ? rows.slice(1) : rows;
    const top = headerRow ? headerRow.height : 0;

    let page: PdfTablePage | null = null;
    let room = 0;
    const open = (): PdfTablePage => {
      const next: PdfTablePage = { widths, rows: headerRow ? [headerRow] : [] };
      pages.push(next);
      room = pageRoom - top;
      return next;
    };
    page = open();

    body.forEach((row, index) => {
      let cells = wrapRow(row);
      let height = heightOf(cells);
      const full = pageRoom - top;
      if (height > room && page && page.rows.length > (headerRow ? 1 : 0)) page = open();
      // 한 쪽보다 긴 줄은 나눠서 이어 그린다.
      while (height > full) {
        const fits = Math.max(1, Math.floor((full - rowPad) / perLine));
        const part = cells.map((lines) => lines.slice(0, fits));
        page?.rows.push({
          cells: part,
          height: heightOf(part),
          header: false,
          stripe: index % 2 === 1,
        });
        cells = cells.map((lines) => lines.slice(fits));
        height = heightOf(cells);
        page = open();
      }
      page?.rows.push({ cells, height, header: false, stripe: index % 2 === 1 });
      room -= height;
    });
  }
  return { pages, columnGroups: groups.length };
}

export function pdfTableFileName(original: string): string {
  const base = original.replace(/\.[^.]+$/, '').trim();
  return `${base || 'table'}.pdf`;
}
