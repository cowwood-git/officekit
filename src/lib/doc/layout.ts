/**
 * 템플릿 → 페이지(DisplayList) 레이아웃.
 *
 * PDF와 SVG 미리보기가 이 결과를 그대로 그린다. 좌표는 mm, 위에서부터 센다.
 * 글자 폭은 DocMetrics로 한 번만 재고, 페이지 나눔은 여기서 결정한다.
 */

import { DOC_NO_HIDDEN, formatDateDot, formatDateKorean, isDocNoHidden } from './format';
import { defaultLabelSlot } from './label';
import { HIDDEN_BLOCKS, isEmptyKv, resolveBlocks } from './optional-blocks';
import { DEFAULT_THEME, type DocTheme, ptToMm, type Weight } from './theme';
import type {
  DocAssets,
  DocMetrics,
  DocOp,
  DocPage,
  DocumentSpec,
  FormBlock,
  FormRows,
  FormValues,
  GridOverlay,
  GridRow,
  KvRow,
  LabelSlot,
} from './types';

export interface LayoutOptions {
  mode: 'filled' | 'blank';
  theme?: DocTheme;
  showFooter?: boolean;
  /** 품목 내역을 붙임 페이지로 분리하는 배치. */
  attachment?: boolean;
  /** 회사 프리셋 로고·도장. */
  assets?: DocAssets;
}

interface HeaderInfo {
  title: string;
  docNoField?: string;
  dateField?: string;
}

interface LayoutContext {
  template: DocumentSpec;
  values: FormValues;
  rows: FormRows;
  assets: DocAssets;
  metrics: DocMetrics;
  theme: DocTheme;
  mode: 'filled' | 'blank';
  pages: DocPage[];
  page: DocPage;
  y: number;
  header: HeaderInfo | null;
}

const baselineOffset = (sizePt: number): number => ptToMm(sizePt) * 0.82;

/** 문서번호를 숨겼을 때 editorial 제목 크기(기본 18pt → 최대 24pt). */
const HIDDEN_DOC_NO_TITLE_SIZE = 24;

/**
 * 행 높이 안에서 글자를 세로 가운데에 놓기 위한 text top.
 *
 * 표·합계처럼 가로 구분선이 있는 블록은 글자가 위쪽 선에 붙지 않도록
 * 행 높이에서 글자 상자(어센트+디센트 = 글자 크기)를 뺀 나머지를 반으로 나눈다.
 */
const rowTextTop = (rowHeight: number, sizePt: number): number =>
  Math.max(0, (rowHeight - ptToMm(sizePt)) / 2);

function chunkRows(rows: readonly KvRow[], size: number): KvRow[][] {
  const chunks: KvRow[][] = [];
  for (let index = 0; index < rows.length; index += size) {
    chunks.push(rows.slice(index, index + size));
  }
  return chunks;
}

function wrapText(
  text: string,
  maxWidth: number,
  sizePt: number,
  weight: Weight,
  metrics: DocMetrics,
): string[] {
  if (!text) return [];
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (!paragraph) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const char of paragraph) {
      const next = current + char;
      if (current && metrics.widthOf(next, sizePt, weight) > maxWidth) {
        lines.push(current);
        current = char;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function clipText(
  text: string,
  maxWidth: number,
  sizePt: number,
  weight: Weight,
  metrics: DocMetrics,
): string {
  if (!text) return '';
  if (metrics.widthOf(text, sizePt, weight) <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1) {
    shortened = shortened.slice(0, -1);
    if (metrics.widthOf(`${shortened}…`, sizePt, weight) <= maxWidth) {
      return `${shortened}…`;
    }
  }
  return '…';
}

/** 인쇄해서 읽을 수 있는 가장 작은 글자(pt). */
const MIN_TEXT_SIZE = 5.5;
/** 크기가 정해진 칸 안의 줄 간격(글자 높이 대비). */
const BOX_LINE = 1.25;

interface FittedCell {
  lines: readonly string[];
  size: number;
}

/**
 * 칸에 넘치는 글을 자르지 않고 담는다. 조금 넘치면 글자를 최대 1.5pt 줄여 한 줄로(쪽 수가 늘지 않게),
 * 많이 넘치면 원래 크기로 줄을 바꾼다. 딱 맞는 글은 그대로다.
 */
function fitCell(text: string, maxWidth: number, sizePt: number, metrics: DocMetrics): FittedCell {
  if (!text) return { lines: [], size: sizePt };
  for (let size = sizePt; size >= sizePt - 1.5; size -= 0.5) {
    if (metrics.widthOf(text, size, 'regular') <= maxWidth) return { lines: [text], size };
  }
  const lines = wrapText(text, maxWidth, sizePt, 'regular', metrics)
    .map((line) => line.trim())
    .filter(Boolean);
  return { lines, size: sizePt };
}

/** 금액처럼 두 줄로 나누면 잘못 읽히는 값은 글자를 줄여 한 줄에 맞춘다. */
function shrinkToFit(
  text: string,
  maxWidth: number,
  sizePt: number,
  metrics: DocMetrics,
  weight: Weight = 'regular',
  minSize = MIN_TEXT_SIZE,
): { text: string; size: number } {
  let size = sizePt;
  while (size > minSize && metrics.widthOf(text, size, weight) > maxWidth) size -= 0.5;
  return { text: clipText(text, maxWidth, size, weight, metrics), size };
}

/** 줄을 나누면 다른 값으로 읽히는 글(금액·수량·비율·날짜). */
function isNumeric(text: string): boolean {
  return /^[\d\s,.:/()+\-−~%₩원]*$/.test(text);
}

/**
 * 크기가 정해진 칸에 글을 담는다. 원래 크기에서 시작해 줄 수·글자 크기를 바꿔 가며 다 들어가는 첫 크기를 쓰고,
 * 가장 작은 글자로도 넘칠 때만 끝을 «…»로 줄인다. 숫자는 줄을 나누지 않는다.
 */
function fitBox(
  text: string,
  maxWidth: number,
  maxHeight: number,
  sizePt: number,
  weight: Weight,
  metrics: DocMetrics,
): FittedCell {
  if (metrics.widthOf(text, sizePt, weight) <= maxWidth) return { lines: [text], size: sizePt };
  const linesAt = (size: number) =>
    isNumeric(text) ? 1 : Math.max(1, Math.floor(maxHeight / (ptToMm(size) * BOX_LINE)));
  let size = sizePt;
  for (; size > MIN_TEXT_SIZE; size -= 0.5) {
    if (metrics.widthOf(text, size, weight) <= maxWidth) return { lines: [text], size };
    const lines = wrapText(text, maxWidth, size, weight, metrics);
    if (lines.length <= linesAt(size)) return { lines: lines.map((line) => line.trim()), size };
  }
  return { lines: clipLines(text, maxWidth, linesAt(size), size, weight, metrics), size };
}

/** 최대 줄 수까지만 쓰고, 남는 글이 있으면 마지막 줄 끝에 «…»를 붙인다. */
function clipLines(
  text: string,
  maxWidth: number,
  maxLines: number,
  size: number,
  weight: Weight,
  metrics: DocMetrics,
): string[] {
  const lines = wrapText(text, maxWidth, size, weight, metrics);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const rest = lines.slice(maxLines - 1).join('');
  kept[maxLines - 1] = clipText(rest, maxWidth, size, weight, metrics);
  return kept;
}

function addText(
  ctx: LayoutContext,
  text: string,
  x: number,
  top: number,
  sizePt: number,
  weight: Weight,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  if (!text) return;
  ctx.page.ops.push({
    kind: 'text',
    x,
    y: top + baselineOffset(sizePt),
    text,
    size: sizePt,
    weight,
    color,
    align,
  });
}

function addLine(
  ctx: LayoutContext,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  dash?: readonly [number, number],
): void {
  ctx.page.ops.push({ kind: 'line', x1, y1, x2, y2, width, color, dash });
}

function addRect(
  ctx: LayoutContext,
  x: number,
  y: number,
  width: number,
  height: number,
  options: { fill?: string; stroke?: string; strokeWidth?: number } = {},
): void {
  ctx.page.ops.push({
    kind: 'rect',
    x,
    y,
    width,
    height,
    fill: options.fill,
    stroke: options.stroke,
    strokeWidth: options.strokeWidth,
  });
}

function contentWidth(theme: DocTheme): number {
  return theme.paper.width - theme.margins.left - theme.margins.right;
}

/** 액자형 문서의 이중 테두리. 첫 페이지와 페이지가 넘어갈 때마다 그린다. */
function drawFrame(ctx: LayoutContext): void {
  const frame = ctx.template.frame;
  if (!frame) return;
  const { theme } = ctx;
  const inset = frame.inset ?? 12;
  const gap = frame.gap ?? 3;
  const width = theme.paper.width - inset * 2;
  const height = theme.paper.height - inset * 2;
  addRect(ctx, inset, inset, width, height, {
    stroke: frame.color ?? theme.colors.accent,
    strokeWidth: 0.5,
  });
  addRect(ctx, inset + gap, inset + gap, width - gap * 2, height - gap * 2, {
    stroke: theme.colors.line,
    strokeWidth: 0.2,
  });
}

function contentRight(theme: DocTheme): number {
  return theme.paper.width - theme.margins.right;
}

function contentBottom(theme: DocTheme): number {
  return theme.paper.height - theme.margins.bottom;
}

function createPage(theme: DocTheme): DocPage {
  return { width: theme.paper.width, height: theme.paper.height, ops: [] };
}

function drawRunningHeader(ctx: LayoutContext): void {
  const { theme } = ctx;
  if (!ctx.header) return;
  const top = theme.runningHeader.titleTop;
  const title = clipText(ctx.header.title, contentWidth(theme) * 0.7, 9, 'bold', ctx.metrics);
  addText(ctx, title, theme.margins.left, top, 9, 'bold', theme.colors.ink);
  const docNo =
    ctx.header.docNoField && !isDocNoHidden(ctx.values)
      ? (ctx.values[ctx.header.docNoField] ?? '')
      : '';
  if (docNo) {
    // 긴 문서번호가 제목을 덮거나 종이 밖으로 나가지 않게 남은 폭에 맞춘다.
    const room = contentWidth(theme) - ctx.metrics.widthOf(title, 9, 'bold') - 6;
    const shown = clipText(docNo, room, 8, 'regular', ctx.metrics);
    addText(ctx, shown, contentRight(theme), top, 8, 'regular', theme.colors.muted, 'right');
  }
  addLine(
    ctx,
    theme.margins.left,
    theme.runningHeader.ruleY,
    contentRight(theme),
    theme.runningHeader.ruleY,
    theme.line.hair,
    theme.colors.line,
  );
}

function newPage(ctx: LayoutContext): void {
  const page = createPage(ctx.theme);
  ctx.pages.push(page);
  ctx.page = page;
  ctx.y = ctx.theme.margins.top;
  if (ctx.pages.length > 1) drawRunningHeader(ctx);
  drawFrame(ctx);
}

function ensureSpace(ctx: LayoutContext, height: number): void {
  if (ctx.y + height > contentBottom(ctx.theme)) newPage(ctx);
}

/** 필드 값. 빈 양식 모드에서는 사용자가 쓴 값을 지우고, 날짜 필드는 문서 표기로 바꾼다. */
function fieldValue(ctx: LayoutContext, field: string | undefined, literal?: string): string {
  if (ctx.mode === 'blank') return '';
  // 전표처럼 번호가 칸 안에 있는 양식에서도 «문서번호 표시»를 끄면 비운다.
  if (field === 'docNo' && isDocNoHidden(ctx.values)) return '';
  const value = field ? (ctx.values[field] ?? '').trim() : (literal ?? '').trim();
  if (!value || !field) return value;
  const meta = ctx.template.fields.find((item) => item.id === field);
  return meta?.type === 'date' ? formatDateDot(value) : value;
}

/** roles 필드 값(JSON 또는 쉼표 목록)을 문서에 그릴 이름 목록으로 바꾼다. */
function parseRoleLabels(raw: string): string[] {
  const value = raw.trim();
  if (!value) return [];
  if (value.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object',
          )
          .filter((item) => item.enabled === true)
          .map((item) => (typeof item.label === 'string' ? item.label.trim() : ''))
          .filter(Boolean)
          .slice(0, 5);
      }
    } catch {
      // 예전 쉼표 형식으로 이어서 처리한다.
    }
  }
  return value
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean)
    .slice(0, 5);
}

