/**
 * 글씨 공부 공책(개발 전용 실험). 하루 한 장 = 한 주제.
 * 주제마다 서로 이어지는 문장 3~4개를 따라 쓰고, 지난 주제는 빈칸 채우기로 다시 떠올린다.
 */
/** 7은 중학교 1학년. */
export type Grade = 4 | 5 | 6 | 7;

export type Subject = '과학' | '사회' | '국어' | '수학' | '생활' | '역사' | '세계';

export interface Sentence {
  readonly text: string;
  /** 복습 때 비울 낱말. 문장 안에 정확히 한 번 나와야 한다. */
  readonly blank: string;
}

export interface Topic {
  readonly id: string;
  readonly subject: Subject;
  readonly title: string;
  readonly sentences: readonly Sentence[];
  /** 장 아래에 싣는 '한 줄 더 알기'. 따라 쓰지 않는다. */
  readonly more: string;
}

export const s = (text: string, blank: string): Sentence => ({ text, blank });

/** 1년치 데이터를 짧게 적는 형식: [제목, 한 줄 더 알기, '문장|빈칸'[], 과목(요일 기본값과 다를 때)]. */
export type RawTopic = readonly [
  title: string,
  more: string,
  lines: readonly string[],
  subject?: Subject,
];

function parseLine(line: string, where: string): Sentence {
  const [text, blank, extra] = line.split('|');
  if (!text || !blank || extra !== undefined)
    throw new Error(`'문장|빈칸' 형식이 아님 (${where}): ${line}`);
  return { text, blank };
}

/** 요일별 과목 목록(각 52주)을 주 단위로 엮는다: 1주 월·화·수·목·금, 2주 월·… */
export function weekly(
  prefix: string,
  days: readonly (readonly [Subject, readonly RawTopic[]])[],
): Topic[] {
  const weeks = Math.min(...days.map(([, list]) => list.length));
  const topics: Topic[] = [];
  for (let week = 0; week < weeks; week++) {
    days.forEach(([subject, list], day) => {
      const raw = list[week];
      if (!raw) return;
      const id = `${prefix}-w${String(week + 1).padStart(2, '0')}-${day + 1}`;
      topics.push({
        id,
        subject: raw[3] ?? subject,
        title: raw[0],
        more: raw[1],
        sentences: raw[2].map((line) => parseLine(line, id)),
      });
    });
  }
  return topics;
}
