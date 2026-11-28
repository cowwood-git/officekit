import type { Grade, Sentence, Topic } from './types';

/** 평일 5일은 주제 공부, 토요일은 그 주 받아쓰기 시험, 일요일은 오래된 주제 복습. */
export const DAYS_PER_WEEK = 5;
export const PAGES_PER_WEEK = 7;
const WEEKDAYS = ['월', '화', '수', '목', '금'] as const;

export const gradeLabel = (grade: Grade): string =>
  grade >= 7 ? `중학교 ${grade - 6}학년` : `초등 ${grade}학년`;

/**
 * 복습 간격(공부한 날 수 기준). 에빙하우스 망각 곡선처럼 배운 직후에 가장 많이 잊으므로
 * 처음엔 짧게, 점점 길게 다시 떠올리게 한다(간격 효과, Cepeda 외 2006·2008).
 * 복습은 다시 읽기가 아니라 빈칸을 채우는 인출 연습으로 한다(Roediger & Karpicke 2006).
 * 저학년은 한 장에 담을 수 있는 양이 적어 간격과 문항 수를 줄인다.
 */
export const REVIEW_GAPS: Readonly<Record<Grade, readonly number[]>> = {
  1: [1, 3, 7],
  2: [1, 3, 7],
  3: [1, 3, 7, 14],
  4: [1, 3, 7, 14],
  5: [1, 3, 7, 14, 30],
  6: [1, 3, 7, 14, 30],
  7: [1, 3, 7, 14, 30, 60],
  8: [1, 3, 7, 14, 30, 60],
  9: [1, 3, 7, 14, 30, 60],
};
export const REVIEW_COUNT: Readonly<Record<Grade, number>> = {
  1: 3,
  2: 3,
  3: 4,
  4: 4,
  5: 5,
  6: 5,
  7: 6,
  8: 6,
  9: 6,
};
/** 일요일 장기 복습 간격. 평일 간격보다 길게 잡아 오래된 주제를 다시 꺼낸다. */
export const SUNDAY_GAPS: readonly number[] = [10, 20, 40, 60, 90, 120];
/** 일요일 복습 문항 수(이번 주 5문항 포함). 저학년은 한 장 분량에 맞춰 줄인다. */
export const SUNDAY_COUNT: Readonly<Record<Grade, number>> = {
  1: 7,
  2: 7,
  3: 8,
  4: 8,
  5: 10,
  6: 10,
  7: 12,
  8: 12,
  9: 12,
};

export type Density = 'normal' | 'light';

export interface ReviewItem {
  readonly before: string;
  readonly blank: string;
  readonly after: string;
  /** 며칠(공부한 날) 전에 배운 문장인지. 0은 '이번 주'. */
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

export interface SundayPage {
  readonly kind: 'sunday';
  readonly grade: Grade;
  readonly week: number;
  readonly reviews: readonly ReviewItem[];
  /** 이번 주 주제 제목. 가장 기억에 남는 것을 골라 한 문장 쓰기. */
  readonly titles: readonly string[];
}

/** 금요일 운영 방식. 새 주제를 하거나, 이번 주 문장으로 짧은 글을 쓴다. */
export type FridayMode = 'topic' | 'writing';

export interface WritingPage {
  readonly kind: 'writing';
  readonly grade: Grade;
  readonly week: number;
  /** 이번 주 5주제. 문장 은행으로 쓴다. */
  readonly topics: readonly Topic[];
}

export type StudyPage = DailyPage | TestPage | SundayPage | WritingPage;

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

/**
 * `day`(그날 공부할 날 번호) 기준으로 복습 문항을 고른다. 간격에 맞는 주제를 먼저 고르고,
 * 앞쪽 날처럼 모자라면 `fillFrom`일 전부터 최근 주제로 채운다.
 */
function pickReviews(
  topics: readonly Topic[],
  day: number,
  gaps: readonly number[],
  target: number,
  fillFrom: number,
  used: Set<string> = new Set(),
): ReviewItem[] {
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

  for (const gap of gaps) {
    if (picked.length < target) take(gap);
  }
  let progress = true;
  while (picked.length < target && progress) {
    progress = false;
    for (let ago = fillFrom; ago <= day && picked.length < target; ago++) {
      if (take(ago)) progress = true;
    }
  }
  return picked.sort((a, b) => a.ago - b.ago);
}

export function dailyReviews(topics: readonly Topic[], day: number, grade: Grade): ReviewItem[] {
  return pickReviews(topics, day, REVIEW_GAPS[grade], REVIEW_COUNT[grade], 1);
}

export function weekCount(topics: readonly Topic[]): number {
  return Math.floor(topics.length / DAYS_PER_WEEK);
}

/** 그 주 토요일 받아쓰기로 쓰는 문장 번호(주제마다). 일요일 복습은 이것과 다른 문장을 쓴다. */
const dictationIndex = (week: number, i: number, count: number): number => (week + i) % count;

export function buildPage(
  grade: Grade,
  topics: readonly Topic[],
  pageIndex: number,
  density: Density = 'normal',
  friday: FridayMode = 'topic',
): StudyPage {
  const week = Math.floor(pageIndex / PAGES_PER_WEEK);
  const slot = pageIndex % PAGES_PER_WEEK;
  if (pageIndex < 0 || week >= weekCount(topics)) {
    throw new RangeError(`${gradeLabel(grade)}에 ${pageIndex + 1}번째 장이 없습니다.`);
  }
  const weekTopics = topics.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK);

