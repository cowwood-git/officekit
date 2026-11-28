import { describe, expect, it } from 'vitest';
import { layoutCells } from '../src/lib/handwriting/cells';
import { sheetLayout } from '../src/lib/handwriting/layout';
import type { Grade, RawTopic } from '../src/lib/handwriting/types';

/**
 * `data/*.ts` 원본을 파일 단위로 검사한다. 앱에 아직 등록하지 않은 학년 데이터도
 * 바로 잡아내려고 `topics-static.ts`가 아니라 파일을 직접 읽는다.
 */
const modules = import.meta.glob('../src/lib/handwriting/data/*.ts', { eager: true });

interface FileData {
  readonly file: string;
  readonly grade: Grade;
  readonly topics: readonly RawTopic[];
}

function gradeOf(file: string): Grade | null {
  const match = /(?:^|\/)([gm])(\d)-/.exec(file);
  if (!match) return null;
  const base = Number(match[2]);
  if (match[1] === 'g') return base >= 1 && base <= 6 ? (base as Grade) : null;
  return base >= 1 && base <= 3 ? ((base + 6) as Grade) : null;
}

const files: FileData[] = [];
for (const [file, module] of Object.entries(modules)) {
  const grade = gradeOf(file);
  if (!grade) continue;
  const topics = Object.values(module as Record<string, unknown>).find((value) =>
    Array.isArray(value),
  ) as readonly RawTopic[] | undefined;
  if (topics) files.push({ file: file.split('/').pop() ?? file, grade, topics });
}

/** 학년별 문장 길이 상한(칸 두 줄에 넣기 위한 느슨한 안전선). */
const MAX_CHARS: Readonly<Record<Grade, number>> = {
  1: 16,
  2: 20,
  3: 24,
  4: 27,
  5: 30,
  6: 30,
  7: 33,
  8: 33,
  9: 33,
};

/** 초1~4는 해요체로 쓴다. 문장 끝이 '-다.'로 끝나면 아이가 읽기에 딱딱하다. */
const POLITE = /(요|까|죠|네|지)[.?!]$/;

