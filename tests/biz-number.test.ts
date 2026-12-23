import { describe, expect, it } from 'vitest';
import { bizCheckDigit, checkBizNumber, parseBizNumbers } from '../src/lib/biz-number';

describe('bizCheckDigit (국세청 검증번호)', () => {
  it('앞 9자리로 마지막 검증번호를 계산한다', () => {
    expect(bizCheckDigit('123456789')).toBe(1);
    expect(bizCheckDigit('124810099')).toBe(8);
    expect(bizCheckDigit('220816251')).toBe(7);
  });

  it('9자리가 아니면 null', () => {
    expect(bizCheckDigit('12345')).toBeNull();
    expect(bizCheckDigit('')).toBeNull();
  });
});

describe('checkBizNumber', () => {
  it('체크섬이 맞는 번호를 정상으로 판정하고 형식을 맞춘다', () => {
    const result = checkBizNumber('123-45-67891');
    expect(result.valid).toBe(true);
    expect(result.status).toBe('valid');
    expect(result.formatted).toBe('123-45-67891');
    expect(result.expectedCheckDigit).toBeNull();

    expect(checkBizNumber('2208162517').valid).toBe(true);
    expect(checkBizNumber('124 81 00998').formatted).toBe('124-81-00998');
  });

  it('마지막 자리가 틀리면 체크섬 오류와 기대 검증번호를 알려 준다', () => {
    const result = checkBizNumber('123-45-67890');
    expect(result.valid).toBe(false);
    expect(result.status).toBe('checksum');
    expect(result.expectedCheckDigit).toBe(1);
    expect(result.formatted).toBe('123-45-67890');
  });

  it('자릿수가 모자라면 길이 오류, 9자리면 검증번호를 계산해 준다', () => {
    const short = checkBizNumber('12345');
    expect(short.status).toBe('length');
    expect(short.expectedCheckDigit).toBeNull();
    expect(short.formatted).toBe('123-45');

    const nine = checkBizNumber('123456789');
    expect(nine.status).toBe('length');
    expect(nine.expectedCheckDigit).toBe(1);
  });

  it('0으로만 채운 번호는 번호가 아니다', () => {
    const result = checkBizNumber('000-00-00000');
    expect(result.valid).toBe(false);
    expect(result.status).toBe('zero');
  });
});

describe('parseBizNumbers', () => {
  it('줄바꿈·쉼표·세미콜론으로 나누고 빈 항목은 뺀다', () => {
    const list = parseBizNumbers('123-45-67891\n\n123-45-67890, 220-81-62517; 12345');
    expect(list).toHaveLength(4);
    expect(list.map((item) => item.status)).toEqual(['valid', 'checksum', 'valid', 'length']);
  });

  it('빈 문자열은 빈 목록', () => {
    expect(parseBizNumbers('  \n , ; ')).toEqual([]);
  });
});