function drawHeaderLogo(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'header' }>): number {
  if (!block.logo || !ctx.assets.logo) return 0;
  const { theme } = ctx;
  const asset = ctx.assets.logo;
  const scale = Math.min(40 / asset.width, 8 / asset.height, 1);
  const logoWidth = asset.width * scale;
  const logoHeight = asset.height * scale;
  ctx.page.ops.push({
    kind: 'image',
    x: theme.margins.left,
    y: 6,
    width: logoWidth,
    height: logoHeight,
    src: asset.src,
  });
  return logoWidth;
}

function drawEditorialHeader(
  ctx: LayoutContext,
  block: Extract<FormBlock, { kind: 'header' }>,
  title: string,
): void {
  const { theme } = ctx;
  const left = theme.margins.left;
  const right = contentRight(theme);
  const textLeft = left + 4.2;
  const titleSize = 18;

  drawHeaderLogo(ctx, block);

  addRect(ctx, left, 19.2, 1.2, 11, { fill: theme.colors.accent });

  const date = fieldValue(ctx, block.dateField);
  const dateText = date ? `${block.dateLabel ?? '작성일'} ${date}` : (block.dateLabel ?? '작성일');

  if (isDocNoHidden(ctx.values)) {
    // 문서번호 줄을 비운 만큼 제목을 키워 강조 막대 높이를 채운다. 밑선(작성일과 맞춘 기준선)은 그대로 두고,
    // 긴 제목은 작성일과 겹치지 않을 때까지 줄인다.
    const room = right - textLeft - ctx.metrics.widthOf(dateText, theme.type.label, 'regular') - 6;
    let size = HIDDEN_DOC_NO_TITLE_SIZE;
    while (size > titleSize && ctx.metrics.widthOf(title, size, 'bold') > room) size -= 1;
    const top = 25 + baselineOffset(titleSize) - baselineOffset(size);
    const fitted = shrinkToFit(title, room, size, ctx.metrics, 'bold');
    addText(ctx, fitted.text, textLeft, top, fitted.size, 'bold', theme.colors.ink);
  } else {
    const docNo = fieldValue(ctx, block.docNoField);
    const docNoText = docNo
      ? `${block.docNoLabel ?? '문서번호'} ${docNo}`
      : (block.docNoLabel ?? '문서번호');
    addText(
      ctx,
      clipText(docNoText, right - textLeft, theme.type.table, 'regular', ctx.metrics),
      textLeft,
      19.2,
      theme.type.table,
      'regular',
      theme.colors.muted,
    );
    const room = right - textLeft - ctx.metrics.widthOf(dateText, theme.type.label, 'regular') - 6;
    const fitted = shrinkToFit(title, room, titleSize, ctx.metrics, 'bold');
    const top = 25 + baselineOffset(titleSize) - baselineOffset(fitted.size);
    addText(ctx, fitted.text, textLeft, top, fitted.size, 'bold', theme.colors.ink);
  }

  addText(ctx, dateText, right, 27.9, theme.type.label, 'regular', theme.colors.muted, 'right');

  // 제목 밑단과 구분선 사이를 기존의 절반으로 줄이고, 본문 시작도 함께 당긴다.
  addLine(ctx, left, 34.8, right, 34.8, theme.line.hair, theme.colors.line);

  ctx.y = 43.6;
}

function drawHeader(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'header' }>): void {
  const { theme } = ctx;
  const title = fieldValue(ctx, block.titleField) || block.title;
  ctx.header = {
    title,
    docNoField: block.docNoField,
    dateField: block.dateField,
  };

  const left = theme.margins.left;
  const right = contentRight(theme);

  if (block.variant === 'editorial') {
    drawEditorialHeader(ctx, block, title);
    return;
  }

  let accentStart = left + theme.header.accentInset;
  const logoWidth = drawHeaderLogo(ctx, block);
  if (logoWidth > 0) accentStart = left + logoWidth + 4;

  addLine(
    ctx,
    accentStart,
    theme.header.ruleY,
    accentStart + theme.header.accentLength,
    theme.header.ruleY,
    theme.header.accentWeight,
    theme.colors.accent,
  );
  addLine(
    ctx,
    left,
    theme.header.ruleY,
    right,
    theme.header.ruleY,
    theme.header.ruleWeight,
    theme.colors.line,
  );

  // 직접 정한 긴 제목은 종이 밖으로 나가지 않게 줄인다.
  const fittedTitle = shrinkToFit(title, right - left, theme.type.title, ctx.metrics, 'bold');
  addText(
    ctx,
    fittedTitle.text,
    theme.paper.width / 2,
    theme.header.titleTop + baselineOffset(theme.type.title) - baselineOffset(fittedTitle.size),
    fittedTitle.size,
    'bold',
    theme.colors.ink,
    'center',
  );

  const docNo = fieldValue(ctx, block.docNoField);
  const date = fieldValue(ctx, block.dateField);
  const dateText = date ? `${block.dateLabel ?? '작성일'} ${date}` : (block.dateLabel ?? '작성일');
  const docNoText = isDocNoHidden(ctx.values)
    ? ''
    : docNo
      ? `${block.docNoLabel ?? '문서번호'} ${docNo}`
      : (block.docNoLabel ?? '문서번호');
  const metaRoom = right - left - ctx.metrics.widthOf(dateText, theme.type.table, 'regular') - 6;
  addText(
    ctx,
    clipText(docNoText, metaRoom, theme.type.table, 'regular', ctx.metrics),
    left,
    theme.header.metaTop,
    theme.type.table,
    'regular',
    theme.colors.muted,
  );
  addText(
    ctx,
    dateText,
    right,
    theme.header.metaTop,
    theme.type.table,
    'regular',
    theme.colors.muted,
    'right',
  );

  ctx.y = theme.header.contentTop;
}

function drawSection(ctx: LayoutContext, title: string, note?: string): void {
  const { theme } = ctx;
  // 제목만 페이지 끝에 남지 않도록 제목 높이 + 본문 한 줄만큼을 함께 확보한다.
  ensureSpace(ctx, theme.section.height + (note ? 18 : 14));
  addRect(
    ctx,
    theme.margins.left,
    ctx.y + theme.section.markTop,
    theme.section.markSize,
    theme.section.markSize,
    { fill: theme.colors.accent },
  );
  addText(
    ctx,
    title,
    theme.margins.left + theme.section.textGap,
    ctx.y,
    theme.type.section,
    'bold',
    theme.colors.ink,
  );
  if (note) {
    addText(
      ctx,
      note,
      theme.margins.left + theme.section.textGap,
      ctx.y + 5.6,
      theme.type.label,
      'regular',
      theme.colors.muted,
    );
  }
  ctx.y += note ? theme.section.height + 3 : theme.section.height;
}

/** hideWhenEmpty 줄 중 값이 빈 것을 작성 모드에서 뺀다(부가세 표시 안 함의 공급가액·부가세 줄 등). */
function visibleRows<T extends { field?: string; hideWhenEmpty?: boolean }>(
  ctx: LayoutContext,
  rows: readonly T[],
): readonly T[] {
  if (ctx.mode === 'blank') return rows;
  return rows.filter((row) => !(row.hideWhenEmpty && row.field && !(ctx.values[row.field] ?? '')));
}

