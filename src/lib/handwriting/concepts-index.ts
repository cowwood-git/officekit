import { gradeLabel } from './schedule';
import type { ConceptMeta, Grade, Topic } from './types';

export interface ConceptRelated {
  readonly grade: Grade;
  readonly gradeLabel: string;
  readonly title: string;
  readonly topicId: string;
}

/** 개념 검색 화면이 쓰는 평평한 목록. */
export interface ConceptEntry {
  readonly conceptId: string;
  readonly title: string;
  readonly grade: Grade;
  readonly gradeLabel: string;
  readonly subject: string;
  readonly unit: string;
  readonly source: string;
  readonly sourceUrl?: string;
  readonly misconception?: string;
  readonly topicId: string;
  readonly week: number;
  readonly day: number;
  /** 같은 제목으로 다른 학년에 있는 주제. */
  readonly related: readonly ConceptRelated[];
}

/**
 * 학년별 주제와 개념 메타데이터를 한 줄짜리 검색 목록으로 펼친다.
 * 주제 순서는 `weekly()`가 만든 순서(월·화·수·목·금)를 그대로 쓴다.
 */
export function buildConceptEntries(
  topicsByGrade: Readonly<Record<Grade, readonly Topic[]>>,
  conceptsByGrade: Readonly<Record<Grade, Readonly<Record<string, ConceptMeta>>>>,
): ConceptEntry[] {
  const base: Omit<ConceptEntry, 'related'>[] = [];
  for (const grade of Object.keys(topicsByGrade)
    .map(Number)
    .sort((a, b) => a - b) as Grade[]) {
    const topics = topicsByGrade[grade] ?? [];
    const concepts = conceptsByGrade[grade] ?? {};
    topics.forEach((topic, index) => {
      const concept = topic.concept ?? concepts[topic.title];
      if (!concept) return;
      base.push({
        conceptId: concept.conceptId,
        title: topic.title,
        grade,
        gradeLabel: gradeLabel(grade),
        subject: topic.subject,
        unit: concept.unit,
        source: concept.source,
        sourceUrl: concept.sourceUrl,
        misconception: concept.misconception,
        topicId: topic.id,
        week: Math.floor(index / 5) + 1,
        day: index % 5,
      });
    });
  }

  // 같은 제목만 학년 간 연결로 인정한다. 개념 ID 꼬리만 맞추면 오탐이 많다.
  const normalize = (title: string): string =>
    title.replace(/[\s.,!?'"“”‘’()[\]·…~-]/g, '').toLowerCase();
  const groups = new Map<string, typeof base>();
  for (const entry of base) {
    const key = normalize(entry.title);
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  }

  return base.map((entry) => ({
    ...entry,
    related: (groups.get(normalize(entry.title)) ?? [])
      .filter((item) => item.grade !== entry.grade)
      .sort((a, b) => a.grade - b.grade)
      .slice(0, 6)
      .map((item) => ({
        grade: item.grade,
        gradeLabel: item.gradeLabel,
        title: item.title,
        topicId: item.topicId,
      })),
  }));
}
