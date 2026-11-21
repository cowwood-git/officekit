import { describe, expect, it } from 'vitest';
import { layoutCells, ROW_CELLS } from '../src/lab/handwriting/cells';
import {
  buildPage,
  DAYS_PER_WEEK,
  dailyReviews,
  PAGES_PER_WEEK,
  pageLabels,
  REVIEW_COUNT,
} from '../src/lab/handwriting/schedule';
import { GRADES, TOPICS } from '../src/lab/handwriting/topics';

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

    it(`${grade}학년은 4주치(평일 20일) 주제가 있다`, () => {
      expect(topics).toHaveLength(4 * DAYS_PER_WEEK);
      expect(new Set(topics.map((topic) => topic.id)).size).toBe(topics.length);
    });

    it(`${grade}학년 문장은 빈칸 낱말을 정확히 한 번 담고, 9mm 칸 두 줄 안에 들어간다`, () => {
      const problems: string[] = [];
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
          const rows = layoutCells(text, ROW_CELLS).length;
          if (rows > 2) problems.push(`${topic.id}: ${rows}줄 — ${text}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
});

describe('하루 한 장 일정', () => {
  const topics = TOPICS[4];

  it('한 주는 평일 5장 + 토요일 시험 1장이다', () => {
    const labels = pageLabels(topics);
    expect(labels).toHaveLength(4 * PAGES_PER_WEEK);
    expect(labels[5]).toContain('토요일');
    expect(buildPage(4, topics, 5).kind).toBe('test');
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

  it('주제가 쌓이면 학년별 복습 문항 수를 채우고 간격(1·3·7·14일)을 지킨다', () => {
    const reviews = dailyReviews(topics, 15, 4);
    expect(reviews).toHaveLength(REVIEW_COUNT[4]);
    expect(reviews.map((item) => item.ago)).toEqual([1, 3, 7, 14]);
  });

  it('같은 날 같은 문장을 두 번 복습하지 않는다', () => {
    for (const grade of GRADES) {
      for (let day = 0; day < TOPICS[grade].length; day++) {
        const keys = dailyReviews(TOPICS[grade], day, grade).map(
          (item) => `${item.before}${item.blank}${item.after}`,
        );
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
  });

  it('토요일 시험은 그 주 주제마다 받아쓰기 1문장과 빈칸 1문항을 낸다', () => {
    const page = buildPage(6, TOPICS[6], PAGES_PER_WEEK * 2 - 1);
    if (page.kind !== 'test') throw new Error('시험 장이어야 함');
    expect(page.dictation).toHaveLength(DAYS_PER_WEEK);
    expect(page.reviews).toHaveLength(DAYS_PER_WEEK);
    for (const [i, review] of page.reviews.entries()) {
      expect(page.dictation[i]).not.toBe(`${review.before}${review.blank}${review.after}`);
    }
  });

  it('가볍게 하면 새 문장은 2개로 줄지만 복습은 그대로다', () => {
    const normal = buildPage(4, topics, 9);
    const light = buildPage(4, topics, 9, 'light');
    if (normal.kind !== 'daily' || light.kind !== 'daily') throw new Error('평일 장이어야 함');
    expect(light.sentences).toHaveLength(2);
    expect(light.reviews).toEqual(normal.reviews);
  });

  it('범위를 벗어난 장은 오류를 낸다', () => {
    expect(() => buildPage(4, topics, 4 * PAGES_PER_WEEK)).toThrow(RangeError);
  });
});
