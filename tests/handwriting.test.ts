import { describe, expect, it } from 'vitest';
import {
  addDays,
  mondayOf,
  monthGrid,
  pageIndexFor,
  weekdayIndex,
} from '../src/lib/handwriting/calendar';
import { layoutCells } from '../src/lib/handwriting/cells';
import { CONTENT_WIDTH_MM, layoutStyle, sheetLayout } from '../src/lib/handwriting/layout';
import {
  buildPage,
  DAYS_PER_WEEK,
  dailyReviews,
  PAGES_PER_WEEK,
  pageCount,
  pageLabel,
  REVIEW_COUNT,
  REVIEW_GAPS,
  SUNDAY_COUNT,
} from '../src/lib/handwriting/schedule';
import { loadTopics } from '../src/lib/handwriting/topics';
import { GRADES, TOPICS } from '../src/lib/handwriting/topics-static';
import type { Grade } from '../src/lib/handwriting/types';

describe('칸 배치', () => {
  it('띄어쓰기는 빈칸 하나, 줄 첫머리 빈칸은 두지 않는다', () => {
    const rows = layoutCells('물이 얼면 부피가 늘어나요.', 20);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.slice(0, 6)).toEqual(['물', '이', '', '얼', '면', '']);
  });

  it('줄 끝에 다 안 들어가는 어절은 자르지 않고 다음 줄로 넘긴다', () => {
    const rows = layoutCells('가나다 라마바사', 6);
    expect(rows).toEqual([
      ['가', '나', '다', '', '', ''],
      ['라', '마', '바', '사', '', ''],
    ]);
  });

  it('줄을 정확히 채우는 어절은 그 줄에 넣는다', () => {
    expect(layoutCells('가나 다라마', 6)).toEqual([['가', '나', '', '다', '라', '마']]);
  });
});