function drawKv(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'kv' }>): void {
  const { theme, metrics } = ctx;
  const width = contentWidth(theme);
  const cellWidth = width / block.columns;
  const startedAt = ctx.y;

  const lineStep = 4.4;
  const cellRightOf = (index: number): number =>
    theme.margins.left + (index + 1) * cellWidth - (index === block.columns - 1 ? 0 : 4);
  const leaderStartOf = (index: number, label: string): number =>
    theme.margins.left +
    index * cellWidth +
    metrics.widthOf(label, theme.type.label, 'regular') +
    3;

  for (const rows of chunkRows(block.rows, block.columns)) {
    // 값이 칸보다 길면 줄을 바꾸고, 그 줄의 높이만 늘린다(짧은 값은 전과 똑같다).
    const wrapped = rows.map((row, index) => {
      const value = fieldValue(ctx, row.field, row.value);
      const available = cellRightOf(index) - leaderStartOf(index, row.label);
      return fitCell(value, available, theme.type.body, metrics);
    });
    const lineCount = Math.max(1, ...wrapped.map((cell) => cell.lines.length));
    const rowHeight = theme.kv.rowHeight + (lineCount - 1) * lineStep;
    ensureSpace(ctx, rowHeight);
    for (let index = 0; index < block.columns; index += 1) {
      const row = rows[index];
      if (!row) continue;
      const x = theme.margins.left + index * cellWidth;
      const cellRight = cellRightOf(index);
      const { lines, size } = wrapped[index] ?? { lines: [], size: theme.type.body };
      const labelTop = ctx.y + 1.2;
      const value = fieldValue(ctx, row.field, row.value);

      addText(ctx, row.label, x, labelTop, theme.type.label, 'regular', theme.colors.muted);

      const valueWidth = value ? metrics.widthOf(value, size, 'regular') + 2 : 0;
      const leaderStart = leaderStartOf(index, row.label);
      const leaderEnd = cellRight - valueWidth;

      if (leaderEnd > leaderStart + 1) {
        addLine(
          ctx,
          leaderStart,
          ctx.y + 4.6,
          leaderEnd,
          ctx.y + 4.6,
          theme.line.hair,
          theme.colors.line,
          [0.5, 0.9],
        );
      }

      if (lines.length > 1) {
        for (const [lineIndex, line] of lines.entries()) {
          addText(
            ctx,
            line,
            leaderStart,
            ctx.y + 0.9 + lineIndex * lineStep,
            theme.type.body,
            'regular',
            theme.colors.ink,
          );
        }
      } else if (value) {
        addText(
          ctx,
          value,
          cellRight,
          // 줄인 글자도 같은 밑선에 앉힌다.
          ctx.y + 0.9 + baselineOffset(theme.type.body) - baselineOffset(size),
          size,
          'regular',
          theme.colors.ink,
          'right',
        );
      }
    }
    ctx.y += rowHeight;
  }

  if (ctx.y === startedAt) ctx.y += theme.kv.rowHeight;
  ctx.y += theme.kv.gap;
}

function drawParties(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'parties' }>): void {
  const { theme, metrics } = ctx;
  const gap = theme.parties.gap;
  const width = (contentWidth(theme) - gap) / 2;
  const padding = theme.parties.padding;
  const lineHeight = theme.parties.lineHeight;
  // 빈 양식에서는 당사자 이름·주소가 남지 않도록 값을 비운다.
  const partyValues = ctx.mode === 'blank' ? {} : ctx.values;
  const leftLines =
    typeof block.left.lines === 'function' ? block.left.lines(partyValues) : block.left.lines;
  const rightLines =
    typeof block.right.lines === 'function' ? block.right.lines(partyValues) : block.right.lines;
  const wrapLines = (lines: readonly string[]): string[] =>
    lines.flatMap((line) => {
      const trimmed = line.trim();
      if (!trimmed) return [];
      return wrapText(trimmed, width - padding * 2, theme.type.table, 'regular', metrics);
    });
  const leftWrapped = wrapLines(leftLines);
  const rightWrapped = wrapLines(rightLines);
  const maxLines = Math.max(leftWrapped.length, rightWrapped.length, block.minLines ?? 5);
  const height = Math.max(
    block.minHeight ?? theme.parties.minHeight,
    padding * 2 + maxLines * lineHeight + 5,
  );

  ensureSpace(ctx, height + 6);

  const boxes = [
    { x: theme.margins.left, label: block.left.label, lines: leftWrapped },
    {
      x: theme.margins.left + width + gap,
      label: block.right.label,
      lines: rightWrapped,
    },
  ];

  for (const box of boxes) {
    addRect(ctx, box.x, ctx.y, width, height, {
      stroke: theme.colors.line,
      strokeWidth: theme.line.thin,
    });
    addText(
      ctx,
      box.label,
      box.x + padding,
      ctx.y + 2.2,
      theme.type.label,
      'regular',
      theme.colors.muted,
    );
    let lineY = ctx.y + 7.2;
    for (const line of box.lines) {
      addText(ctx, line, box.x + padding, lineY, theme.type.table, 'regular', theme.colors.ink);
      lineY += lineHeight;
    }
  }

  ctx.y += height + 6;
}

function drawTable(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'table' }>): void {
  const { theme, metrics } = ctx;
  const width = contentWidth(theme);
  const left = theme.margins.left;
  const right = contentRight(theme);
  const padding = theme.table.padding;
  const headerHeight = theme.table.headerHeight;
  const baseRowHeight = theme.table.rowHeight;
  const lineStep = 4.2;

  const requested = block.columnCountField
    ? Number(ctx.values[block.columnCountField])
    : Number.NaN;
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), block.columns.length)
    : block.columns.length;
  const columns = block.columns.slice(0, limit).map((column) => ({
    ...column,
    label: column.labelField ? fieldValue(ctx, column.labelField) : column.label,
  }));

  const totalWidth = columns.reduce((sum, column) => sum + column.width, 0) || 1;
  const widths = columns.map((column) => (column.width / totalWidth) * width);
  const starts: number[] = [];
  let cursor = left;
  for (const columnWidth of widths) {
    starts.push(cursor);
    cursor += columnWidth;
  }

  const sourceRows =
    ctx.mode === 'blank'
      ? []
      : typeof block.rows === 'function'
        ? block.rows(ctx.values, ctx.rows)
        : block.rows;
  const minRows = ctx.mode === 'blank' && block.blankMinRows ? block.blankMinRows : block.minRows;
  const rows =
    minRows && sourceRows.length < minRows
      ? [...sourceRows, ...Array.from({ length: minRows - sourceRows.length }, () => [])]
      : sourceRows;

  const drawGrid = (top: number, height: number): void => {
    if (!block.grid) return;
    for (const x of [...starts, left + width]) {
      addLine(ctx, x, top, x, top + height, theme.line.hair, theme.colors.line);
    }
  };

  const drawHeader = (): void => {
    ensureSpace(ctx, headerHeight + baseRowHeight);
    addRect(ctx, left, ctx.y, width, headerHeight, {
      fill: theme.colors.fill,
    });
    drawGrid(ctx.y, headerHeight);
    for (let index = 0; index < columns.length; index += 1) {
      const column = columns[index];
      if (!column) continue;
      const cellWidth = widths[index] ?? 0;
      const x = starts[index] ?? left;
      const align = column.align ?? 'left';
      const anchor =
        align === 'right'
          ? x + cellWidth - padding
          : align === 'center'
            ? x + cellWidth / 2
            : x + padding;
      // 업체 이름처럼 사용자가 정한 제목은 옆 칸을 덮지 않게 칸에 맞춘다.
      const label: FittedCell =
        column.labelField && column.label
          ? fitBox(
              column.label,
              cellWidth - padding * 2,
              headerHeight,
              theme.type.table,
              'bold',
              metrics,
            )
          : { lines: [column.label], size: theme.type.table };
      const labelStep = ptToMm(label.size) * BOX_LINE;
      const labelTop =
        ctx.y + rowTextTop(headerHeight - (label.lines.length - 1) * labelStep, label.size);
      label.lines.forEach((line, lineIndex) => {
        addText(
          ctx,
          line,
          anchor,
          labelTop + lineIndex * labelStep,
          label.size,
          'bold',
          theme.colors.muted,
          align,
        );
      });
    }
    ctx.y += headerHeight;
  };

  drawHeader();

  for (const row of rows) {
    // 칸보다 긴 글은 줄을 바꾸고 그 행만 높인다. 오른쪽 정렬(금액·수량)은 글자를 줄여 한 줄로 둔다.
    const cells = columns.map((column, index): FittedCell => {
      const value = (row[index] ?? '').trim();
      const available = (widths[index] ?? 0) - padding * 2;
      if (!value || column.checkbox) return { lines: value ? [value] : [], size: theme.type.table };
      if (column.align === 'right' && isNumeric(value)) {
        const fitted = shrinkToFit(value, available, theme.type.table, metrics);
        return { lines: [fitted.text], size: fitted.size };
      }
      return fitCell(value, available, theme.type.table, metrics);
    });
    const lineCount = Math.max(1, ...cells.map((cell) => cell.lines.length));
    const rowHeight = baseRowHeight + (lineCount - 1) * lineStep;
    if (ctx.y + rowHeight > contentBottom(theme)) {
      newPage(ctx);
      drawHeader();
    }
    drawGrid(ctx.y, rowHeight);
    for (let index = 0; index < columns.length; index += 1) {
      const column = columns[index];
      if (!column) continue;
      const cellWidth = widths[index] ?? 0;
      const x = starts[index] ?? left;
      const cell = cells[index];
      const value = cell?.lines[0] ?? '';

      if (column.checkbox) {
        const boxSize = 3.1;
        const boxX = x + (cellWidth - boxSize) / 2;
        const boxY = ctx.y + (rowHeight - boxSize) / 2;
        addRect(ctx, boxX, boxY, boxSize, boxSize, {
          stroke: theme.colors.muted,
          strokeWidth: 0.25,
        });
        if (value) {
          addLine(ctx, boxX + 0.6, boxY + 1.6, boxX + 1.3, boxY + 2.4, 0.45, theme.colors.accent);
          addLine(ctx, boxX + 1.3, boxY + 2.4, boxX + 2.6, boxY + 0.6, 0.45, theme.colors.accent);
        }
        continue;
      }

      if (!cell || !value) continue;
      const align = column.align ?? 'left';
      const anchor =
        align === 'right'
          ? x + cellWidth - padding
          : align === 'center'
            ? x + cellWidth / 2
            : x + padding;
      const firstTop =
        ctx.y + rowTextTop(rowHeight - (cell.lines.length - 1) * lineStep, cell.size);
      for (const [lineIndex, line] of cell.lines.entries()) {
        addText(
          ctx,
          line,
          anchor,
          firstTop + lineIndex * lineStep,
          cell.size,
          'regular',
          theme.colors.ink,
          align,
        );
      }
    }
    ctx.y += rowHeight;
    addLine(ctx, left, ctx.y, right, ctx.y, theme.line.hair, theme.colors.line);
  }

  ctx.y += 4;
}

