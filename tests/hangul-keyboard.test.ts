import { describe, expect, it } from 'vitest';
import { CHO, convertHangulKeys, enToKo, JUNG, koToEn } from '../src/lib/hangul-keyboard';

describe('영타 → 한타 (enToKo)', () => {
  it('기본 문장을 조립한다', () => {
    expect(enToKo('dkssud')).toBe('안녕');
    expect(enToKo('dkssudgktpdy')).toBe('안녕하세요');
    expect(enToKo('tkfkdgo')).toBe('사랑해');
    expect(enToKo('rkatkgkqslek')).toBe('감사합니다');
  });

  it('받침이 다음 글자로 넘어간다(도깨비불)', () => {
    expect(enToKo('rk')).toBe('가');
    expect(enToKo('rks')).toBe('간');
    expect(enToKo('rksk')).toBe('가나');
    expect(enToKo('rkrtk')).toBe('각사');
    expect(enToKo('rkqtl')).toBe('갑시');
    expect(enToKo('rkqtdl')).toBe('값이');
    expect(enToKo('ekfrl')).toBe('달기');
    expect(enToKo('ekfrdl')).toBe('닭이');
  });

  it('겹모음·겹받침을 합친다', () => {
    expect(enToKo('rhk')).toBe('과');
    expect(enToKo('rhoscksgdk')).toBe('괜찮아');
    expect(enToKo('dhkswjsgl')).toBe('완전히');
    expect(enToKo('anj')).toBe('뭐');
    expect(enToKo('dnj')).toBe('워');
    expect(enToKo('qnpfr')).toBe('뷁');
    expect(enToKo('dml')).toBe('의');
  });

  it('쌍자음은 Shift 대문자로만 만들고 두 번 친 자음은 합치지 않는다', () => {
    expect(enToKo('Rk')).toBe('까');
    expect(enToKo('rr')).toBe('ㄱㄱ');
    expect(enToKo('rkEk')).toBe('가따');
    expect(enToKo('dlTek')).toBe('있다');
    expect(enToKo('dPQmek')).toBe('예쁘다');
  });

  it('자음·모음만 있으면 낱자로 두고 기호·숫자·영문 대문자 규칙을 지킨다', () => {
    expect(enToKo('zzz')).toBe('ㅋㅋㅋ');
    expect(enToKo('bb')).toBe('ㅠㅠ');
    expect(enToKo('dkssud, gktpdy!')).toBe('안녕, 하세요!');
    expect(enToKo('Gks')).toBe('한');
    expect(enToKo('hello')).toBe('ㅗ디ㅣㅐ');
  });
});

describe('한타 → 영타 (koToEn)', () => {
  it('음절과 겹모음·겹받침을 키로 푼다', () => {
    expect(koToEn('안녕하세요')).toBe('dkssudgktpdy');
    expect(koToEn('과자')).toBe('rhkwk');
    expect(koToEn('값')).toBe('rkqt');
    expect(koToEn('닭이')).toBe('ekfrdl');
    expect(koToEn('완전히')).toBe('dhkswjsgl');
    expect(koToEn('괜찮아')).toBe('rhoscksgdk');
    expect(koToEn('뷁')).toBe('qnpfr');
    expect(koToEn('까')).toBe('Rk');
    expect(koToEn('예쁘다')).toBe('dPQmek');
  });

  it('호환 자모와 낱자를 키로 바꾸고 다른 글자는 그대로 둔다', () => {
    expect(koToEn('ㅗ디ㅣㅐ')).toBe('hello');
    expect(koToEn('ㅋㅋㅋ')).toBe('zzz');
    expect(koToEn('ㅠㅠ')).toBe('bb');
    expect(koToEn('안녕 123 hello')).toBe('dkssud 123 hello');
  });

  it('완성형 한글 11,172자를 왕복해도 같다', () => {
    for (let code = 0xac00; code <= 0xd7a3; code += 1) {
      const char = String.fromCharCode(code);
      const keys = koToEn(char);
      expect(enToKo(keys), `${char} (${code.toString(16)})`).toBe(char);
    }
  });

  it('모든 초성·중성 조합도 왕복한다', () => {
    for (const cho of CHO) {
      for (const jung of JUNG) {
        const code = 0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28;
        const char = String.fromCharCode(code);
        expect(enToKo(koToEn(char)), char).toBe(char);
      }
    }
  });
});

describe('convertHangulKeys 방향 자동 판단', () => {
  it('한글이 있으면 한글→영타, 없으면 영타→한타', () => {
    expect(convertHangulKeys('dkssud')).toEqual({ direction: 'en-ko', text: '안녕' });
    expect(convertHangulKeys('안녕')).toEqual({ direction: 'ko-en', text: 'dkssud' });
    expect(convertHangulKeys('I love ㅛㅐㅕ')).toEqual({
      direction: 'ko-en',
      text: 'I love you',
    });
    expect(convertHangulKeys('123')).toEqual({ direction: 'en-ko', text: '123' });
  });

  it('방향을 직접 지정할 수 있다', () => {
    expect(convertHangulKeys('ㅗ디ㅣㅐ', 'ko-en').text).toBe('hello');
    expect(convertHangulKeys('dkssud', 'en-ko').text).toBe('안녕');
    expect(convertHangulKeys('abc', 'ko-en').text).toBe('abc');
  });
});
