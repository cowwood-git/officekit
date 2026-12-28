import { uniqueZipPath } from '@/lib/zip';
/** 새 도구(2026-11)가 같이 쓰는 작은 도우미: 파일 넣기 연결, 복사, 내려받기. */
export function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

/** 파일 선택 input 과 끌어다 놓기 영역을 연결한다. extra 에도 놓을 수 있다. */
export function bindDrop(
  input: HTMLInputElement,
  drop: HTMLElement,
  onFiles: (files: File[]) => void,
  extra: (HTMLElement | null)[] = [],
): void {
  input.addEventListener('change', () => {
    const files = Array.from(input.files ?? []);
    if (files.length) onFiles(files);
    input.value = '';
  });
  for (const target of [drop, ...extra]) {
    if (!target) continue;
    target.addEventListener('dragover', (event) => {
      event.preventDefault();
      drop.dataset.drag = 'true';
    });
    target.addEventListener('dragleave', () => {
      drop.dataset.drag = 'false';
    });
    target.addEventListener('drop', (event) => {
      event.preventDefault();
      drop.dataset.drag = 'false';
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length) onFiles(files);
    });
  }
}

/** 글을 복사하고 단추 글자를 잠깐 "복사됨"으로 바꾼다. */
export async function copyText(button: HTMLElement, text: string): Promise<void> {
  const label = button.dataset.label ?? button.textContent ?? '복사';
  button.dataset.label = label;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = '복사됨';
  } catch {
    button.textContent = '복사 안 됨';
  }
  window.setTimeout(() => {
    button.textContent = label;
  }, 1400);
}

export function errorSetter(element: HTMLElement): (message: string) => void {
  return (message) => {
    element.hidden = message === '';
    element.textContent = message;
  };
}

/**
 * ZIP에 적을 파일 시각. JSZip은 UTC 숫자를 그대로 적는데 윈도·맥은 현지 시각으로 읽어서,
 * 그냥 넘기면 한국에서는 9시간 이르게 보인다.
 */
export function zipDate(time: number = Date.now()): Date {
  const date = new Date(time);
  return new Date(time - date.getTimezoneOffset() * 60_000);
}

/** ZIP을 만들거나 여는 도구는 이 함수로 JSZip을 부른다. 새로 담는 파일의 시각이 현지 시각이 된다. */
export async function loadJSZip() {
  const JSZip = (await import('jszip')).default;
  (JSZip as unknown as { defaults: { date: Date | null } }).defaults.date = zipDate();
  return JSZip;
}

export async function zipBlob(
  files: { name: string; data: Blob | Uint8Array; modified?: number }[],
): Promise<Blob> {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  const used = new Set<string>();
  for (const file of files) {
    // 다른 폴더에서 온 같은 이름의 파일이 서로 덮어쓰지 않게 한다.
    zip.file(
      uniqueZipPath(file.name, used),
      file.data,
      file.modified ? { date: zipDate(file.modified) } : {},
    );
  }
  return zip.generateAsync({ type: 'blob', compression: 'STORE' });
}

export function canvasBlob(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('저장 실패'))), type, quality);
  });
}