describe('글씨 공부 데이터 파일', () => {
  it('파일 이름에서 학년을 알아낸다', () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
    expect(files.every((item) => item.topics.length === 52)).toBe(true);
  });

  it('한 학년 안에서 제목과 문장이 겹치지 않는다', () => {
    for (const grade of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
      const group = files.filter((item) => item.grade === grade);
      if (group.length === 0) continue;
      const titles = group.flatMap((item) => item.topics.map((topic) => topic[0]));
      const texts = group.flatMap((item) =>
        item.topics.flatMap((topic) => topic[2].map((line) => line.split('|')[0] ?? '')),
      );
      expect(new Set(titles).size).toBe(titles.length);
      expect(new Set(texts).size).toBe(texts.length);
    }
  });

  it('검수에서 고친 알려진 오류가 다시 들어오지 않는다', () => {
    // 2026-11-21 지식 검수에서 확인한 오류. 같은 실수가 다시 들어오면 테스트가 막는다.
    const forbidden = [
      '국보 제1호',
      '축척이 작을수록',
      '볼록렌즈는 멀리 있는 물체를 크게',
      '값은 [갑]으로',
      '계시다고',
      '음절 수가 줄어든다',
      '좋다가 조타로',
      '배는 과일이 되기도',
      '허리를 굽혀 함께',
      '무궁화 잎은 한 마디에서 여러 장',
      '증발산이라고',
      '택시와 버스는 정해진',
      '학교의 교는 가르칠 교',
      '해와 달이 빛을 잃자 다시',
      '페르시아는 서아시아를 처음',
      '유럽 연합은 같은 화폐인 유로',
      '분수를 자연수로 나누면 몫은 더 작아진다',
      '지방 선거는 1995년부터',
      '지진의 세기를 나타내는',
      '거울에 비친 상은 좌우가',
      '할인율을 곱해서',
      '낱말은 뜻을 가진 가장 작은',
      '꽃은 꼬치로',
      'ㅁ받침은 엄마와 밥',
      'ㄷ받침은 곧과 낫',
      '빌린 돈에는 반드시 이자',
    ];
    const texts = files.flatMap((item) =>
      item.topics.flatMap((topic) => [
        topic[1],
        ...topic[2].map((line) => line.split('|')[0] ?? ''),
      ]),
    );
    expect(forbidden.filter((phrase) => texts.some((text) => text.includes(phrase)))).toEqual([]);
  });

  it('학년이 달라도 같은 문장을 그대로 다시 쓰지 않는다', () => {
    // 띄어쓰기·따옴표만 다른 문장도 같은 문장으로 본다.
    const normalize = (text: string): string => text.replace(/[\s\p{P}\p{S}]/gu, '');
    const texts = files.flatMap((item) =>
      item.topics.flatMap((topic) => topic[2].map((line) => normalize(line.split('|')[0] ?? ''))),
    );
    expect(new Set(texts).size).toBe(texts.length);
  });

  for (const { file, grade, topics } of files) {
    describe(file, () => {
      const { perRow } = sheetLayout(grade);

      it('52주제이고 제목이 겹치지 않는다', () => {
        expect(topics).toHaveLength(52);
        const titles = topics.map((topic) => topic[0]);
        expect(titles.every((title) => title.trim().length > 0)).toBe(true);
        expect(new Set(titles).size).toBe(titles.length);
      });

      it('주제마다 문장 3~4개와 한 줄 더 알기가 있다', () => {
        const problems: string[] = [];
        for (const [index, topic] of topics.entries()) {
          if (topic.length !== 3 && topic.length !== 4) {
            problems.push(`${index + 1}번째: 값 ${topic.length}개`);
          }
          if (!topic[1]?.trim()) problems.push(`${index + 1}번째: 한 줄 더 알기 없음`);
          if (topic[2].length < 3 || topic[2].length > 4) {
            problems.push(`${index + 1}번째: 문장 ${topic[2].length}개`);
          }
        }
        expect(problems).toEqual([]);
      });

      it('빈칸은 문장 안에 정확히 한 번, 공백 없이 있다', () => {
        const problems: string[] = [];
        for (const [index, topic] of topics.entries()) {
          for (const line of topic[2]) {
            const [text, blank, extra] = line.split('|');
            if (!text || !blank || extra !== undefined) {
              problems.push(`${index + 1}번째: '문장|빈칸' 형식 아님 — ${line}`);
              continue;
            }
            const first = text.indexOf(blank);
            if (first < 0 || first !== text.lastIndexOf(blank)) {
              problems.push(`${index + 1}번째: 빈칸 '${blank}' — ${text}`);
            }
            if (/\s/.test(blank)) problems.push(`${index + 1}번째: 빈칸에 공백 — ${blank}`);
          }
        }
        expect(problems).toEqual([]);
      });

      it('한 글자 빈칸을 쓰지 않는다(숫자는 허용)', () => {
        const problems: string[] = [];
        for (const [index, topic] of topics.entries()) {
          for (const line of topic[2]) {
            const blank = line.split('|')[1] ?? '';
            if ([...blank].length === 1 && !/[0-9]/.test(blank)) {
              problems.push(`${index + 1}번째: '${blank}' — ${line}`);
            }
          }
        }
        expect(problems).toEqual([]);
      });

      it(`문장이 ${perRow}칸 두 줄과 ${MAX_CHARS[grade]}자 안에 들어간다`, () => {
        const problems: string[] = [];
        for (const [index, topic] of topics.entries()) {
          for (const line of topic[2]) {
            const text = line.split('|')[0] ?? '';
            if ([...text].length > MAX_CHARS[grade]) {
              problems.push(`${index + 1}번째: ${[...text].length}자 — ${text}`);
            }
            if (layoutCells(text, perRow).length > 2) {
              problems.push(`${index + 1}번째: 세 줄 — ${text}`);
            }
          }
        }
        expect(problems).toEqual([]);
      });

      it('학년 안에서 같은 문장을 두 번 쓰지 않는다', () => {
        const texts = topics.flatMap((topic) => topic[2].map((line) => line.split('|')[0] ?? ''));
        expect(new Set(texts).size).toBe(texts.length);
      });

      if (grade <= 4) {
        it('초1~4 문장은 해요체로 끝난다', () => {
          const problems: string[] = [];
          for (const [index, topic] of topics.entries()) {
            for (const line of topic[2]) {
              const text = line.split('|')[0] ?? '';
              if (!POLITE.test(text)) problems.push(`${index + 1}번째: ${text}`);
            }
          }
          expect(problems).toEqual([]);
        });
      }
    });
  }
});
