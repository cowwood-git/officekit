import { describe, expect, it } from 'vitest';
import { isSafeHref, overflowMessage, unreadableMessage } from '@/lib/word-doc';

describe('isSafeHref', () => {
  it('웹·메일·전화·문서 안 링크만 허용한다', () => {
    expect(isSafeHref('https://officekit.kr/')).toBe(true);
    expect(isSafeHref('http://example.com')).toBe(true);
    expect(isSafeHref('mailto:a@example.com')).toBe(true);
    expect(isSafeHref('tel:010-0000-0000')).toBe(true);
    expect(isSafeHref('#_Toc1')).toBe(true);
  });

  it('스크립트·데이터·파일 주소는 막는다', () => {
    expect(isSafeHref('javascript:alert(1)')).toBe(false);
    expect(isSafeHref(' JavaScript:alert(1)')).toBe(false);
    expect(isSafeHref('data:text/html,<script>')).toBe(false);
    expect(isSafeHref('file:///C:/secret.txt')).toBe(false);
    expect(isSafeHref('vbscript:x')).toBe(false);
  });
});

describe('overflowMessage', () => {
  it('잘린 쪽이 없으면 빈 문자열', () => {
    expect(overflowMessage([])).toBe('');
  });

  it('잘린 쪽 번호를 알려 준다', () => {
    expect(overflowMessage([2, 3])).toContain('2, 3쪽');
    expect(overflowMessage([1, 2, 3, 4, 5, 6, 7])).toContain('1, 2, 3, 4, 5쪽 외 2곳');
  });
});

describe('unreadableMessage', () => {
  it('읽지 못한 그림이 있을 때만 개수를 알린다', () => {
    expect(unreadableMessage(0)).toEqual([]);
    expect(unreadableMessage(3)[0]).toContain('그림 3개');
  });
});
