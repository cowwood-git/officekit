import type { Grade } from './types';

/**
 * 학년별 칸 규격. 글씨를 처음 배우는 초1~2는 10mm 큰 칸에 18칸,
 * 초3부터는 8mm·22칸으로 통일해 학년 간 인쇄 크기를 같게 한다.
 * 초3까지는 십자 안내선을 두고, 초4부터는 줄 노트에 가까운 연한 안내선만 둔다.
 */
export interface SheetLayout {
  /** 따라 쓰기·혼자 쓰기 칸 한 변(mm). */
  readonly cellMm: number;
  /** 한 줄 칸 수. cellMm × perRow 가 A4 본문 폭(180mm)을 넘지 않는다. */
  readonly perRow: number;
  /** 복습 빈칸 한 변(mm). */
  readonly blankMm: number;
  readonly guide: 'cross' | 'faint';
}

export const CONTENT_WIDTH_MM = 180;

/** 학년별 칸. 칸이 큰 초1~2는 하루 문장 수와 복습 문항 수도 함께 줄인다(schedule.ts). */
const LAYOUTS: Readonly<Record<Grade, SheetLayout>> = {
  1: { cellMm: 10, perRow: 18, blankMm: 9, guide: 'cross' },
  2: { cellMm: 10, perRow: 18, blankMm: 9, guide: 'cross' },
  3: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'cross' },
  4: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
  5: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
  6: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
  7: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
  8: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
  9: { cellMm: 8, perRow: 22, blankMm: 7, guide: 'faint' },
};

export const sheetLayout = (grade: Grade): SheetLayout => LAYOUTS[grade];

/** 시트에 붙일 CSS 변수. 글씨 크기는 칸의 약 73%(9mm 칸에 6.6mm)로 맞춘다. */
export function layoutStyle(layout: SheetLayout): string {
  const font = Math.round(layout.cellMm * 0.733 * 10) / 10;
  return `--cell:${layout.cellMm}mm;--cols:${layout.perRow};--blank:${layout.blankMm}mm;--glyph:${font}mm`;
}
