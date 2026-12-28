import { formatBytes, MAX_TOTAL_BYTES } from '@/lib/files';
import { isHangulFile } from '@/lib/hwpx';
import { latestFile } from '@/lib/latest-file';
import { onPageLeave } from '@/lib/page-leave';
import {
  A4_POINTS,
  imagesToPdf,
  pdfBlobUrl,
  pdfFileName,
  pxToPoints,
  svgToJpeg,
} from '@/lib/pdf-export';
import { printPages } from '@/lib/print-pages';
import { ensureRhwp, loadRhwpModule, type RhwpModule } from '@/lib/rhwp';
import { userMessage } from '@/lib/user-message';

type HwpDoc = InstanceType<RhwpModule['HwpDocument']>;

interface Loaded {
  file: File;
  doc: HwpDoc;
  pageCount: number;
}

let loaded: Loaded | null = null;
let resultUrl: string | null = null;
let running = false;

/** rhwp가 알려 주는 페이지 크기(px, 96dpi)를 PDF 포인트로. 실패하면 A4. */
function hwpPagePixels(doc: HwpDoc, index: number): { width: number; height: number } {
  try {
    const info = JSON.parse(doc.getPageInfo(index)) as { width?: number; height?: number };
    const width = Number(info.width);
    const height = Number(info.height);
    if (width > 0 && height > 0) return { width, height };
  } catch {
    // 정보가 없으면 A4로 둔다.
  }
  return { width: 794, height: 1123 };
}

