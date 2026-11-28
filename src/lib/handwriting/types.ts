/**
 * 글씨 공부 공책. 하루 한 장 = 한 주제.
 * 주제마다 서로 이어지는 문장 3~4개를 따라 쓰고, 지난 주제는 빈칸 채우기로 다시 떠올린다.
 * 1~6은 초등 1~6학년, 7~9는 중학교 1~3학년이다.
 */
export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Subject =
  | '과학'
  | '사회'
  | '국어'
  | '수학'
  | '생활'
  | '역사'
  | '세계'
  | '통합'
  | '이야기';

export interface Sentence {
  readonly text: string;
  /** 복습 때 비울 낱말. 문장 안에 정확히 한 번 나와야 한다. */
  readonly blank: string;
  /** 문장 수준 출처. 없으면 주제의 단원 출처를 쓴다. */
  readonly source?: string;
  readonly sourceUrl?: string;
}

/** 고위험 문장에 덧붙이는 구체 출처. */
export interface SourceNote {
  readonly text: string;
  readonly url?: string;
}

/** 주제에 붙는 개념 메타데이터. 2026-11부터 전 학년 5과목 2,340주제에 붙었다. */
export interface ConceptMeta {
  /** 학년·과목을 넘어 같은 개념을 찾을 수 있는 안정적인 ID. */
  readonly conceptId: string;
  /** 교육과정 단원 이름. */
  readonly unit: string;
  /** 단원 수준 출처. */
  readonly source: string;
  readonly sourceUrl?: string;
  /** 아이가 자주 갖는 오해와 바로잡기. */
  readonly misconception?: string;
  /** 마지막으로 사람이 확인한 날. */
  readonly reviewedAt: string;
}

export interface Topic {
  readonly id: string;
  readonly subject: Subject;
  readonly title: string;
  readonly sentences: readonly Sentence[];
  /** 장 아래에 싣는 '한 줄 더 알기'. 따라 쓰지 않는다. */
  readonly more: string;
  /** 개념 메타데이터. */
  readonly concept?: ConceptMeta;
}

/** 제목을 키로 개념 메타데이터를 붙인다. 데이터 튜플은 건드리지 않는다. */
export function withConcepts(
  topics: readonly Topic[],
  concepts: Readonly<Record<string, ConceptMeta>>,
): Topic[] {
  return topics.map((topic) => {
    const concept = concepts[topic.title];
    if (!concept) return topic;
    return {
      ...topic,
      concept,
      // 모든 문장은 우선 단원 출처를 가진다. 고위험 문장은 아래에서 덮어쓴다.
      sentences: topic.sentences.map((sentence) => ({
        ...sentence,
        source: sentence.source ?? concept.source,
        sourceUrl: sentence.sourceUrl ?? concept.sourceUrl,
      })),
    };
  });
}

/** 특정 문장에만 더 구체적인 출처를 덧붙인다. 키는 `${topic.id}:${sentenceIndex}`. */
export function withSentenceSources(
  topics: readonly Topic[],
  notes: Readonly<Record<string, SourceNote>>,
): Topic[] {
  return topics.map((topic) => ({
    ...topic,
    sentences: topic.sentences.map((sentence, index) => {
      const note = notes[`${topic.id}:${index}`];
      return note ? { ...sentence, source: note.text, sourceUrl: note.url } : sentence;
    }),
  }));
}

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
