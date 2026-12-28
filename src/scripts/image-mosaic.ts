import {
  clampRect,
  displayScale,
  type Handle,
  moveRect,
  type Rect,
  resizeRect,
  type Size,
} from '@/lib/crop';
import { doWork } from '@/lib/do-work';
import { formatBytes, MAX_TOTAL_BYTES, safeFileName } from '@/lib/files';
import { isHeic } from '@/lib/heic';
import { blurPixels } from '@/lib/pixel-filter';
import { blurRadius, centeredRegion, exportScaleFor, mosaicBlock } from '@/lib/redact';
import { heicAsReadable } from './heic-file';

type Mode = 'mosaic' | 'blur' | 'black';

interface Region {
  id: string;
  rect: Rect;
}

interface State {
  file: File;
  bitmap: ImageBitmap;
  natural: Size;
  previewSize: Size;
  previewScale: number;
  stageScale: number;
  zoom: number;
  regions: Region[];
  selected: string | null;
  mode: Mode;
  strength: number;
  resultUrl?: string;
}

const PREVIEW_MAX = 1600;
const STAGE_MAX_HEIGHT = 440;
const ZOOM_MAX = 8;
const EXPORT_MAX = 6000;

let state: State | null = null;
const tempCanvas = document.createElement('canvas');

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('이미지를 변환하지 못했습니다.'));
      },
      type,
      quality,
    );
  });
}

function applyEffect(
  ctx: CanvasRenderingContext2D,
  source: ImageBitmap,
  rect: Rect,
  scale: number,
  mode: Mode,
  strength: number,
): void {
  const x = rect.x * scale;
  const y = rect.y * scale;
  const width = Math.max(1, rect.width * scale);
  const height = Math.max(1, rect.height * scale);

  if (mode === 'black') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, width, height);
    return;
  }

  // 가린 그림을 원본 위에 겹치면, 투명한 부분이 있는 사진에서는 원본이 비쳐 보인다.
  // 가릴 자리를 먼저 완전히 지우고 가린 그림만 놓는다.
  const left = Math.floor(x);
  const top = Math.floor(y);
  const right = Math.min(ctx.canvas.width, Math.ceil(x + width));
  const bottom = Math.min(ctx.canvas.height, Math.ceil(y + height));
  const area = { width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
  const blurred = mode === 'blur';
  const block = mosaicBlock(strength, scale);
  tempCanvas.width = blurred ? area.width : Math.max(1, Math.round(width / block));
  tempCanvas.height = blurred ? area.height : Math.max(1, Math.round(height / block));
  const temp = tempCanvas.getContext('2d', { willReadFrequently: true });
  if (!temp) throw new Error('캔버스를 사용할 수 없습니다.');
  temp.imageSmoothingEnabled = true;
  temp.imageSmoothingQuality = 'high';
  temp.drawImage(
    source,
    left / scale,
    top / scale,
    area.width / scale,
    area.height / scale,
    0,
    0,
    tempCanvas.width,
    tempCanvas.height,
  );
  if (blurred) {
    // ctx.filter는 사파리에서 조용히 무시되므로 쓰지 않는다.
    const pixels = temp.getImageData(0, 0, area.width, area.height);
    blurPixels(pixels.data, area.width, area.height, blurRadius(strength, scale));
    temp.putImageData(pixels, 0, 0);
  }

  ctx.save();
  ctx.clearRect(left, top, area.width, area.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    tempCanvas,
    0,
    0,
    tempCanvas.width,
    tempCanvas.height,
    left,
    top,
    area.width,
    area.height,
  );
  ctx.restore();
}

