import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getForm } from '@/data/forms';
import { GUIDES } from '@/data/guides';
import { getTool } from '@/data/tools';

const pageDir = join(process.cwd(), 'src/pages/guides');
const pages = readdirSync(pageDir)
  .filter((name) => name.endsWith('.astro') && name !== 'index.astro')
  .map((name) => name.replace(/\.astro$/, ''));

describe('가이드 글', () => {
  it('목록과 본문 파일이 1:1이다', () => {
    expect([...pages].sort()).toEqual(GUIDES.map((guide) => guide.slug).sort());
  });

  it('이어지는 도구·양식이 실제로 있다', () => {
    for (const guide of GUIDES) {
      for (const slug of guide.tools)
        expect(getTool(slug), `${guide.slug} → ${slug}`).toBeDefined();
      for (const slug of guide.forms)
        expect(getForm(slug), `${guide.slug} → ${slug}`).toBeDefined();
    }
  });

  it('법·세금 글은 출처가 있고, 날짜 형식이 맞다', () => {
    for (const guide of GUIDES) {
      expect(guide.published, guide.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.updated >= guide.published, guide.slug).toBe(true);
      if (guide.legal) expect(guide.sources.length, guide.slug).toBeGreaterThan(0);
    }
  });

  it('제목·설명이 겹치지 않는다', () => {
    const titles = new Set(GUIDES.map((guide) => guide.title));
    const descriptions = new Set(GUIDES.map((guide) => guide.description));
    expect(titles.size).toBe(GUIDES.length);
    expect(descriptions.size).toBe(GUIDES.length);
  });
});