function drawTotals(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'totals' }>): void {
  const { theme } = ctx;
  const width = block.width ?? theme.totals.width;
  const x = contentRight(theme) - width;
  const padding = theme.totals.padding;
  const rowHeight = theme.totals.rowHeight;
  const height = rowHeight * block.rows.length;

  ensureSpace(ctx, height + 9);
  addLine(ctx, x, ctx.y, x + width, ctx.y, theme.line.strong, theme.colors.accent);

  let rowY = ctx.y + 2;
  for (let index = 0; index < block.rows.length; index += 1) {
    const row = block.rows[index];
    if (!row) continue;
    const strong = Boolean(row.strong);
    const size = strong ? theme.type.body : theme.type.table;
    const weight: Weight = strong ? 'bold' : 'regular';
    // 합계 행 구분선은 앞 행과의 경계에만 긋는다. 첫 행이 합계면 강조선과 겹쳐 보인다.
    if (strong && index > 0) {
      addLine(ctx, x, rowY - 1, x + width, rowY - 1, theme.line.hair, theme.colors.line);
    }
    const textTop = rowY + rowTextTop(rowHeight, size);
    addText(
      ctx,
      row.label,
      x + padding,
      textTop,
      size,
      weight,
      strong ? theme.colors.ink : theme.colors.muted,
    );
    addText(
      ctx,
      fieldValue(ctx, row.field, row.value),
      x + width - padding,
      textTop,
      size,
      weight,
      theme.colors.ink,
      'right',
    );
    rowY += rowHeight;
  }

  ctx.y += height + 8;
}

/** 본문 상자를 쪽 사이에서 나눌 때 앞쪽에 남길 최소 줄 수. */
const SPLIT_MIN_LINES = 8;

function drawTextBox(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'text' }>): void {
  const { theme, metrics } = ctx;
  const width = contentWidth(theme);
  const padding = theme.textBox.padding;

  if (block.label) {
    addText(ctx, block.label, theme.margins.left, ctx.y, theme.type.body, 'bold', theme.colors.ink);
    ctx.y += 5.5;
  }

  const text = fieldValue(ctx, block.field);
  const lines = wrapText(text, width - padding * 2, theme.type.body, 'regular', metrics);
  const lineHeight = theme.textBox.lineHeight;
  const minLines = block.minLines ?? 3;
  const fitLines = (from: number) =>
    Math.floor((contentBottom(theme) - 4 - from - padding * 2) / lineHeight);
  const pageLines = fitLines(theme.margins.top);

  let rest = lines;
  // 글이 남은 자리보다 길면 상자를 쪽마다 나눠 그린다. 다음 쪽에 통째로 들어가고
  // 이 쪽에 남은 자리가 적으면 나누지 않고 넘긴다.
  while (rest.length > fitLines(ctx.y)) {
    const room = fitLines(ctx.y);
    if (rest.length <= pageLines && room < SPLIT_MIN_LINES) break;
    if (room >= Math.min(SPLIT_MIN_LINES, pageLines)) {
      drawTextBoxPart(ctx, rest.slice(0, room), room);
      rest = rest.slice(room);
    }
    newPage(ctx);
  }

  const lineCount = Math.max(lines.length === rest.length ? minLines : 1, rest.length);
  ensureSpace(ctx, padding * 2 + lineCount * lineHeight + 4);
  drawTextBoxPart(ctx, rest, lineCount);
}

/** 상자 하나를 그린다. 글이 없으면 손으로 쓸 줄을 긋는다. */
function drawTextBoxPart(ctx: LayoutContext, lines: readonly string[], lineCount: number): void {
  const { theme } = ctx;
  const width = contentWidth(theme);
  const padding = theme.textBox.padding;
  const height = padding * 2 + lineCount * theme.textBox.lineHeight;

  addRect(ctx, theme.margins.left, ctx.y, width, height, {
    stroke: theme.colors.line,
    strokeWidth: theme.line.thin,
  });

  if (lines.length > 0) {
    for (let index = 0; index < lines.length; index += 1) {
      addText(
        ctx,
        lines[index] ?? '',
        theme.margins.left + padding,
        ctx.y + padding + index * theme.textBox.lineHeight - 0.5,
        theme.type.body,
        'regular',
        theme.colors.ink,
      );
    }
  } else {
    for (let index = 0; index < lineCount; index += 1) {
      const lineY =
        ctx.y + padding + index * theme.textBox.lineHeight + theme.textBox.lineHeight - 1.2;
      addLine(
        ctx,
        theme.margins.left + padding,
        lineY,
        contentRight(theme) - padding,
        lineY,
        theme.line.hair,
        theme.colors.line,
        [0.6, 1],
      );
    }
  }

  ctx.y += height + 4;
}

function drawSignature(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'signature' }>): void {
  const { theme, metrics } = ctx;
  const roles = block.rolesField
    ? parseRoleLabels(ctx.values[block.rolesField] ?? '')
    : (block.roles ?? []);
  if (roles.length === 0) return;

  const cellWidth = Math.min(theme.signature.cellWidth, contentWidth(theme) / roles.length);
  const totalWidth = cellWidth * roles.length;
  const x = contentRight(theme) - totalWidth;
  const headerHeight = block.formal ? theme.signature.formalHeader : 0;
  const totalHeight = headerHeight + theme.signature.height;

  if (block.bottom) {
    const desired = contentBottom(theme) - totalHeight - 2;
    if (ctx.y < desired) ctx.y = desired;
    ensureSpace(ctx, totalHeight);
  } else {
    ensureSpace(ctx, totalHeight + 8);
  }

  if (block.formal) {
    addRect(ctx, x, ctx.y, totalWidth, headerHeight, {
      fill: theme.colors.fill,
      stroke: theme.colors.line,
      strokeWidth: theme.line.thin,
    });
    addText(
      ctx,
      '결재',
      x + totalWidth / 2,
      ctx.y + 1.2,
      theme.type.label,
      'bold',
      theme.colors.muted,
      'center',
    );
    ctx.y += headerHeight;
  }

  addRect(ctx, x, ctx.y, totalWidth, theme.signature.height, {
    stroke: theme.colors.line,
    strokeWidth: theme.line.thin,
  });

  for (let index = 0; index < roles.length; index += 1) {
    const cellX = x + index * cellWidth;
    if (index > 0) {
      addLine(
        ctx,
        cellX,
        ctx.y,
        cellX,
        ctx.y + theme.signature.height,
        theme.line.hair,
        theme.colors.line,
      );
    }
    addText(
      ctx,
      clipText(roles[index] ?? '', cellWidth - 4, theme.type.label, 'regular', metrics),
      cellX + cellWidth / 2,
      ctx.y + 2.4,
      theme.type.label,
      'regular',
      theme.colors.muted,
      'center',
    );
    const sealed = Boolean(block.seal && index === 0 && ctx.assets.seal);
    if (sealed && ctx.assets.seal) {
      const asset = ctx.assets.seal;
      const scale = Math.min(13 / asset.width, 13 / asset.height, 1);
      const sealWidth = asset.width * scale;
      const sealHeight = asset.height * scale;
      ctx.page.ops.push({
        kind: 'image',
        x: cellX + (cellWidth - sealWidth) / 2,
        y: ctx.y + 5.5,
        width: sealWidth,
        height: sealHeight,
        src: asset.src,
      });
    }
    if (!sealed) {
      addText(
        ctx,
        '(서명)',
        cellX + cellWidth / 2,
        ctx.y + theme.signature.height - 6,
        theme.type.label,
        'regular',
        theme.colors.muted,
        'center',
      );
    }
  }

  ctx.y += theme.signature.height + (block.bottom ? 4 : 8);
}

function drawChecklist(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'checklist' }>): void {
  const { theme, metrics } = ctx;
  const items = block.field
    ? (ctx.mode === 'blank' ? '' : (ctx.values[block.field] ?? ''))
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
    : (block.items ?? []);
  // 빈 양식에서 사용자가 직접 쓸 수 있도록 빈 체크박스 줄을 남긴다.
  const resolved =
    items.length === 0 && block.field && ctx.mode === 'blank' ? ['', '', '', ''] : items;
  if (resolved.length === 0) return;

  const columns = block.columns ?? 1;
  const gap = 6;
  const width = (contentWidth(theme) - gap * (columns - 1)) / columns;
  const rowHeight = 7;
  const boxSize = 3.1;
  const lineStep = 4.4;

  for (let start = 0; start < resolved.length; start += columns) {
    // 긴 항목은 줄을 바꾸고 그 줄만 높인다.
    const cells = resolved
      .slice(start, start + columns)
      .map((item) => fitCell(item, width - boxSize - 3.5, 9, metrics));
    const lineCount = Math.max(1, ...cells.map((cell) => cell.lines.length));
    const height = rowHeight + (lineCount - 1) * lineStep;
    ensureSpace(ctx, height);
    cells.forEach((cell, column) => {
      const x = theme.margins.left + column * (width + gap);
      // 폰트에 □ 글리프가 없어도 되도록 체크박스는 벡터로 그린다.
      addRect(ctx, x, ctx.y + (rowHeight - boxSize) / 2, boxSize, boxSize, {
        stroke: theme.colors.muted,
        strokeWidth: 0.25,
      });
      cell.lines.forEach((line, index) => {
        addText(
          ctx,
          line,
          x + boxSize + 2.5,
          ctx.y + rowTextTop(rowHeight, cell.size) + index * lineStep,
          cell.size,
          'regular',
          theme.colors.ink,
        );
      });
    });
    ctx.y += height;
  }

  ctx.y += 4;
}

