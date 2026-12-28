export type SqlDialect = 'mysql' | 'postgres' | 'sqlite';

export type SqlColumnType = 'INTEGER' | 'BIGINT' | 'REAL' | 'BOOLEAN' | 'DATE' | 'TEXT';

export interface SqlOptions {
  table: string;
  dialect: SqlDialect;
  nullEmpty: boolean;
  batchSize: number;
}

/** 0으로 시작하는 코드·전화번호(0012, 010…)는 숫자가 아니다 — 숫자로 넣으면 앞자리 0이 사라진다. */
const NUMERIC = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
const INT_MAX = 2_147_483_647;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 값 목록으로 열 타입을 추정한다. */
export function inferColumnType(values: string[]): SqlColumnType {
  const sample = values.map((value) => value.trim()).filter(Boolean);
  if (sample.length === 0) return 'TEXT';
  if (
    sample.every((value) => /^(true|false|0|1)$/i.test(value)) &&
    sample.some((value) => /^(true|false)$/i.test(value))
  ) {
    return 'BOOLEAN';
  }
  if (sample.every((value) => DATE.test(value))) return 'DATE';
  if (sample.every((value) => NUMERIC.test(value))) {
    // 자릿수가 이보다 길면 어느 숫자 타입에서도 끝자리가 바뀔 수 있다(카드·주문번호 등).
    if (sample.some((value) => value.replace(/\D/g, '').length > 18)) return 'TEXT';
    if (sample.some((value) => value.includes('.'))) return 'REAL';
    return sample.some((value) => Math.abs(Number(value)) > INT_MAX) ? 'BIGINT' : 'INTEGER';
  }
  return 'TEXT';
}

export function sanitizeTableName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\p{L}\p{N}_]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned === '' ? 'table_name' : cleaned.slice(0, 60);
}

export function sanitizeColumnName(name: string, index: number): string {
  const cleaned = name
    .trim()
    .replace(/[^\p{L}\p{N}_]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned === '' ? `column_${index + 1}` : cleaned.slice(0, 60);
}

export function quoteIdentifier(name: string, dialect: SqlDialect): string {
  if (dialect === 'mysql') return `\`${name.replace(/`/g, '``')}\``;
  return `"${name.replace(/"/g, '""')}"`;
}

/** 방언마다 다른 타입 이름. PostgreSQL의 REAL은 6자리까지만 정확해 금액이 바뀐다. */
function typeName(type: SqlColumnType, dialect: SqlDialect): string {
  if (type === 'REAL' && dialect === 'postgres') return 'DOUBLE PRECISION';
  if (type === 'BIGINT' && dialect === 'sqlite') return 'INTEGER';
  return type;
}

/** 이름이 같은 열이 둘이면 테이블을 만들 수 없어 뒤에 번호를 붙인다. */
function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    let next = name;
    for (let n = 2; used.has(next.toLowerCase()); n += 1) next = `${name}_${n}`;
    used.add(next.toLowerCase());
    return next;
  });
}

export function escapeSqlValue(value: string, options: SqlOptions, type?: SqlColumnType): string {
  const trimmed = value.trim();
  if (trimmed === '') return options.nullEmpty ? 'NULL' : "''";
  const bool = /^(true|1)$/i.test(trimmed);
  if (type === 'BOOLEAN' || (type === undefined && /^(true|false)$/i.test(trimmed))) {
    return options.dialect === 'sqlite' ? (bool ? '1' : '0') : bool ? 'TRUE' : 'FALSE';
  }
  if (type !== 'TEXT' && NUMERIC.test(trimmed)) return trimmed;
  // MySQL은 문자열 안의 «\»를 특수문자 시작으로 읽는다(C:\temp → 탭).
  const text = options.dialect === 'mysql' ? value.replace(/\\/g, '\\\\') : value;
  return `'${text.replace(/'/g, "''")}'`;
}

export interface SqlResult {
  create: string;
  inserts: string;
  full: string;
}

export function buildSql(rows: string[][], options: SqlOptions): SqlResult {
  if (rows.length === 0) return { create: '', inserts: '', full: '' };
  const headers = rows[0] ?? [];
  const data = rows.slice(1);
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const columns = uniqueNames(
    Array.from({ length: width }, (_, index) => sanitizeColumnName(headers[index] ?? '', index)),
  );
  const types = columns.map((_, index) => inferColumnType(data.map((row) => row[index] ?? '')));
  const table = sanitizeTableName(options.table);
  const quotedTable = quoteIdentifier(table, options.dialect);
  const createLines = [
    `CREATE TABLE ${quotedTable} (`,
    ...columns.map(
      (column, index) =>
        `  ${quoteIdentifier(column, options.dialect)} ${typeName(types[index] ?? 'TEXT', options.dialect)}${index === columns.length - 1 ? '' : ','}`,
    ),
    ');',
  ];
  const create = createLines.join('\n');

  const columnsSql = columns.map((column) => quoteIdentifier(column, options.dialect)).join(', ');
  const batchSize = Math.max(1, Math.min(500, Math.trunc(options.batchSize) || 100));
  const insertLines: string[] = [];
  for (let start = 0; start < data.length; start += batchSize) {
    const batch = data.slice(start, start + batchSize);
    const values = batch
      .map(
        (row) =>
          `(${columns.map((_, index) => escapeSqlValue(row[index] ?? '', options, types[index])).join(', ')})`,
      )
      .join(',\n  ');
    insertLines.push(`INSERT INTO ${quotedTable} (${columnsSql}) VALUES\n  ${values};`);
  }

  return { create, inserts: insertLines.join('\n\n'), full: [create, ...insertLines].join('\n\n') };
}

export function sqlFileName(original: string): string {
  const base = original.replace(/\.[^.]+$/, '').trim();
  return `${base || 'table'}.sql`;
}
