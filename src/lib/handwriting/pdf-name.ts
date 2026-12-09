import { addDays, weekdayIndex } from './calendar';
import type { Grade } from './types';

export type PdfKind = 'daily' | 'writing' | 'test' | 'sunday' | 'week' | 'miss';

export interface PdfNameInput {
  readonly kind: PdfKind;
  readonly grade: Grade;
  /** 하루 장이면 그 날짜, 주간 묶음이면 그 주 월요일. */
  readonly date: string;
  readonly mode: 'single' | 'duplex';
  readonly font: string;
  readonly density?: 'normal' | 'light';
  /** 1부터 센 주차. */
  readonly week?: number;
  /** 하루 장의 주제 이름. 파일 이름에 짧게 들어간다. */
  readonly topic?: string;
  /** 주간 묶음의 일요일. 없으면 date+6. */
  readonly endDate?: string;
}

const GRADE_SHORT: Readonly<Record<Grade, string>> = {
  1: '초1',
  2: '초2',
  3: '초3',
  4: '초4',
  5: '초5',
  6: '초6',
  7: '중1',
  8: '중2',
  9: '중3',
};

const FONT_SHORT: Readonly<Record<string, string>> = {
  school: '학교안심',
  euiyeon: '의연',
  seoyun: '서윤',
  nanum: '나눔',
};

const MODE: Readonly<Record<PdfNameInput['mode'], string>> = {
  single: '단면',
  duplex: '양면',
};

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const;

/** 파일 이름에 쓸 수 없는 문자만 바꾼다. 한글과 날짜 구분자는 그대로 둔다. */
const safe = (value: string): string =>
  value
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const weekdayOf = (date: string): string => WEEKDAYS[weekdayIndex(date)] ?? '';

export function pdfBaseName(input: PdfNameInput): string {
  const head = `오피스킷_글씨공부_${GRADE_SHORT[input.grade]}`;
  const mode = MODE[input.mode];
  const font = FONT_SHORT[input.font] ?? '글꼴';
  const week = input.week === undefined ? '' : `${input.week}주`;
  const end = (input.endDate ?? addDays(input.date, 6)).slice(5);
  const light = input.density === 'light' ? '_가볍게' : '';

  switch (input.kind) {
    case 'week':
      return safe(`${head}_${week}_${input.date}~${end}_${mode}_${font}${light}`);
    case 'miss':
      return safe(`${head}_오답복습_${input.date}_단면_${font}`);
    case 'test':
      return safe(`${head}_${input.date}_토_${week}_받아쓰기_${mode}_${font}`);
    case 'sunday':
      return safe(`${head}_${input.date}_일_${week}_일요복습_${mode}_${font}`);
    case 'writing':
      return safe(`${head}_${input.date}_금_${week}_문장잇기_${mode}_${font}`);
    default: {
      const topic = input.topic ? `_${input.topic}` : '';
      return safe(
        `${head}_${input.date}_${weekdayOf(input.date)}_${week}${topic}_${mode}_${font}${light}`,
      );
    }
  }
}

export function pdfFileName(input: PdfNameInput): string {
  return `${pdfBaseName(input)}.pdf`;
}