  if (slot === DAYS_PER_WEEK - 1 && friday === 'writing') {
    return { kind: 'writing', grade, week, topics: weekTopics };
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

  if (slot === DAYS_PER_WEEK) {
    const dictation = weekTopics.map((topic, i) => {
      const sentence = topic.sentences[dictationIndex(week, i, topic.sentences.length)];
      if (!sentence) throw new Error(`${topic.id} 받아쓰기 문장이 없습니다.`);
      return sentence.text;
    });
    // 받아쓰기로 쓴 문장과 겹치지 않게 다음 문장을 빈칸으로 낸다.
    const reviews = weekTopics.map((topic, i) =>
      reviewItem(
        topic,
        (dictationIndex(week, i, topic.sentences.length) + 1) % topic.sentences.length,
        0,
      ),
    );
    return { kind: 'test', grade, week, dictation, reviews };
  }

  // 일요일: 오래된 주제를 긴 간격으로 다시 꺼내고, 이번 주 주제는 토요일과 다른 문장으로 한 번 더.
  const nextDay = (week + 1) * DAYS_PER_WEEK;
  const used = new Set<string>();
  const thisWeek = weekTopics.map((topic, i) => {
    const index = (dictationIndex(week, i, topic.sentences.length) + 2) % topic.sentences.length;
    used.add(`${week * DAYS_PER_WEEK + i}:${index}`);
    return reviewItem(topic, index, 0);
  });
  const older = pickReviews(
    topics,
    nextDay,
    SUNDAY_GAPS,
    SUNDAY_COUNT[grade] - thisWeek.length,
    DAYS_PER_WEEK + 1,
    used,
  );
  return {
    kind: 'sunday',
    grade,
    week,
    reviews: [...thisWeek, ...older.sort((a, b) => b.ago - a.ago)],
    titles: weekTopics.map((topic) => topic.title),
  };
}

/** 달력·목록에 보일 짧은 이름. 데이터가 없는 장이면 null. */
export function pageLabel(
  topics: readonly Topic[],
  pageIndex: number,
  friday: FridayMode = 'topic',
): string | null {
  const week = Math.floor(pageIndex / PAGES_PER_WEEK);
  const slot = pageIndex % PAGES_PER_WEEK;
  if (pageIndex < 0 || week >= weekCount(topics)) return null;
  if (slot === DAYS_PER_WEEK) return '받아쓰기 시험';
  if (slot === DAYS_PER_WEEK + 1) return '일요 복습';
  if (slot === DAYS_PER_WEEK - 1 && friday === 'writing') return '문장 잇기';
  return topics[week * DAYS_PER_WEEK + slot]?.title ?? null;
}

export function pageCount(topics: readonly Topic[]): number {
  return weekCount(topics) * PAGES_PER_WEEK;
}
