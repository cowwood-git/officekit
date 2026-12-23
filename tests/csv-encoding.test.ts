import { describe, expect, it } from 'vitest';
import {
  convertedFileName,
  decodeText,
  detectEncoding,
  encodeText,
  encodingLabel,
  previewLines,
} from '../src/lib/csv-encoding';

const sample = '이름,금액\r\n홍길동,1000\r\n김철수,2500\r\n';

describe('detectEncoding', () => {
  it('UTF-8·CP949를 자동으로 구분한다', async () => {
    const utf8 = new TextEncoder().encode(sample);
    expect(detectEncoding(utf8)).toBe('utf-8');
    const cp = new Uint8Array(await encodeText(sample, 'euc-kr').then((r) => r.bytes));
    expect(detectEncoding(cp)).toBe('euc-kr');
  });

  it('BOM이 있으면 항상 UTF-8', async () => {
    const bom = await encodeText(sample, 'utf-8-bom');
    expect(detectEncoding(bom.bytes, 'euc-kr')).toBe('utf-8');
  });
});

describe('decodeText', () => {
  it('UTF-8은 자동으로 UTF-8로 읽는다', async () => {
    const bytes = new TextEncoder().encode(sample);
    const result = await decodeText(bytes);
    expect(result.encoding).toBe('utf-8');
    expect(result.bom).toBe(false);
    expect(result.text).toBe(sample);
    expect(result.replacements).toBe(0);
  });

  it('UTF-8 BOM을 감지하고 본문에서 뺀다', async () => {
    const bytes = (await encodeText(sample, 'utf-8-bom')).bytes;
    const result = await decodeText(bytes);
    expect(result.encoding).toBe('utf-8');
    expect(result.bom).toBe(true);
    expect(result.text).toBe(sample);
  });

  it('CP949 한글 CSV를 자동으로 EUC-KR로 읽는다', async () => {
    const bytes = (await encodeText(sample, 'euc-kr')).bytes;
    const result = await decodeText(bytes);
    expect(result.encoding).toBe('euc-kr');
    expect(result.text).toBe(sample);
    expect(result.replacements).toBe(0);
  });

  it('인코딩을 직접 지정하면 그 방식으로 읽는다', async () => {
    const cp = (await encodeText(sample, 'euc-kr')).bytes;
    const asUtf8 = await decodeText(cp, 'utf-8');
    expect(asUtf8.encoding).toBe('utf-8');
    expect(asUtf8.replacements).toBeGreaterThan(0);

    const utf8 = new TextEncoder().encode(sample);
    const forcedEuc = await decodeText(utf8, 'euc-kr');
    expect(forcedEuc.encoding).toBe('euc-kr');
  });

  it('빈 데이터는 빈 문자열', async () => {
    const result = await decodeText(new Uint8Array());
    expect(result.text).toBe('');
    expect(result.encoding).toBe('utf-8');
  });
});

describe('encodeText (CP949)', () => {
  it('한글·ASCII를 CP949 바이트로 만들고 다시 읽으면 같다', async () => {
    const result = await encodeText(sample, 'euc-kr');
    expect(result.unencodable).toEqual([]);
    expect(new TextDecoder('euc-kr').decode(result.bytes)).toBe(sample);
    expect((await decodeText(result.bytes)).text).toBe(sample);
  });

  it('표준 EUC-KR 바이트와 같다 (가 = B0A1)', async () => {
    const result = await encodeText('가', 'euc-kr');
    expect(Array.from(result.bytes)).toEqual([0xb0, 0xa1]);
  });

  it('CP949 확장 글자(똠)도 왕복한다', async () => {
    const result = await encodeText('똠방각하', 'euc-kr');
    expect(result.unencodable).toEqual([]);
    expect(Array.from(result.bytes.slice(0, 2))).toEqual([0x8c, 0x63]);
    expect((await decodeText(result.bytes)).text).toBe('똠방각하');
  });

  it('표현할 수 없는 글자는 조용히 버리지 않고 목록으로 돌려준다', async () => {
    const result = await encodeText('이름😀\n홍길동', 'euc-kr');
    expect(result.unencodable).toEqual(['😀']);
    expect((await decodeText(result.bytes)).text).toBe('이름\n홍길동');
  });
});

describe('encodeText (UTF-8)', () => {
  it('BOM 없이, BOM 옵션은 EF BB BF를 붙인다', async () => {
    const plain = await encodeText('가', 'utf-8');
    expect(Array.from(plain.bytes)).toEqual(Array.from(new TextEncoder().encode('가')));
    const bom = await encodeText('가', 'utf-8-bom');
    expect(Array.from(bom.bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(Array.from(bom.bytes.slice(3))).toEqual(Array.from(new TextEncoder().encode('가')));
  });
});

describe('파일명·라벨·미리보기', () => {
  it('출력 인코딩에 맞는 파일명을 만든다', () => {
    expect(convertedFileName('매출 내역.csv', 'utf-8')).toBe('매출 내역-utf-8.csv');
    expect(convertedFileName('report.CSV', 'euc-kr')).toBe('report-euc-kr.csv');
    expect(convertedFileName('memo.txt', 'utf-8-bom')).toBe('memo-utf-8-bom.txt');
    expect(convertedFileName('noext', 'utf-8')).toBe('noext-utf-8.txt');
  });

  it('인코딩 라벨', () => {
    expect(encodingLabel('euc-kr')).toBe('EUC-KR (CP949)');
    expect(encodingLabel('utf-8-bom')).toBe('UTF-8 (BOM 포함)');
    expect(encodingLabel('utf-8')).toBe('UTF-8');
  });

  it('미리보기는 앞 줄과 길이를 자른다', () => {
    const lines = Array.from({ length: 12 }, (_, i) => `줄${i + 1}`).join('\n');
    expect(previewLines(lines, 3).split('\n')).toEqual(['줄1', '줄2', '줄3']);
    expect(previewLines('abcdefgh', 5, 4)).toBe('abcd');
  });
});
