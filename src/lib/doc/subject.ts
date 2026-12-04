/**
 * 건명 — 무슨 일의 견적·발주·납품인지 한 줄로 적는 선택 입력.
 * 비워 두면 PDF·한글에서 줄째 빠지고(hideWhenEmpty), 빈 양식에는 손으로 쓸 줄을 남긴다.
 */
import type { FormBlock, FormField } from './types';

export const SUBJECT_FIELD = 'subject';

export function subjectField(
  options: { label?: string; group?: string; placeholder?: string } = {},
): FormField {
  return {
    id: SUBJECT_FIELD,
    label: options.label ?? '건명',
    type: 'text',
    group: options.group ?? '문서',
    placeholder: options.placeholder ?? '예: 홈페이지 리뉴얼 디자인',
    maxLength: 80,
    span: 3,
  };
}

export function subjectBlock(label = '건명'): FormBlock {
  return {
    kind: 'kv',
    columns: 1,
    rows: [{ label, field: SUBJECT_FIELD }],
    hideWhenEmpty: true,
  };
}
