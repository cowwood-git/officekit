/**
 * 비고처럼 없어도 되는 글 칸을 양식에서 빼는 선택.
 *
 * 입력 화면의 "양식에 넣기" 체크를 끄면 그 칸의 필드 id가 values[HIDDEN_BLOCKS]에
 * 쉼표로 들어간다. PDF·인쇄·HWPX 모두 resolveBlocks()로 블록을 고르므로 한 곳에서 빠진다.
 */
import { isDocNoHidden } from './format';
import type { DocumentSpec, FormBlock, FormValues } from './types';

/** 양식에서 뺄 글 칸의 필드 id 목록(쉼표 구분). */
export const HIDDEN_BLOCKS = 'hiddenBlocks';

/** 체크로 뺄 수 있는 칸의 제목. 양식의 핵심 내용(본문·사유 등)은 넣지 않는다. */
const OPTIONAL_TITLES = new Set([
  '기타',
  '특이사항',
  '참고 사항',
  '추가 안내',
  '첨부 자료',
  '첨부·참고 자료',
]);

const isOptionalTitle = (title: string): boolean =>
  title.includes('비고') || OPTIONAL_TITLES.has(title);

export function hiddenBlockFields(
  values: Readonly<Record<string, string | undefined>>,
): Set<string> {
  return new Set(
    (values[HIDDEN_BLOCKS] ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

function allBlockSets(template: DocumentSpec): (readonly FormBlock[])[] {
  const sets: (readonly FormBlock[])[] = [template.blocks];
  for (const attachment of [false, true]) {
    if (template.buildBlocks) sets.push(template.buildBlocks({ attachment }));
    if (template.printBlocks) sets.push(template.printBlocks({ attachment }));
  }
  return sets;
}

/** "양식에 넣기" 체크를 붙일 필드 id. 필수가 아닌 비고 계열 글 칸만. */
export function optionalTextFields(template: DocumentSpec): string[] {
  const found = new Set<string>();
  for (const blocks of allBlockSets(template)) {
    let section = '';
    for (const block of blocks) {
      if (block.kind === 'section') section = block.title;
      if (block.kind !== 'text') continue;
      const field = template.fields.find((item) => item.id === block.field);
      if (!field || field.required || field.type === 'computed') continue;
      if (isOptionalTitle(block.label ?? section)) found.add(block.field);
    }
  }
  return [...found];
}

/** 빼기로 한 글 칸과, 그 칸만 이끄는 제목(section)을 지운다. */
export function dropHiddenBlocks(
  blocks: readonly FormBlock[],
  hidden: ReadonlySet<string>,
): FormBlock[] {
  if (hidden.size === 0) return [...blocks];
  const isHidden = (block: FormBlock | undefined): boolean =>
    block?.kind === 'text' && hidden.has(block.field);
  return blocks.filter((block, index) => {
    if (isHidden(block)) return false;
    if (block.kind === 'section' && isHidden(blocks[index + 1])) {
      // 제목 아래 글 칸이 모두 빠질 때만 제목도 뺀다.
      let next = index + 1;
      while (blocks[next]?.kind === 'text') {
        if (!isHidden(blocks[next])) return true;
        next += 1;
      }
      return false;
    }
    return true;
  });
}

/** 건명처럼 선택 입력인 kv 줄이 작성 모드에서 모두 비었는지. */
export function isEmptyKv(
  block: Extract<FormBlock, { kind: 'kv' }>,
  values: Readonly<Record<string, string | undefined>>,
  mode: 'filled' | 'blank',
): boolean {
  if (!block.hideWhenEmpty || mode === 'blank') return false;
  return block.rows.every(
    (row) => !(row.field ? (values[row.field] ?? '') : (row.value ?? '')).trim(),
  );
}

/** 액자형 문서 맨 위에 넣는 번호 한 줄의 높이(mm). 첫 여백에서 그만큼 덜어 제목 자리를 지킨다. */
const FRAMED_DOC_NO_HEIGHT = 5;

/** 상장·수료증처럼 머리글이 없는 액자형 문서는 번호를 적을 자리가 없어, 틀 안 왼쪽 위에 넣는다. */
function withFramedDocNo(
  template: DocumentSpec,
  values: FormValues,
  blocks: FormBlock[],
): FormBlock[] {
  const [first, ...rest] = blocks;
  const hasField = template.fields.some((field) => field.id === 'docNo');
  if (!template.frame || !hasField || first?.kind !== 'spacer') return blocks;
  if (isDocNoHidden(values) || !(values.docNo ?? '').trim()) return blocks;
  return [
    { kind: 'paragraph', field: 'docNo', size: 8.5, color: '#5B6472' },
    { ...first, height: Math.max(0, first.height - FRAMED_DOC_NO_HEIGHT) },
    ...rest,
  ];
}

/** 출력할 블록 — 붙임 여부로 고르고, 사용자가 뺀 글 칸을 지운다. */
export function resolveBlocks(
  template: DocumentSpec,
  values: FormValues,
  attachment: boolean,
): FormBlock[] {
  const blocks = template.printBlocks
    ? template.printBlocks({ attachment })
    : template.buildBlocks
      ? template.buildBlocks({ attachment })
      : template.blocks;
  return withFramedDocNo(template, values, dropHiddenBlocks(blocks, hiddenBlockFields(values)));
}
