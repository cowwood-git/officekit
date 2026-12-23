/**
 * 회사 정보 프로필 — 양식·견적서가 함께 쓰는 로컬 저장소(브라우저 localStorage).
 *
 * - 서버로 보내지 않고 이 브라우저에만 저장한다.
 * - 양식(form-runner)은 오래전부터 `officekit.forms.company.v1` 을 썼고,
 *   견적서(quote-generator)는 `officekit-quote-company` 에 따로 저장하고 있었다.
 *   이제 한 프로필로 합치고, 예전 견적서 키는 읽기 전용으로 호환한다.
 * - 로고·도장은 data URL 이미지(작은 PNG)로 같은 프로필에 담는다.
 */
import type { DocImageAsset } from './doc/types';

export const COMPANY_PROFILE_KEY = 'officekit.forms.company.v1';
export const LEGACY_QUOTE_KEY = 'officekit-quote-company';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CompanyText {
  company: string;
  businessNumber: string;
  representative: string;
  address: string;
  contact: string;
}

export interface CompanyProfile extends CompanyText {
  logo: DocImageAsset | null;
  seal: DocImageAsset | null;
}

function browserStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** 문서 엔진에 넣을 수 있는 이미지 자산(data URL + 양수 크기)만 받는다. */
export function parseCompanyAsset(value: unknown): DocImageAsset | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.src !== 'string' || !record.src.startsWith('data:image/')) return null;
  const width = typeof record.width === 'number' ? record.width : 0;
  const height = typeof record.height === 'number' ? record.height : 0;
  return width > 0 && height > 0 ? { src: record.src, width, height } : null;
}

export function normalizeCompanyProfile(input: unknown): CompanyProfile {
  const record =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  return {
    company: cleanText(record.company),
    businessNumber: cleanText(record.businessNumber),
    representative: cleanText(record.representative),
    address: cleanText(record.address),
    contact: cleanText(record.contact),
    logo: parseCompanyAsset(record.logo),
    seal: parseCompanyAsset(record.seal),
  };
}

/** JSON 문자열 → 프로필. 깨졌거나 상호가 비어 있으면 null. */
export function parseCompanyProfile(raw: string | null): CompanyProfile | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const profile = normalizeCompanyProfile(parsed);
    return profile.company ? profile : null;
  } catch {
    return null;
  }
}

/** 공용 키 → 없으면 예전 견적서 키(텍스트만) 순으로 읽는다. */
export function loadCompanyProfile(storage?: StorageLike): CompanyProfile | null {
  const store = storage ?? browserStorage();
  if (!store) return null;
  try {
    const shared = parseCompanyProfile(store.getItem(COMPANY_PROFILE_KEY));
    if (shared) return shared;
    return parseCompanyProfile(store.getItem(LEGACY_QUOTE_KEY));
  } catch {
    return null;
  }
}

/** 텍스트 필드를 바꾸되 로고·도장은 유지한다. */
export function updateCompanyText(
  existing: CompanyProfile | null,
  text: Partial<CompanyText>,
): CompanyProfile {
  return normalizeCompanyProfile({
    ...(existing ?? {}),
    company: text.company ?? existing?.company ?? '',
    businessNumber: text.businessNumber ?? existing?.businessNumber ?? '',
    representative: text.representative ?? existing?.representative ?? '',
    address: text.address ?? existing?.address ?? '',
    contact: text.contact ?? existing?.contact ?? '',
    logo: existing?.logo ?? null,
    seal: existing?.seal ?? null,
  });
}

export function saveCompanyProfile(profile: unknown, storage?: StorageLike): boolean {
  const store = storage ?? browserStorage();
  if (!store) return false;
  const next = normalizeCompanyProfile(profile);
  if (!next.company) return false;
  try {
    store.setItem(COMPANY_PROFILE_KEY, JSON.stringify(next));
    // 예전 견적서 키가 남아 있으면 공용 키로 옮겼으니 지운다.
    store.removeItem(LEGACY_QUOTE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearCompanyProfile(storage?: StorageLike): boolean {
  const store = storage ?? browserStorage();
  if (!store) return false;
  try {
    store.removeItem(COMPANY_PROFILE_KEY);
    store.removeItem(LEGACY_QUOTE_KEY);
    return true;
  } catch {
    return false;
  }
}
