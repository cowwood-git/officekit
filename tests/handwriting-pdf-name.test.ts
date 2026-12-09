import { describe, expect, it } from 'vitest';
import { pdfFileName } from '../src/lib/handwriting/pdf-name';

const base = {
  grade: 6 as const,
  date: '2026-08-03',
  mode: 'single' as const,
  font: 'school',
  week: 31,
};

describe('PDF 파일 이름', () => {
  it('하루 장은 학년·날짜·요일·주차·모드·글꼴을 담는다', () => {
    expect(pdfFileName({ ...base, kind: 'daily', topic: '볼록렌즈' })).toBe(
      '오피스킷_글씨공부_초6_2026-08-03_월_31주_볼록렌즈_단면_학교안심.pdf',
    );
  });

  it('양면·가볍게·다른 글꼴도 구분한다', () => {
    expect(
      pdfFileName({
        ...base,
        kind: 'daily',
        mode: 'duplex',
        density: 'light',
        font: 'euiyeon',
        topic: '볼록렌즈',
      }),
    ).toBe('오피스킷_글씨공부_초6_2026-08-03_월_31주_볼록렌즈_양면_의연_가볍게.pdf');
  });

  it('주간 묶음은 날짜 범위를 쓰고 가볍게도 구분한다', () => {
    expect(pdfFileName({ ...base, kind: 'week', mode: 'duplex' })).toBe(
      '오피스킷_글씨공부_초6_31주_2026-08-03~08-09_양면_학교안심.pdf',
    );
    expect(pdfFileName({ ...base, kind: 'week', mode: 'duplex', density: 'light' })).toBe(
      '오피스킷_글씨공부_초6_31주_2026-08-03~08-09_양면_학교안심_가볍게.pdf',
    );
  });

  it('받아쓰기·일요 복습·문장 잇기를 구분한다', () => {
    expect(pdfFileName({ ...base, kind: 'test', date: '2026-08-08' })).toBe(
      '오피스킷_글씨공부_초6_2026-08-08_토_31주_받아쓰기_단면_학교안심.pdf',
    );
    expect(pdfFileName({ ...base, kind: 'sunday', date: '2026-08-09' })).toBe(
      '오피스킷_글씨공부_초6_2026-08-09_일_31주_일요복습_단면_학교안심.pdf',
    );
    expect(pdfFileName({ ...base, kind: 'writing', date: '2026-08-07' })).toBe(
      '오피스킷_글씨공부_초6_2026-08-07_금_31주_문장잇기_단면_학교안심.pdf',
    );
  });

  it('오답 복습과 중학교 학년도 구분한다', () => {
    expect(pdfFileName({ ...base, grade: 7, kind: 'miss' })).toBe(
      '오피스킷_글씨공부_중1_오답복습_2026-08-03_단면_학교안심.pdf',
    );
  });

  it('파일 이름에 쓸 수 없는 문자를 남기지 않는다', () => {
    const name = pdfFileName({ ...base, kind: 'daily', font: '없는글꼴' });
    expect(name).toContain('글꼴');
    expect(name).not.toMatch(/[\\/:*?"<>|]/);
    expect(name.endsWith('.pdf')).toBe(true);
  });
});
