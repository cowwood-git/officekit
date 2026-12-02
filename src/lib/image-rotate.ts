export type QuarterTurns = 0 | 1 | 2 | 3;

/** 90도 단위 회전 수를 0~3으로 정규화한다. */
export function normalizeTurns(turns: number): QuarterTurns {
  if (!Number.isFinite(turns)) return 0;
  return (((Math.trunc(turns) % 4) + 4) % 4) as QuarterTurns;
}

/** 회전 후 이미지 크기. */
export function rotatedSize(
  width: number,
  height: number,
  turns: QuarterTurns,
): { width: number; height: number } {
  return turns % 2 === 0 ? { width, height } : { width: height, height: width };
}

/** 미세 회전 한계(°). 그보다 크면 90° 회전과 함께 쓴다. */
export const FINE_LIMIT = 45;

/** 미세 회전 각도를 -45~45 사이 정수(°)로 맞춘다. */
export function clampFine(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const rounded = Math.round(degrees);
  return Math.max(-FINE_LIMIT, Math.min(FINE_LIMIT, rounded)) || 0;
}

export interface RotationLayout {
  /** 결과 이미지 크기. */
  width: number;
  height: number;
  /** 캔버스에 줄 전체 회전(라디안) — 90° 단위 + 미세 회전. */
  radians: number;
}

/**
 * 90° 단위 회전 뒤 미세 회전까지 적용한 결과 크기.
 * - cropEmpty=false: 돌린 이미지가 모두 들어가도록 캔버스를 넓힌다(모서리에 빈 곳이 생긴다).
 * - cropEmpty=true: 원래 비율을 유지한 채, 빈 모서리가 보이지 않는 가장 큰 영역만 남긴다.
 */
export function rotationLayout(
  width: number,
  height: number,
  turns: QuarterTurns,
  fineDegrees: number,
  cropEmpty: boolean,
): RotationLayout {
  const base = rotatedSize(width, height, turns);
  const fine = (clampFine(fineDegrees) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(fine));
  const sin = Math.abs(Math.sin(fine));
  let outWidth = base.width;
  let outHeight = base.height;
  if (sin > 0) {
    if (cropEmpty) {
      // 비율 그대로 k배 줄인 사각형이 돌린 이미지 안에 들어가는 최대 k.
      const k = Math.min(
        base.width / (base.width * cos + base.height * sin),
        base.height / (base.width * sin + base.height * cos),
      );
      outWidth = base.width * k;
      outHeight = base.height * k;
    } else {
      outWidth = base.width * cos + base.height * sin;
      outHeight = base.width * sin + base.height * cos;
    }
  }
  return {
    width: Math.max(1, Math.round(outWidth)),
    height: Math.max(1, Math.round(outHeight)),
    radians: (turns * Math.PI) / 2 + fine,
  };
}
