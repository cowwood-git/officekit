import { clampFilters, type FilterValues } from './image-filter';

/**
 * 픽셀 배열에 직접 거는 필터.
 * 사파리(아이폰)는 캔버스의 `ctx.filter`를 지원하지 않는다. 오류도 없이 무시하므로,
 * 그것만 믿으면 «블러로 가린» 사진이 하나도 가려지지 않은 채 저장된다.
 */

type Matrix = readonly number[];

function matrices(values: FilterValues): Matrix[] {
  const list: Matrix[] = [];
  if (values.brightness !== 100) {
    const k = values.brightness / 100;
    list.push([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0]);
  }
  if (values.contrast !== 100) {
    const k = values.contrast / 100;
    const add = 127.5 * (1 - k);
    list.push([k, 0, 0, add, 0, k, 0, add, 0, 0, k, add]);
  }
  if (values.saturation !== 100) list.push(saturate(values.saturation / 100));
  if (values.grayscale > 0) list.push(grayscale(1 - values.grayscale / 100));
  if (values.sepia > 0) list.push(sepia(1 - values.sepia / 100));
  return list;
}

// 계수는 W3C Filter Effects 명세의 값이다(크롬의 ctx.filter와 같은 결과).
function saturate(s: number): Matrix {
  return [
    0.213 + 0.787 * s,
    0.715 - 0.715 * s,
    0.072 - 0.072 * s,
    0,
    0.213 - 0.213 * s,
    0.715 + 0.285 * s,
    0.072 - 0.072 * s,
    0,
    0.213 - 0.213 * s,
    0.715 - 0.715 * s,
    0.072 + 0.928 * s,
    0,
  ];
}

function grayscale(s: number): Matrix {
  return [
    0.2126 + 0.7874 * s,
    0.7152 - 0.7152 * s,
    0.0722 - 0.0722 * s,
    0,
    0.2126 - 0.2126 * s,
    0.7152 + 0.2848 * s,
    0.0722 - 0.0722 * s,
    0,
    0.2126 - 0.2126 * s,
    0.7152 - 0.7152 * s,
    0.0722 + 0.9278 * s,
    0,
  ];
}

function sepia(s: number): Matrix {
  return [
    0.393 + 0.607 * s,
    0.769 - 0.769 * s,
    0.189 - 0.189 * s,
    0,
    0.349 - 0.349 * s,
    0.686 + 0.314 * s,
    0.168 - 0.168 * s,
    0,
    0.272 - 0.272 * s,
    0.534 - 0.534 * s,
    0.131 + 0.869 * s,
    0,
  ];
}

const limit = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value);

function applyMatrices(data: Uint8ClampedArray, list: readonly Matrix[]): void {
  if (list.length === 0) return;
  for (let index = 0; index < data.length; index += 4) {
    let r = data[index] as number;
    let g = data[index + 1] as number;
    let b = data[index + 2] as number;
    for (const m of list) {
      const nr = r * (m[0] as number) + g * (m[1] as number) + b * (m[2] as number);
      const ng = r * (m[4] as number) + g * (m[5] as number) + b * (m[6] as number);
      const nb = r * (m[8] as number) + g * (m[9] as number) + b * (m[10] as number);
      r = limit(nr + (m[3] as number));
      g = limit(ng + (m[7] as number));
      b = limit(nb + (m[11] as number));
    }
    data[index] = r;
    data[index + 1] = g;
    data[index + 2] = b;
  }
}

/** 표준편차 sigma인 가우시안과 비슷해지는 상자 3개의 반지름. */
function boxRadii(sigma: number): number[] {
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  let low = Math.floor(ideal);
  if (low % 2 === 0) low -= 1;
  const count = Math.round((12 * sigma * sigma - 3 * low * low - 12 * low - 9) / (-4 * low - 4));
  return [0, 1, 2].map((index) => ((index < count ? low : low + 2) - 1) / 2);
}

function boxPass(
  from: Float32Array,
  to: Float32Array,
  length: number,
  radius: number,
  clampEdge: boolean,
): void {
  const size = radius * 2 + 1;
  for (let channel = 0; channel < 4; channel += 1) {
    const at = (index: number): number => {
      if (index >= 0 && index < length) return from[index * 4 + channel] as number;
      if (!clampEdge) return 0;
      return from[(index < 0 ? 0 : length - 1) * 4 + channel] as number;
    };
    let sum = 0;
    for (let index = -radius; index <= radius; index += 1) sum += at(index);
    for (let index = 0; index < length; index += 1) {
      to[index * 4 + channel] = sum / size;
      sum += at(index + radius + 1) - at(index - radius);
    }
  }
}

/**
 * 가우시안 흐림. `edge`가 'clamp'면 가장자리 색을 이어 써서 끝까지 불투명하게 흐린다(가리기용).
 * 'transparent'면 ctx.filter처럼 바깥을 투명하게 본다.
 */
export function blurPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sigma: number,
  edge: 'clamp' | 'transparent' = 'clamp',
): void {
  if (sigma <= 0 || width <= 0 || height <= 0) return;
  const radii = boxRadii(sigma);
  const longest = Math.max(width, height);
  let line = new Float32Array(longest * 4);
  let next = new Float32Array(longest * 4);

  const run = (start: number, step: number, length: number) => {
    for (let index = 0; index < length; index += 1) {
      const from = start + index * step;
      const alpha = data[from + 3] as number;
      line[index * 4] = ((data[from] as number) * alpha) / 255;
      line[index * 4 + 1] = ((data[from + 1] as number) * alpha) / 255;
      line[index * 4 + 2] = ((data[from + 2] as number) * alpha) / 255;
      line[index * 4 + 3] = alpha;
    }
    for (const radius of radii) {
      boxPass(line, next, length, radius, edge === 'clamp');
      [line, next] = [next, line];
    }
    for (let index = 0; index < length; index += 1) {
      const to = start + index * step;
      const alpha = line[index * 4 + 3] as number;
      const restore = alpha > 0 ? 255 / alpha : 0;
      data[to] = (line[index * 4] as number) * restore;
      data[to + 1] = (line[index * 4 + 1] as number) * restore;
      data[to + 2] = (line[index * 4 + 2] as number) * restore;
      data[to + 3] = alpha;
    }
  };

  for (let y = 0; y < height; y += 1) run(y * width * 4, 4, width);
  for (let x = 0; x < width; x += 1) run(x * 4, width * 4, height);
}

/** `filterCss`와 같은 순서·같은 값으로 픽셀을 바꾼다. */
export function filterPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  values: Partial<FilterValues>,
  blurScale = 1,
): void {
  const safe = clampFilters(values);
  applyMatrices(data, matrices(safe));
  if (safe.blur > 0) {
    blurPixels(data, width, height, safe.blur * Math.max(0.1, blurScale), 'transparent');
  }
}
