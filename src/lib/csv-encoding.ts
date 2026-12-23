/**
 * CSV·텍스트 인코딩 변환 — 브라우저만으로 UTF-8 ↔ CP949(EUC-KR)를 바꾼다.
 *
 * - 인코딩 판별: UTF-8 BOM → UTF-8, 아니면 UTF-8 엄격 디코드 성공 여부로 정하고 실패하면 EUC-KR(CP949).
 * - CP949 표는 SheetJS 의 cpexcel(949) 표를 필요할 때만 동적 import 해서 쓴다.
 *   (TextDecoder('euc-kr')는 브라우저와 Node 에서 CP949 확장 글자를 다르게 다뤄 환경차가 생긴다.)
 * - UTF-8 쓰기는 TextEncoder, CP949 쓰기는 표의 enc(문자→코드)를 써서 바이트로 만들고
 *   표현할 수 없는 글자는 조용히 깨뜨리지 않고 목록으로 돌려준다.
 */
import { safeFileName } from './files';

export type InputEncodingChoice = 'auto' | 'utf-8' | 'euc-kr';
export type OutputEncoding = 'utf-8' | 'utf-8-bom' | 'euc-kr';

export interface DecodeResult {
  text: string;
  encoding: 'utf-8' | 'euc-kr';
  bom: boolean;
  /** 깨진 바이트로 생긴 대체 문자(�) 수 */
  replacements: number;
}

export interface EncodeResult {
  bytes: Uint8Array;
  /** 대상 인코딩으로 표현하지 못한 글자(중복 제거) */
  unencodable: string[];
}

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;

interface Cp949Table {
  enc: Record<string, number>;
  dec: Record<number, string>;
}

let cp949Promise: Promise<Cp949Table> | null = null;

async function loadCp949Table(): Promise<Cp949Table> {
  if (!cp949Promise) {
    cp949Promise = import('xlsx/dist/cpexcel').then((mod) => {
      const table = mod.cptable[949];
      if (!table) throw new Error('CP949 표를 불러오지 못했습니다.');
      return table as Cp949Table;
    });
  }
  return cp949Promise;
}

export function hasUtf8Bom(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
}

function isValidUtf8(bytes: Uint8Array): boolean {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/** 어떤 인코딩으로 읽을지 정한다. BOM이 있으면 선택과 무관하게 UTF-8로 본다. */
export function detectEncoding(
  bytes: Uint8Array,
  choice: InputEncodingChoice = 'auto',
): 'utf-8' | 'euc-kr' {
  const bom = hasUtf8Bom(bytes);
  if (choice === 'euc-kr') return bom ? 'utf-8' : 'euc-kr';
  if (choice === 'utf-8') return 'utf-8';
  if (bom) return 'utf-8';
  return isValidUtf8(bytes) ? 'utf-8' : 'euc-kr';
}

function decodeCp949(bytes: Uint8Array, table: Cp949Table): { text: string; replacements: number } {
  let text = '';
  let replacements = 0;
  for (let index = 0; index < bytes.length; index += 1) {
    const first = bytes[index] ?? 0;
    if (first < 0x80) {
      text += String.fromCharCode(first);
      continue;
    }
    const second = bytes[index + 1];
    if (second === undefined) {
      text += '\uFFFD';
      replacements += 1;
      break;
    }
    const code = first * 256 + second;
    const char = table.dec[code];
    if (char === undefined) {
      text += '\uFFFD';
      replacements += 1;
      // 잘못된 조합이면 첫 바이트만 소비해 다음 바이트부터 다시 본다.
      continue;
    }
    text += char;
    index += 1;
  }
  return { text, replacements };
}

export async function decodeText(
  bytes: Uint8Array,
  choice: InputEncodingChoice = 'auto',
): Promise<DecodeResult> {
  const bom = hasUtf8Bom(bytes);
  const encoding = detectEncoding(bytes, choice);
  if (encoding === 'utf-8') {
    let text = new TextDecoder('utf-8').decode(bytes);
    if (text.startsWith('\uFEFF')) text = text.slice(1);
    const replacements = (text.match(/\uFFFD/g) ?? []).length;
    return { text, encoding, bom, replacements };
  }
  const table = await loadCp949Table();
  const decoded = decodeCp949(bytes, table);
  const text = decoded.text.startsWith('\uFEFF') ? decoded.text.slice(1) : decoded.text;
  return {
    text,
    encoding,
    bom: false,
    replacements: decoded.replacements + (text.match(/\uFFFD/g) ?? []).length,
  };
}

async function encodeCp949(text: string): Promise<EncodeResult> {
  const table = await loadCp949Table();
  const out: number[] = [];
  const missing = new Set<string>();
  for (const char of text) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (codePoint <= 0x7f) {
      out.push(codePoint);
      continue;
    }
    const code = table.enc[char];
    if (code === undefined) {
      missing.add(char);
      continue;
    }
    out.push(Math.floor(code / 256), code % 256);
  }
  return { bytes: Uint8Array.from(out), unencodable: [...missing] };
}

export async function encodeText(text: string, output: OutputEncoding): Promise<EncodeResult> {
  if (output === 'euc-kr') return encodeCp949(text);
  const encoded = new TextEncoder().encode(text);
  if (output === 'utf-8-bom') {
    const bytes = new Uint8Array(encoded.length + UTF8_BOM.length);
    bytes.set(UTF8_BOM, 0);
    bytes.set(encoded, UTF8_BOM.length);
    return { bytes, unencodable: [] };
  }
  return { bytes: encoded, unencodable: [] };
}

export function encodingLabel(encoding: 'utf-8' | 'euc-kr' | OutputEncoding): string {
  if (encoding === 'euc-kr') return 'EUC-KR (CP949)';
  if (encoding === 'utf-8-bom') return 'UTF-8 (BOM 포함)';
  return 'UTF-8';
}

export function outputExtension(name: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(name);
  return match ? `.${match[1]?.toLowerCase()}` : '.txt';
}

export function convertedFileName(originalName: string, output: OutputEncoding): string {
  const ext = outputExtension(originalName);
  const base = safeFileName(originalName.replace(/\.[^.]+$/, '')) || 'text';
  const suffix = output === 'euc-kr' ? 'euc-kr' : output === 'utf-8-bom' ? 'utf-8-bom' : 'utf-8';
  return `${base}-${suffix}${ext}`;
}

/** 미리보기용 앞 몇 줄 자르기(줄바꿈 형식은 유지). */
export function previewLines(text: string, maxLines = 8, maxChars = 600): string {
  const lines = text
    .split(/\r\n|\n|\r/)
    .slice(0, maxLines)
    .join('\n')
    .slice(0, maxChars);
  return lines;
}
