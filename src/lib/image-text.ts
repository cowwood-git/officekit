/**
 * 이미지에 글자 넣기 — 순수 계산(DOM·캔버스 없음, tests/image-text.test.ts).
 *
 * 좌표는 모두 원본 이미지 픽셀 기준이다. 글자 상자의 위치는 이미지 대비 비율(0~1)로 가진
 * 중심점이라, 미리보기 크기와 상관없이 저장 결과와 같은 자리에 놓인다.
 */

export type TextAlign = 'left' | 'center' | 'right';
export type TextFont = 'sans' | 'nanum' | 'serif' | 'hand';

export interface TextLayer {
  text: string;
  /** 글자 크기 — 이미지 짧은 변 대비 %. */
  size: number;
  color: string;
  bold: boolean;
  font: TextFont;
  align: TextAlign;
  stroke: boolean;
  strokeColor: string;
  shadow: boolean;
  box: boolean;
  boxColor: string;
  /** 0~1 */
  boxOpacity: number;
  /** 글자 상자 중심 — 이미지 대비 비율. */
  x: number;
  y: number;
}

export const SIZE_MIN = 2;
export const SIZE_MAX = 25;
export const LINE_HEIGHT = 1.25;
/** 글자 테두리 두께 — 글자 크기 대비. */
export const STROKE_RATIO = 0.12;
/** 배경 상자 안쪽 여백 — 글자 크기 대비. */
export const BOX_PADDING = 0.35;
/** 위치 버튼(위 왼쪽 등)으로 놓을 때 가장자리에서 띄우는 거리 — 짧은 변 대비. */
export const EDGE_MARGIN = 0.04;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TextLayout {
  lines: string[];
  fontPx: number;
  lineHeightPx: number;
  /** 각 줄의 너비(px). */
  lineWidths: number[];
  /** 상자(배경 여백 포함) — 이미지 픽셀. */
  rect: Rect;
  /** 상자 안쪽 여백(px). 배경이 없으면 0. */
  padding: number;
}

export function clampSize(size: number): number {
  if (!Number.isFinite(size)) return 6;
  return Math.min(SIZE_MAX, Math.max(SIZE_MIN, size));
}

/** 글자 크기(px). 이미지 짧은 변 기준이라 가로·세로 사진에서 비슷한 비율로 보인다. */
export function fontPx(size: number, width: number, height: number): number {
  return Math.max(4, Math.round((Math.min(width, height) * clampSize(size)) / 100));
}

/** 줄 나누기. 끝의 빈 줄은 버리고, 공백만 있는 글은 빈 목록. */
export function splitLines(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length > 0 && (lines.at(-1) ?? '').trim() === '') lines.pop();
  return lines.some((line) => line.trim() !== '') ? lines : [];
}

const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.5);

/** 상자 크기·위치를 계산한다. measure 는 한 줄의 너비(px)를 돌려준다(캔버스 measureText). */
export function layoutText(
  layer: Pick<TextLayer, 'text' | 'size' | 'box' | 'stroke' | 'x' | 'y'>,
  width: number,
  height: number,
  measure: (line: string) => number,
): TextLayout | null {
  const lines = splitLines(layer.text);
  if (lines.length === 0) return null;
  const px = fontPx(layer.size, width, height);
  const lineHeightPx = px * LINE_HEIGHT;
  const lineWidths = lines.map((line) => measure(line));
  // 테두리는 글자 바깥으로 두께의 절반만큼 나간다 — 상자에 넣어 잘리거나 겹치지 않게 한다.
  const strokePad = layer.stroke ? (px * STROKE_RATIO) / 2 : 0;
  const padding = layer.box ? px * BOX_PADDING : strokePad;
  const boxWidth = Math.max(...lineWidths) + padding * 2;
  const boxHeight = lineHeightPx * lines.length + padding * 2;
  const centerX = clamp01(layer.x) * width;
  const centerY = clamp01(layer.y) * height;
  return {
    lines,
    fontPx: px,
    lineHeightPx,
    lineWidths,
    padding,
    rect: {
      left: centerX - boxWidth / 2,
      top: centerY - boxHeight / 2,
      width: boxWidth,
      height: boxHeight,
    },
  };
}

