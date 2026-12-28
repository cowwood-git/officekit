import {
  clearCompanyProfile,
  loadCompanyProfile,
  saveCompanyProfile,
  updateCompanyText,
} from '@/lib/company-profile';
import type { DocFonts } from '@/lib/doc/fonts';
import { formatBytes } from '@/lib/files';
import { onPageLeave } from '@/lib/page-leave';
import {
  addDays,
  computeTotals,
  defaultDocumentNumber,
  formatSignedWon,
  formatWon,
  itemAmount,
  type Party,
  type QuoteForm,
  type QuoteItem,
  type QuoteType,
  quotePdfFileName,
  validateQuote,
} from '@/lib/quote';
import { buildQuotePdf } from '@/lib/quote-pdf';
import { dragHandleHtml, enableRowReorder } from '@/lib/row-reorder';
import { userMessage } from '@/lib/user-message';

const MAX_ITEMS = 30;

let resultUrl: string | null = null;
let numberTouched = false;
let running = false;

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

const today = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const readParty = (prefix: string): Party => ({
  company: byId<HTMLInputElement>(`${prefix}-company`)?.value.trim() ?? '',
  businessNumber: byId<HTMLInputElement>(`${prefix}-biz`)?.value.trim() ?? '',
  representative: byId<HTMLInputElement>(`${prefix}-ceo`)?.value.trim() ?? '',
  address: byId<HTMLInputElement>(`${prefix}-address`)?.value.trim() ?? '',
  contact: byId<HTMLInputElement>(`${prefix}-contact`)?.value.trim() ?? '',
});

const setParty = (prefix: string, party: Party): void => {
  const entries: Array<[keyof Party, string]> = [
    ['company', 'company'],
    ['businessNumber', 'biz'],
    ['representative', 'ceo'],
    ['address', 'address'],
    ['contact', 'contact'],
  ];
  for (const [field, suffix] of entries) {
    const input = byId<HTMLInputElement>(`${prefix}-${suffix}`);
    if (input) input.value = party[field];
  }
};

let confirmPromise: Promise<boolean> | null = null;

const askConfirmDialog = (message: string): Promise<boolean> => {
  const dialog = document.querySelector<HTMLDialogElement>('[data-confirm-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') {
    return Promise.resolve(window.confirm(message));
  }
  const messageEl = dialog.querySelector<HTMLElement>('[data-confirm-message]');
  if (messageEl) messageEl.textContent = message;
  return new Promise((resolve) => {
    const onClose = () => {
      dialog.removeEventListener('close', onClose);
      resolve(dialog.returnValue === 'confirm');
    };
    dialog.returnValue = 'cancel';
    dialog.addEventListener('close', onClose);
    try {
      dialog.showModal();
    } catch {
      dialog.removeEventListener('close', onClose);
      resolve(window.confirm(message));
    }
  });
};

let fontsPromise: Promise<DocFonts> | null = null;

const loadFonts = async (): Promise<DocFonts> => {
  if (!fontsPromise) {
    fontsPromise = (async () => {
      const [regular, bold] = await Promise.all([
        fetch('/fonts/NanumGothic-OfficeKit.ttf'),
        fetch('/fonts/NanumGothic-Bold-OfficeKit.ttf'),
      ]);
      if (!regular.ok || !bold.ok) {
        throw new Error('한글 글꼴을 불러오지 못했습니다.');
      }
      const { createDocFonts } = await import('@/lib/doc/fonts');
      return createDocFonts(await regular.arrayBuffer(), await bold.arrayBuffer());
    })().catch((cause: unknown) => {
      fontsPromise = null;
      throw cause;
    });
  }
  return fontsPromise;
};

