import { describe, expect, it } from 'vitest';
import {
  COMPANY_PROFILE_KEY,
  clearCompanyProfile,
  loadCompanyProfile,
  normalizeCompanyProfile,
  parseCompanyAsset,
  parseCompanyProfile,
  type StorageLike,
  saveCompanyProfile,
  updateCompanyText,
} from '../src/lib/company-profile';

function fakeStorage(
  initial: Record<string, string> = {},
): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

const asset = { src: 'data:image/png;base64,AAAA', width: 120, height: 60 };

describe('회사 프로필 파싱', () => {
  it('텍스트는 다듬고 로고·도장은 data URL 이미지만 받는다', () => {
    const profile = normalizeCompanyProfile({
      company: '  내회사  ',
      businessNumber: ' 123-45-67891 ',
      representative: '홍길동',
      address: '서울시',
      contact: '010',
      logo: asset,
      seal: { src: 'http://example.com/a.png', width: 10, height: 10 },
    });
    expect(profile).toEqual({
      company: '내회사',
      businessNumber: '123-45-67891',
      representative: '홍길동',
      address: '서울시',
      contact: '010',
      logo: asset,
      seal: null,
    });
    expect(parseCompanyAsset(null)).toBeNull();
    expect(parseCompanyAsset({ src: 'data:image/png;base64,A', width: 0, height: 10 })).toBeNull();
  });

  it('깨진 JSON·상호 없는 프로필은 null', () => {
    expect(parseCompanyProfile(null)).toBeNull();
    expect(parseCompanyProfile('{')).toBeNull();
    expect(parseCompanyProfile('[]')).toBeNull();
    expect(parseCompanyProfile(JSON.stringify({ company: '   ' }))).toBeNull();
  });
});

describe('회사 프로필 저장·불러오기', () => {
  it('공용 키에 저장하고 예전 견적서 키는 지운다', () => {
    const storage = fakeStorage({
      'officekit-quote-company': JSON.stringify({ company: '예전회사' }),
    });
    const ok = saveCompanyProfile(
      { company: ' 새회사 ', businessNumber: ' 123 ', logo: asset },
      storage,
    );
    expect(ok).toBe(true);
    expect(storage.data.has('officekit-quote-company')).toBe(false);
    const saved = JSON.parse(storage.data.get(COMPANY_PROFILE_KEY) ?? '{}');
    expect(saved.company).toBe('새회사');
    expect(saved.businessNumber).toBe('123');
    expect(saved.logo).toEqual(asset);
    expect(saved.seal).toBeNull();
  });

  it('공용 키가 없으면 예전 견적서 키에서 텍스트를 읽는다', () => {
    const legacy = JSON.stringify({
      company: '옛회사',
      businessNumber: '111-11-11111',
      representative: '대표',
      address: '주소',
      contact: '연락처',
    });
    const storage = fakeStorage({ 'officekit-quote-company': legacy });
    expect(loadCompanyProfile(storage)).toEqual({
      company: '옛회사',
      businessNumber: '111-11-11111',
      representative: '대표',
      address: '주소',
      contact: '연락처',
      logo: null,
      seal: null,
    });
  });

  it('공용 키가 있으면 예전 키보다 우선한다', () => {
    const storage = fakeStorage({
      [COMPANY_PROFILE_KEY]: JSON.stringify({ company: '새회사' }),
      'officekit-quote-company': JSON.stringify({ company: '옛회사' }),
    });
    expect(loadCompanyProfile(storage)?.company).toBe('새회사');
  });

  it('상호가 비면 저장하지 않고, 저장소 오류에도 던지지 않는다', () => {
    const storage = fakeStorage();
    expect(saveCompanyProfile({ company: '   ' }, storage)).toBe(false);
    expect(storage.data.size).toBe(0);

    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadCompanyProfile(broken)).toBeNull();
    expect(saveCompanyProfile({ company: '회사' }, broken)).toBe(false);
    expect(clearCompanyProfile(broken)).toBe(false);
  });

  it('지우기는 공용 키와 예전 키를 모두 지운다', () => {
    const storage = fakeStorage({
      [COMPANY_PROFILE_KEY]: JSON.stringify({ company: '회사' }),
      'officekit-quote-company': JSON.stringify({ company: '옛회사' }),
    });
    expect(clearCompanyProfile(storage)).toBe(true);
    expect(storage.data.size).toBe(0);
    expect(loadCompanyProfile(storage)).toBeNull();
  });
});

describe('updateCompanyText', () => {
  it('텍스트만 바꾸고 로고·도장은 유지한다', () => {
    const existing = normalizeCompanyProfile({
      company: '기존',
      businessNumber: '111',
      logo: asset,
      seal: asset,
    });
    const updated = updateCompanyText(existing, {
      company: ' 바뀐회사 ',
      businessNumber: '222-22-22222',
    });
    expect(updated.company).toBe('바뀐회사');
    expect(updated.businessNumber).toBe('222-22-22222');
    expect(updated.representative).toBe('');
    expect(updated.logo).toEqual(asset);
    expect(updated.seal).toEqual(asset);
  });

  it('기존 프로필이 없으면 새로 만든다', () => {
    const created = updateCompanyText(null, { company: '새회사' });
    expect(created).toEqual({
      company: '새회사',
      businessNumber: '',
      representative: '',
      address: '',
      contact: '',
      logo: null,
      seal: null,
    });
  });
});
