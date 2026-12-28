import { formatBytes, MAX_TOTAL_BYTES } from '@/lib/files';
import { isHeic } from '@/lib/heic';
import {
  formatLabel,
  fromZxingFormat,
  isHttpUrl,
  normalizeScan,
  pushRecent,
  type ScanResult,
} from '@/lib/qr-read';
import { heicAsReadable } from './heic-file';

let stream: MediaStream | null = null;
let timer: number | null = null;
let detectorPromise: Promise<BarcodeDetectorLike | null> | null = null;
let recent: ScanResult[] = [];
let previewUrl: string | null = null;
let scanning = false;

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

async function getDetector(): Promise<BarcodeDetectorLike | null> {
  const Ctor = window.BarcodeDetector;
  if (!Ctor) return null;
  if (!detectorPromise) {
    detectorPromise = Ctor.getSupportedFormats()
      .then((formats) => new Ctor({ formats }))
      .catch(() => null);
  }
  return detectorPromise;
}

interface Detected {
  text: string;
  format: string;
}

async function detectCanvas(canvas: HTMLCanvasElement): Promise<Detected | null> {
  const detector = await getDetector();
  if (detector) {
    try {
      const codes = await detector.detect(canvas);
      const first = codes[0];
      if (first?.rawValue) {
        return { text: first.rawValue, format: first.format };
      }
    } catch {
      // BarcodeDetector 실패 시 zxing-wasm 으로 폴백
    }
  }

  // 2) zxing-wasm — BarcodeDetector 가 없는 브라우저(Windows Chrome·Firefox·Safari)에서도 바코드까지 읽는다.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { readBarcodes } = await loadZxing();
  const [code] = await readBarcodes(image, {
    tryHarder: true,
    tryInvert: true,
    maxNumberOfSymbols: 1,
  });
  if (code?.isValid && code.text) return { text: code.text, format: fromZxingFormat(code.format) };
  return null;
}

let zxingPromise: Promise<typeof import('zxing-wasm/reader')> | null = null;

/** wasm 은 CDN 이 아니라 이 사이트에서 받는다(CSP connect-src 'self' · 개인정보) */
function loadZxing() {
  zxingPromise ??= Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]).then(([zxing, wasm]) => {
    zxing.prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith('.wasm') ? wasm.default : prefix + path,
      },
    });
    return zxing;
  });
  return zxingPromise;
}

