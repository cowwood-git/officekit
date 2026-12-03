/** 견적서·거래명세서 계산과 검증 — 화면과 PDF가 같은 값을 쓰도록 분리한다. */

export type QuoteType = 'quote' | 'statement';
export type VatMode = 'excluded' | 'included' | 'none';

export interface QuoteItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Party {
  company: string;
  businessNumber: string;
  representative: string;
  address: string;
  contact: string;
}

export interface QuoteForm {
  type: QuoteType;
  number: string;
  date: string;
  validUntil: string;
  supplier: Party;
  buyer: Party;
  items: QuoteItem[];
  vatMode: VatMode;
  note: string;
}

export interface QuoteTotals {
  supply: number;
  vat: number;
  total: number;
}

export function formatWon(value: number): string {
  return `${new Intl.NumberFormat('ko-KR').format(Math.max(0, Math.round(value)))}원`;
}

export function parseAmount(value: string): number {
  const parsed = Number(value.replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

/** 음수(할인)를 살려 둔 금액 해석. "-60,000" → -60000. */
export function parseSignedAmount(value: string): number {
  const negative = /^\s*[-−–]/.test(value);
  const parsed = Number(value.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(parsed)) return 0;
  return negative ? -parsed : parsed;
}

/** 음수는 앞에 '-'를 붙인다(할인 줄). */
export function formatSignedWon(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `-${formatWon(-rounded)}` : formatWon(rounded);
}

/** 단가가 음수면 할인 줄이라 금액도 음수다. 수량은 0 미만이 될 수 없다. */
export function itemAmount(item: QuoteItem): number {
  return Math.round(Math.max(0, item.quantity) * item.unitPrice);
}

/** 품목 금액 합계. 할인 줄이 커도 0원 아래로 내려가지 않는다. */
export function sumItems(items: readonly QuoteItem[]): number {
  return Math.max(
    0,
    items.reduce((total, item) => total + itemAmount(item), 0),
  );
}

export const DISCOUNT_TOO_BIG = '할인 금액이 품목 금액 합계보다 큽니다.';

/** 할인(음수) 줄이 품목 합계보다 크면 안내 문구, 아니면 null. */
export function discountError(items: readonly QuoteItem[]): string | null {
  const raw = items.reduce((total, item) => total + itemAmount(item), 0);
  return items.some((item) => item.unitPrice < 0) && raw < 0 ? DISCOUNT_TOO_BIG : null;
}

/** 음수 단가 열 안내 — 품목 표 도움말 끝에 붙인다. */
export const DISCOUNT_HELP = '할인·반품은 단가에 -60,000처럼 빼기(-)를 붙이면 합계에서 빠집니다.';

/** 부가세 별도·포함·없음을 모두 같은 합계 규칙으로 계산한다. */
export function computeTotals(items: readonly QuoteItem[], mode: VatMode): QuoteTotals {
  const sum = sumItems(items);
  if (mode === 'none') return { supply: sum, vat: 0, total: sum };
  if (mode === 'included') {
    const supply = Math.round(sum / 1.1);
    return { supply, vat: sum - supply, total: sum };
  }
  const vat = Math.round(sum * 0.1);
  return { supply: sum, vat, total: sum + vat };
}

export function formatDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[1]}. ${Number(match[2])}. ${Number(match[3])}.`;
}

export function addDays(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function defaultDocumentNumber(type: QuoteType, date: string): string {
  const compact = date.replaceAll('-', '') || '00000000';
  return `${type === 'quote' ? 'Q' : 'S'}-${compact}-001`;
}

export function quotePdfFileName(type: QuoteType, date: string): string {
  return `${type === 'quote' ? '견적서' : '거래명세서'}-${date || 'document'}.pdf`;
}

export function quoteTypeLabel(type: QuoteType): string {
  return type === 'quote' ? '견적서' : '거래명세서';
}

export function vatModeLabel(mode: VatMode): string {
  if (mode === 'included') return '부가세 포함';
  if (mode === 'none') return '부가세 없음';
  return '부가세 별도';
}

export function validateQuote(form: QuoteForm): string[] {
  const errors: string[] = [];
  if (!form.number.trim()) errors.push('문서 번호를 입력하세요.');
  if (!form.date) errors.push('작성일을 선택하세요.');
  if (!form.supplier.company.trim()) errors.push('공급자 상호를 입력하세요.');
  if (!form.buyer.company.trim()) errors.push('공급받는자 상호를 입력하세요.');
  const items = form.items.filter((item) => item.name.trim());
  if (items.length === 0) errors.push('품목을 하나 이상 입력하세요.');
  if (items.some((item) => item.quantity <= 0)) errors.push('수량은 1 이상이어야 합니다.');
  const discount = discountError(items);
  if (discount) errors.push(discount);
  return errors;
}
