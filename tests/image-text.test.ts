import { describe, expect, it } from 'vitest';
import {
  clampSize,
  fontPx,
  hitTest,
  layoutText,
  lineLeft,
  lineMiddle,
  movedCenter,
  POSITION_PRESETS,
  presetCenter,
  rgba,
  splitLines,
} from '../src/lib/image-text';

// 글자당 10px 로 재는 가짜 측정기.
const measure = (line: string) => line.length * 10;
const base = { size: 10, box: false, stroke: false, x: 0.5, y: 0.5 };

describe('글자 크기', () => {
  it('짧은 변 대비 %로 정하고, 범위를 넘으면 막는다', () => {
    expect(fontPx(10, 1200, 800)).toBe(80);
    expect(fontPx(10, 800, 1200)).toBe(80);
    expect(clampSize(100)).toBe(25);
    expect(clampSize(0)).toBe(2);
    expect(clampSize(Number.NaN)).toBe(6);
  });
});

describe('splitLines', () => {
  it('줄바꿈으로 나누고 끝의 빈 줄을 버린다', () => {
    expect(splitLines('제목\r\n설명\n\n')).toEqual(['제목', '설명']);
    expect(splitLines('  \n ')).toEqual([]);
    expect(splitLines('가\n\n나')).toEqual(['가', '', '나']);
  });
});

describe('layoutText', () => {
  it('가장 긴 줄 너비와 줄 수로 상자를 만들고 중심에 둔다', () => {
    const layout = layoutText({ ...base, text: '가나다라\n마바' }, 1000, 800, measure);
    expect(layout).not.toBeNull();
    if (!layout) return;
    expect(layout.fontPx).toBe(80);
    expect(layout.rect.width).toBe(40);
    expect(layout.rect.height).toBeCloseTo(80 * 1.25 * 2);
    expect(layout.rect.left + layout.rect.width / 2).toBe(500);
    expect(layout.rect.top + layout.rect.height / 2).toBe(400);
  });

  it('배경 상자를 켜면 안쪽 여백만큼 커진다', () => {
    const plain = layoutText({ ...base, text: '가나' }, 1000, 800, measure);
    const boxed = layoutText({ ...base, text: '가나', box: true }, 1000, 800, measure);
    expect(boxed && plain && boxed.rect.width - plain.rect.width).toBeCloseTo(80 * 0.35 * 2);
  });

  it('빈 글은 그리지 않는다', () => {
    expect(layoutText({ ...base, text: '   ' }, 1000, 800, measure)).toBeNull();
  });

  it('정렬에 따라 줄의 시작점이 달라진다', () => {
    const layout = layoutText({ ...base, text: '가나다라\n마바' }, 1000, 800, measure);
    if (!layout) throw new Error('layout');
    const left = layout.rect.left;
    expect(lineLeft(layout, 1, 'left')).toBe(left);
    expect(lineLeft(layout, 1, 'center')).toBe(left + 10);
    expect(lineLeft(layout, 1, 'right')).toBe(left + 20);
    expect(lineMiddle(layout, 0)).toBeCloseTo(layout.rect.top + 50);
  });
});

describe('위치', () => {
  it('9개 위치 버튼이 모두 이미지 안에 상자를 둔다', () => {
    expect(POSITION_PRESETS).toHaveLength(9);
    for (const preset of POSITION_PRESETS) {
      const center = presetCenter(preset.id, 200, 60, 1000, 800);
      const left = center.x * 1000 - 100;
      const top = center.y * 800 - 30;
      expect(left, preset.id).toBeGreaterThanOrEqual(0);
      expect(top, preset.id).toBeGreaterThanOrEqual(0);
      expect(left + 200, preset.id).toBeLessThanOrEqual(1000);
      expect(top + 60, preset.id).toBeLessThanOrEqual(800);
    }
    // 아래 가운데는 가장자리에서 짧은 변의 4%(32px) 띄운다.
    expect(presetCenter('bottom', 200, 60, 1000, 800)).toEqual({
      x: 0.5,
      y: (800 - 32 - 30) / 800,
    });
  });

  it('끌어 옮기면 비율로 움직이고 이미지 밖으로 나가지 않는다', () => {
    expect(movedCenter({ x: 0.5, y: 0.5 }, 100, -80, 1000, 800)).toEqual({ x: 0.6, y: 0.4 });
    expect(movedCenter({ x: 0.9, y: 0.1 }, 500, -500, 1000, 800)).toEqual({ x: 1, y: 0 });
  });

  it('겹친 상자는 나중에 그린(위에 있는) 것을 고른다', () => {
    const rects = [
      { left: 0, top: 0, width: 100, height: 100 },
      null,
      { left: 50, top: 50, width: 100, height: 100 },
    ];
    expect(hitTest(rects, 60, 60)).toBe(2);
    expect(hitTest(rects, 10, 10)).toBe(0);
    expect(hitTest(rects, 300, 300)).toBe(-1);
    expect(hitTest(rects, 103, 10, 4)).toBe(0);
  });
});

describe('rgba', () => {
  it('색과 진하기를 합친다', () => {
    expect(rgba('#ff8000', 0.5)).toBe('rgba(255, 128, 0, 0.5)');
    expect(rgba('잘못된 값', 2)).toBe('rgba(0, 0, 0, 1)');
  });
});
