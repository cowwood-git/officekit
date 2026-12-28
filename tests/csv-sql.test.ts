import { describe, expect, it } from 'vitest';
import {
  buildSql,
  escapeSqlValue,
  inferColumnType,
  quoteIdentifier,
  type SqlOptions,
  sanitizeColumnName,
  sanitizeTableName,
  sqlFileName,
} from '../src/lib/csv-sql';

const rows = [
  ['이름', '나이', '가입일', 'VIP'],
  ['김오피스', '30', '2026-01-02', 'true'],
  ['이데이터', '25', '2026-02-03', 'false'],
];

const options: SqlOptions = {
  table: 'members',
  dialect: 'postgres',
  nullEmpty: true,
  batchSize: 100,
};

describe('inferColumnType', () => {
  it('정수·실수·날짜·불리언·문자를 구분한다', () => {
    expect(inferColumnType(['1', '2'])).toBe('INTEGER');
    expect(inferColumnType(['1.5', '2'])).toBe('REAL');
    expect(inferColumnType(['2026-01-01'])).toBe('DATE');
    expect(inferColumnType(['true', '0'])).toBe('BOOLEAN');
    expect(inferColumnType(['가', '나'])).toBe('TEXT');
    expect(inferColumnType([])).toBe('TEXT');
  });
});

describe('sanitize names', () => {
  it('공백·특수문자를 밑줄로 바꾼다', () => {
    expect(sanitizeTableName('  회원 목록! ')).toBe('회원_목록');
    expect(sanitizeTableName('')).toBe('table_name');
    expect(sanitizeColumnName('', 2)).toBe('column_3');
  });
});

describe('quoteIdentifier', () => {
  it('방언별로 인용한다', () => {
    expect(quoteIdentifier('members', 'mysql')).toBe('`members`');
    expect(quoteIdentifier('members', 'postgres')).toBe('"members"');
    expect(quoteIdentifier('we"ird', 'sqlite')).toBe('"we""ird"');
  });
});

describe('escapeSqlValue', () => {
  it('NULL·숫자·문자열을 처리한다', () => {
    expect(escapeSqlValue('', options)).toBe('NULL');
    expect(escapeSqlValue('42', options)).toBe('42');
    expect(escapeSqlValue("O'Reilly", options)).toBe("'O''Reilly'");
  });

  it('빈 문자열을 빈 값으로 둘 수 있다', () => {
    expect(escapeSqlValue('', { ...options, nullEmpty: false })).toBe("''");
  });
});

describe('buildSql', () => {
  it('CREATE TABLE과 INSERT를 만든다', () => {
    const sql = buildSql(rows, options);
    expect(sql.create).toContain('CREATE TABLE "members"');
    expect(sql.create).toContain('"나이" INTEGER');
    expect(sql.create).toContain('"가입일" DATE');
    expect(sql.inserts).toContain('INSERT INTO "members"');
    expect(sql.inserts).toContain("'김오피스', 30, '2026-01-02', TRUE");
    expect(sql.full).toContain('CREATE TABLE');
  });

  it('배치 크기로 INSERT를 나눈다', () => {
    const sql = buildSql(rows, { ...options, batchSize: 1 });
    expect(sql.inserts.match(/INSERT INTO/g)).toHaveLength(2);
  });
});

describe('값을 바꾸지 않는다', () => {
  const build = (table: string[][], dialect: SqlOptions['dialect']) =>
    buildSql(table, { ...options, dialect }).full;

  it('0으로 시작하는 코드·전화번호는 문자로 둔다', () => {
    const sql = build(
      [
        ['코드', '전화'],
        ['0012', '01012345678'],
        ['5', '021234567'],
      ],
      'postgres',
    );
    expect(sql).toContain('"코드" TEXT');
    expect(sql).toContain("('0012', '01012345678')");
    expect(sql).toContain("('5', '021234567')");
  });

  it('큰 수·소수·0과 1은 알맞은 타입으로 만든다', () => {
    const table = [
      ['매출', '단가', '여부', '카드'],
      ['3000000000', '1234567.89', '1', '1234567890123456789'],
    ];
    expect(build(table, 'postgres')).toContain('"매출" BIGINT');
    expect(build(table, 'postgres')).toContain('"단가" DOUBLE PRECISION');
    expect(build(table, 'postgres')).toContain('"여부" INTEGER');
    expect(build(table, 'mysql')).toContain('`카드` TEXT');
  });

  it('MySQL에서만 역슬래시를 두 번 쓴다', () => {
    const table = [['경로'], ['C:\\temp']];
    expect(build(table, 'mysql')).toContain("'C:\\\\temp'");
    expect(build(table, 'postgres')).toContain("'C:\\temp'");
  });

  it('이름이 같은 열과 머리글보다 긴 줄도 버리지 않는다', () => {
    const sql = build(
      [
        ['금액', '금액'],
        ['1', '2', '3'],
      ],
      'postgres',
    );
    expect(sql).toContain('"금액", "금액_2", "column_3"');
    expect(sql).toContain('(1, 2, 3)');
  });
});

describe('sqlFileName', () => {
  it('SQL 파일명을 만든다', () => {
    expect(sqlFileName('회원.csv')).toBe('회원.sql');
  });
});