function fitSize(
  ctx: LayoutContext,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight: Weight,
): number {
  let size = maxSize;
  while (size > minSize && ctx.metrics.widthOf(text, size, weight) > maxWidth) {
    size -= 0.5;
  }
  return size;
}

function drawCentered(
  ctx: LayoutContext,
  text: string,
  centerX: number,
  top: number,
  maxWidth: number,
  size: number,
  weight: Weight,
  color: string,
  maxLines = 1,
): number {
  let fitted = size;
  while (
    fitted > MIN_TEXT_SIZE &&
    wrapText(text, maxWidth, fitted, weight, ctx.metrics).length > maxLines
  ) {
    fitted -= 0.5;
  }
  let cursor = top;
  for (const line of clipLines(text, maxWidth, maxLines, fitted, weight, ctx.metrics)) {
    addText(ctx, line.trim(), centerX, cursor, fitted, weight, color, 'center');
    cursor += ptToMm(fitted) * 1.32;
  }
  return cursor;
}

function drawPlainLabelSlot(
  ctx: LayoutContext,
  slot: LabelSlot,
  x: number,
  y: number,
  width: number,
  height: number,
  padding: number,
): void {
  const { theme, metrics } = ctx;
  const innerWidth = width - padding * 2;
  let cursor = y + padding + 3;

  // 받는 곳과 주소는 잘리면 배달되지 않으므로 두 줄까지 쓰고, 그래도 넘치면 글자를 줄인다.
  const drawFitted = (text: string, size: number, weight: Weight, color: string, gap: number) => {
    const twoLines = ptToMm(size) * BOX_LINE * 2;
    const fitted = fitBox(text, innerWidth, twoLines, size, weight, metrics);
    const step = ptToMm(fitted.size) * BOX_LINE;
    fitted.lines.forEach((line, index) => {
      addText(ctx, line, x + padding, cursor + index * step, fitted.size, weight, color);
    });
    cursor += gap + (fitted.lines.length - 1) * step;
  };
  if (slot.title) drawFitted(slot.title, 11, 'bold', theme.colors.ink, 6.5);
  if (slot.subtitle) drawFitted(slot.subtitle, 8.5, 'regular', theme.colors.muted, 5);
  for (const value of slot.lines ?? []) {
    const line = value.trim();
    if (!line) continue;
    const wrapped = wrapText(line, innerWidth, 8.5, 'regular', metrics);
    for (const part of wrapped) {
      if (cursor > y + height - padding - 4) break;
      addText(ctx, part, x + padding, cursor, 8.5, 'regular', theme.colors.ink);
      cursor += 4.6;
    }
  }
  if (slot.note) {
    const note = fitBox(slot.note, innerWidth, 7, 7.5, 'regular', metrics);
    const step = ptToMm(note.size) * BOX_LINE;
    const noteTop = y + height - padding - 2 - (note.lines.length - 1) * step;
    note.lines.forEach((line, index) => {
      addText(
        ctx,
        line,
        x + padding,
        noteTop + index * step,
        note.size,
        'regular',
        theme.colors.muted,
      );
    });
  }
}

function drawBadgeSlot(
  ctx: LayoutContext,
  slot: LabelSlot,
  x: number,
  y: number,
  width: number,
  height: number,
  padding: number,
): void {
  const { theme, metrics } = ctx;
  const pad = Math.max(3, padding);
  const band = Math.min(10, Math.max(7, height * 0.16));
  const center = x + width / 2;
  const innerWidth = width - pad * 2;

  addRect(ctx, x, y, width, band, { fill: theme.colors.accent });

  if (slot.eyebrow) {
    const room = innerWidth - (slot.tag ? 22 : 0);
    const eyebrow = shrinkToFit(slot.eyebrow, room, 7, metrics, 'bold');
    addText(
      ctx,
      eyebrow.text,
      x + pad,
      y + band / 2 - 2.3,
      eyebrow.size,
      'bold',
      theme.colors.paper,
    );
  }
  if (slot.tag) {
    const tag = shrinkToFit(slot.tag, 20, 7, metrics, 'bold');
    addText(
      ctx,
      tag.text,
      x + width - pad,
      y + band / 2 - 2.3,
      tag.size,
      'bold',
      theme.colors.paper,
      'right',
    );
  }

  const name = slot.title ?? '';
  const nameSize = fitSize(ctx, name, innerWidth, 21, 8, 'bold');
  const nameTop = y + band + Math.max(5, height * 0.09);
  addText(
    ctx,
    clipText(name, innerWidth, nameSize, 'bold', metrics),
    center,
    nameTop,
    nameSize,
    'bold',
    theme.colors.ink,
    'center',
  );

  const subTop = nameTop + ptToMm(nameSize) * 1.2 + 1.2;
  if (slot.subtitle) {
    const subtitle = shrinkToFit(slot.subtitle, innerWidth, 9, metrics);
    addText(
      ctx,
      subtitle.text,
      center,
      subTop,
      subtitle.size,
      'regular',
      theme.colors.muted,
      'center',
    );
  }

  const ruleY = subTop + 7;
  addLine(ctx, center - 10, ruleY, center + 10, ruleY, theme.line.strong, theme.colors.accent);

  const lines = (slot.lines ?? []).map((line) => line.trim()).filter(Boolean);
  const bottom = y + height - pad;
  lines.slice(0, 3).forEach((line, index) => {
    const fitted = shrinkToFit(line, innerWidth, 7.2, metrics);
    addText(
      ctx,
      fitted.text,
      center,
      bottom - 9 + index * 4,
      fitted.size,
      'regular',
      theme.colors.muted,
      'center',
    );
  });
}

function drawInvitationSlot(
  ctx: LayoutContext,
  slot: LabelSlot,
  x: number,
  y: number,
  width: number,
  height: number,
  padding: number,
): void {
  const { theme, metrics } = ctx;
  const pad = Math.max(5, padding);
  const inset = 3;
  const center = x + width / 2;
  const innerWidth = width - pad * 2;

  addRect(ctx, x + inset, y + inset, width - inset * 2, height - inset * 2, {
    stroke: theme.colors.accent,
    strokeWidth: 0.35,
  });
  addRect(
    ctx,
    x + inset + 1.7,
    y + inset + 1.7,
    width - (inset + 1.7) * 2,
    height - (inset + 1.7) * 2,
    { stroke: theme.colors.line, strokeWidth: theme.line.hair },
  );

  let cursor = y + 20;
  addText(
    ctx,
    slot.eyebrow ?? 'I N V I T A T I O N',
    center,
    cursor,
    6.8,
    'bold',
    theme.colors.accent,
    'center',
  );
  cursor += 10;

  const title = slot.title ?? '';
  const titleSize = fitSize(ctx, title, innerWidth, 18, 12, 'bold');
  cursor = drawCentered(
    ctx,
    title,
    center,
    cursor,
    innerWidth,
    titleSize,
    'bold',
    theme.colors.ink,
    3,
  );
  cursor += 2;

  if (slot.subtitle) {
    cursor = drawCentered(
      ctx,
      slot.subtitle,
      center,
      cursor,
      innerWidth,
      8.5,
      'regular',
      theme.colors.muted,
      2,
    );
  }

  cursor += 2;
  addLine(ctx, center - 12, cursor, center + 12, cursor, theme.line.strong, theme.colors.accent);

  const lines = (slot.lines ?? []).map((line) => line.trim());
  const dateTop = Math.max(y + height * 0.36, cursor + 4);
  let placeTop = dateTop + 8;
  if (lines[0]) {
    const end = drawCentered(
      ctx,
      lines[0],
      center,
      dateTop,
      innerWidth,
      11.5,
      'bold',
      theme.colors.ink,
      2,
    );
    placeTop = Math.max(placeTop, end + 1);
  }
  let messageTop = y + height * 0.51;
  if (lines[1]) {
    const end = drawCentered(
      ctx,
      lines[1],
      center,
      placeTop,
      innerWidth,
      8.5,
      'regular',
      theme.colors.muted,
      2,
    );
    messageTop = Math.max(messageTop, end + 4);
  }

  const ornamentY = y + height * 0.76;
  const ornament = 2.4;
  let messageEnd = messageTop;
  const bottomY = y + height - pad - 17;
  if (lines[2]) {
    const maxLines = Math.max(1, Math.floor((bottomY - messageTop - 8) / 4.6));
    messageEnd = drawCentered(
      ctx,
      lines[2],
      center,
      messageTop,
      innerWidth - 6,
      8.5,
      'regular',
      theme.colors.ink,
      maxLines,
    );
  }

  // 카드 아래쪽의 빈 공간을 메우는 작은 다이아몬드 장식. 인사말이 길어 빈 공간이 없으면 뺀다.
  if (messageEnd < ornamentY - ornament - 1) {
    addLine(
      ctx,
      center,
      ornamentY - ornament,
      center + ornament,
      ornamentY,
      theme.line.thin,
      theme.colors.accent,
    );
    addLine(
      ctx,
      center + ornament,
      ornamentY,
      center,
      ornamentY + ornament,
      theme.line.thin,
      theme.colors.accent,
    );
    addLine(
      ctx,
      center,
      ornamentY + ornament,
      center - ornament,
      ornamentY,
      theme.line.thin,
      theme.colors.accent,
    );
    addLine(
      ctx,
      center - ornament,
      ornamentY,
      center,
      ornamentY - ornament,
      theme.line.thin,
      theme.colors.accent,
    );
  }

  addLine(ctx, x + pad, bottomY, x + width - pad, bottomY, theme.line.hair, theme.colors.line);
  addText(ctx, 'R S V P', center, bottomY - 5, 5.8, 'bold', theme.colors.accent, 'center');
  if (lines[3]) {
    const fitted = shrinkToFit(lines[3], innerWidth, 7.4, metrics, 'bold');
    addText(ctx, fitted.text, center, bottomY + 4, fitted.size, 'bold', theme.colors.ink, 'center');
  }
  if (lines[4]) {
    const fitted = shrinkToFit(lines[4], innerWidth, 7, metrics, 'regular');
    addText(
      ctx,
      fitted.text,
      center,
      bottomY + 9,
      fitted.size,
      'regular',
      theme.colors.muted,
      'center',
    );
  }
}

