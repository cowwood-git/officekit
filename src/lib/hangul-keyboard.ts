/**
 * 한영 타자 변환 — KS X 5002 두벌식 자판과 유니코드 한글 음절 조합 규칙(3.12절).
 *
 * - 영타 → 한타: 자판 키를 자모로 바꾸고 한국어 입력기 오토마타처럼 초성·중성·종성을 조립한다.
 *   · 겹모음 7개(ㅘㅙㅚㅝㅞㅟㅢ)와 겹받침 11개(ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ)를 합친다.
 *   · 받침 뒤에 모음이 오면 받침(겹받침이면 뒤쪽 자음)이 다음 글자 초성으로 넘어간다.
 *   · 쌍자음은 Shift(R·E·Q·T·W)로만 만들고, 같은 자음을 두 번 쳐도 쌍자음이 되지 않는다.
 * - 한타 → 영타: 완성된 음절을 초성·중성·종성으로 분해하고 겹모음·겹받침을 두 키로 푼다.
 * - 두벌식이 아닌 자판·옛한글·기호는 변환하지 않고 그대로 둔다.
 */

export const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
export const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

/** 두벌식 키 → 자모. 대문자 중 Q·W·E·R·T·O·P만 Shift 자모이고 나머지는 소문자와 같다. */
export const KEY_TO_JAMO: Record<string, string> = {
  q: 'ㅂ',
  w: 'ㅈ',
  e: 'ㄷ',
  r: 'ㄱ',
  t: 'ㅅ',
  y: 'ㅛ',
  u: 'ㅕ',
  i: 'ㅑ',
  o: 'ㅐ',
  p: 'ㅔ',
  a: 'ㅁ',
  s: 'ㄴ',
  d: 'ㅇ',
  f: 'ㄹ',
  g: 'ㅎ',
  h: 'ㅗ',
  j: 'ㅓ',
  k: 'ㅏ',
  l: 'ㅣ',
  z: 'ㅋ',
  x: 'ㅌ',
  c: 'ㅊ',
  v: 'ㅍ',
  b: 'ㅠ',
  n: 'ㅜ',
  m: 'ㅡ',
  Q: 'ㅃ',
  W: 'ㅉ',
  E: 'ㄸ',
  R: 'ㄲ',
  T: 'ㅆ',
  O: 'ㅒ',
  P: 'ㅖ',
};

const COMPOUND_VOWELS: Record<string, string> = {
  ㅗㅏ: 'ㅘ',
  ㅗㅐ: 'ㅙ',
  ㅗㅣ: 'ㅚ',
  ㅜㅓ: 'ㅝ',
  ㅜㅔ: 'ㅞ',
  ㅜㅣ: 'ㅟ',
  ㅡㅣ: 'ㅢ',
};

const COMPOUND_FINALS: Record<string, [string, string]> = {
  ㄳ: ['ㄱ', 'ㅅ'],
  ㄵ: ['ㄴ', 'ㅈ'],
  ㄶ: ['ㄴ', 'ㅎ'],
  ㄺ: ['ㄹ', 'ㄱ'],
  ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅅ'],
  ㄾ: ['ㄹ', 'ㅌ'],
  ㄿ: ['ㄹ', 'ㅍ'],
  ㅀ: ['ㄹ', 'ㅎ'],
  ㅄ: ['ㅂ', 'ㅅ'],
};

const COMPOUND_VOWEL_KEYS: Record<string, string> = {
  ㅘ: 'hk',
  ㅙ: 'ho',
  ㅚ: 'hl',
  ㅝ: 'nj',
  ㅞ: 'np',
  ㅟ: 'nl',
  ㅢ: 'ml',
};

const COMPOUND_FINAL_KEYS: Record<string, string> = {
  ㄳ: 'rt',
  ㄵ: 'sw',
  ㄶ: 'sg',
  ㄺ: 'fr',
  ㄻ: 'fa',
  ㄼ: 'fq',
  ㄽ: 'ft',
  ㄾ: 'fx',
  ㄿ: 'fv',
  ㅀ: 'fg',
  ㅄ: 'qt',
};

const JAMO_TO_KEY: Record<string, string> = {};
for (const [key, jamo] of Object.entries(KEY_TO_JAMO)) {
  if (JAMO_TO_KEY[jamo] === undefined) JAMO_TO_KEY[jamo] = key;
}
Object.assign(JAMO_TO_KEY, COMPOUND_VOWEL_KEYS, COMPOUND_FINAL_KEYS);

const CHO_INDEX = new Map(CHO.map((jamo, index) => [jamo, index] as const));
const JUNG_INDEX = new Map(JUNG.map((jamo, index) => [jamo, index] as const));
const JONG_INDEX = new Map(JONG.map((jamo, index) => [jamo, index] as const));

const FINAL_COMBINE = new Map<string, string>();
for (const [compound, [first, second]] of Object.entries(COMPOUND_FINALS)) {
  FINAL_COMBINE.set(`${first}${second}`, compound);
}

export type ConversionDirection = 'auto' | 'en-ko' | 'ko-en';

export interface ConversionResult {
  text: string;
  direction: 'en-ko' | 'ko-en';
}