/** 한 줄을 그릴 왼쪽 x(px) — 정렬에 따라 상자 안에서 위치가 달라진다. */
export function lineLeft(layout: TextLayout, index: number, align: TextAlign): number {
  const inner = layout.rect.width - layout.padding * 2;
  const lineWidth = layout.lineWidths[index] ?? 0;
  const start = layout.rect.left + layout.padding;
  if (align === 'left') return start;
  if (align === 'right') return start + inner - lineWidth;
  return start + (inner - lineWidth) / 2;
}

/** 한 줄의 글자 기준선 y(px). 글자를 줄 높이 가운데에 둔다(textBaseline = 'middle'). */
export function lineMiddle(layout: TextLayout, index: number): number {
  return layout.rect.top + layout.padding + layout.lineHeightPx * (index + 0.5);
}

export type PositionPreset =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'center'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

export const POSITION_PRESETS: readonly { id: PositionPreset; label: string }[] = [
  { id: 'top-left', label: '위 왼쪽' },
  { id: 'top', label: '위 가운데' },
  { id: 'top-right', label: '위 오른쪽' },
  { id: 'left', label: '가운데 왼쪽' },
  { id: 'center', label: '정가운데' },
  { id: 'right', label: '가운데 오른쪽' },
  { id: 'bottom-left', label: '아래 왼쪽' },
  { id: 'bottom', label: '아래 가운데' },
  { id: 'bottom-right', label: '아래 오른쪽' },
];

/** 위치 버튼을 눌렀을 때의 중심 비율. 가장자리에서 EDGE_MARGIN 만큼 띄운다. */
export function presetCenter(
  preset: PositionPreset,
  boxWidth: number,
  boxHeight: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const margin = Math.min(width, height) * EDGE_MARGIN;
  const horizontal = preset.endsWith('left')
    ? 'left'
    : preset.endsWith('right')
      ? 'right'
      : 'center';
  const vertical = preset.startsWith('top')
    ? 'top'
    : preset.startsWith('bottom')
      ? 'bottom'
      : 'middle';
  const cx =
    horizontal === 'left'
      ? margin + boxWidth / 2
      : horizontal === 'right'
        ? width - margin - boxWidth / 2
        : width / 2;
  const cy =
    vertical === 'top'
      ? margin + boxHeight / 2
      : vertical === 'bottom'
        ? height - margin - boxHeight / 2
        : height / 2;
  return { x: clamp01(cx / width), y: clamp01(cy / height) };
}

/** 점(이미지 픽셀)이 들어 있는 맨 위 상자의 번호. 없으면 -1. 나중에 그린 것이 위에 있다. */
export function hitTest(rects: readonly (Rect | null)[], x: number, y: number, slop = 0): number {
  for (let index = rects.length - 1; index >= 0; index -= 1) {
    const rect = rects[index];
    if (!rect) continue;
    if (
      x >= rect.left - slop &&
      x <= rect.left + rect.width + slop &&
      y >= rect.top - slop &&
      y <= rect.top + rect.height + slop
    ) {
      return index;
    }
  }
  return -1;
}

/** 끌어서 옮긴 뒤의 중심 비율 — 이미지 밖으로 나가지 않게 0~1로 막는다. */
export function movedCenter(
  start: { x: number; y: number },
  dx: number,
  dy: number,
  width: number,
  height: number,
): { x: number; y: number } {
  return { x: clamp01(start.x + dx / width), y: clamp01(start.y + dy / height) };
}

/** #rrggbb 와 투명도(0~1)를 rgba() 로. */
export function rgba(hex: string, alpha: number): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const value = match?.[1] ? Number.parseInt(match[1], 16) : 0;
  const a = Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 1;
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${a})`;
}

/** 캔버스 font 문자열에 쓸 글꼴 이름. 'nanum'·'hand' 는 FontFace 로 불러온 뒤 쓴다. */
export const FONT_FAMILY: Readonly<Record<TextFont, string>> = {
  sans: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
  nanum: '"OK NanumGothic", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  serif: '"AppleMyungjo", "Batang", "Noto Serif KR", serif',
  hand: '"OK Badasseugi", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
};

export function fontString(layer: Pick<TextLayer, 'bold' | 'font'>, px: number): string {
  return `${layer.bold ? 700 : 400} ${px}px ${FONT_FAMILY[layer.font]}`;
}