function drawTicketSlot(
  ctx: LayoutContext,
  slot: LabelSlot,
  x: number,
  y: number,
  width: number,
  height: number,
  padding: number,
): void {
  const { theme, metrics } = ctx;
  const pad = Math.max(3, padding);
  const stubWidth = Math.min(24, Math.max(18, width * 0.26));
  const stubX = x + width - stubWidth;
  const mainWidth = stubX - x - pad * 2;
  const centerMain = x + (stubX - x) / 2;

  addRect(ctx, x, y, width, height, {
    stroke: theme.colors.line,
    strokeWidth: theme.line.thin,
  });
  addRect(ctx, x, y, stubX - x, 6.5, { fill: theme.colors.accent });
  addText(
    ctx,
    clipText(slot.eyebrow ?? 'ADMIT ONE', mainWidth, 6.5, 'bold', metrics),
    x + pad,
    y + 1.5,
    6.5,
    'bold',
    theme.colors.paper,
  );

  const dash: readonly [number, number] = [1.5, 1.3];
  addLine(ctx, stubX, y + 2, stubX, y + height - 2, theme.line.strong, theme.colors.muted, dash);
  addLine(ctx, stubX, y, stubX, y + 2, theme.line.thin, theme.colors.muted);
  addLine(ctx, stubX, y + height - 2, stubX, y + height, theme.line.thin, theme.colors.muted);

  const title = slot.title ?? '';
  const titleSize = fitSize(ctx, title, mainWidth, 13, 9, 'bold');
  let cursor = y + 10;
  cursor = drawCentered(
    ctx,
    title,
    centerMain,
    cursor,
    mainWidth,
    titleSize,
    'bold',
    theme.colors.ink,
    2,
  );
  cursor += 2;

  if (slot.subtitle) {
    cursor = drawCentered(
      ctx,
      slot.subtitle,
      centerMain,
      cursor,
      mainWidth,
      8.8,
      'bold',
      theme.colors.ink,
      2,
    );
  }

  // 빈 줄도 자리를 지켜야 장소·이름·안내가 서로 바뀌지 않는다.
  const lines = (slot.lines ?? []).map((line) => line.trim());
  if (lines[0]) {
    cursor = drawCentered(
      ctx,
      lines[0],
      centerMain,
      cursor + 1,
      mainWidth,
      7.5,
      'regular',
      theme.colors.muted,
      2,
    );
  }

  const mainBottom = y + height - pad;
  if (lines[1]) {
    const fitted = shrinkToFit(lines[1], mainWidth, 7.2, metrics, 'regular');
    addText(ctx, fitted.text, x + pad, mainBottom - 8, fitted.size, 'regular', theme.colors.ink);
  }
  if (lines[2]) {
    const fitted = shrinkToFit(lines[2], mainWidth, 6.5, metrics, 'regular');
    addText(
      ctx,
      fitted.text,
      x + pad,
      mainBottom - 3.5,
      fitted.size,
      'regular',
      theme.colors.muted,
    );
  }

  const stubPad = 3;
  const stubInner = stubWidth - stubPad * 2;
  addText(ctx, 'NO.', stubX + stubPad, y + 9, 5.6, 'bold', theme.colors.muted);
  const tag = shrinkToFit(slot.tag ?? '—', stubInner, 10, metrics, 'bold');
  addText(ctx, tag.text, stubX + stubPad, y + 13, tag.size, 'bold', theme.colors.ink);
  addLine(
    ctx,
    stubX + stubPad,
    y + height * 0.44,
    stubX + stubWidth - stubPad,
    y + height * 0.44,
    theme.line.hair,
    theme.colors.line,
  );
  addText(ctx, 'SEAT', stubX + stubPad, y + height * 0.5, 5.6, 'bold', theme.colors.muted);
  const seat = shrinkToFit(slot.note ?? '—', stubInner, 10, metrics, 'bold');
  addText(
    ctx,
    seat.text,
    stubX + stubPad,
    y + height * 0.55,
    seat.size,
    'bold',
    theme.colors.accent,
  );
  if (lines[1]) {
    const fitted = shrinkToFit(lines[1], stubInner, 6.2, metrics, 'regular');
    addText(
      ctx,
      fitted.text,
      stubX + stubPad,
      y + height - 6,
      fitted.size,
      'regular',
      theme.colors.muted,
    );
  }
}

function drawLabelGrid(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'labelGrid' }>): void {
  const { theme } = ctx;
  const gap = block.gap ?? 3;
  const padding = block.padding ?? 4;
  const width = contentWidth(theme);
  const top = ctx.y;
  const bottom = contentBottom(theme);
  const height = bottom - top;
  const columns = block.columns;
  const rows = block.rows;
  const slotWidth = (width - gap * (columns - 1)) / columns;
  const slotHeight = (height - gap * (rows - 1)) / rows;
  const slots = block.slots(ctx.values, ctx.rows);
  const design = block.design ?? 'plain';

  for (let index = 0; index < columns * rows; index += 1) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = theme.margins.left + column * (slotWidth + gap);
    const y = top + row * (slotHeight + gap);

    if (block.cutLines === false) {
      addRect(ctx, x, y, slotWidth, slotHeight, {
        stroke: theme.colors.line,
        strokeWidth: theme.line.thin,
      });
    } else {
      const dash = [1.4, 1.2] as const;
      addLine(ctx, x, y, x + slotWidth, y, theme.line.hair, theme.colors.line, dash);
      addLine(
        ctx,
        x + slotWidth,
        y,
        x + slotWidth,
        y + slotHeight,
        theme.line.hair,
        theme.colors.line,
        dash,
      );
      addLine(
        ctx,
        x + slotWidth,
        y + slotHeight,
        x,
        y + slotHeight,
        theme.line.hair,
        theme.colors.line,
        dash,
      );
      addLine(ctx, x, y + slotHeight, x, y, theme.line.hair, theme.colors.line, dash);
    }

    const baseSlot = slots[index];
    const slot =
      ctx.mode === 'blank' &&
      (!baseSlot || (design !== 'plain' && !baseSlot.lines?.some((line) => line.trim())))
        ? defaultLabelSlot(design)
        : baseSlot;
    if (!slot) continue;

    if (design === 'badge') {
      drawBadgeSlot(ctx, slot, x, y, slotWidth, slotHeight, padding);
    } else if (design === 'invitation') {
      drawInvitationSlot(ctx, slot, x, y, slotWidth, slotHeight, padding);
    } else if (design === 'ticket') {
      drawTicketSlot(ctx, slot, x, y, slotWidth, slotHeight, padding);
    } else {
      drawPlainLabelSlot(ctx, slot, x, y, slotWidth, slotHeight, padding);
    }
  }

  ctx.y = bottom + 4;
}

function drawParagraph(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'paragraph' }>): void {
  const { theme, metrics } = ctx;
  const size = block.size ?? theme.type.body;
  const weight: Weight = block.bold ? 'bold' : 'regular';
  const color = block.color ?? theme.colors.ink;
  const text = (block.field ? fieldValue(ctx, block.field) : (block.text ?? '')).trim();
  const lineHeight = ptToMm(size) * 1.65;
  const before = block.before ?? 0;
  const align = block.align ?? 'left';

  if (!text) {
    if (ctx.mode === 'blank' && block.field && block.blankLine) {
      ensureSpace(ctx, before + lineHeight + 2);
      ctx.y += before;
      const width = block.blankLine;
      const startX =
        align === 'center'
          ? theme.paper.width / 2 - width / 2
          : align === 'right'
            ? contentRight(theme) - width
            : theme.margins.left;
      addLine(
        ctx,
        startX,
        ctx.y + lineHeight * 0.7,
        startX + width,
        ctx.y + lineHeight * 0.7,
        0.25,
        theme.colors.line,
        [0.6, 1],
      );
      ctx.y += lineHeight + (block.after ?? 0);
    }
    return;
  }

  const lines = wrapText(text, contentWidth(theme), size, weight, metrics);

  const tooTall = before + lines.length * lineHeight + 2 > contentBottom(theme) - theme.margins.top;
  ensureSpace(ctx, before + (tooTall ? 1 : lines.length) * lineHeight + 2);
  ctx.y += before;

  const x =
    align === 'center'
      ? theme.paper.width / 2
      : align === 'right'
        ? contentRight(theme)
        : theme.margins.left;
  for (const line of lines) {
    if (tooTall) ensureSpace(ctx, lineHeight); // 한 쪽보다 긴 글은 줄 단위로 넘긴다.
    addText(ctx, line, x, ctx.y, size, weight, color, align);
    ctx.y += lineHeight;
  }

  ctx.y += block.after ?? 0;
}

function drawDivider(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'divider' }>): void {
  const { theme } = ctx;
  const width = block.width ?? 30;
  const thickness = block.thickness ?? 0.5;
  const before = block.before ?? 0;
  const after = block.after ?? 0;

  ensureSpace(ctx, before + thickness + after + 2);
  ctx.y += before;
  const x = theme.paper.width / 2 - width / 2;
  addLine(ctx, x, ctx.y, x + width, ctx.y, thickness, block.color ?? theme.colors.accent);
  ctx.y += thickness + after;
}