/** 한 음절(가~힣)을 두벌식 영문 키로 바꾼다. 음절이 아니면 null. */
function syllableToKeys(char: string): string | null {
  const code = char.codePointAt(0) ?? 0;
  if (code < 0xac00 || code > 0xd7a3) return null;
  const offset = code - 0xac00;
  const cho = Math.floor(offset / 588);
  const jung = Math.floor((offset % 588) / 28);
  const jong = offset % 28;
  const choKeys = JAMO_TO_KEY[CHO[cho] ?? ''] ?? '';
  const jungKeys = JAMO_TO_KEY[JUNG[jung] ?? ''] ?? '';
  const jongKeys = jong > 0 ? (JAMO_TO_KEY[JONG[jong] ?? ''] ?? '') : '';
  return choKeys + jungKeys + jongKeys;
}

/** 한글(음절·호환 자모)을 두벌식 영문 키로 바꾼다. 한글이 아닌 글자는 그대로 둔다. */
export function koToEn(text: string): string {
  let out = '';
  for (const char of text) {
    const keys = syllableToKeys(char);
    if (keys !== null) {
      out += keys;
      continue;
    }
    const jamoKeys = JAMO_TO_KEY[char];
    out += jamoKeys ?? char;
  }
  return out;
}

interface AssemblyState {
  /** 초성 번호, 모음만 있는 경우 -1 */
  cho: number;
  /** 중성 번호, 초성만 있는 경우 -1 */
  jung: number;
  /** 종성 번호(0=없음) */
  jong: number;
}

/** 영문 키를 두벌식 자모로 읽어 입력기처럼 조립한다. 영문 알파벳이 아닌 글자는 그대로 둔다. */
export function enToKo(text: string): string {
  let out = '';
  let state: AssemblyState | null = null;

  const flush = () => {
    if (!state) return;
    if (state.cho >= 0 && state.jung >= 0) {
      const code = 0xac00 + (state.cho * 21 + state.jung) * 28 + state.jong;
      out += String.fromCharCode(code);
    } else if (state.cho >= 0) {
      out += CHO[state.cho] ?? '';
    } else if (state.jung >= 0) {
      out += JUNG[state.jung] ?? '';
    }
    state = null;
  };

  for (const raw of text) {
    let key = raw;
    if (!(key in KEY_TO_JAMO) && /[A-Z]/.test(key)) key = key.toLowerCase();
    const jamo = KEY_TO_JAMO[key];
    if (!jamo) {
      flush();
      out += raw;
      continue;
    }

    const vowelIndex = JUNG_INDEX.get(jamo);
    if (vowelIndex !== undefined) {
      if (!state) {
        state = { cho: -1, jung: vowelIndex, jong: 0 };
        continue;
      }
      if (state.jung < 0) {
        state.jung = vowelIndex;
        continue;
      }
      if (state.cho >= 0 && state.jong > 0) {
        // 루프 안에서 state 를 다시 대입해 추론이 순환하므로 타입을 적어 준다(ts 7022).
        const finalChar: string = JONG[state.jong] ?? '';
        const split: readonly [string, string] | undefined = COMPOUND_FINALS[finalChar];
        if (split) {
          const [stay, move]: readonly [string, string] = split;
          state.jong = JONG_INDEX.get(stay) ?? 0;
          flush();
          state = { cho: CHO_INDEX.get(move) ?? 0, jung: vowelIndex, jong: 0 };
        } else {
          state.jong = 0;
          flush();
          state = { cho: CHO_INDEX.get(finalChar) ?? 0, jung: vowelIndex, jong: 0 };
        }
        continue;
      }
      const current = JUNG[state.jung] ?? '';
      const next = JUNG[vowelIndex] ?? '';
      const compound = COMPOUND_VOWELS[`${current}${next}`];
      if (compound !== undefined) {
        state.jung = JUNG_INDEX.get(compound) ?? state.jung;
        continue;
      }
      flush();
      state = { cho: -1, jung: vowelIndex, jong: 0 };
      continue;
    }

    const choIndex = CHO_INDEX.get(jamo);
    if (choIndex === undefined) {
      flush();
      out += raw;
      continue;
    }

    if (!state) {
      state = { cho: choIndex, jung: -1, jong: 0 };
      continue;
    }
    if (state.jung < 0 || state.cho < 0) {
      // 자음+자음은 쌍자음이 되지 않는다(쌍자음은 Shift). 모음만 있던 자리 뒤 자음도 새 글자로 시작한다.
      flush();
      state = { cho: choIndex, jung: -1, jong: 0 };
      continue;
    }
    if (state.jong === 0) {
      const finalIndex = JONG_INDEX.get(jamo) ?? 0;
      if (finalIndex > 0) {
        state.jong = finalIndex;
        continue;
      }
      // ㄸ·ㅃ·ㅉ는 받침이 될 수 없다.
      flush();
      state = { cho: choIndex, jung: -1, jong: 0 };
      continue;
    }
    const currentFinal = JONG[state.jong] ?? '';
    const combined = FINAL_COMBINE.get(`${currentFinal}${jamo}`);
    if (combined !== undefined) {
      state.jong = JONG_INDEX.get(combined) ?? state.jong;
      continue;
    }
    flush();
    state = { cho: choIndex, jung: -1, jong: 0 };
  }
  flush();
  return out;
}

const HANGUL_PATTERN = /[\uAC00-\uD7A3\u3131-\u3163]/;

/** 자동은 한글이 있으면 한글→영타, 없으면 영타→한글. */
export function convertHangulKeys(
  input: string,
  direction: ConversionDirection = 'auto',
): ConversionResult {
  const resolved: 'en-ko' | 'ko-en' =
    direction === 'auto' ? (HANGUL_PATTERN.test(input) ? 'ko-en' : 'en-ko') : direction;
  return {
    direction: resolved,
    text: resolved === 'en-ko' ? enToKo(input) : koToEn(input),
  };
}
