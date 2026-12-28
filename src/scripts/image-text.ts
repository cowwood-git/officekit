import { displayScale } from '@/lib/crop';
import { doWork } from '@/lib/do-work';
import { formatBytes, MAX_TOTAL_BYTES, safeFileName } from '@/lib/files';
import { isHeic } from '@/lib/heic';
import {
  clampSize,
  fontPx,
  fontString,
  hitTest,
  layoutText,
  lineLeft,
  lineMiddle,
  movedCenter,
  type PositionPreset,
  presetCenter,
  type Rect,
  rgba,
  STROKE_RATIO,
  type TextAlign,
  type TextFont,
  type TextLayer,
  type TextLayout,
} from '@/lib/image-text';
import { heicAsReadable } from './heic-file';

interface State {
  file: File;
  bitmap: ImageBitmap;
  width: number;
  height: number;
  layers: TextLayer[];
  selected: number;
  resultUrl?: string;
}

const PREVIEW_MAX_WIDTH = 720;
const PREVIEW_MAX_HEIGHT = 520;
const MAX_LAYERS = 12;

/** 내려받는 글꼴 — 고를 때 한 번만 불러온다. */
const FONT_FILES: Partial<
  Record<TextFont, { family: string; sources: { url: string; weight: string }[] }>
> = {
  nanum: {
    family: 'OK NanumGothic',
    sources: [
      { url: '/fonts/NanumGothic-OfficeKit.ttf', weight: '400' },
      { url: '/fonts/NanumGothic-Bold-OfficeKit.ttf', weight: '700' },
    ],
  },
  hand: {
    family: 'OK Badasseugi',
    sources: [{ url: '/fonts/handwriting/school.woff2', weight: '400 700' }],
  },
};
const fontLoads = new Map<TextFont, Promise<void>>();

function loadFont(font: TextFont): Promise<void> {
  const spec = FONT_FILES[font];
  if (!spec || typeof FontFace === 'undefined') return Promise.resolve();
  let pending = fontLoads.get(font);
  if (!pending) {
    pending = Promise.all(
      spec.sources.map(async (source) => {
        const face = new FontFace(spec.family, `url(${source.url})`, { weight: source.weight });
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => undefined);
    // 실패하면 다음에 다시 시도할 수 있게 비운다(대신 기본 고딕으로 그려진다).
    pending.catch(() => fontLoads.delete(font));
    fontLoads.set(font, pending);
  }
  return pending;
}

let state: State | null = null;

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('이미지를 변환하지 못했습니다.'))),
      type,
      quality,
    );
  });
}

function newLayer(base?: TextLayer, text = '여기에 글자를 입력하세요'): TextLayer {
  return {
    text,
    size: base?.size ?? 7,
    color: base?.color ?? '#ffffff',
    bold: base?.bold ?? true,
    font: base?.font ?? 'sans',
    align: base?.align ?? 'center',
    stroke: base?.stroke ?? false,
    strokeColor: base?.strokeColor ?? '#000000',
    shadow: base?.shadow ?? true,
    box: base?.box ?? false,
    boxColor: base?.boxColor ?? '#000000',
    boxOpacity: base?.boxOpacity ?? 0.5,
    x: 0.5,
    y: base ? 0.5 : 0.82,
  };
}

/** 한 글자 상자를 원본 픽셀 좌표로 그린다. 레이아웃이 없으면(빈 글) 아무것도 하지 않는다. */
function drawLayer(
  context: CanvasRenderingContext2D,
  layer: TextLayer,
  layout: TextLayout | null,
): void {
  if (!layout) return;
  context.save();
  if (layer.box) {
    context.fillStyle = rgba(layer.boxColor, layer.boxOpacity);
    const radius = Math.min(layout.fontPx * 0.2, layout.rect.height / 2);
    context.beginPath();
    context.roundRect(
      layout.rect.left,
      layout.rect.top,
      layout.rect.width,
      layout.rect.height,
      radius,
    );
    context.fill();
  }
  context.font = fontString(layer, layout.fontPx);
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.lineJoin = 'round';
  layout.lines.forEach((line, index) => {
    const x = lineLeft(layout, index, layer.align);
    const y = lineMiddle(layout, index);
    if (layer.stroke) {
      context.save();
      context.strokeStyle = layer.strokeColor;
      context.lineWidth = layout.fontPx * STROKE_RATIO;
      context.strokeText(line, x, y);
      context.restore();
    }
    if (layer.shadow) {
      context.shadowColor = 'rgba(0, 0, 0, 0.55)';
      context.shadowBlur = layout.fontPx * 0.18;
      context.shadowOffsetY = layout.fontPx * 0.05;
    }
    context.fillStyle = layer.color;
    context.fillText(line, x, y);
    context.shadowColor = 'transparent';
  });
  context.restore();
}