export function initQrReader(): void {
  const input = byId<HTMLInputElement>('qrr-input');
  const drop = byId<HTMLElement>('qrr-drop');
  const preview = byId<HTMLImageElement>('qrr-preview');
  const imagePanel = byId<HTMLElement>('qrr-image-panel');
  const cameraPanel = byId<HTMLElement>('qrr-camera-panel');
  const video = byId<HTMLVideoElement>('qrr-video');
  const startButton = byId<HTMLButtonElement>('qrr-start');
  const stopButton = byId<HTMLButtonElement>('qrr-stop');
  const modeButtons = byId<HTMLElement>('qrr-modes');
  const result = byId<HTMLElement>('qrr-result');
  const resultText = byId<HTMLElement>('qrr-result-text');
  const resultFormat = byId<HTMLElement>('qrr-format');
  const openLink = byId<HTMLAnchorElement>('qrr-open');
  const copyButton = byId<HTMLButtonElement>('qrr-copy');
  const clearButton = byId<HTMLButtonElement>('qrr-clear');
  const scanButton = byId<HTMLButtonElement>('qrr-scan');
  const recentList = byId<HTMLUListElement>('qrr-recent');
  const status = byId<HTMLElement>('qrr-status');
  const error = byId<HTMLElement>('qrr-error');

  if (
    !input ||
    !drop ||
    !imagePanel ||
    !cameraPanel ||
    !video ||
    !startButton ||
    !result ||
    !status ||
    !error
  ) {
    return;
  }

  const showError = (message: string) => {
    error.hidden = message === '';
    error.textContent = message;
  };

  // 카메라 허용을 기다리는 사이 화면을 바꾸면, 늦게 열린 카메라가 켜진 채 남지 않게 한다.
  let cameraRequest = 0;

  const stopCamera = () => {
    cameraRequest += 1;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    for (const track of stream?.getTracks() ?? []) track.stop();
    stream = null;
    video.srcObject = null;
    if (stopButton) stopButton.hidden = true;
    if (startButton) startButton.hidden = false;
  };

  const renderRecent = () => {
    if (!recentList) return;
    recentList.replaceChildren();
    if (recent.length === 0) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = '아직 인식한 코드가 없습니다.';
      recentList.append(li);
      return;
    }
    for (const item of recent) {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'recent-item';
      const text = document.createElement('span');
      text.textContent = item.text.length > 60 ? `${item.text.slice(0, 60)}…` : item.text;
      const badge = document.createElement('em');
      badge.textContent = formatLabel(item.format);
      button.append(text, badge);
      button.addEventListener('click', () => showResult(item.text, item.format, false));
      li.append(button);
      recentList.append(li);
    }
  };

  const showResult = (raw: string, format: string, addRecent = true) => {
    const text = normalizeScan(raw);
    if (!text) return;
    if (resultText) resultText.textContent = text;
    if (resultFormat) resultFormat.textContent = formatLabel(format);
    if (openLink) {
      const safe = isHttpUrl(text);
      openLink.hidden = !safe;
      if (safe) {
        openLink.href = text;
        openLink.rel = 'noopener noreferrer';
      } else {
        openLink.removeAttribute('href');
      }
    }
    result.hidden = false;
    if (addRecent) {
      recent = pushRecent(recent, { text, format, at: Date.now() });
      renderRecent();
    }
    status.textContent = '코드를 인식했습니다.';
  };

  const setMode = (mode: 'image' | 'camera') => {
    imagePanel.hidden = mode !== 'image';
    cameraPanel.hidden = mode !== 'camera';
    modeButtons?.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.mode === mode ? 'true' : 'false');
    });
    if (mode !== 'camera') stopCamera();
  };

  let pendingFile: File | null = null;

  /** 파일을 고르면 미리보기만 하고, 인식은 [인식하기]를 눌러야 한다. */
  const selectFile = (file: File) => {
    showError('');
    if (!file.type.startsWith('image/') && !isHeic(file)) {
      showError('이미지 파일만 사용할 수 있습니다.');
      return;
    }
    if (file.size > MAX_TOTAL_BYTES) {
      showError(
        `이미지가 ${formatBytes(MAX_TOTAL_BYTES)}를 넘습니다. QR 부분만 잘라 낸 작은 이미지로 다시 시도하세요.`,
      );
      return;
    }
    pendingFile = file;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    if (preview) {
      preview.src = previewUrl;
      // 크롬·엣지는 HEIC 미리보기를 못 그린다 — 깨진 그림 대신 숨긴다(인식은 된다).
      preview.hidden = isHeic(file);
    }
    if (result) result.hidden = true;
    if (scanButton) {
      scanButton.hidden = false;
      scanButton.disabled = false;
    }
    status.textContent = `${file.name} · [인식하기]를 누르세요.`;
  };

  const scanFile = async (file: File) => {
    showError('');
    status.textContent = '이미지를 분석하는 중…';
    try {
      // 아이폰 HEIC는 먼저 JPEG로 바꾼다(크롬·엣지는 HEIC를 직접 못 읽는다).
      const readable = await heicAsReadable(file);
      const bitmap = await createImageBitmap(readable, { imageOrientation: 'from-image' });
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('캔버스를 사용할 수 없습니다.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      const detected = await detectCanvas(canvas);
      // 분석하는 사이 다른 사진을 골랐으면 앞 사진의 결과를 보여 주지 않는다.
      if (file !== pendingFile) return;
      if (detected) {
        showResult(detected.text, detected.format);
      } else {
        showError('코드를 찾지 못했습니다. QR이 크게 보이도록 자른 뒤 다시 시도하세요.');
        status.textContent = '';
      }
    } catch (cause) {
      if (file !== pendingFile) return;
      console.error(cause);
      showError('이미지를 읽지 못했습니다.');
      status.textContent = '';
    }
  };

  const startCamera = async () => {
    showError('');
    status.textContent = '카메라를 여는 중…';
    stopCamera();
    const request = cameraRequest;
    try {
      const opened = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (request !== cameraRequest) {
        for (const track of opened.getTracks()) track.stop();
        return;
      }
      stream = opened;
      video.srcObject = stream;
      await video.play();
      if (request !== cameraRequest) return;
      if (startButton) startButton.hidden = true;
      if (stopButton) stopButton.hidden = false;
      status.textContent = '카메라를 비추면 자동으로 인식합니다.';

      const canvas = document.createElement('canvas');
      timer = window.setInterval(() => {
        if (!stream || scanning || video.readyState < 2) return;
        const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        scanning = true;
        void detectCanvas(canvas)
          .then((detected) => {
            if (!detected || !stream) return;
            stopCamera();
            showResult(detected.text, detected.format);
          })
          .finally(() => {
            scanning = false;
          });
      }, 250);
    } catch (cause) {
      if (request !== cameraRequest) return;
      console.error(cause);
      const name = cause instanceof Error ? cause.name : '';
      showError(
        name === 'NotAllowedError'
          ? '카메라 권한이 거부되었습니다. 브라우저 주소창의 권한 설정에서 허용해 주세요.'
          : name === 'NotFoundError'
            ? '사용할 수 있는 카메라를 찾지 못했습니다.'
            : '카메라를 열지 못했습니다. HTTPS 또는 localhost에서 사용하세요.',
      );
      status.textContent = '';
      stopCamera();
    }
  };

  modeButtons?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const mode = target.dataset.mode;
    if (mode === 'image' || mode === 'camera') setMode(mode);
  });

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
    if (file) selectFile(file);
  });

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) selectFile(file);
    input.value = '';
  });

  scanButton?.addEventListener('click', async () => {
    if (!pendingFile || scanButton.disabled) return;
    scanButton.disabled = true;
    scanButton.setAttribute('aria-busy', 'true');
    try {
      await scanFile(pendingFile);
    } finally {
      scanButton.disabled = false;
      scanButton.removeAttribute('aria-busy');
    }
  });

  startButton.addEventListener('click', () => void startCamera());
  stopButton?.addEventListener('click', () => {
    stopCamera();
    status.textContent = '카메라를 중지했습니다.';
  });

  copyButton?.addEventListener('click', async () => {
    const text = resultText?.textContent ?? '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copyButton.textContent = '복사됨';
      window.setTimeout(() => {
        copyButton.textContent = '복사';
      }, 1500);
    } catch {
      showError('자동 복사가 차단되었습니다. 결과를 선택해 복사하세요.');
    }
  });

  clearButton?.addEventListener('click', () => {
    result.hidden = true;
    recent = [];
    renderRecent();
    if (preview) preview.hidden = true;
    showError('');
    status.textContent = '';
  });

  window.addEventListener('pagehide', stopCamera);
  setMode('image');
  renderRecent();
  status.textContent = '이미지를 올리거나 카메라를 켜세요.';
}
