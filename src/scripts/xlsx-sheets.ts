import { formatBytes, MAX_TOTAL_BYTES } from '@/lib/files';
import { latestFile } from '@/lib/latest-file';
import { onPageLeave } from '@/lib/page-leave';
import { readableCells, SHEET_READ } from '@/lib/sheet';
import {
  type MergeEntry,
  type MergeMode,
  mergedFileName,
  mergeWorkbooks,
  type SheetSummary,
  type SplitFormat,
  sheetSummaries,
  splitWorkbook,
  splitZipName,
  workbookBytes,
} from '@/lib/xlsx-sheets';
import { loadJSZip } from './kit';

type XlsxModule = typeof import('xlsx');
type WorkBook = import('xlsx').WorkBook;

interface LoadedFile {
  fileName: string;
  workbook: WorkBook;
  summaries: SheetSummary[];
}

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

/** 확장자에 맞는 통합문서 서명인지 본다. 텍스트를 엑셀로 잘못 읽지 않게 한다. */
function looksLikeSpreadsheet(bytes: Uint8Array, name: string): boolean {
  const lower = name.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.ods')) {
    return bytes[0] === 0x50 && bytes[1] === 0x4b;
  }
  if (lower.endsWith('.xls')) {
    return bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  }
  return false;
}

export function initXlsxSheets(): void {
  const input = byId<HTMLInputElement>('xs-input');
  const drop = byId<HTMLElement>('xs-drop');
  const panel = byId<HTMLElement>('xs-panel');
  const error = byId<HTMLElement>('xs-error');
  const status = byId<HTMLElement>('xs-status');
  const tabSplit = byId<HTMLButtonElement>('xs-tab-split');
  const tabMerge = byId<HTMLButtonElement>('xs-tab-merge');
  const panelSplit = byId<HTMLElement>('xs-panel-split');
  const panelMerge = byId<HTMLElement>('xs-panel-merge');

  const splitFileSelect = byId<HTMLSelectElement>('xs-file-select');
  const splitFileWrap = byId<HTMLElement>('xs-file-select-wrap');
  const splitFileInfo = byId<HTMLElement>('xs-split-file-info');
  const sheetList = byId<HTMLElement>('xs-sheet-list');
  const formatSelect = byId<HTMLSelectElement>('xs-format');
  const bomWrap = byId<HTMLElement>('xs-bom-wrap');
  const bomInput = byId<HTMLInputElement>('xs-bom');
  const splitRun = byId<HTMLButtonElement>('xs-split-run');
  const splitResult = byId<HTMLElement>('xs-split-result');
  const splitSummary = byId<HTMLElement>('xs-split-summary');
  const splitDownload = byId<HTMLAnchorElement>('xs-split-download');

  const mergeFiles = byId<HTMLElement>('xs-merge-files');
  const mergeMode = byId<HTMLSelectElement>('xs-merge-mode');
  const headerWrap = byId<HTMLElement>('xs-header-wrap');
  const headerInput = byId<HTMLInputElement>('xs-header-once');
  const mergeRun = byId<HTMLButtonElement>('xs-merge-run');
  const mergeResult = byId<HTMLElement>('xs-merge-result');
  const mergeSummary = byId<HTMLElement>('xs-merge-summary');
  const mergeDownload = byId<HTMLAnchorElement>('xs-merge-download');
  const reset = byId<HTMLButtonElement>('xs-reset');

  if (
    !input ||
    !drop ||
    !panel ||
    !tabSplit ||
    !tabMerge ||
    !panelSplit ||
    !panelMerge ||
    !sheetList ||
    !formatSelect ||
    !splitRun ||
    !mergeMode ||
    !mergeRun
  ) {
    return;
  }

  let xlsxPromise: Promise<XlsxModule> | null = null;
  let entries: LoadedFile[] = [];
  let splitUrl: string | undefined;
  let mergeUrl: string | undefined;
  let mode: 'split' | 'merge' = 'split';

  const xlsxModule = () => {
    xlsxPromise ??= import('xlsx');
    return xlsxPromise;
  };

  const showError = (message: string) => {
    if (!error) return;
    error.hidden = message === '';
    error.textContent = message;
  };

  const revokeSplit = () => {
    if (splitUrl) URL.revokeObjectURL(splitUrl);
    splitUrl = undefined;
    if (splitDownload) {
      splitDownload.hidden = true;
      splitDownload.removeAttribute('href');
    }
    if (splitResult) splitResult.hidden = true;
  };

  const revokeMerge = () => {
    if (mergeUrl) URL.revokeObjectURL(mergeUrl);
    mergeUrl = undefined;
    if (mergeDownload) {
      mergeDownload.hidden = true;
      mergeDownload.removeAttribute('href');
    }
    if (mergeResult) mergeResult.hidden = true;
  };

  const setMode = (next: 'split' | 'merge') => {
    mode = next;
    const split = next === 'split';
    panelSplit.hidden = !split;
    panelMerge.hidden = split;
    tabSplit.setAttribute('aria-selected', String(split));
    tabMerge.setAttribute('aria-selected', String(!split));
    tabSplit.tabIndex = split ? 0 : -1;
    tabMerge.tabIndex = split ? -1 : 0;
  };

  const selectedSplitFile = (): LoadedFile | undefined => {
    if (entries.length === 0) return undefined;
    if (entries.length === 1) return entries[0];
    const index = Number(splitFileSelect?.value ?? 0);
    return entries[index] ?? entries[0];
  };

  const renderSheetList = () => {
    const current = selectedSplitFile();
    sheetList.replaceChildren();
    if (!current) return;
    if (splitFileInfo) {
      splitFileInfo.textContent = `${current.fileName} · 시트 ${current.summaries.length}개`;
    }
    const list = document.createElement('ul');
    list.className = 'xs-sheet-list';
    for (const summary of current.summaries) {
      const item = document.createElement('li');
      const label = document.createElement('label');
      label.className = 'kit-check';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = true;
      checkbox.dataset.sheet = summary.name;
      const name = document.createElement('span');
      name.textContent = summary.name;
      const meta = document.createElement('em');
      meta.textContent =
        summary.rows > 0
          ? `${summary.rows.toLocaleString('ko-KR')}행 × ${summary.columns}열`
          : '빈 시트';
      label.append(checkbox, name, meta);
      item.append(label);
      list.append(item);
    }
    sheetList.append(list);
    if (current.summaries.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'hint';
      empty.textContent = '시트가 없습니다.';
      sheetList.append(empty);
    }
  };

  const renderMergeFiles = () => {
    if (!mergeFiles) return;
    mergeFiles.replaceChildren();
    for (const entry of entries) {
      const item = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = entry.fileName;
      const detail = document.createElement('span');
      detail.className = 'muted';
      detail.textContent =
        entry.summaries.length > 0
          ? ` · 시트 ${entry.summaries.length}개 (${entry.summaries.map((s) => s.name).join(', ')})`
          : '';
      item.append(strong, detail);
      mergeFiles.append(item);
    }
    if (entries.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'muted';
      empty.textContent = '파일을 넣어 주세요.';
      mergeFiles.append(empty);
    }
  };

  const populateSelectors = () => {
    if (splitFileSelect) {
      splitFileSelect.replaceChildren();
      entries.forEach((entry, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = entry.fileName;
        splitFileSelect.append(option);
      });
    }
    if (splitFileWrap) splitFileWrap.hidden = entries.length <= 1;
  };

  const syncOptionVisibility = () => {
    const format = formatSelect.value === 'xlsx' ? 'xlsx' : 'csv';
    if (bomWrap) bomWrap.hidden = format !== 'csv';
    if (headerWrap) headerWrap.hidden = mergeMode.value !== 'append';
  };

  const resetAll = () => {
    revokeSplit();
    revokeMerge();
    entries = [];
    panel.hidden = true;
    showError('');
    if (status) status.textContent = '';
    input.value = '';
    sheetList.replaceChildren();
    renderMergeFiles();
  };

  const acceptFiles = latestFile(async (fileList: File[]) => {
    resetAll();
    if (fileList.length === 0) return;
    if (fileList.length > 20) {
      showError('한 번에 최대 20개 파일까지 열 수 있습니다.');
      return;
    }
    const total = fileList.reduce((sum, file) => sum + file.size, 0);
    if (total > MAX_TOTAL_BYTES) {
      showError(
        `전체 용량이 ${formatBytes(MAX_TOTAL_BYTES)}를 넘습니다. 파일을 나눠서 넣어 주세요.`,
      );
      return;
    }
    const XLSX = await xlsxModule();
    const loaded: LoadedFile[] = [];
    for (const file of fileList) {
      try {
        const data = await file.arrayBuffer();
        if (!looksLikeSpreadsheet(new Uint8Array(data.slice(0, 4)), file.name)) {
          throw new Error('통합문서 서명이 아닙니다.');
        }
        const workbook = readableCells(XLSX, XLSX.read(data, SHEET_READ));
        const summaries = sheetSummaries(XLSX, workbook);
        if (workbook.SheetNames.length === 0) {
          throw new Error('시트가 없습니다.');
        }
        loaded.push({ fileName: file.name, workbook, summaries });
      } catch {
        resetAll();
        showError(
          `${file.name}: 엑셀 파일을 읽지 못했습니다. XLSX·XLS·ODS 파일인지 확인해 주세요.`,
        );
        return;
      }
    }
    entries = loaded;
    panel.hidden = false;
    populateSelectors();
    renderSheetList();
    renderMergeFiles();
    setMode(entries.length > 1 ? 'merge' : 'split');
    syncOptionVisibility();
    if (status) {
      status.textContent = `${entries.length}개 파일을 불러왔습니다.`;
    }
  });

  const runSplit = async () => {
    const current = selectedSplitFile();
    if (!current) return;
    revokeSplit();
    showError('');
    const checked = [
      ...sheetList.querySelectorAll<HTMLInputElement>('input[type=checkbox]:checked'),
    ]
      .map((checkbox) => checkbox.dataset.sheet ?? '')
      .filter(Boolean);
    if (checked.length === 0) {
      showError('나눌 시트를 하나 이상 골라 주세요.');
      return;
    }
    if (splitRun) splitRun.disabled = true;
    try {
      const XLSX = await xlsxModule();
      const format: SplitFormat = formatSelect.value === 'xlsx' ? 'xlsx' : 'csv';
      const csvBom = bomInput?.checked ?? true;
      const files = splitWorkbook(
        XLSX,
        current.workbook,
        current.fileName,
        checked,
        format,
        csvBom,
      );
      let blob: Blob;
      let downloadName: string;
      if (files.length === 1 && files[0]) {
        blob = new Blob([files[0].bytes as BlobPart], { type: files[0].mime });
        downloadName = files[0].name;
      } else {
        const JSZip = await loadJSZip();
        const zip = new JSZip();
        for (const file of files) zip.file(file.name, file.bytes);
        blob = await zip.generateAsync({ type: 'blob' });
        downloadName = splitZipName(current.fileName);
      }
      splitUrl = URL.createObjectURL(blob);
      if (splitDownload) {
        splitDownload.href = splitUrl;
        splitDownload.download = downloadName;
        splitDownload.hidden = false;
      }
      if (splitSummary) {
        splitSummary.textContent =
          files.length === 1
            ? `${files[0]?.name} · ${format === 'csv' ? (csvBom ? 'CSV (UTF-8 BOM)' : 'CSV (UTF-8)') : 'XLSX'}`
            : `${files.length}개 파일을 ZIP 하나로 묶었습니다 · ${files.map((file) => file.name).join(', ')}`;
      }
      if (splitResult) splitResult.hidden = false;
      if (status) status.textContent = `시트 ${files.length}개를 나눴습니다.`;
    } catch (err) {
      showError(err instanceof Error ? err.message : '시트를 나누지 못했습니다.');
    } finally {
      if (splitRun) splitRun.disabled = false;
    }
  };

  const runMerge = async () => {
    if (entries.length === 0) return;
    revokeMerge();
    showError('');
    if (mergeRun) mergeRun.disabled = true;
    try {
      const XLSX = await xlsxModule();
      const mergeModeValue: MergeMode = mergeMode.value === 'append' ? 'append' : 'copy';
      const mergeEntries: MergeEntry[] = entries.map((entry) => ({
        fileName: entry.fileName,
        workbook: entry.workbook,
      }));
      const merged = mergeWorkbooks(
        XLSX,
        mergeEntries,
        mergeModeValue,
        headerInput?.checked ?? true,
      );
      const bytes = workbookBytes(XLSX, merged);
      mergeUrl = URL.createObjectURL(
        new Blob([bytes as BlobPart], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      );
      if (mergeDownload) {
        mergeDownload.href = mergeUrl;
        mergeDownload.download = mergedFileName();
        mergeDownload.hidden = false;
      }
      if (mergeSummary) {
        mergeSummary.textContent = `파일 ${entries.length}개 → 시트 ${merged.SheetNames.length}개 (${merged.SheetNames.join(', ')})`;
      }
      if (mergeResult) mergeResult.hidden = false;
      if (status) status.textContent = '합친 엑셀 파일을 만들었습니다.';
    } catch (err) {
      showError(err instanceof Error ? err.message : '시트를 합치지 못했습니다.');
    } finally {
      if (mergeRun) mergeRun.disabled = false;
    }
  };

  input.addEventListener('change', () => {
    const files = input.files ? [...input.files] : [];
    void acceptFiles(files);
  });
  drop.addEventListener('dragover', (event) => {
    event.preventDefault();
    drop.dataset.drag = 'true';
  });
  drop.addEventListener('dragleave', () => delete drop.dataset.drag);
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    delete drop.dataset.drag;
    const files = event.dataTransfer?.files ? [...event.dataTransfer.files] : [];
    void acceptFiles(files);
  });

  tabSplit.addEventListener('click', () => setMode('split'));
  tabMerge.addEventListener('click', () => setMode('merge'));
  for (const tab of [tabSplit, tabMerge]) {
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const next = mode === 'split' ? 'merge' : 'split';
      setMode(next);
      (next === 'split' ? tabSplit : tabMerge).focus();
    });
  }

  splitFileSelect?.addEventListener('change', () => {
    revokeSplit();
    renderSheetList();
    syncOptionVisibility();
  });
  formatSelect.addEventListener('change', () => {
    revokeSplit();
    syncOptionVisibility();
  });
  mergeMode.addEventListener('change', () => {
    revokeMerge();
    syncOptionVisibility();
  });
  headerInput?.addEventListener('change', revokeMerge);
  splitRun.addEventListener('click', () => void runSplit());
  mergeRun.addEventListener('click', () => void runMerge());
  reset?.addEventListener('click', () => resetAll());
  onPageLeave(() => {
    revokeSplit();
    revokeMerge();
  });
}
