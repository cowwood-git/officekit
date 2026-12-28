/**
 * 숫자를 적힌 그대로 지키는 JSON 읽기·쓰기.
 *
 * JSON.parse는 16자리가 넘는 번호(주문번호·SNS ID)의 끝자리를 바꾸고 1.50을 1.5로 만든다.
 * 값이 달라질 숫자만 표식을 붙인 글자로 바꿔 읽고, 쓸 때 원래 숫자로 되돌린다.
 */
const MARK = '\uE000#';
const TOKENS = /"[^"\\]*(?:\\[\s\S][^"\\]*)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
const MARKED = new RegExp(`"${MARK}([^"]*)"`, 'g');

export function parseJson(text: string): unknown {
  // 문법 오류의 위치는 원문 기준으로 알려야 하므로 원문을 먼저 읽는다.
  const plain: unknown = JSON.parse(text);
  let changed = false;
  const marked = text.replace(TOKENS, (token) => {
    if (token.startsWith('"') || String(Number(token)) === token) return token;
    changed = true;
    return `"${MARK}${token}"`;
  });
  return changed ? JSON.parse(marked) : plain;
}

export function stringifyJson(value: unknown, indent?: number): string {
  return (JSON.stringify(value, null, indent) ?? '').replace(MARKED, '$1');
}

/** 표식이 붙은 숫자면 적힌 그대로의 숫자 글자를, 아니면 null을 돌려준다. */
export function rawNumber(value: unknown): string | null {
  return typeof value === 'string' && value.startsWith(MARK) ? value.slice(MARK.length) : null;
}

/** 표기만 다르고 값이 같은 숫자(1.0과 1)인지. 자릿수를 잃는 큰 수는 글자로 비교한다. */
export function sameNumber(before: unknown, after: unknown): boolean {
  const left = rawNumber(before) ?? (typeof before === 'number' ? String(before) : null);
  const right = rawNumber(after) ?? (typeof after === 'number' ? String(after) : null);
  if (left === null || right === null) return false;
  if (left === right) return true;
  const digits = (text: string) => text.replace(/[eE].*$/, '').replace(/\D/g, '').length;
  return digits(left) <= 15 && digits(right) <= 15 && Number(left) === Number(right);
}