export function initQuoteGenerator(): void {
  const typeSelect = byId<HTMLSelectElement>('q-type');
  const numberInput = byId<HTMLInputElement>('q-number');
  const dateInput = byId<HTMLInputElement>('q-date');
  const validInput = byId<HTMLInputElement>('q-valid');
  const itemsBody = byId<HTMLElement>('q-items-body');
  const addButton = byId<HTMLButtonElement>('q-add-item');
  const itemCount = byId<HTMLElement>('q-item-count');
  const vatSelect = byId<HTMLSelectElement>('q-vat');
  const noVat = byId<HTMLInputElement>('q-no-vat');
  const noVatHint = byId<HTMLElement>('q-no-vat-hint');
  const noteInput = byId<HTMLTextAreaElement>('q-note');
  const saveCompany = byId<HTMLInputElement>('q-save-company');
  const generate = byId<HTMLButtonElement>('q-generate');
  const reset = byId<HTMLButtonElement>('q-reset');
  const status = byId<HTMLElement>('q-status');
  const error = byId<HTMLElement>('q-error');
  const result = byId<HTMLElement>('q-result');
  const resultSize = byId<HTMLElement>('q-result-size');
  const download = byId<HTMLAnchorElement>('q-download');
  const supply = byId<HTMLElement>('q-supply');
  const vatAmount = byId<HTMLElement>('q-vat-amount');
  const total = byId<HTMLElement>('q-total');

  if (!typeSelect || !numberInput || !dateInput || !itemsBody || !generate || !status || !error) {
    return;
  }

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

  const currentType = (): QuoteType => (typeSelect.value === 'statement' ? 'statement' : 'quote');
  const currentNumber = () => numberInput.value.trim();
  const currentDate = () => dateInput.value || today();

  const setDefaultNumber = () => {
    if (numberTouched && currentNumber()) return;
    numberInput.value = defaultDocumentNumber(currentType(), currentDate());
  };

  const safeNumber = (value: string | undefined): number => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };

  /** 단가는 할인 줄을 위해 음수도 받는다. */
  const signedNumber = (value: string | undefined): number => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const readItems = (): QuoteItem[] =>
    Array.from(itemsBody.querySelectorAll<HTMLElement>('[data-item-row]')).map((row) => ({
      name: row.querySelector<HTMLInputElement>('[data-field="name"]')?.value.trim() ?? '',
      quantity: safeNumber(row.querySelector<HTMLInputElement>('[data-field="quantity"]')?.value),
      unitPrice: signedNumber(
        row.querySelector<HTMLInputElement>('[data-field="unitPrice"]')?.value,
      ),
    }));

  const readForm = (): QuoteForm => ({
    type: currentType(),
    number: currentNumber(),
    date: currentDate(),
    validUntil: validInput?.value ?? '',
    supplier: readParty('q-supplier'),
    buyer: readParty('q-buyer'),
    items: readItems(),
    vatMode: noVat?.checked ? 'none' : vatSelect?.value === 'included' ? 'included' : 'excluded',
    note: noteInput?.value.trim() ?? '',
  });

  const updateTotals = () => {
    const form = readForm();
    const totals = computeTotals(form.items, form.vatMode);
    // 부가세 표시 안 함 — 부가세 선택·공급가액·부가세 줄을 감추고 합계만 남긴다.
    const hideVat = form.vatMode === 'none';
    for (const el of document.querySelectorAll<HTMLElement>('[data-vat-only]')) el.hidden = hideVat;
    if (noVatHint) noVatHint.hidden = !hideVat;
    if (supply) supply.textContent = formatWon(totals.supply);
    if (vatAmount) vatAmount.textContent = formatWon(totals.vat);
    if (total) total.textContent = formatWon(totals.total);

    const rows = itemsBody.querySelectorAll<HTMLElement>('[data-item-row]');
    if (itemCount) itemCount.textContent = `${rows.length}개`;

    for (const row of rows) {
      const quantity = safeNumber(
        row.querySelector<HTMLInputElement>('[data-field="quantity"]')?.value,
      );
      const unitPrice = signedNumber(
        row.querySelector<HTMLInputElement>('[data-field="unitPrice"]')?.value,
      );
      const amount = row.querySelector<HTMLElement>('[data-item-amount]');
      if (amount) {
        amount.textContent = formatSignedWon(itemAmount({ name: '', quantity, unitPrice }));
      }
    }
  };

  const addItemRow = (focus = false) => {
    if (itemsBody.querySelectorAll('[data-item-row]').length >= MAX_ITEMS) return;
    const row = document.createElement('div');
    row.className = 'item-row';
    row.dataset.itemRow = 'true';
    row.setAttribute('role', 'listitem');
    row.innerHTML = `
      ${dragHandleHtml('품목 순서 옮기기', 'item-handle')}
      <label class="item-field item-name">
        <span class="item-label">품목명</span>
        <input data-field="name" type="text" placeholder="예: 웹사이트 디자인" aria-label="품목명" autocomplete="off" />
      </label>
      <label class="item-field item-qty">
        <span class="item-label">수량</span>
        <input data-field="quantity" type="number" min="0" step="0.01" value="1" inputmode="decimal" aria-label="수량" />
      </label>
      <label class="item-field item-price">
        <span class="item-label">단가</span>
        <input data-field="unitPrice" type="number" step="1" value="0" aria-label="단가" title="할인은 -60000처럼 빼기(-)를 붙입니다" />
      </label>
      <div class="item-field item-amount">
        <span class="item-label">금액</span>
        <strong data-item-amount>0원</strong>
      </div>
      <button class="item-remove" type="button" data-remove aria-label="품목 삭제" title="품목 삭제">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
    `;
    row.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
      input.addEventListener('input', updateTotals);
    });
    row.querySelector<HTMLButtonElement>('[data-remove]')?.addEventListener('click', () => {
      row.remove();
      if (itemsBody.querySelectorAll('[data-item-row]').length === 0) addItemRow();
      updateTotals();
    });
    itemsBody.append(row);
    updateTotals();
    if (focus) row.querySelector<HTMLInputElement>('[data-field="name"]')?.focus();
  };

  enableRowReorder(itemsBody, {
    row: '[data-item-row]',
    onMove: (row, position) => {
      updateTotals();
      // 다른 입력과 똑같이 취급해 이미 만든 PDF 결과를 무효로 돌린다.
      row.querySelector('input')?.dispatchEvent(new Event('input', { bubbles: true }));
      status.textContent = `품목을 ${position}번째로 옮겼습니다.`;
    },
  });

  const companyStatus = document.querySelector<HTMLElement>('[data-company-status]');
  const setCompanyStatus = (message: string) => {
    if (companyStatus) companyStatus.textContent = message;
  };

  const loadPreset = () => {
    const profile = loadCompanyProfile();
    if (!profile) return;
    setParty('q-supplier', profile);
    if (saveCompany) saveCompany.checked = true;
    setCompanyStatus(`저장된 회사 정보를 상호 칸에 채웠습니다: ${profile.company}`);
  };

  /** 공급자 칸을 공용 프로필에 저장한다. 양식에서 저장한 로고·도장은 유지한다. */
  const persistCompany = (): boolean => {
    const party = readParty('q-supplier');
    if (!party.company) return false;
    const next = updateCompanyText(loadCompanyProfile(), party);
    return saveCompanyProfile(next);
  };

  const savePreset = () => {
    if (!saveCompany?.checked) return;
    // 저장이 막혀도 PDF 생성은 계속한다.
    persistCompany();
  };

  const bindCompanyBar = () => {
    const loadButton = document.querySelector<HTMLButtonElement>('[data-company-load]');
    const saveButton = document.querySelector<HTMLButtonElement>('[data-company-save]');
    const clearButton = document.querySelector<HTMLButtonElement>('[data-company-clear]');

    loadButton?.addEventListener('click', () => {
      const profile = loadCompanyProfile();
      if (!profile) {
        setCompanyStatus('저장된 회사 정보가 없습니다.');
        return;
      }
      setParty('q-supplier', profile);
      if (saveCompany) saveCompany.checked = true;
      setCompanyStatus(`불러옴: ${profile.company}`);
    });

    saveButton?.addEventListener('click', () => {
      const party = readParty('q-supplier');
      if (!party.company) {
        setCompanyStatus('상호를 먼저 입력하세요.');
        return;
      }
      if (!persistCompany()) {
        setCompanyStatus('브라우저 저장이 막혀 있습니다.');
        return;
      }
      if (saveCompany) saveCompany.checked = true;
      setCompanyStatus(`저장됨: ${party.company}`);
    });

    clearButton?.addEventListener('click', async () => {
      if (!loadCompanyProfile()) {
        setCompanyStatus('저장된 회사 정보가 없습니다.');
        return;
      }
      if (!confirmPromise) {
        confirmPromise = askConfirmDialog(
          '저장된 회사 정보를 지울까요? 입력한 문서 내용은 지워지지 않습니다.',
        ).finally(() => {
          confirmPromise = null;
        });
      }
      const ok = await confirmPromise;
      if (!ok) return;
      if (!clearCompanyProfile()) {
        setCompanyStatus('브라우저 저장소를 지우지 못했습니다.');
        return;
      }
      if (saveCompany) saveCompany.checked = false;
      setCompanyStatus('회사 정보를 지웠습니다.');
    });
  };

  const run = async () => {
    if (running) return;
    clearResult();
    showError('');
    const form = readForm();
    const errors = validateQuote(form);
    if (errors.length > 0) {
      showError(errors.join(' '));
      return;
    }
    const totals = computeTotals(form.items, form.vatMode);
    running = true;
    generate.disabled = true;
    generate.setAttribute('aria-busy', 'true');
    if (reset) reset.disabled = true;
    status.textContent = 'PDF를 만드는 중…';

    try {
      const fonts = await loadFonts();
      const bytes = await buildQuotePdf(form, totals, fonts);
      const buffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(buffer).set(bytes);
      resultUrl = URL.createObjectURL(new Blob([buffer], { type: 'application/pdf' }));
      if (download) {
        download.href = resultUrl;
        download.download = quotePdfFileName(form.type, form.date);
        download.hidden = false;
      }
      if (resultSize) resultSize.textContent = formatBytes(buffer.byteLength);
      if (result) {
        result.hidden = false;
        result.focus();
      }
      savePreset();
      status.textContent = 'PDF가 준비됐습니다. 아래에서 내려받으세요.';
    } catch (cause) {
      console.error(cause);
      showError(userMessage(cause, 'PDF를 만들지 못했습니다. 입력값을 확인한 뒤 다시 시도하세요.'));
      status.textContent = '';
    } finally {
      running = false;
      generate.disabled = false;
      generate.removeAttribute('aria-busy');
      if (reset) reset.disabled = false;
    }
  };

  const resetForm = () => {
    clearResult();
    showError('');
    if (status) status.textContent = '';
    if (noteInput) noteInput.value = '';
    for (const id of [
      'q-buyer-company',
      'q-buyer-biz',
      'q-buyer-ceo',
      'q-buyer-address',
      'q-buyer-contact',
    ]) {
      const input = byId<HTMLInputElement>(id);
      if (input) input.value = '';
    }
    itemsBody.replaceChildren();
    addItemRow();
    if (dateInput) dateInput.value = today();
    if (validInput) validInput.value = addDays(today(), 14);
    numberTouched = false;
    setDefaultNumber();
    updateTotals();
  };

  typeSelect.addEventListener('change', () => {
    if (!numberTouched) setDefaultNumber();
  });
  numberInput.addEventListener('input', () => {
    numberTouched = numberInput.value.trim() !== '';
  });
  dateInput.addEventListener('change', () => {
    if (!numberTouched) setDefaultNumber();
  });
  vatSelect?.addEventListener('change', updateTotals);
  noVat?.addEventListener('change', updateTotals);
  addButton?.addEventListener('click', () => addItemRow(true));
  generate.addEventListener('click', () => void run());
  reset?.addEventListener('click', resetForm);

  if (dateInput && !dateInput.value) dateInput.value = today();
  if (validInput && !validInput.value) validInput.value = addDays(today(), 14);
  setDefaultNumber();
  bindCompanyBar();
  loadPreset();
  addItemRow();
  updateTotals();
  onPageLeave(clearResult);
}
