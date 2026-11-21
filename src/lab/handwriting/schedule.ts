import type { Grade, Sentence, Topic } from './types';

/** 평일 5일은 주제 공부, 토요일은 그 주 받아쓰기 시험. */
export const DAYS_PER_WEEK = 5;
export const PAGES_PER_WEEK = DAYS_PER_WEEK + 1;
const WEEKDAYS = ['월', '화', '수', '목', '금'] as const;

/**
 * 복습 간격(공부한 날 수 기준). 에빙하우스 망각 곡선처럼 배운 직후에 가장 많이 잊으므로
 * 처음엔 짧게, 점점 길게 다시 떠올리게 한다(간격 효과, Cepeda 외 2006·2008).
 * 복습은 다시 읽기가 아니라 빈칸을 채우는 인출 연습으로 한다(Roediger & Karpicke 2006).
 */
export const REVIEW_GAPS: Readonly<Record<Grade, readonly number[]>> = {
  4: [1, 3, 7, 14],
  6: [1, 3, 7, 14, 30],
};
export const REVIEW_COUNT: Readonly<Record<Grade, number>> = { 4: 4, 6: 6 };

export type Density = 'normal' | 'light';

export interface ReviewItem {
  readonly before: string;
  readonly blank: string;
  readonly after: string;
  /** 며칠(공부한 날) 전에 배운 문장인지. 0은 시험 장의 '이번 주'. */
  readonly ago: number;
  readonly topic: string;
}

export interface DailyPage {
  readonly kind: 'daily';
  readonly grade: Grade;
  readonly week: number;
  readonly weekday: string;
  /** 0부터 센 공부한 날. */
  readonly day: number;
  readonly topic: Topic;
  readonly sentences: readonly Sentence[];
  readonly reviews: readonly ReviewItem[];
}

export interface TestPage {
  readonly kind: 'test';
  readonly grade: Grade;
  readonly week: number;
  readonly dictation: readonly string[];
  readonly reviews: readonly ReviewItem[];
}

export type StudyPage = DailyPage | TestPage;

export function splitBlank(sentence: Sentence): { before: string; after: string } {
  const at = sentence.text.indexOf(sentence.blank);
  if (at < 0) throw new Error(`빈칸 낱말이 문장에 없습니다: ${sentence.text}`);
  return {
    before: sentence.text.slice(0, at),
    after: sentence.text.slice(at + sentence.blank.length),
  };
}

function reviewItem(topic: Topic, index: number, ago: number): ReviewItem {
  const sentence = topic.sentences[index];
  if (!sentence) throw new Error(`${topic.id}에 ${index}번 문장이 없습니다.`);
  return { ...splitBlank(sentence), blank: sentence.blank, ago, topic: topic.title };
}

/** 그날의 복습 문항. 간격에 맞는 주제를 먼저 고르고, 앞쪽 날처럼 모자라면 최근 주제로 채운다. */
export function dailyReviews(topics: readonly Topic[], day: number, grade: Grade): ReviewItem[] {
  const target = REVIEW_COUNT[grade];
  const used = new Set<string>();
  const picked: ReviewItem[] = [];

  const take = (ago: number): boolean => {
    const topic = topics[day - ago];
    if (!topic || ago <= 0) return false;
    const count = topic.sentences.length;
    for (let step = 0; step < count; step++) {
      const index = (day + ago + step) % count;
      const key = `${day - ago}:${index}`;
      if (used.has(key)) continue;
      used.add(key);
      picked.push(reviewItem(topic, index, ago));
      return true;
    }
    return false;
  };

  for (const gap of REVIEW_GAPS[grade]) {
    if (picked.length < target) take(gap);
  }
  let progress = true;
  while (picked.length < target && progress) {
    progress = false;
    for (let ago = 1; ago <= day && picked.length < target; ago++) {
      if (take(ago)) progress = true;
    }
  }
  return picked.sort((a, b) => a.ago - b.ago);
}

export function weekCount(topics: readonly Topic[]): number {
  return Math.floor(topics.length / DAYS_PER_WEEK);
}

export function buildPage(
  grade: Grade,
  topics: readonly Topic[],
  pageIndex: number,
  density: Density = 'normal',
): StudyPage {
  const week = Math.floor(pageIndex / PAGES_PER_WEEK);
  const slot = pageIndex % PAGES_PER_WEEK;
  if (pageIndex < 0 || week >= weekCount(topics)) {
    throw new RangeError(`${grade}학년에 ${pageIndex + 1}번째 장이 없습니다.`);
  }

  if (slot < DAYS_PER_WEEK) {
    const day = week * DAYS_PER_WEEK + slot;
    const topic = topics[day];
    if (!topic) throw new RangeError(`${day + 1}일째 주제가 없습니다.`);
    return {
      kind: 'daily',
      grade,
      week,
      weekday: WEEKDAYS[slot] ?? '',
      day,
      topic,
      sentences: density === 'light' ? topic.sentences.slice(0, 2) : topic.sentences,
      reviews: dailyReviews(topics, day, grade),
    };
  }

  const weekTopics = topics.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK);
  const dictation = weekTopics.map((topic, i) => {
    const sentence = topic.sentences[(week + i) % topic.sentences.length];
    if (!sentence) throw new Error(`${topic.id} 받아쓰기 문장이 없습니다.`);
    return sentence.text;
  });
  // 받아쓰기로 쓴 문장과 겹치지 않게 다음 문장을 빈칸으로 낸다.
  const reviews = weekTopics.map((topic, i) =>
    reviewItem(topic, (week + i + 1) % topic.sentences.length, 0),
  );
  return { kind: 'test', grade, week, dictation, reviews };
}

export function pageLabels(topics: readonly Topic[]): string[] {
  const labels: string[] = [];
  for (let week = 0; week < weekCount(topics); week++) {
    for (let slot = 0; slot < DAYS_PER_WEEK; slot++) {
      const topic = topics[week * DAYS_PER_WEEK + slot];
      labels.push(`${week + 1}주 ${WEEKDAYS[slot]}요일 — ${topic?.title ?? ''}`);
    }
    labels.push(`${week + 1}주 토요일 — 받아쓰기 시험`);
  }
  return labels;
}
