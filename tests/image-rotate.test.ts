import { describe, expect, it } from 'vitest';
import { clampFine, normalizeTurns, rotatedSize, rotationLayout } from '../src/lib/image-rotate';

describe('normalizeTurns', () => {
  it('0~3 범위로 정규화한다', () => {
    expect(normalizeTurns(1)).toBe(1);
    expect(normalizeTurns(4)).toBe(0);
    expect(normalizeTurns(-1)).toBe(3);
    expect(normalizeTurns(9)).toBe(1);
    expect(normalizeTurns(Number.NaN)).toBe(0);
  });
});

describe('rotatedSize', () => {
  it('홀수 회전에서 가로·세로를 바꾼다', () => {
    expect(rotatedSize(1200, 800, 0)).toEqual({ width: 1200, height: 800 });
    expect(rotatedSize(1200, 800, 1)).toEqual({ width: 800, height: 1200 });
    expect(rotatedSize(1200, 800, 2)).toEqual({ width: 1200, height: 800 });
    expect(rotatedSize(1200, 800, 3)).toEqual({ width: 800, height: 1200 });
  });
});

describe('clampFine', () => {
  it('-45~45 정수로 맞춘다', () => {
    expect(clampFine(1.4)).toBe(1);
    expect(clampFine(-2.6)).toBe(-3);
    expect(clampFine(80)).toBe(45);
    expect(clampFine(-80)).toBe(-45);
    expect(clampFine(Number.NaN)).toBe(0);
    expect(Object.is(clampFine(-0.2), 0)).toBe(true);
  });
});

describe('rotationLayout', () => {
  it('미세 회전이 없으면 90° 회전 크기와 같다', () => {
    expect(rotationLayout(1200, 800, 1, 0, true)).toMatchObject({ width: 800, height: 1200 });
    expect(rotationLayout(1200, 800, 0, 0, false).radians).toBe(0);
  });

  it('모서리를 남기면 돌린 이미지가 모두 들어가도록 넓어진다', () => {
    const layout = rotationLayout(1200, 800, 0, 10, false);
    const r = (10 * Math.PI) / 180;
    expect(layout.width).toBe(Math.round(1200 * Math.cos(r) + 800 * Math.sin(r)));
    expect(layout.height).toBe(Math.round(1200 * Math.sin(r) + 800 * Math.cos(r)));
    expect(layout.radians).toBeCloseTo(r);
  });

  it('빈 모서리를 자르면 원래 비율로 작아지고, 잘라 낸 사각형이 돌린 이미지 안에 들어간다', () => {
    for (const fine of [1, -3, 10, 45]) {
      const layout = rotationLayout(1200, 800, 0, fine, true);
      expect(layout.width).toBeLessThan(1200);
      expect(layout.width / layout.height).toBeCloseTo(1.5, 2);
      const r = (Math.abs(fine) * Math.PI) / 180;
      // 잘라 낸 사각형을 원본 기준으로 되돌렸을 때 원본(1200×800) 안에 있어야 한다.
      expect(layout.width * Math.cos(r) + layout.height * Math.sin(r)).toBeLessThanOrEqual(
        1200 + 1,
      );
      expect(layout.width * Math.sin(r) + layout.height * Math.cos(r)).toBeLessThanOrEqual(800 + 1);
    }
  });

  it('90° 회전과 미세 회전을 함께 쓴다', () => {
    const layout = rotationLayout(1200, 800, 1, -2, true);
    expect(layout.height).toBeGreaterThan(layout.width);
    expect(layout.radians).toBeCloseTo(Math.PI / 2 - (2 * Math.PI) / 180);
  });
});
