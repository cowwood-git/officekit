import { describe, expect, it } from 'vitest';
import { TOOL_GUIDES } from '@/data/tool-guides';
import { getTool, tools } from '@/data/tools';

const entries = Object.entries(TOOL_GUIDES);

describe('도구 사용 예시·자주 하는 실수', () => {
  it('모든 안내가 실제 도구에 붙는다', () => {
    for (const [slug] of entries) {
      expect(getTool(slug), slug).toBeDefined();
    }
  });

  it('상황 한 문장, 순서 3~4단계, 실수 3개', () => {
    for (const [slug, guide] of entries) {
      expect(guide.situation.length, slug).toBeGreaterThan(15);
      expect(guide.steps.length, slug).toBeGreaterThanOrEqual(3);
      expect(guide.steps.length, slug).toBeLessThanOrEqual(4);
      expect(guide.mistakes.length, slug).toBe(3);
    }
  });

  // 애드센스 '가치 낮은 콘텐츠' 대응: 페이지마다 같은 문장을 반복하지 않는다.
  it('같은 문장이 두 도구에 반복되지 않는다', () => {
    const seen = new Map<string, string>();
    for (const [slug, guide] of entries) {
      for (const text of [guide.situation, guide.tip ?? '', ...guide.steps, ...guide.mistakes]) {
        if (!text) continue;
        expect(seen.get(text), `${slug}: "${text}"`).toBeUndefined();
        seen.set(text, slug);
      }
    }
  });

  it('도구 설명·FAQ의 공통 고지를 되풀이하지 않는다', () => {
    for (const [slug, guide] of entries) {
      const all = [guide.situation, guide.tip ?? '', ...guide.steps, ...guide.mistakes].join(' ');
      expect(all, slug).not.toMatch(/서버로 (보내지|전송되지) 않|설치·회원가입/);
    }
  });

  it('본문에서 이름을 부른 도구는 실제 도구 제목이다', () => {
    const names = [
      'PDF 압축',
      'PDF 페이지 정리',
      'PDF 페이지 크기',
      'JPG → PDF',
      'PDF 나누기',
      'PDF 모아찍기',
      '문서 스캐너',
      '이미지 회전·뒤집기',
      'PDF 암호 걸기',
    ];
    const titles = new Set(tools.map((tool) => tool.title.ko));
    for (const name of names) {
      expect(titles.has(name), name).toBe(true);
    }
  });
});
