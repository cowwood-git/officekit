import { describe, expect, it } from 'vitest';
import { buildConceptEntries } from '../src/lib/handwriting/concepts-index';
import { HIGH_RISK_SOURCES } from '../src/lib/handwriting/sources/high-risk';
import { CONCEPTS, GRADES, TOPICS } from '../src/lib/handwriting/topics-static';

describe('개념 메타데이터', () => {
  for (const grade of GRADES) {
    it(`${grade}학년 260주제에 개념 메타데이터가 빠짐없이 붙는다`, () => {
      const topics = TOPICS[grade];
      const concepts = CONCEPTS[grade];
      expect(topics).toHaveLength(260);
      expect(Object.keys(concepts)).toHaveLength(topics.length);

      for (const topic of topics) {
        expect(concepts[topic.title], `${grade}학년: ${topic.title}`).toBeDefined();
        expect(topic.concept?.conceptId, `${grade}학년: ${topic.title}`).toBeTruthy();
      }
      expect(new Set(topics.map((topic) => topic.concept?.conceptId)).size).toBe(topics.length);
    });

    it(`${grade}학년 개념의 필수 필드와 conceptId 형식이 맞다`, () => {
      const values = Object.values(CONCEPTS[grade]);
      for (const item of values) {
        expect(item.conceptId).toMatch(/^[a-z]+\.[gm]\d\.[a-z0-9.-]+$/);
        expect(item.unit.length).toBeGreaterThan(0);
        expect(item.source.length).toBeGreaterThan(0);
        expect(item.sourceUrl).toMatch(/^https:\/\//);
        expect(item.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (item.misconception !== undefined) {
          expect(item.misconception.length).toBeGreaterThan(0);
        }
      }
      expect(new Set(values.map((item) => item.conceptId)).size).toBe(values.length);
    });
  }
});

describe('개념 검색 목록', () => {
  const entries = buildConceptEntries(TOPICS, CONCEPTS);

  it('모든 문장이 단원 출처를 기본으로 갖는다', () => {
    const sentences = Object.values(TOPICS).flatMap((topics) =>
      topics.flatMap((topic) => topic.sentences),
    );
    expect(sentences.length).toBeGreaterThan(8000);
    expect(sentences.every((sentence) => Boolean(sentence.source))).toBe(true);
  });

  it('고위험 문장 29개에 더 구체적인 출처가 붙는다', () => {
    const byId = new Map(
      Object.values(TOPICS).flatMap((topics) => topics.map((topic) => [topic.id, topic])),
    );
    expect(Object.keys(HIGH_RISK_SOURCES)).toHaveLength(29);
    for (const [key, note] of Object.entries(HIGH_RISK_SOURCES)) {
      const at = key.lastIndexOf(':');
      const topic = byId.get(key.slice(0, at));
      expect(topic, key).toBeDefined();
      const sentence = topic?.sentences[Number(key.slice(at + 1))];
      expect(sentence, key).toBeDefined();
      expect(sentence?.source).toBe(note.text);
      if (note.url) expect(note.url).toMatch(/^https:\/\//);
    }
  });

  it('같은 제목의 다른 학년이 정확히 연결된다', () => {
    const byId = new Map(entries.map((entry) => [entry.topicId, entry]));
    const withRelated = entries.filter((entry) => entry.related.length > 0);
    expect(withRelated.length).toBeGreaterThan(0);
    for (const entry of withRelated) {
      for (const related of entry.related) {
        expect(related.grade).not.toBe(entry.grade);
        expect(byId.has(related.topicId)).toBe(true);
      }
    }
    const spacing = entries.filter((entry) => entry.title === '띄어쓰기');
    expect(spacing.length).toBeGreaterThan(1);
    expect(spacing.every((entry) => entry.related.length > 0)).toBe(true);
  });

  it('2,340개 개념을 학년·과목·단원·주제 id와 함께 펼친다', () => {
    expect(entries).toHaveLength(2340);
    expect(new Set(entries.map((entry) => entry.conceptId)).size).toBe(entries.length);
    expect(
      entries.every((entry) =>
        entry.topicId.startsWith(entry.grade >= 7 ? `m${entry.grade - 6}-` : `g${entry.grade}-`),
      ),
    ).toBe(true);
    expect(entries.every((entry) => entry.week >= 1 && entry.week <= 52)).toBe(true);
    expect(entries.every((entry) => entry.day >= 0 && entry.day < 5)).toBe(true);
  });
});