describe('주제 데이터', () => {
  for (const grade of GRADES) {
    const topics = TOPICS[grade];

    it(`${grade}학년은 52주치 주제가 있고 id가 겹치지 않는다`, () => {
      expect(topics).toHaveLength(52 * DAYS_PER_WEEK);
      expect(new Set(topics.map((topic) => topic.id)).size).toBe(topics.length);
      expect(new Set(topics.map((topic) => topic.title)).size).toBe(topics.length);
    });

    it(`${grade}학년 문장은 빈칸 낱말을 정확히 한 번 담고, 그 학년 칸 두 줄 안에 들어간다`, () => {
      const problems: string[] = [];
      const { perRow } = sheetLayout(grade);
      for (const topic of topics) {
        if (topic.sentences.length < 3 || topic.sentences.length > 4) {
          problems.push(`${topic.id}: 문장 ${topic.sentences.length}개`);
        }
        for (const { text, blank } of topic.sentences) {
          const first = text.indexOf(blank);
          if (first < 0 || first !== text.lastIndexOf(blank)) {
            problems.push(`${topic.id}: 빈칸 '${blank}'가 한 번만 나와야 함 — ${text}`);
          }
          if (/\s/.test(blank)) problems.push(`${topic.id}: 빈칸에 띄어쓰기 — ${blank}`);
          const rows = layoutCells(text, perRow).length;
          if (rows > 2) problems.push(`${topic.id}: ${rows}줄 — ${text}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
});

describe('하루 한 장 일정', () => {
  const topics = TOPICS[4];

  it('한 주는 평일 5장 + 토요일 시험 + 일요일 복습, 7장이다', () => {
    expect(pageCount(topics)).toBe(52 * PAGES_PER_WEEK);
    expect(pageCount(TOPICS[5])).toBe(52 * PAGES_PER_WEEK);
    expect(pageCount(TOPICS[1])).toBe(52 * PAGES_PER_WEEK);
    expect(pageLabel(topics, 0)).toBe(topics[0]?.title);
    expect(pageLabel(topics, 5)).toBe('받아쓰기 시험');
    expect(pageLabel(topics, 6)).toBe('일요 복습');
    expect(pageLabel(topics, 7)).toBe(topics[5]?.title);
    expect(pageLabel(topics, -1)).toBeNull();
    expect(pageLabel(topics, pageCount(topics))).toBeNull();
    expect(buildPage(4, topics, 5).kind).toBe('test');
    expect(buildPage(4, topics, 6).kind).toBe('sunday');
  });

  it('금요일을 문장 잇기로 바꾸면 새 주제 대신 쓰기 장이 된다', () => {
    const page = buildPage(5, TOPICS[5], 4, 'normal', 'writing');
    if (page.kind !== 'writing') throw new Error('쓰기 장이어야 함');
    expect(page.topics).toHaveLength(DAYS_PER_WEEK);
    expect(pageLabel(TOPICS[5], 4, 'writing')).toBe('문장 잇기');
    expect(pageLabel(TOPICS[5], 4)).toBe(TOPICS[5][4]?.title);
  });

  it('5학년은 월 과학·화 사회·수 국어·목 수학(생활)·금 역사 순이다', () => {
    const week = TOPICS[5].slice(5, 10).map((topic) => topic.subject);
    expect(week).toEqual(['과학', '사회', '국어', '수학', '역사']);
    expect(TOPICS[5][2 * DAYS_PER_WEEK + 3]?.subject).toBe('생활');
  });

  it('첫날은 복습이 없고, 이후에는 지난 주제만 복습한다', () => {
    expect(dailyReviews(topics, 0, 4)).toEqual([]);
    for (let day = 1; day < topics.length; day++) {
      for (const item of dailyReviews(topics, day, 4)) {
        expect(item.ago).toBeGreaterThan(0);
        expect(item.ago).toBeLessThanOrEqual(day);
      }
    }
  });

  it('주제가 쌓이면 학년별 복습 문항 수를 채우고 간격을 지킨다', () => {
    expect(dailyReviews(topics, 15, 4).map((item) => item.ago)).toEqual([1, 3, 7, 14]);
    expect(dailyReviews(TOPICS[1], 15, 1).map((item) => item.ago)).toEqual([1, 3, 7]);
    expect(dailyReviews(TOPICS[1], 15, 1)).toHaveLength(REVIEW_COUNT[1]);
    const g7 = dailyReviews(TOPICS[7], 100, 7);
    expect(g7).toHaveLength(REVIEW_COUNT[7]);
    expect(g7.map((item) => item.ago)).toEqual([...REVIEW_GAPS[7]]);
  });

  it('같은 날 같은 문장을 두 번 복습하지 않는다', () => {
    for (const grade of GRADES) {
      for (let page = 0; page < pageCount(TOPICS[grade]); page++) {
        const built = buildPage(grade, TOPICS[grade], page);
        const keys = (built.kind === 'writing' ? [] : built.reviews).map(
          (item) => `${item.before}${item.blank}${item.after}`,
        );
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
  });

  it('토요일 시험은 그 주 주제마다 받아쓰기 1문장과 빈칸 1문항을 낸다', () => {
    const page = buildPage(6, TOPICS[6], PAGES_PER_WEEK + 5);
    if (page.kind !== 'test') throw new Error('시험 장이어야 함');
    expect(page.dictation).toHaveLength(DAYS_PER_WEEK);
    expect(page.reviews).toHaveLength(DAYS_PER_WEEK);
    for (const [i, review] of page.reviews.entries()) {
      expect(page.dictation[i]).not.toBe(`${review.before}${review.blank}${review.after}`);
    }
  });

  it('일요일은 이번 주 5문항 + 오래된 주제로 복습을 채우고 토요일 문장과 겹치지 않는다', () => {
    const week = 20;
    const sunday = buildPage(5, TOPICS[5], week * PAGES_PER_WEEK + 6);
    const saturday = buildPage(5, TOPICS[5], week * PAGES_PER_WEEK + 5);
    if (sunday.kind !== 'sunday' || saturday.kind !== 'test') throw new Error('주말 장이어야 함');
    expect(sunday.reviews).toHaveLength(SUNDAY_COUNT[5]);
    expect(sunday.titles).toHaveLength(DAYS_PER_WEEK);
    const thisWeek = sunday.reviews.filter((item) => item.ago === 0);
    expect(thisWeek).toHaveLength(DAYS_PER_WEEK);
    expect(sunday.reviews.filter((item) => item.ago > DAYS_PER_WEEK)).toHaveLength(
      SUNDAY_COUNT[5] - DAYS_PER_WEEK,
    );
    const used = new Set([
      ...saturday.dictation,
      ...saturday.reviews.map((item) => `${item.before}${item.blank}${item.after}`),
    ]);
    for (const item of thisWeek)
      expect(used.has(`${item.before}${item.blank}${item.after}`)).toBe(false);
  });

  it('첫 주 일요일도 이번 주 문항은 채운다', () => {
    const sunday = buildPage(4, topics, 6);
    if (sunday.kind !== 'sunday') throw new Error('일요일 장이어야 함');
    expect(sunday.reviews.filter((item) => item.ago === 0)).toHaveLength(DAYS_PER_WEEK);
  });

  it('가볍게 하면 새 문장은 2개로 줄지만 복습은 그대로다', () => {
    const normal = buildPage(4, topics, 9);
    const light = buildPage(4, topics, 9, 'light');
    if (normal.kind !== 'daily' || light.kind !== 'daily') throw new Error('평일 장이어야 함');
    expect(light.sentences).toHaveLength(2);
    expect(light.reviews).toEqual(normal.reviews);
  });

  it('범위를 벗어난 장은 오류를 낸다', () => {
    expect(() => buildPage(4, topics, pageCount(topics))).toThrow(RangeError);
    expect(() => buildPage(4, topics, -1)).toThrow(RangeError);
  });
});

describe('달력', () => {
  it('요일은 월요일을 0으로 센다', () => {
    expect(weekdayIndex('2026-11-23')).toBe(0);
    expect(weekdayIndex('2026-11-29')).toBe(6);
    expect(mondayOf('2026-11-26')).toBe('2026-11-23');
  });

  it('시작일이 속한 주 월요일이 0번 장이다', () => {
    expect(pageIndexFor('2026-11-25', '2026-11-23')).toBe(0);
    expect(pageIndexFor('2026-11-25', '2026-11-29')).toBe(6);
    expect(pageIndexFor('2026-11-25', '2026-11-30')).toBe(7);
    expect(pageIndexFor('2026-11-25', '2026-11-22')).toBe(-1);
  });

  it('달·해를 넘어가도 날짜를 정확히 센다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(pageIndexFor('2026-01-05', '2027-01-04')).toBe(364);
  });

  it('달력 표는 월요일에 시작해 일요일에 끝나는 온전한 주들이다', () => {
    const days = monthGrid('2026-11-15');
    expect(days[0]).toBe('2026-10-26');
    expect(days.at(-1)).toBe('2026-12-06');
    expect(days.length % 7).toBe(0);
  });
});

describe('학년별 칸 규격', () => {
  it('초1~2는 10mm·18칸, 초3부터는 8mm·22칸이다', () => {
    expect(sheetLayout(1)).toMatchObject({ cellMm: 10, perRow: 18, guide: 'cross' });
    expect(sheetLayout(2)).toMatchObject({ cellMm: 10, perRow: 18, guide: 'cross' });
    expect(sheetLayout(3)).toMatchObject({ cellMm: 8, perRow: 22, guide: 'cross' });
    for (const grade of [4, 5, 6, 7, 8, 9] as const) {
      expect(sheetLayout(grade)).toMatchObject({ cellMm: 8, perRow: 22, guide: 'faint' });
    }
  });

  it('학년이 올라갈수록 칸이 작아지고 한 줄에 더 많이 들어간다', () => {
    for (let i = 1; i < GRADES.length; i++) {
      const prev = sheetLayout(GRADES[i - 1] as Grade);
      const next = sheetLayout(GRADES[i] as Grade);
      expect(next.cellMm).toBeLessThanOrEqual(prev.cellMm);
      expect(next.perRow).toBeGreaterThanOrEqual(prev.perRow);
    }
  });

  it('어느 학년이든 한 줄이 A4 본문 폭 안에 들어간다', () => {
    for (const grade of GRADES) {
      const { cellMm, perRow } = sheetLayout(grade);
      expect(cellMm * perRow).toBeLessThanOrEqual(CONTENT_WIDTH_MM);
    }
  });

  it('글씨 크기는 칸에 비례한다', () => {
    expect(layoutStyle(sheetLayout(1))).toContain('--glyph:7.3mm');
    expect(layoutStyle(sheetLayout(4))).toContain('--glyph:5.9mm');
    expect(layoutStyle(sheetLayout(5))).toContain('--glyph:5.9mm');
  });
});

describe('학년별 동적 불러오기', () => {
  for (const grade of GRADES) {
    it(`${grade}학년 1년치만 불러오고 id가 겹치지 않는다`, async () => {
      const topics = await loadTopics(grade);
      expect(topics).toHaveLength(52 * DAYS_PER_WEEK);
      expect(new Set(topics.map((topic) => topic.id)).size).toBe(topics.length);
      expect(topics.every((topic) => topic.concept)).toBe(true);
      expect(
        topics.every((topic) => topic.id.startsWith(grade >= 7 ? `m${grade - 6}-` : `g${grade}-`)),
      ).toBe(true);
    });
  }
});