function drawIssuer(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'issuer' }>): void {
  const { theme, metrics } = ctx;
  const dateValue =
    block.dateField && ctx.mode !== 'blank' ? (ctx.values[block.dateField] ?? '').trim() : '';
  const dateMeta = block.dateField
    ? ctx.template.fields.find((field) => field.id === block.dateField)
    : undefined;
  const date = dateValue && dateMeta?.type === 'date' ? formatDateKorean(dateValue) : dateValue;
  const company = fieldValue(ctx, block.companyField);
  const ceo = fieldValue(ctx, block.ceoField);
  const blank = ctx.mode === 'blank';
  const align = block.align ?? 'center';
  const height = 20;

  if (block.bottom) {
    const desired = contentBottom(theme) - height - 10;
    if (ctx.y < desired) ctx.y = desired;
    ensureSpace(ctx, height);
  } else {
    ensureSpace(ctx, height + 4);
    ctx.y += block.before ?? 0;
  }

  const seal = block.seal ? ctx.assets.seal : undefined;
  const sealScale = seal ? Math.min(15 / seal.width, 15 / seal.height, 1) : 0;
  const sealWidth = seal ? seal.width * sealScale : 0;
  const sealHeight = seal ? seal.height * sealScale : 0;
  const gap = seal ? 4 : 0;
  const companyWidth = metrics.widthOf(company || '대표이사', theme.type.section, 'bold');
  const ceoLine = ceo ? `대표이사 ${ceo}` : '대표이사';
  const ceoWidth = metrics.widthOf(ceoLine, theme.type.label, 'regular');
  const textWidth = Math.max(companyWidth, ceoWidth, 34);
  const totalWidth = textWidth + (seal ? gap + sealWidth : 0);
  const groupStart =
    align === 'center' ? theme.paper.width / 2 - totalWidth / 2 : contentRight(theme) - totalWidth;
  const textCenter = groupStart + textWidth / 2;
  const sealX = groupStart + textWidth + gap;

  const dateY = ctx.y;
  const companyY = ctx.y + 6;
  const ceoY = ctx.y + 12;
  const dotted = (y: number, lineWidth: number): void => {
    addLine(
      ctx,
      textCenter - lineWidth / 2,
      y + 4,
      textCenter + lineWidth / 2,
      y + 4,
      0.25,
      theme.colors.line,
      [0.6, 1],
    );
  };

  if (date) {
    addText(
      ctx,
      date,
      textCenter,
      dateY,
      theme.type.small,
      'regular',
      theme.colors.muted,
      'center',
    );
  } else if (blank) {
    dotted(dateY, 42);
  }

  if (company) {
    addText(
      ctx,
      company,
      textCenter,
      companyY,
      theme.type.body,
      'bold',
      theme.colors.ink,
      'center',
    );
  } else if (blank) {
    dotted(companyY, 58);
  }

  if (ceo || blank) {
    addText(
      ctx,
      ceoLine,
      textCenter,
      ceoY,
      theme.type.label,
      'regular',
      theme.colors.muted,
      'center',
    );
  }

  if (seal) {
    ctx.page.ops.push({
      kind: 'image',
      x: sealX,
      y: companyY - 1,
      width: sealWidth,
      height: sealHeight,
      src: seal.src,
    });
  }

  ctx.y += height + (block.after ?? 0);
}

function drawNotice(ctx: LayoutContext, text: string): void {
  const { theme, metrics } = ctx;
  const lines = wrapText(text, contentWidth(theme), theme.type.small, 'regular', metrics);
  const height = lines.length * 4.2;
  ensureSpace(ctx, height + 8);

  addLine(
    ctx,
    theme.margins.left,
    ctx.y,
    contentRight(theme),
    ctx.y,
    theme.line.hair,
    theme.colors.line,
  );
  ctx.y += 3;
  for (const line of lines) {
    addText(ctx, line, theme.margins.left, ctx.y, theme.type.small, 'regular', theme.colors.muted);
    ctx.y += 4.2;
  }
  ctx.y += 3;
}

function drawFooter(ctx: LayoutContext, showFooter: boolean): void {
  if (!showFooter) return;
  const { theme } = ctx;
  const total = ctx.pages.length;
  ctx.pages.forEach((page, index) => {
    const ops: DocOp[] = [
      {
        kind: 'line',
        x1: theme.margins.left,
        y1: theme.footer.ruleY,
        x2: contentRight(theme),
        y2: theme.footer.ruleY,
        width: theme.line.hair,
        color: theme.colors.line,
      },
      {
        kind: 'text',
        x: theme.margins.left,
        y: theme.footer.textY,
        text: ctx.template.footer ?? '',
        size: theme.type.small,
        weight: 'regular',
        color: theme.colors.muted,
        align: 'left',
      },
      {
        kind: 'text',
        x: contentRight(theme),
        y: theme.footer.textY,
        text: `${index + 1} / ${total}`,
        size: theme.type.small,
        weight: 'regular',
        color: theme.colors.muted,
        align: 'right',
      },
    ];
    page.ops.push(...ops);
  });
}

/**
 * 표준 전표 격자. 셀 병합(rowSpan·colSpan)과 세로 글자를 지원한다.
 * 칸마다 사각형을 그리므로 이웃 칸과 선이 겹쳐도 같은 색·굵기라 결과가 같다.
 */
function renderGrid(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'grid' }>): void {
  const { theme, metrics } = ctx;
  const rows: readonly GridRow[] =
    typeof block.rows === 'function' ? block.rows(ctx.values, ctx.rows, ctx.mode) : block.rows;
  if (rows.length === 0 || block.columns.length === 0) return;

  const lineColor = block.lineColor ?? theme.colors.line;
  const lineWidth = block.lineWidth ?? 0.15;
  const x0 = theme.margins.left + (block.x ?? 0);
  const top = ctx.y + (block.gapBefore ?? 0);
  const totalWidth = block.columns.reduce((sum, width) => sum + width, 0);
  const gridHeight = rows.reduce((sum, row) => sum + row.height, 0);

  const columnX: number[] = [];
  let cursor = 0;
  for (const width of block.columns) {
    columnX.push(cursor);
    cursor += width;
  }

  const horizontal: Array<{ y: number; x1: number; x2: number }> = [];
  const vertical: Array<{ x: number; y1: number; y2: number }> = [];
  const addEdges = (x: number, y: number, width: number, height: number) => {
    if (Math.abs(y - top) > 0.01) horizontal.push({ y, x1: x, x2: x + width });
    if (Math.abs(y + height - (top + gridHeight)) > 0.01) {
      horizontal.push({ y: y + height, x1: x, x2: x + width });
    }
    if (Math.abs(x - x0) > 0.01) vertical.push({ x, y1: y, y2: y + height });
    if (Math.abs(x + width - (x0 + totalWidth)) > 0.01) {
      vertical.push({ x: x + width, y1: y, y2: y + height });
    }
  };

  const occupied = rows.map(() => new Array<boolean>(block.columns.length).fill(false));
  let y = top;

  rows.forEach((row, rowIndex) => {
    let column = 0;
    for (const cell of row.cells) {
      while (column < block.columns.length && occupied[rowIndex]?.[column]) column += 1;
      if (column >= block.columns.length) break;

      const colSpan = Math.max(1, Math.min(cell.colSpan ?? 1, block.columns.length - column));
      const rowSpan = Math.max(1, Math.min(cell.rowSpan ?? 1, rows.length - rowIndex));
      for (let r = rowIndex; r < rowIndex + rowSpan; r += 1) {
        const occupancy = occupied[r];
        for (let c = column; c < column + colSpan && occupancy; c += 1) occupancy[c] = true;
      }

      const cellX = x0 + (columnX[column] ?? 0);
      let cellWidth = 0;
      for (let c = column; c < column + colSpan; c += 1) cellWidth += block.columns[c] ?? 0;
      let cellHeight = 0;
      for (let r = rowIndex; r < rowIndex + rowSpan; r += 1) cellHeight += rows[r]?.height ?? 0;

      if (cell.border !== false) addEdges(cellX, y, cellWidth, cellHeight);

      if (cell.guide === 'cross') {
        addLine(
          ctx,
          cellX + cellWidth / 2,
          y,
          cellX + cellWidth / 2,
          y + cellHeight,
          0.08,
          lineColor,
          [0.5, 0.5],
        );
        addLine(
          ctx,
          cellX,
          y + cellHeight / 2,
          cellX + cellWidth,
          y + cellHeight / 2,
          0.08,
          lineColor,
          [0.5, 0.5],
        );
      }

      const color = cell.color ?? lineColor;
      const size = cell.size ?? theme.type.table;
      const weight: Weight = cell.bold ? 'bold' : 'regular';
      const padding = cell.padding ?? 1.4;

      if (cell.text) {
        if (cell.vertical) {
          const chars = [...cell.text.replace(/\s+/g, '')];
          const step = ptToMm(size) * 1.12;
          const startY = y + Math.max(padding, (cellHeight - chars.length * step) / 2);
          chars.forEach((char, index) => {
            addText(
              ctx,
              char,
              cellX + cellWidth / 2,
              startY + index * step,
              size,
              weight,
              color,
              'center',
            );
          });
        } else {
          const text = cell.field ? fieldValue(ctx, cell.field) : cell.text;
          if (text) {
            const maxWidth = Math.max(0, cellWidth - padding * 2);
            const fitted = fitBox(text, maxWidth, cellHeight - 1, size, weight, metrics);
            const step = ptToMm(fitted.size) * BOX_LINE;
            const extra = (fitted.lines.length - 1) * step;
            const align = cell.align ?? 'center';
            const textX =
              align === 'left'
                ? cellX + padding
                : align === 'right'
                  ? cellX + cellWidth - padding
                  : cellX + cellWidth / 2;
            const textTop =
              cell.valign === 'top'
                ? y + padding
                : cell.valign === 'bottom'
                  ? y + cellHeight - ptToMm(fitted.size) - padding - extra
                  : y + rowTextTop(cellHeight - extra, fitted.size);
            fitted.lines.forEach((line, index) => {
              addText(ctx, line, textX, textTop + index * step, fitted.size, weight, color, align);
            });
          }
        }
      } else if (cell.field) {
        const text = fieldValue(ctx, cell.field);
        if (text) {
          const maxWidth = Math.max(0, cellWidth - padding * 2);
          const fitted = fitBox(text, maxWidth, cellHeight - 1, size, weight, metrics);
          const step = ptToMm(fitted.size) * BOX_LINE;
          const top = y + rowTextTop(cellHeight - (fitted.lines.length - 1) * step, fitted.size);
          fitted.lines.forEach((line, index) => {
            addText(ctx, line, cellX + padding, top + index * step, fitted.size, weight, color);
          });
        }
      }

      if (cell.slash) {
        addLine(ctx, cellX, y + cellHeight, cellX + cellWidth, y, lineWidth, lineColor);
      }

      column += colSpan;
    }
    y += row.height;
  });

  const mergedHorizontal: Array<{ y: number; x1: number; x2: number }> = [];
  for (const edge of [...horizontal].sort((a, b) => a.y - b.y || a.x1 - b.x1)) {
    const last = mergedHorizontal.at(-1);
    if (last && Math.abs(last.y - edge.y) < 0.01 && edge.x1 <= last.x2 + 0.01) {
      last.x2 = Math.max(last.x2, edge.x2);
    } else {
      mergedHorizontal.push({ ...edge });
    }
  }
  for (const edge of mergedHorizontal) {
    addLine(ctx, edge.x1, edge.y, edge.x2, edge.y, lineWidth, lineColor);
  }

  const mergedVertical: Array<{ x: number; y1: number; y2: number }> = [];
  for (const edge of [...vertical].sort((a, b) => a.x - b.x || a.y1 - b.y1)) {
    const last = mergedVertical.at(-1);
    if (last && Math.abs(last.x - edge.x) < 0.01 && edge.y1 <= last.y2 + 0.01) {
      last.y2 = Math.max(last.y2, edge.y2);
    } else {
      mergedVertical.push({ ...edge });
    }
  }
  for (const edge of mergedVertical) {
    addLine(ctx, edge.x, edge.y1, edge.x, edge.y2, lineWidth, lineColor);
  }

  const overlays: readonly GridOverlay[] =
    typeof block.overlays === 'function'
      ? block.overlays(ctx.values, ctx.rows, ctx.mode)
      : (block.overlays ?? []);
  for (const overlay of overlays) {
    const text = overlay.field ? fieldValue(ctx, overlay.field) : (overlay.text ?? '');
    if (!text) continue;
    addText(
      ctx,
      text,
      x0 + overlay.x,
      top + overlay.y,
      overlay.size ?? 7,
      overlay.bold ? 'bold' : 'regular',
      overlay.color ?? lineColor,
      overlay.align ?? 'left',
    );
  }

  if (block.outer !== false) {
    addRect(ctx, x0, top, totalWidth, gridHeight, {
      stroke: lineColor,
      strokeWidth: Math.max(lineWidth, 0.25),
    });
  }
  ctx.y = top + gridHeight + (block.gapAfter ?? 0);
}