function hwpPageSize(doc: HwpDoc, index: number): { width: number; height: number } {
  const size = hwpPagePixels(doc, index);
  return { width: pxToPoints(size.width), height: pxToPoints(size.height) };
}

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function initHwpxToPdf(): void {
  const input = byId<HTMLInputElement>('hp-input');
  const drop = byId<HTMLElement>('hp-drop');
  const panel = byId<HTMLElement>('hp-panel');
  const info = byId<HTMLElement>('hp-file-info');
  const pageCount = byId<HTMLElement>('hp-page-count');
  const progress = byId<HTMLProgressElement>('hp-progress');
  const progressText = byId<HTMLElement>('hp-progress-text');
  const convert = byId<HTMLButtonElement>('hp-convert');
  const reset = byId<HTMLButtonElement>('hp-reset');
  const result = byId<HTMLElement>('hp-result');
  const download = byId<HTMLAnchorElement>('hp-download');
  const status = byId<HTMLElement>('hp-status');
  const error = byId<HTMLElement>('hp-error');
  const print = byId<HTMLButtonElement>('hp-print');

  if (!input || !drop || !panel || !convert || !status || !error) return;

  const showError = (message: string) => {
    error.hidden = message === '';
    error.textContent = message;
  };

  const clearResult = () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    if (download) {
      download.removeAttribute('href');
      download.hidden = true;
    }
    if (result) result.hidden = true;
  };

  const clearDocument = () => {
    clearResult();
    if (print) print.disabled = true;
    loaded?.doc.free();
    loaded = null;
    if (progress) progress.value = 0;
    if (progressText) progressText.textContent = '';
    if (pageCount) pageCount.textContent = '-';
  };

  const load = latestFile(async (file: File) => {
    showError('');
    clearDocument();
    panel.hidden = true;
    if (!isHangulFile(file.name)) {
      showError('HWP·HWPX 파일만 PDF로 바꿀 수 있습니다.');
      return;
    }
    if (file.size > MAX_TOTAL_BYTES) {
      showError(`파일이 ${formatBytes(MAX_TOTAL_BYTES)}를 넘습니다. 더 작은 문서를 사용하세요.`);
      return;
    }

    status.textContent = '한글 문서를 불러와 페이지를 그리는 중…';
    await new Promise((resolve) => window.setTimeout(resolve, 30));
    try {
      await ensureRhwp();
      const rhwp = await loadRhwpModule();
      const doc = new rhwp.HwpDocument(new Uint8Array(await file.arrayBuffer()));
      const count = doc.pageCount();
      if (count < 1) throw new Error('페이지가 없는 문서입니다.');
      loaded = { file, doc, pageCount: count };
      if (info) info.textContent = `${file.name} · ${formatBytes(file.size)}`;
      if (pageCount) pageCount.textContent = `${count}쪽`;
      panel.hidden = false;
      convert.disabled = false;
      if (print) print.disabled = false;
      status.textContent = `${count}쪽을 불러왔습니다. PDF로 저장을 누르세요.`;
    } catch (cause) {
      console.error(cause);
      clearDocument();
      panel.hidden = true;
      status.textContent = '';
      showError(
        userMessage(cause, '한글 문서를 읽지 못했습니다. 한글에서 다시 저장한 뒤 시도하세요.'),
      );
    }
  });

  const run = async () => {
    if (!loaded || running) return;
    const current = loaded;
    running = true;
    clearResult();
    showError('');
    convert.disabled = true;
    convert.setAttribute('aria-busy', 'true');
    if (reset) reset.disabled = true;
    if (progress) {
      progress.max = current.pageCount;
      progress.value = 0;
    }
    status.textContent = 'PDF 페이지를 그리는 중…';

    try {
      const { default: DOMPurify } = await import('dompurify');
      const pages = [];
      for (let index = 0; index < current.pageCount; index += 1) {
        const raw = current.doc.renderPageSvg(index);
        const svg = DOMPurify.sanitize(raw, {
          USE_PROFILES: { svg: true, svgFilters: true },
        });
        const size = hwpPageSize(current.doc, index);
        // 가로 페이지도 같은 해상도(약 150dpi)가 되도록 페이지 너비에 맞춰 그린다.
        const raster = await svgToJpeg(svg, Math.round((size.width / A4_POINTS.width) * 1240), 0.9);
        pages.push({ ...raster, pageSize: size });
        if (progress) progress.value = index + 1;
        if (progressText) progressText.textContent = `${index + 1} / ${current.pageCount}쪽`;
        status.textContent = `${index + 1} / ${current.pageCount}쪽을 그리는 중…`;
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }

      const bytes = await imagesToPdf(pages, A4_POINTS, pdfFileName(current.file.name));
      resultUrl = pdfBlobUrl(bytes);
      if (download) {
        download.href = resultUrl;
        download.download = pdfFileName(current.file.name);
        download.hidden = false;
      }
      if (result) {
        result.hidden = false;
        result.focus();
      }
      status.textContent = `${current.pageCount}쪽 PDF를 만들었습니다. 아래에서 내려받으세요.`;
    } catch (cause) {
      console.error(cause);
      showError(userMessage(cause, 'PDF를 만들지 못했습니다. 문서가 너무 크면 나눠서 시도하세요.'));
      status.textContent = '';
    } finally {
      running = false;
      convert.disabled = false;
      convert.removeAttribute('aria-busy');
      if (reset) reset.disabled = false;
    }
  };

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
    if (file) void load(file);
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) void load(file);
    input.value = '';
  });
  convert.addEventListener('click', () => void run());
  print?.addEventListener('click', async () => {
    if (!loaded || running) return;
    const current = loaded;
    const { default: DOMPurify } = await import('dompurify');
    const pages = [];
    for (let index = 0; index < current.pageCount; index += 1) {
      const fragment = DOMPurify.sanitize(current.doc.renderPageSvg(index), {
        USE_PROFILES: { svg: true, svgFilters: true },
        RETURN_DOM_FRAGMENT: true,
      });
      const svg = fragment?.firstElementChild;
      if (!svg) continue;
      pages.push({ node: svg, ...hwpPagePixels(current.doc, index) });
    }
    printPages(pages);
  });
  reset?.addEventListener('click', () => {
    clearDocument();
    panel.hidden = true;
    status.textContent = '';
    showError('');
    input.value = '';
    input.focus();
  });
  onPageLeave(clearDocument);
}