export function initImageMosaic(): void {
  const input = byId<HTMLInputElement>('mosaic-input');
  const drop = byId<HTMLElement>('mosaic-drop');
  const panel = byId<HTMLElement>('mosaic-panel');
  const stage = byId<HTMLElement>('mosaic-stage');
  const wrap = stage?.parentElement ?? null;
  const canvas = byId<HTMLCanvasElement>('mosaic-canvas');
  const layer = byId<HTMLElement>('mosaic-layer');
  const modes = byId<HTMLElement>('mosaic-modes');
  const strength = byId<HTMLInputElement>('mosaic-strength');
  const strengthValue = byId<HTMLElement>('mosaic-strength-value');
  const addButton = byId<HTMLButtonElement>('region-add');
  const deleteButton = byId<HTMLButtonElement>('region-delete');
  const clearButton = byId<HTMLButtonElement>('region-clear');
  const format = byId<HTMLSelectElement>('mosaic-format');
  const quality = byId<HTMLInputElement>('mosaic-quality');
  const qualityValue = byId<HTMLElement>('mosaic-quality-value');
  const applyButton = byId<HTMLButtonElement>('mosaic-apply');
  const resetButton = byId<HTMLButtonElement>('mosaic-reset');
  const status = byId<HTMLElement>('mosaic-status');
  const error = byId<HTMLElement>('mosaic-error');
  const result = byId<HTMLElement>('mosaic-result');
  const resultImage = byId<HTMLImageElement>('mosaic-result-image');
  const resultSummary = byId<HTMLElement>('mosaic-result-summary');
  const download = byId<HTMLAnchorElement>('mosaic-download');
  const count = byId<HTMLElement>('region-count');
  const zoomOut = byId<HTMLButtonElement>('mosaic-zoom-out');
  const zoomIn = byId<HTMLButtonElement>('mosaic-zoom-in');
  const zoomFit = byId<HTMLButtonElement>('mosaic-zoom-fit');
  const zoomLevel = byId<HTMLOutputElement>('mosaic-zoom-level');

  if (
    !input ||
    !drop ||
    !panel ||
    !stage ||
    !wrap ||
    !canvas ||
    !layer ||
    !modes ||
    !strength ||
    !applyButton ||
    !status ||
    !error ||
    !result
  ) {
    return;
  }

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
    if (resultImage) resultImage.removeAttribute('src');
    download?.removeAttribute('href');
    if (download) download.hidden = true;
  };

  const drawPreview = () => {
    if (!state) return;
    const { bitmap, natural, previewSize, previewScale, regions, mode, strength: power } = state;
    canvas.width = previewSize.width;
    canvas.height = previewSize.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      bitmap,
      0,
      0,
      natural.width,
      natural.height,
      0,
      0,
      previewSize.width,
      previewSize.height,
    );

    for (const region of regions) {
      applyEffect(ctx, bitmap, region.rect, previewScale, mode, power);
    }
  };

  const renderOverlay = () => {
    if (!state) return;
    layer.replaceChildren();
    const scale = state.previewScale * state.stageScale;

    for (const region of state.regions) {
      const element = document.createElement('div');
      element.className = `region${region.id === state.selected ? ' selected' : ''}`;
      element.dataset.regionId = region.id;
      element.style.left = `${region.rect.x * scale}px`;
      element.style.top = `${region.rect.y * scale}px`;
      element.style.width = `${region.rect.width * scale}px`;
      element.style.height = `${region.rect.height * scale}px`;

      if (region.id === state.selected) {
        for (const handle of ['nw', 'ne', 'sw', 'se'] as const) {
          const span = document.createElement('span');
          span.className = `region-handle ${handle}`;
          span.dataset.handle = handle;
          element.append(span);
        }
      }

      layer.append(element);
    }

    if (count) {
      count.textContent =
        state.regions.length === 0
          ? '가릴 영역을 추가하세요.'
          : `${state.regions.length}개 영역 · 선택한 영역을 드래그해 이동`;
    }
    if (deleteButton) deleteButton.disabled = !state.selected;
  };

  // 백그라운드 탭에서 rAF 가 멈추는 문제를 피하려고 동기 렌더링한다.
  const schedule = () => {
    drawPreview();
    renderOverlay();
  };

  const syncZoom = () => {
    if (!state) return;
    if (zoomLevel) zoomLevel.textContent = `${Math.round(state.zoom * 100)}%`;
    if (zoomOut) zoomOut.disabled = state.zoom <= 1;
    if (zoomIn) zoomIn.disabled = state.zoom >= ZOOM_MAX;
  };

  const layout = () => {
    if (!state) return;
    const available = Math.max(240, (wrap.clientWidth || 640) - 24);
    const baseScale = displayScale(state.previewSize, {
      width: available,
      height: STAGE_MAX_HEIGHT,
    });
    const scale = baseScale * state.zoom;
    state.stageScale = scale;
    const width = Math.round(state.previewSize.width * scale);
    const height = Math.round(state.previewSize.height * scale);
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    layer.style.width = `${width}px`;
    layer.style.height = `${height}px`;
    drawPreview();
    renderOverlay();
    syncZoom();
  };

  const zoomAt = (next: number, clientX?: number, clientY?: number): void => {
    if (!state) return;
    const clamped = Math.min(ZOOM_MAX, Math.max(1, Math.round(next * 100) / 100));
    if (Math.abs(clamped - state.zoom) < 0.001) {
      syncZoom();
      return;
    }

    const wrapRect = wrap.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const pointX = clientX ?? wrapRect.left + wrap.clientWidth / 2;
    const pointY = clientY ?? wrapRect.top + wrap.clientHeight / 2;
    const focalX = (pointX - stageRect.left) / state.stageScale;
    const focalY = (pointY - stageRect.top) / state.stageScale;

    state.zoom = clamped;
    layout();

    const stageAfter = stage.getBoundingClientRect();
    const wrapAfter = wrap.getBoundingClientRect();
    const offsetX = stageAfter.left - wrapAfter.left + wrap.scrollLeft;
    const offsetY = stageAfter.top - wrapAfter.top + wrap.scrollTop;
    wrap.scrollLeft = offsetX + focalX * state.stageScale - (pointX - wrapAfter.left);
    wrap.scrollTop = offsetY + focalY * state.stageScale - (pointY - wrapAfter.top);
  };

  const fitZoom = (): void => {
    if (!state) return;
    state.zoom = 1;
    layout();
    wrap.scrollTo({ left: 0, top: 0 });
    syncZoom();
  };

  const toNatural = (clientX: number, clientY: number): { x: number; y: number } => {
    if (!state) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const total = state.previewScale * state.stageScale;
    return {
      x: Math.min(Math.max((clientX - rect.left) / total, 0), state.natural.width),
      y: Math.min(Math.max((clientY - rect.top) / total, 0), state.natural.height),
    };
  };

  const addRegion = () => {
    if (!state) return;
    const rect = centeredRegion(state.natural, 0.35);
    const region: Region = { id: crypto.randomUUID(), rect };
    state.regions.push(region);
    state.selected = region.id;
    clearResult();
    schedule();
  };

  const acceptFile = async (file: File) => {
    showError('');
    clearResult();

    if (!file.type.startsWith('image/') && !isHeic(file)) {
      showError('이미지 파일만 선택할 수 있습니다.');
      return;
    }
    if (file.size > MAX_TOTAL_BYTES) {
      showError(`파일이 ${formatBytes(MAX_TOTAL_BYTES)}를 넘습니다. 더 작은 이미지를 사용하세요.`);
      return;
    }

    status.textContent = '이미지를 불러오는 중…';
    try {
      state?.bitmap.close();
      state = null;

      // 아이폰 HEIC는 먼저 JPEG로 바꾼다(크롬·엣지는 HEIC를 직접 못 읽는다).
      const readable = await heicAsReadable(file);
      const bitmap = await createImageBitmap(readable, { imageOrientation: 'from-image' });
      const previewScale = Math.min(1, PREVIEW_MAX / Math.max(bitmap.width, bitmap.height));
      const previewSize = {
        width: Math.max(1, Math.round(bitmap.width * previewScale)),
        height: Math.max(1, Math.round(bitmap.height * previewScale)),
      };

      state = {
        file,
        bitmap,
        natural: { width: bitmap.width, height: bitmap.height },
        previewSize,
        previewScale,
        stageScale: 1,
        zoom: 1,
        regions: [],
        selected: null,
        mode:
          (modes.querySelector('[aria-pressed="true"]')?.getAttribute('data-mode') as Mode) ??
          'mosaic',
        strength: Number(strength.value) || 20,
      };

      panel.hidden = false;
      wrap.scrollTo({ left: 0, top: 0 });
      layout();
      addRegion();
      status.textContent = '가릴 영역을 추가하고 위치를 조정하세요.';
    } catch (cause) {
      console.error(cause);
      showError('이미지를 불러오지 못했습니다. 다른 형식으로 다시 시도해 주세요.');
      status.textContent = '';
    }
  };

  // ── 영역 조작 ──────────────────────────────────────────────────────────
  let drag: {
    id: string;
    mode: 'move' | Handle;
    start: { x: number; y: number };
    rect: Rect;
  } | null = null;
  let pan: {
    startX: number;
    startY: number;
    left: number;
    top: number;
  } | null = null;

  layer.addEventListener('pointerdown', (event) => {
    if (!state) return;
    const target = event.target as HTMLElement;
    const regionElement = target.closest<HTMLElement>('[data-region-id]');

    if (!regionElement) {
      state.selected = null;
      renderOverlay();
      pan = {
        startX: event.clientX,
        startY: event.clientY,
        left: wrap.scrollLeft,
        top: wrap.scrollTop,
      };
      layer.classList.add('is-panning');
      try {
        layer.setPointerCapture(event.pointerId);
      } catch {
        // 합성 이벤트 환경 무시
      }
      event.preventDefault();
      return;
    }

    const id = regionElement.dataset.regionId;
    const region = state.regions.find((item) => item.id === id);
    if (!id || !region) return;

    state.selected = id;
    layer.focus({ preventScroll: true });
    const handle = target.dataset.handle as Handle | undefined;
    drag = {
      id,
      mode: handle ?? 'move',
      start: toNatural(event.clientX, event.clientY),
      rect: { ...region.rect },
    };

    try {
      layer.setPointerCapture(event.pointerId);
    } catch {
      // 합성 이벤트 환경 무시
    }
    event.preventDefault();
    schedule();
  });

  layer.addEventListener('pointermove', (event) => {
    if (pan) {
      wrap.scrollLeft = pan.left - (event.clientX - pan.startX);
      wrap.scrollTop = pan.top - (event.clientY - pan.startY);
      return;
    }
    if (!drag || !state) return;
    const point = toNatural(event.clientX, event.clientY);
    const region = state.regions.find((item) => item.id === drag?.id);
    if (!region) return;

    if (drag.mode === 'move') {
      region.rect = moveRect(
        drag.rect,
        point.x - drag.start.x,
        point.y - drag.start.y,
        state.natural,
      );
    } else {
      region.rect = resizeRect(drag.rect, drag.mode, point, state.natural);
    }

    clearResult();
    schedule();
  });

  const endDrag = (event: PointerEvent) => {
    if (pan) {
      pan = null;
      layer.classList.remove('is-panning');
      try {
        if (layer.hasPointerCapture(event.pointerId)) layer.releasePointerCapture(event.pointerId);
      } catch {
        // 무시
      }
      return;
    }
    if (!drag) return;
    drag = null;
    try {
      if (layer.hasPointerCapture(event.pointerId)) layer.releasePointerCapture(event.pointerId);
    } catch {
      // 무시
    }
  };
  layer.addEventListener('pointerup', endDrag);
  layer.addEventListener('pointercancel', endDrag);

  // 키보드: 방향키 이동, +/- 크기, Delete 삭제
  layer.addEventListener('keydown', (event) => {
    if (!state?.selected) return;
    const region = state.regions.find((item) => item.id === state?.selected);
    if (!region) return;

    const step = event.shiftKey ? 10 : 2;
    let next: Rect | null = null;

    if (event.key === 'ArrowLeft') next = moveRect(region.rect, -step, 0, state.natural);
    else if (event.key === 'ArrowRight') next = moveRect(region.rect, step, 0, state.natural);
    else if (event.key === 'ArrowUp') next = moveRect(region.rect, 0, -step, state.natural);
    else if (event.key === 'ArrowDown') next = moveRect(region.rect, 0, step, state.natural);
    else if (event.key === '+' || event.key === '=' || event.key === 'Add') {
      next = clampRect(
        {
          x: region.rect.x - step,
          y: region.rect.y - step,
          width: region.rect.width + step * 2,
          height: region.rect.height + step * 2,
        },
        state.natural,
      );
    } else if (event.key === '-' || event.key === 'Subtract') {
      next = clampRect(
        {
          x: region.rect.x + step,
          y: region.rect.y + step,
          width: region.rect.width - step * 2,
          height: region.rect.height - step * 2,
        },
        state.natural,
      );
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      state.regions = state.regions.filter((item) => item.id !== state?.selected);
      state.selected = null;
      clearResult();
      schedule();
      return;
    } else {
      return;
    }

    if (next) {
      event.preventDefault();
      region.rect = next;
      clearResult();
      schedule();
    }
  });

  zoomOut?.addEventListener('click', () => {
    if (state) zoomAt(state.zoom / 1.25);
  });
  zoomIn?.addEventListener('click', () => {
    if (state) zoomAt(state.zoom * 1.25);
  });
  zoomFit?.addEventListener('click', fitZoom);

  wrap.addEventListener(
    'wheel',
    (event) => {
      if (!state || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      zoomAt(state.zoom * (event.deltaY < 0 ? 1.2 : 1 / 1.2), event.clientX, event.clientY);
    },
    { passive: false },
  );

  // ── 모드·강도 ──────────────────────────────────────────────────────────
  modes.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const mode = target.dataset.mode as Mode | undefined;
    if (!mode || !state) return;
    state.mode = mode;
    modes.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', button === target ? 'true' : 'false');
    });
    clearResult();
    schedule();
  });

  strength.addEventListener('input', () => {
    if (strengthValue) strengthValue.textContent = strength.value;
    if (!state) return;
    state.strength = Number(strength.value) || 20;
    clearResult();
    schedule();
  });

  addButton?.addEventListener('click', addRegion);

  deleteButton?.addEventListener('click', () => {
    if (!state?.selected) return;
    state.regions = state.regions.filter((region) => region.id !== state?.selected);
    state.selected = null;
    clearResult();
    schedule();
  });

  clearButton?.addEventListener('click', () => {
    if (!state) return;
    state.regions = [];
    state.selected = null;
    clearResult();
    schedule();
  });

  quality?.addEventListener('input', () => {
    if (qualityValue) qualityValue.textContent = `${Math.round(Number(quality.value) * 100)}%`;
  });

  // ── 내보내기 ───────────────────────────────────────────────────────────
  applyButton.addEventListener(
    'click',
    () =>
      void doWork(applyButton, async () => {
        if (!state) return;
        if (state.regions.length === 0) {
          showError('가릴 영역을 하나 이상 추가하세요.');
          return;
        }

        showError('');
        clearResult();
        applyButton.disabled = true;
        applyButton.setAttribute('aria-busy', 'true');
        status.textContent = '가리는 중…';

        try {
          const scale = exportScaleFor(state.natural, EXPORT_MAX);
          const width = Math.round(state.natural.width * scale);
          const height = Math.round(state.natural.height * scale);

          const output = document.createElement('canvas');
          output.width = width;
          output.height = height;
          const ctx = output.getContext('2d');
          if (!ctx) throw new Error('캔버스를 사용할 수 없습니다.');

          ctx.drawImage(
            state.bitmap,
            0,
            0,
            state.natural.width,
            state.natural.height,
            0,
            0,
            width,
            height,
          );
          for (const region of state.regions) {
            applyEffect(ctx, state.bitmap, region.rect, scale, state.mode, state.strength);
          }

          const mime = format?.value ?? 'image/jpeg';
          if (mime === 'image/jpeg') {
            // JPG에는 투명이 없다. 바탕을 깔지 않으면 투명한 곳이 검게 저장된다.
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
          }
          const blob = await canvasToBlob(
            output,
            mime,
            mime === 'image/png' ? undefined : Number(quality?.value ?? 0.92),
          );
          state.resultUrl = URL.createObjectURL(blob);

          if (resultImage) {
            resultImage.src = state.resultUrl;
            resultImage.alt = '가리기 결과 미리보기';
          }
          if (download) {
            const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
            const base = safeFileName(state.file.name.replace(/\.[^.]+$/, '')) || 'image';
            download.href = state.resultUrl;
            download.download = `${base}-redacted.${extension}`;
            download.textContent = `결과 내려받기 (${formatBytes(blob.size)})`;
            download.hidden = false;
          }
          if (resultSummary) {
            resultSummary.textContent = `${width} × ${height} · ${formatBytes(blob.size)}${
              scale < 1 ? ' · 6000px로 축소' : ''
            }`;
          }

          result.hidden = false;
          status.textContent = '완료했습니다. 아래에서 내려받으세요.';
          result.focus({ preventScroll: false });
        } catch (cause) {
          console.error(cause);
          showError('가리는 중 문제가 발생했습니다. 이미지 크기를 줄여 다시 시도하세요.');
          status.textContent = '';
        } finally {
          applyButton.disabled = false;
          applyButton.removeAttribute('aria-busy');
        }
      }),
  );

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

  resetButton?.addEventListener('click', () => {
    state?.bitmap.close();
    state = null;
    clearResult();
    panel.hidden = true;
    status.textContent = '';
    showError('');
  });

  window.addEventListener('resize', layout);

  window.addEventListener('pagehide', () => {
    state?.bitmap.close();
    state = null;
    clearResult();
  });
}
