import { describe, expect, it } from 'vitest';
import { FORM_GUIDES } from '@/data/form-guides';
import { getForm } from '@/data/forms';

const entries = Object.entries(FORM_GUIDES);

describe('양식 작성 예시·자주 하는 실수', () => {
  it('모든 안내가 실제 양식에 붙는다', () => {
    for (const [slug] of entries) {
      expect(getForm(slug), slug).toBeDefined();
    }
  });

  it('예시는 상황 한 문장과 칸 2개 이상, 실수는 3개다', () => {
    for (const [slug, guide] of entries) {
      expect(guide.situation.length, slug).toBeGreaterThan(15);
      expect(guide.lines.length, slug).toBeGreaterThanOrEqual(2);
      for (const line of guide.lines) {
        expect(line.label.trim(), slug).not.toBe('');
        expect(line.text.trim(), slug).not.toBe('');
      }
      expect(guide.mistakes.length, slug).toBe(3);
    }
  });

  // 애드센스 '가치 낮은 콘텐츠' 대응: 페이지마다 같은 문장을 반복하지 않는다.
  it('같은 문장이 두 양식에 반복되지 않는다', () => {
    const seen = new Map<string, string>();
    for (const [slug, guide] of entries) {
      for (const text of [guide.situation, guide.tip ?? '', ...guide.mistakes]) {
        if (!text) continue;
        expect(seen.get(text), `${slug}: "${text}"`).toBeUndefined();
        seen.set(text, slug);
      }
    }
  });

  it('모든 양식에 붙는 공통 고지 문구를 쓰지 않는다', () => {
    for (const [slug, guide] of entries) {
      const all = [guide.situation, guide.tip ?? '', ...guide.mistakes].join(' ');
      expect(all, slug).not.toMatch(/참고용입니다|서버로 (보내지|전송되지) 않/);
    }
  });

  it('양식의 알아두세요(notes)와 같은 문장을 되풀이하지 않는다', () => {
    for (const [slug, guide] of entries) {
      const notes = getForm(slug)?.notes ?? [];
      for (const mistake of guide.mistakes) {
        expect(notes, slug).not.toContain(mistake);
      }
    }
  });
});
