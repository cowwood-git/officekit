import { rowsToCsv } from './csv-cell';
import { parseNumber } from './csv-stats';

export type Aggregate = 'sum' | 'count' | 'avg' | 'min' | 'max';

export interface PivotOptions {
  rowColumn: number;
  columnColumn: number;
  valueColumn: number;
  aggregate: Aggregate;
  includeTotals: boolean;
}

export interface PivotResult {
  headers: string[];
  rows: string[][];
  rowLabels: string[];
  columnLabels: string[];
}

/** 쉼표·통화 기호·(1,200) 같은 음수 표기까지 통계 도구와 같은 규칙으로 읽는다. */
export const parseNumeric = parseNumber;

/** 행·열 이름이 빈 줄도 버리지 않고 이 이름으로 모은다. */
export const BLANK_LABEL = '(빈 칸)';

const labelOf = (value: string | undefined): string => value?.trim() || BLANK_LABEL;

function aggregateValues(values: string[], aggregate: Aggregate): number {
  if (aggregate === 'count') return values.length;
  const numbers = values.map(parseNumeric).filter((value): value is number => value !== null);
  if (numbers.length === 0) return 0;
  if (aggregate === 'sum') return numbers.reduce((sum, value) => sum + value, 0);
  if (aggregate === 'avg') return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
  // 스프레드(...)는 값이 십만 개를 넘으면 브라우저가 멈춘다.
  const pick = aggregate === 'min' ? Math.min : Math.max;
  return numbers.reduce((best, value) => pick(best, value));
}

function formatAggregate(value: number, aggregate: Aggregate): string {
  if (aggregate === 'count') return String(value);
  if (aggregate === 'avg') return String(Number(value.toFixed(2)));
  return String(Number(value.toFixed(6)));
}

/** 첫 행을 헤더로 보고 행·열 교차 집계표를 만든다. */
export function pivotTable(rows: string[][], options: PivotOptions): PivotResult {
  if (rows.length < 2) {
    return { headers: [], rows: [], rowLabels: [], columnLabels: [] };
  }
  const header = rows[0] ?? [];
  const data = rows.slice(1);
  const rowLabels = [...new Set(data.map((row) => labelOf(row[options.rowColumn])))].sort((a, b) =>
    a.localeCompare(b, 'ko', { numeric: true }),
  );
  const columnLabels = [...new Set(data.map((row) => labelOf(row[options.columnColumn])))].sort(
    (a, b) => a.localeCompare(b, 'ko', { numeric: true }),
  );

  const buckets = new Map<string, string[]>();
  for (const row of data) {
    const rowLabel = labelOf(row[options.rowColumn]);
    const columnLabel = labelOf(row[options.columnColumn]);
    const key = `${rowLabel}\u0000${columnLabel}`;
    const list = buckets.get(key) ?? [];
    list.push(row[options.valueColumn] ?? '');
    buckets.set(key, list);
  }

  const body: string[][] = [];
  for (const rowLabel of rowLabels) {
    const values = columnLabels.map((columnLabel) =>
      formatAggregate(
        aggregateValues(buckets.get(`${rowLabel}\u0000${columnLabel}`) ?? [], options.aggregate),
        options.aggregate,
      ),
    );
    if (options.includeTotals) {
      const all: string[] = [];
      for (const columnLabel of columnLabels) {
        for (const value of buckets.get(`${rowLabel}\u0000${columnLabel}`) ?? []) all.push(value);
      }
      values.push(formatAggregate(aggregateValues(all, options.aggregate), options.aggregate));
    }
    body.push([rowLabel, ...values]);
  }

  if (options.includeTotals && rowLabels.length > 0) {
    const totals = columnLabels.map((columnLabel) => {
      const all: string[] = [];
      for (const rowLabel of rowLabels) {
        for (const value of buckets.get(`${rowLabel}\u0000${columnLabel}`) ?? []) all.push(value);
      }
      return formatAggregate(aggregateValues(all, options.aggregate), options.aggregate);
    });
    if (options.includeTotals) {
      const all: string[] = [];
      for (const values of buckets.values()) for (const value of values) all.push(value);
      totals.push(formatAggregate(aggregateValues(all, options.aggregate), options.aggregate));
    }
    body.push(['합계', ...totals]);
  }

  const rowHeader = header[options.rowColumn] || '행';
  const headers = [rowHeader, ...columnLabels];
  if (options.includeTotals) headers.push('합계');
  return { headers, rows: body, rowLabels, columnLabels };
}

export function pivotToCsv(result: PivotResult): string {
  return rowsToCsv([result.headers, ...result.rows]);
}

export function pivotFileName(original: string): string {
  const base = original.replace(/\.[^.]+$/, '').trim();
  return `${base || 'pivot'}-pivot.csv`;
}