export function initImageText(): void {
  const input = byId<HTMLInputElement>('it-input');
  const drop = byId<HTMLElement>('it-drop');
  const panel = byId<HTMLElement>('it-panel');
  const canvas = byId<HTMLCanvasElement>('it-canvas');
  const info = byId<HTMLElement>('it-info');
  const status = byId<HTMLElement>('it-status');
  const error = byId<HTMLElement>('it-error');
  const layerList = byId<HTMLElement>('it-layers');
  const addButton = byId<HTMLButtonElement>('it-add');
  const removeButton = byId<HTMLButtonElement>('it-remove');
  const textField = byId<HTMLTextAreaElement>('it-text');
  const fontField = byId<HTMLSelectElement>('it-font');
  const sizeField = byId<HTMLInputElement>('it-size');
  const sizeValue = byId<HTMLElement>('it-size-value');
  const colorField = byId<HTMLInputElement>('it-color');
  const boldField = byId<HTMLInputElement>('it-bold');
  const alignField = byId<HTMLSelectElement>('it-align');
  const positionField = byId<HTMLSelectElement>('it-position');
  const strokeField = byId<HTMLInputElement>('it-stroke');
  const strokeColorField = byId<HTMLInputElement>('it-stroke-color');
  const shadowField = byId<HTMLInputElement>('it-shadow');
  const boxField = byId<HTMLInputElement>('it-box');
  const boxColorField = byId<HTMLInputElement>('it-box-color');
  const boxOpacityField = byId<HTMLInputElement>('it-box-opacity');
  const boxOpacityValue = byId<HTMLElement>('it-box-opacity-value');
  const format = byId<HTMLSelectElement>('it-format');
  const quality = byId<HTMLInputElement>('it-quality');
  const qualityValue = byId<HTMLElement>('it-quality-value');
  const applyButton = byId<HTMLButtonElement>('it-apply');
  const replaceButton = byId<HTMLButtonElement>('it-replace');
  const result = byId<HTMLElement>('it-result');
  const resultImage = byId<HTMLImageElement>('it-result-image');
  const resultSummary = byId<HTMLElement>('it-result-summary');
  const download = byId<HTMLAnchorElement>('it-download');

  if (
    !input ||
    !drop ||
    !panel ||
    !canvas ||
    !applyButton ||
    !status ||
    !error ||
    !result ||
    !textField
  ) {
    return;
  }
  const context = canvas.getContext('2d');
  if (!context) return;

  let previewScale = 1;
  // 측정 전용 캔버스(미리보기와 저장에서 같은 글자 너비를 쓴다).
  const measureContext = document.createElement('canvas').getContext('2d');

  const showError = (message: string) => {
    error.hidden = message === '';
    error.textContent = message;
  };

  const clearResult = () => {
    if (state?.resultUrl) {
      URL.revokeObjectURL(state.resultUrl);
      state.resultUrl = undefined;
    }
    result.hidden = true;
    resultImage?.removeAttribute('src');
    download?.removeAttribute('href');
    if (download) download.hidden = true;
  };

  const layoutOf = (layer: TextLayer): TextLayout | null => {
    if (!state || !measureContext) return null;
    const { width, height } = state;
    measureContext.font = fontString(layer, fontPx(layer.size, width, height));
    return layoutText(layer, width, height, (line) => measureContext.measureText(line).width);
  };

  /** 원본 크기로 이미지와 글자를 그린다. scale 은 미리보기 축소 비율. */
  const paint = (target: CanvasRenderingContext2D, scale: number, showSelection: boolean) => {
    if (!state) return;
    const { width, height } = state;
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.clearRect(0, 0, target.canvas.width, target.canvas.height);
    target.setTransform(scale, 0, 0, scale, 0, 0);
    if (format?.value === 'image/jpeg') {
      target.fillStyle = '#ffffff';
      target.fillRect(0, 0, width, height);
    }
    target.imageSmoothingQuality = 'high';
    target.drawImage(state.bitmap, 0, 0, width, height);
    state.layers.forEach((layer) => {
      drawLayer(target, layer, layoutOf(layer));
    });
    const selectedLayer = state.layers[state.selected];
    if (showSelection && selectedLayer) {
      const layout = layoutOf(selectedLayer);
      if (layout) {
        const { left, top, width: w, height: h } = layout.rect;
        target.save();
        target.lineWidth = 2 / scale;
        target.setLineDash([6 / scale, 4 / scale]);
        target.strokeStyle = '#ffffff';
        target.strokeRect(left, top, w, h);
        target.lineDashOffset = 5 / scale;
        target.strokeStyle = '#0f766e';
        target.strokeRect(left, top, w, h);
        target.restore();
      }
    }
  };

  const renderLayers = () => {
    if (!state || !layerList) return;
    layerList.replaceChildren(
      ...state.layers.map((layer, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'it-layer';
        button.setAttribute('aria-pressed', String(index === state?.selected));
        const label = layer.text.trim().split('\n')[0] || '(빈 글자)';
        button.textContent = `${index + 1}. ${label.length > 14 ? `${label.slice(0, 14)}…` : label}`;
        button.addEventListener('click', () => select(index));
        return button;
      }),
    );
    if (addButton) addButton.disabled = state.layers.length >= MAX_LAYERS;
    if (removeButton) removeButton.disabled = state.layers.length <= 1;
  };

  const fillEditor = () => {
    const layer = state?.layers[state.selected];
    if (!layer) return;
    textField.value = layer.text;
    if (fontField) fontField.value = layer.font;
    if (sizeField) sizeField.value = String(layer.size);
    if (sizeValue) sizeValue.textContent = `${layer.size}%`;
    if (colorField) colorField.value = layer.color;
    if (boldField) boldField.checked = layer.bold;
    if (alignField) alignField.value = layer.align;
    if (positionField) positionField.value = '';
    if (strokeField) strokeField.checked = layer.stroke;
    if (strokeColorField) strokeColorField.value = layer.strokeColor;
    if (shadowField) shadowField.checked = layer.shadow;
    if (boxField) boxField.checked = layer.box;
    if (boxColorField) boxColorField.value = layer.boxColor;
    if (boxOpacityField) boxOpacityField.value = String(Math.round(layer.boxOpacity * 100));
    if (boxOpacityValue) boxOpacityValue.textContent = `${Math.round(layer.boxOpacity * 100)}%`;
  };

  const render = () => {
    if (!state) return;
    canvas.width = Math.max(1, Math.round(state.width * previewScale));
    canvas.height = Math.max(1, Math.round(state.height * previewScale));
    canvas.style.width = `${canvas.width}px`;
    paint(context, previewScale, true);
    if (info) {
      info.textContent = `${state.width} × ${state.height}px · ${formatBytes(state.file.size)} · 글자 ${state.layers.length}개`;
    }
  };

  const changed = () => {
    clearResult();
    showError('');
    render();
  };

  const select = (index: number) => {
    if (!state) return;
    state.selected = Math.min(Math.max(0, index), state.layers.length - 1);
    renderLayers();
    fillEditor();
    render();
  };

  /** 선택한 글자 상자의 값을 바꾼다. */
  const edit = (mutate: (layer: TextLayer) => void, relist = false) => {
    const layer = state?.layers[state.selected];
    if (!layer) return;
    mutate(layer);
    if (relist) renderLayers();
    changed();
  };

  const acceptFile = async (file: File) => {
    showError('');
    clearResult();
    if (!file.type.startsWith('image/') && !isHeic(file)) {
      showError('이미지 파일만 선택할 수 있습니다.');
      return;
    }
    if (file.size > MAX_TOTAL_BYTES) {
      showError(`파일이 ${formatBytes(MAX_TOTAL_BYTES)}를 넘습니다.`);
      return;
    }
    status.textContent = '이미지를 불러오는 중…';
    try {
      // 글자 상자는 그대로 두고 사진만 바꿀 수 있게 이전 글자를 이어받는다.
      const previous = state?.layers;
      state?.bitmap.close();
      state = null;
      // 아이폰 HEIC는 먼저 JPEG로 바꾼다(크롬·엣지는 HEIC를 직접 못 읽는다).
      const readable = await heicAsReadable(file);
      const bitmap = await createImageBitmap(readable, { imageOrientation: 'from-image' });
      state = {
        file,
        bitmap,
        width: bitmap.width,
        height: bitmap.height,
        layers: previous?.length ? previous : [newLayer()],
        selected: 0,
      };
      previewScale = displayScale(
        { width: bitmap.width, height: bitmap.height },
        { width: PREVIEW_MAX_WIDTH, height: PREVIEW_MAX_HEIGHT },
      );
      panel.hidden = false;
      renderLayers();
      fillEditor();
      render();
      status.textContent = '글자를 고친 뒤 미리보기에서 끌어서 자리를 잡으세요.';
    } catch (cause) {
      console.error(cause);
      showError('이미지를 불러오지 못했습니다. 파일이 손상되지 않았는지 확인하세요.');
      status.textContent = '';
    }
  };

  // ── 편집 칸 ──
  textField.addEventListener('input', () => edit((layer) => (layer.text = textField.value), true));
  fontField?.addEventListener('change', () => {
    const font = fontField.value as TextFont;
    edit((layer) => (layer.font = font));
    if (FONT_FILES[font]) {
      status.textContent = '글꼴을 불러오는 중…';
      loadFont(font)
        .then(() => {
          status.textContent = '';
          render();
        })
        .catch(() => {
          status.textContent = '';
          showError('글꼴을 불러오지 못했습니다. 기본 고딕으로 표시합니다.');
        });
    }
  });
  sizeField?.addEventListener('input', () => {
    const size = clampSize(Number(sizeField.value));
    if (sizeValue) sizeValue.textContent = `${size}%`;
    edit((layer) => (layer.size = size));
  });
  colorField?.addEventListener('input', () => edit((layer) => (layer.color = colorField.value)));
  boldField?.addEventListener('change', () => edit((layer) => (layer.bold = boldField.checked)));
  alignField?.addEventListener('change', () =>
    edit((layer) => (layer.align = alignField.value as TextAlign)),
  );
  strokeField?.addEventListener('change', () =>
    edit((layer) => (layer.stroke = strokeField.checked)),
  );
  strokeColorField?.addEventListener('input', () =>
    edit((layer) => (layer.strokeColor = strokeColorField.value)),
  );
  shadowField?.addEventListener('change', () =>
    edit((layer) => (layer.shadow = shadowField.checked)),
  );
  boxField?.addEventListener('change', () => edit((layer) => (layer.box = boxField.checked)));
  boxColorField?.addEventListener('input', () =>
    edit((layer) => (layer.boxColor = boxColorField.value)),
  );
  boxOpacityField?.addEventListener('input', () => {
    const opacity = Number(boxOpacityField.value) / 100;
    if (boxOpacityValue) boxOpacityValue.textContent = `${Math.round(opacity * 100)}%`;
    edit((layer) => (layer.boxOpacity = opacity));
  });
  positionField?.addEventListener('change', () => {
    const preset = positionField.value as PositionPreset;
    if (!preset || !state) return;
    const layer = state.layers[state.selected];
    if (!layer) return;
    const layout = layoutOf(layer);
    if (!layout) return;
    const center = presetCenter(
      preset,
      layout.rect.width,
      layout.rect.height,
      state.width,
      state.height,
    );
    edit((target) => {
      target.x = center.x;
      target.y = center.y;
    });
  });

  addButton?.addEventListener('click', () => {
    if (!state || state.layers.length >= MAX_LAYERS) return;
    state.layers.push(newLayer(state.layers[state.selected], '새 글자'));
    select(state.layers.length - 1);
    clearResult();
    textField.focus();
    textField.select();
  });
  removeButton?.addEventListener('click', () => {
    if (!state || state.layers.length <= 1) return;
    state.layers.splice(state.selected, 1);
    select(Math.min(state.selected, state.layers.length - 1));
    clearResult();
  });

  // ── 미리보기에서 끌어 옮기기 ──
  let drag: {
    pointerId: number;
    startX: number;
    startY: number;
    origin: { x: number; y: number };
  } | null = null;
  const toImage = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = (state?.width ?? 1) / rect.width;
    const scaleY = (state?.height ?? 1) / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (!state) return;
    const point = toImage(event);
    const rects: (Rect | null)[] = state.layers.map((layer) => layoutOf(layer)?.rect ?? null);
    // 손가락은 상자보다 크므로 터치에서는 조금 넉넉하게 잡는다.
    const slop = (event.pointerType === 'touch' ? 14 : 4) / previewScale;
    let index = hitTest(rects, point.x, point.y, slop);
    if (index < 0) index = state.selected;
    if (index !== state.selected) select(index);
    const layer = state.layers[index];
    if (!layer) return;
    drag = {
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      origin: { x: layer.x, y: layer.y },
    };
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.dragging = 'true';
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!state || !drag || event.pointerId !== drag.pointerId) return;
    const point = toImage(event);
    const next = movedCenter(
      drag.origin,
      point.x - drag.startX,
      point.y - drag.startY,
      state.width,
      state.height,
    );
    const layer = state.layers[state.selected];
    if (!layer) return;
    layer.x = next.x;
    layer.y = next.y;
    render();
  });
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag = null;
    delete canvas.dataset.dragging;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (positionField) positionField.value = '';
    clearResult();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // 키보드: 방향키로 1%, Shift 와 함께 5%씩 옮긴다.
  canvas.addEventListener('keydown', (event) => {
    const current = state;
    if (!current) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[event.key];
    if (!move) return;
    event.preventDefault();
    edit((layer) => {
      const next = movedCenter(
        { x: layer.x, y: layer.y },
        move[0] * current.width,
        move[1] * current.height,
        current.width,
        current.height,
      );
      layer.x = next.x;
      layer.y = next.y;
    });
  });

  format?.addEventListener('change', changed);
  quality?.addEventListener('input', () => {
    if (qualityValue) qualityValue.textContent = `${Math.round(Number(quality.value) * 100)}%`;
  });

  applyButton.addEventListener(
    'click',
    () =>
      void doWork(applyButton, async () => {
        if (!state) return;
        showError('');
        clearResult();
        if (state.layers.every((layer) => layoutOf(layer) === null)) {
          showError('넣을 글자를 입력하세요.');
          textField.focus();
          return;
        }
        applyButton.disabled = true;
        applyButton.setAttribute('aria-busy', 'true');
        status.textContent = '저장하는 중…';
        try {
          await Promise.all(
            state.layers.map((layer) => loadFont(layer.font).catch(() => undefined)),
          );
          const output = document.createElement('canvas');
          output.width = state.width;
          output.height = state.height;
          const outputContext = output.getContext('2d');
          if (!outputContext) throw new Error('캔버스를 사용할 수 없습니다.');
          paint(outputContext, 1, false);

          const mime = format?.value ?? 'image/jpeg';
          const blob = await canvasToBlob(
            output,
            mime,
            mime === 'image/png' ? undefined : Number(quality?.value ?? 0.92),
          );
          output.width = 0;
          output.height = 0;
          state.resultUrl = URL.createObjectURL(blob);
          if (resultImage) resultImage.src = state.resultUrl;
          if (download) {
            const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
            const base = safeFileName(state.file.name.replace(/\.[^.]+$/, '')) || 'image';
            download.href = state.resultUrl;
            download.download = `${base}-text.${extension}`;
            download.textContent = `결과 내려받기 (${formatBytes(blob.size)})`;
            download.hidden = false;
          }
          if (resultSummary) {
            resultSummary.textContent = `${state.width} × ${state.height}px · ${formatBytes(blob.size)} · 원본 해상도 그대로`;
          }
          result.hidden = false;
          status.textContent = '완료했습니다. 아래에서 내려받으세요.';
          result.focus({ preventScroll: false });
        } catch (cause) {
          console.error(cause);
          showError('저장 중 문제가 발생했습니다. 더 작은 이미지로 다시 시도하세요.');
          status.textContent = '';
        } finally {
          applyButton.disabled = false;
          applyButton.removeAttribute('aria-busy');
        }
      }),
  );

  replaceButton?.addEventListener('click', () => input.click());

  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.dataset.drag = 'true';
  });
  drop.addEventListener('dragleave', () => {
    drop.dataset.drag = 'false';
  });
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.dataset.drag = 'false';
    const file = event.dataTransfer?.files?.[0];
    if (file) void acceptFile(file);
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) void acceptFile(file);
    input.value = '';
  });

  window.addEventListener('pagehide', () => {
    state?.bitmap.close();
    if (state?.resultUrl) URL.revokeObjectURL(state.resultUrl);
  });
}