function renderRuled(ctx: LayoutContext, block: Extract<FormBlock, { kind: 'ruled' }>): void {
  const { theme } = ctx;
  const left = theme.margins.left + (block.x ?? 0);
  const right = left + (block.width ?? contentWidth(theme));
  let y = ctx.y + (block.gapBefore ?? 0);
  const lineColor = block.lineColor ?? theme.colors.line;
  const width = block.lineWidth ?? theme.line.hair;
  for (let group = 0; group < block.groups; group += 1) {
    for (let line = 0; line < block.lines; line += 1) {
      const accent = block.accentLine === line;
      addLine(
        ctx,
        left,
        y,
        right,
        y,
        accent ? (block.accentWidth ?? theme.line.thin) : width,
        accent ? (block.accentColor ?? theme.colors.accent) : lineColor,
      );
      y += block.lineGap;
    }
    if (group < block.groups - 1) y += block.groupGap;
  }
  ctx.y = y;
}

function renderBlock(ctx: LayoutContext, block: FormBlock): void {
  switch (block.kind) {
    case 'ruled':
      renderRuled(ctx, block);
      break;
    case 'grid':
      renderGrid(ctx, block);
      break;
    case 'header':
      drawHeader(ctx, block);
      break;
    case 'section':
      if (ctx.mode === 'blank' && block.hideInBlank) break;
      drawSection(ctx, block.title, block.note);
      break;
    case 'kv': {
      if (ctx.mode === 'blank' && block.hideInBlank) break;
      const kv = { ...block, rows: visibleRows(ctx, block.rows) };
      if (kv.rows.length === 0) break;
      if (isEmptyKv(kv, ctx.values, ctx.mode)) break;
      drawKv(ctx, kv);
      break;
    }
    case 'text':
      drawTextBox(ctx, block);
      break;
    case 'parties':
      drawParties(ctx, block);
      break;
    case 'table':
      drawTable(ctx, block);
      break;
    case 'totals': {
      const totals = { ...block, rows: visibleRows(ctx, block.rows) };
      if (totals.rows.length > 0) drawTotals(ctx, totals);
      break;
    }
    case 'signature':
      drawSignature(ctx, block);
      break;
    case 'checklist':
      drawChecklist(ctx, block);
      break;
    case 'labelGrid':
      drawLabelGrid(ctx, block);
      break;
    case 'paragraph':
      drawParagraph(ctx, block);
      break;
    case 'divider':
      drawDivider(ctx, block);
      break;
    case 'issuer':
      drawIssuer(ctx, block);
      break;
    case 'notice':
      drawNotice(ctx, block.text);
      break;
    case 'spacer':
      ctx.y += block.height;
      break;
    case 'pageBreak':
      newPage(ctx);
      if (block.title) drawSection(ctx, block.title, block.note);
      break;
  }
}

export function layoutDocument(
  template: DocumentSpec,
  input: FormValues,
  metrics: DocMetrics,
  options: LayoutOptions,
  rows: FormRows = {},
): DocPage[] {
  const baseTheme = options.theme ?? DEFAULT_THEME;
  const sheetScale = template.sheet?.scale ?? 1;
  const sheetTheme =
    sheetScale === 1
      ? baseTheme
      : {
          ...baseTheme,
          type: Object.fromEntries(
            Object.entries(baseTheme.type).map(([key, value]) => [key, value * sheetScale]),
          ) as typeof baseTheme.type,
          kv: { ...baseTheme.kv, rowHeight: baseTheme.kv.rowHeight * sheetScale },
          section: {
            ...baseTheme.section,
            height: baseTheme.section.height * sheetScale,
            markSize: baseTheme.section.markSize * sheetScale,
            markTop: baseTheme.section.markTop * sheetScale,
            textGap: baseTheme.section.textGap * sheetScale,
          },
          table: {
            ...baseTheme.table,
            headerHeight: baseTheme.table.headerHeight * sheetScale,
            rowHeight: baseTheme.table.rowHeight * sheetScale,
            padding: baseTheme.table.padding * sheetScale,
          },
          totals: {
            ...baseTheme.totals,
            rowHeight: baseTheme.totals.rowHeight * sheetScale,
          },
          signature: {
            ...baseTheme.signature,
            height: baseTheme.signature.height * sheetScale,
            formalHeader: baseTheme.signature.formalHeader * sheetScale,
          },
          textBox: {
            ...baseTheme.textBox,
            lineHeight: baseTheme.textBox.lineHeight * sheetScale,
            padding: baseTheme.textBox.padding * sheetScale,
          },
        };
  const sheetPadding = template.sheet?.padding ?? 4;
  const sheetBox = template.sheet
    ? {
        x: (baseTheme.paper.width - template.sheet.width) / 2,
        y: (baseTheme.paper.height - template.sheet.height) / 2,
        width: template.sheet.width,
        height: template.sheet.height,
      }
    : null;
  const theme = sheetBox
    ? {
        ...sheetTheme,
        margins: {
          left: sheetBox.x + sheetPadding,
          right: baseTheme.paper.width - (sheetBox.x + sheetBox.width) + sheetPadding,
          top: sheetBox.y + sheetPadding,
          bottom: baseTheme.paper.height - (sheetBox.y + sheetBox.height) + sheetPadding,
        },
      }
    : baseTheme;
  const base: FormValues = {};

  for (const field of template.fields) {
    if (field.type === 'computed') continue;
    const value = input[field.id];
    if (value !== undefined && value !== '') {
      base[field.id] = value;
    } else if (field.defaultValue) {
      base[field.id] = field.defaultValue;
    } else if (field.defaultToday) {
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      base[field.id] = `${year}-${month}-${day}`;
    } else {
      base[field.id] = '';
    }
  }

  // 문서번호 표시 끄기는 양식 필드가 아닌 화면 선택이라 따로 넘긴다.
  if (isDocNoHidden(input)) base[DOC_NO_HIDDEN] = '1';
  // 비고 등 "양식에 넣기"를 끈 칸도 화면 선택이라 따로 넘긴다.
  if (input[HIDDEN_BLOCKS]) base[HIDDEN_BLOCKS] = input[HIDDEN_BLOCKS];

  const computed = template.compute ? template.compute(base, rows) : {};
  const values: FormValues = { ...base, ...computed };

  const firstPage = createPage(theme);
  const ctx: LayoutContext = {
    template,
    values,
    rows,
    assets: options.assets ?? {},
    metrics,
    theme,
    mode: options.mode,
    pages: [firstPage],
    page: firstPage,
    y: theme.margins.top,
    header: null,
  };
  if (sheetBox && template.sheet && template.sheet.border !== false) {
    addRect(ctx, sheetBox.x, sheetBox.y, sheetBox.width, sheetBox.height, {
      stroke: theme.colors.line,
      strokeWidth: theme.line.thin,
    });
  }

  drawFrame(ctx);

  const blocks = resolveBlocks(template, values, options.attachment ?? false);
  for (const block of blocks) {
    renderBlock(ctx, block);
  }

  drawFooter(ctx, options.showFooter !== false && template.showFooter !== false);
  return ctx.pages;
}
