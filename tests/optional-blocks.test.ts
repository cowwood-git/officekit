import { describe, expect, it } from 'vitest';
import { FORMS, getForm } from '../src/data/forms';
import {
  dropHiddenBlocks,
  HIDDEN_BLOCKS,
  hiddenBlockFields,
  optionalTextFields,
  resolveBlocks,
} from '../src/lib/doc/optional-blocks';
import type { FormBlock } from '../src/lib/doc/types';

const textFields = (blocks: readonly FormBlock[]) =>
  blocks.flatMap((block) => (block.kind === 'text' ? [block.field] : []));
const sections = (blocks: readonly FormBlock[]) =>
  blocks.flatMap((block) => (block.kind === 'section' ? [block.title] : []));

describe('양식에 넣기(비고 빼기)', () => {
  it('뺀 글 칸과 그 칸만 이끄는 제목을 지운다', () => {
    const blocks: FormBlock[] = [
      { kind: 'section', title: '내용' },
      { kind: 'text', field: 'body' },
      { kind: 'section', title: '비고' },
      { kind: 'text', field: 'note' },
      { kind: 'signature', roles: ['작성자'] },
    ];
    const result = dropHiddenBlocks(blocks, new Set(['note']));
    expect(sections(result)).toEqual(['내용']);
    expect(textFields(result)).toEqual(['body']);
    expect(result.at(-1)?.kind).toBe('signature');
  });

  it('제목 아래 다른 글 칸이 남으면 제목은 둔다', () => {
    const blocks: FormBlock[] = [
      { kind: 'section', title: '기타' },
      { kind: 'text', field: 'note' },
      { kind: 'text', field: 'extra' },
    ];
    expect(sections(dropHiddenBlocks(blocks, new Set(['note'])))).toEqual(['기타']);
  });

  it('값에서 뺄 칸 목록을 읽는다', () => {
    expect([...hiddenBlockFields({ [HIDDEN_BLOCKS]: 'note, memo,' })]).toEqual(['note', 'memo']);
    expect(hiddenBlockFields({}).size).toBe(0);
  });

  it('견적서는 비고에 체크를 붙이고, 끄면 출력 블록에서 빠진다', () => {
    const quote = getForm('quote');
    if (!quote) throw new Error('quote');
    expect(optionalTextFields(quote)).toEqual(['note']);
    expect(textFields(resolveBlocks(quote, {}, false))).toContain('note');
    expect(textFields(resolveBlocks(quote, { [HIDDEN_BLOCKS]: 'note' }, false))).not.toContain(
      'note',
    );
    expect(textFields(resolveBlocks(quote, { [HIDDEN_BLOCKS]: 'note' }, true))).not.toContain(
      'note',
    );
  });

  it('체크는 필수가 아닌 비고 계열 칸에만 붙는다', () => {
    let count = 0;
    for (const form of FORMS) {
      for (const id of optionalTextFields(form)) {
        const field = form.fields.find((item) => item.id === id);
        expect(field?.required, `${form.slug}.${id}`).toBeFalsy();
        count += 1;
      }
    }
    // 비고 48개 양식 + 비고가 붙은 칸·기타류 — 크게 줄면 규칙이 깨진 것이다.
    expect(count).toBeGreaterThanOrEqual(55);
  });
});

describe('결재선', () => {
  it('사내 결재선은 모두 꺼서 결재칸 없이 낼 수 있다', () => {
    for (const form of FORMS) {
      for (const field of form.fields) {
        if (field.type === 'roles' && field.label === '결재선') {
          expect(field.required, form.slug).toBeFalsy();
        }
      }
    }
  });
});
