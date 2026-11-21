/**
 * 글씨 공부 공책(개발 전용 실험). 하루 한 장 = 한 주제.
 * 주제마다 서로 이어지는 문장 3~4개를 따라 쓰고, 지난 주제는 빈칸 채우기로 다시 떠올린다.
 */
export type Grade = 4 | 6;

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
