import {
  convertedFileName,
  decodeText,
  encodeText,
  encodingLabel,
  type InputEncodingChoice,
  type OutputEncoding,
  outputExtension,
  previewLines,
} from '@/lib/csv-encoding';
import { formatBytes, MAX_TOTAL_BYTES } from '@/lib/files';
import { latestFile } from '@/lib/latest-file';
import { onPageLeave } from '@/lib/page-leave';

interface State {
  name: string;
  bytes: Uint8Array;
  url?: string;
}

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function initCsvEncoding(): void {
  const input = byId<HTMLInputElement>('ce-input');
  const drop = byId<HTMLElement>('ce-drop');
  const panel = byId<HTMLElement>('ce-panel');
  const fileInfo = byId<HTMLElement>('ce-file-info');
  const sourceSelect = byId<HTMLSelectElement>('ce-source');
  const targetSelect = byId<HTMLSelectElement>('ce-target');
  const detected = byId<HTMLElement>('ce-detected');
  const originalSize = byId<HTMLElement>('ce-original-size');
  const outputSize = byId<HTMLElement>('ce-output-size');
  const lineCount = byId<HTMLElement>('ce-lines');
  const preview = byId<HTMLElement>('ce-preview');
  const note = byId<HTMLElement>('ce-note');
  const error = byId<HTMLElement>('ce-error');
  const status = byId<HTMLElement>('ce-status');
  const download = byId<HTMLAnchorElement>('ce-download');
  const clear = byId<HTMLButtonElement>('ce-clear');
  if (
    !input ||
    !drop ||
    !panel ||
    !sourceSelect ||
    !targetSelect ||
    !detected ||
    !originalSize ||
    !outputSize ||
    !lineCount ||
    !preview
  ) {
    return;
  }

  let state: State | null = null;
  let convertId = 0;

  const showError = (message: string) => {
    if (!error) return;
    error.hidden = message === '';
    error.textContent = message;
  };

  const revoke = () => {
    if (state?.url) URL.revokeObjectURL(state.url);
    if (state) state.url = undefined;
    if (download) {
      download.hidden = true;
      download.removeAttribute('href');
    }
  };

  const reset = () => {
    revoke();
    state = null;
    panel.hidden = true;
    showError('');
    if (status) status.textContent = '';
    if (note) note.textContent = '';
    input.value = '';
  };

  const render = async () => {
    if (!state) return;
    const runId = ++convertId;
    revoke();
    showError('');
    const bytes = state.bytes;
    const choice = sourceSelect.value as InputEncodingChoice;
    const output = targetSelect.value as OutputEncoding;

    const decoded = await decodeText(bytes, choice);
    if (runId !== convertId) return;
    if (fileInfo) {
      fileInfo.textContent = `${state.name} · ${formatBytes(bytes.length)}`;
    }
    detected.textContent = `${encodingLabel(decoded.encoding)}${decoded.bom ? ' · BOM' : ''}`;
    originalSize.textContent = formatBytes(bytes.length);
    lineCount.textContent = `${decoded.text.split(/\r\n|\n|\r/).length.toLocaleString('ko-KR')}줄`;

    const encoded = await encodeText(decoded.text, output);
    if (runId !== convertId) return;

    if (encoded.unencodable.length > 0) {
      outputSize.textContent = '-';
      preview.textContent = previewLines(decoded.text);
      showError(
        `${encodingLabel(output)}로는 표현할 수 없는 글자가 있습니다: ${encoded.unencodable.slice(0, 12).join(' ')}${encoded.unencodable.length > 12 ? ' …' : ''}. UTF-8로 저장하거나 해당 글자를 빼 주세요.`,
      );
      if (note) note.textContent = '';
      if (status) status.textContent = '';
      if (download) download.hidden = true;
      return;
    }

    outputSize.textContent = formatBytes(encoded.bytes.byteLength);
    preview.textContent = previewLines(decoded.text);
    if (note) {
      const notes: string[] = [];
      if (decoded.replacements > 0) {
        notes.push(
          `원본을 읽는 중 깨진 바이트 ${decoded.replacements.toLocaleString('ko-KR')}곳이 대체 문자(�)로 바뀌었습니다. 원본 인코딩을 바꿔 보세요.`,
        );
      }
      if (output === 'utf-8' && decoded.text !== '') {
        notes.push(
          'UTF-8은 BOM이 없으면 한글 엑셀에서 깨질 수 있습니다. 엑셀용이면 BOM 포함을 고르세요.',
        );
      }
      if (output === 'euc-kr') {
        notes.push(
          'EUC-KR(CP949)은 한글·영문 위주 문서용이고, 이모지·일부 특수문자는 저장할 수 없습니다.',
        );
      }
      note.textContent = notes.join(' ');
    }

    const url = URL.createObjectURL(
      new Blob([encoded.bytes as BlobPart], { type: 'application/octet-stream' }),
    );
    state.url = url;
    if (download) {
      download.href = url;
      download.download = convertedFileName(state.name, output);
      download.hidden = false;
    }
    if (status) {
      status.textContent = `${encodingLabel(decoded.encoding)} → ${encodingLabel(output)} 변환 준비 완료 · ${outputExtension(state.name)} 파일`;
    }
  };

  const acceptFile = latestFile(async (file: File) => {
    if (file.size > MAX_TOTAL_BYTES) {
      showError(`파일이 너무 큽니다. ${formatBytes(MAX_TOTAL_BYTES)} 이하 파일을 넣어 주세요.`);
      return;
    }
    reset();
    state = { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
    panel.hidden = false;
    sourceSelect.value = 'auto';
    await render();
  });

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) void acceptFile(file);
  });
  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.dataset.drag = 'true';
  });
  drop.addEventListener('dragleave', () => {
    delete drop.dataset.drag;
  });
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    delete drop.dataset.drag;
    const file = event.dataTransfer?.files?.[0];
    if (file) void acceptFile(file);
  });

  sourceSelect.addEventListener('change', () => void render());
  targetSelect.addEventListener('change', () => void render());
  clear?.addEventListener('click', () => reset());
  onPageLeave(revoke);
}
