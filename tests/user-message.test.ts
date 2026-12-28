import { describe, expect, it } from 'vitest';
import { userMessage } from '@/lib/user-message';

describe('userMessage', () => {
  it('우리가 던진 한글 오류는 그대로 보인다', () => {
    expect(userMessage(new Error('첫 열에 코드를 넣어 주세요.'), '기본')).toBe(
      '첫 열에 코드를 넣어 주세요.',
    );
  });
  it('라이브러리의 영어 오류와 오류가 아닌 값은 준비한 문구로 바꾼다', () => {
    const raw = new Error('Input document to `PDFDocument.load` is encrypted.');
    expect(userMessage(raw, 'PDF를 열지 못했습니다.')).toBe('PDF를 열지 못했습니다.');
    expect(userMessage('boom', '기본')).toBe('기본');
  });
});
