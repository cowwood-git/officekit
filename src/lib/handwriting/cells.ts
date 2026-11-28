/**
 * 기본값(초4 기준 9mm 칸 20개 = 180mm). 실제 칸 수·크기는 학년별 `layout.ts`가 정하고
 * `layoutCells(text, perRow)`에 넘긴다. 이 값은 학년을 모르는 곳의 안전한 기본값이다.
 */
export const ROW_CELLS = 20;

/**
 * 원고지처럼 한 칸에 한 글자를 넣는다. 띄어쓰기는 빈칸 하나이고 줄 첫머리 빈칸은 생략한다.
 * 어절이 줄 끝에 다 들어가지 않으면 낱말을 자르지 않고 다음 줄로 넘긴다(아이 받아쓰기 기준).
 */
export function layoutCells(text: string, perRow: number = ROW_CELLS): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const chars = [...word];
    if (chars.length > perRow) throw new Error(`한 어절이 한 줄보다 깁니다: ${word}`);
    const need = row.length === 0 ? chars.length : chars.length + 1;
    if (row.length + need > perRow) {
      rows.push(pad(row, perRow));
      row = [];
    }
    if (row.length > 0) row.push('');
    row.push(...chars);
  }
  if (row.length > 0) rows.push(pad(row, perRow));
  return rows;
}

function pad(row: readonly string[], perRow: number): string[] {
  return [...row, ...Array.from({ length: perRow - row.length }, () => '')];
}
