/**
 * 사업자등록번호 형식 검증 — 국세청 부여체계(10자리, 마지막 1자리 검증번호).
 *
 * 앞 9자리에 가중치 [1,3,7,1,3,7,1,3,5]를 곱해 더하고,
 * 9번째 자리 × 5를 10으로 나눈 몫을 더한 뒤 (10 − 합계 mod 10) mod 10이 마지막 자리와 같으면 형식상 정상이다.
 * 형식이 맞아도 실제로 등록된 사업자인지는 국세청 홈택스 등에서 확인해야 한다.
 */
import { formatBizNo, isValidBizNo } from './doc/format';

export type BizStatus = 'valid' | 'checksum' | 'length' | 'zero';

export interface BizCheck {
  raw: string;
  digits: string;
  formatted: string;
  valid: boolean;
  status: BizStatus;
  /** 9자리 이하일 때나 체크섬 오류일 때 계산해 보여 줄 검증번호(9자리 숫자가 있을 때만) */
  expectedCheckDigit: number | null;
}

/** 앞 9자리 숫자로 마지막 검증번호를 계산한다. 9자리가 아니면 null. */
export function bizCheckDigit(first9: string): number | null {
  const digits = first9.replace(/\D/g, '');
  if (digits.length !== 9) return null;
  const numbers = digits.split('').map(Number);
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let index = 0; index < 9; index += 1) {
    sum += (numbers[index] ?? 0) * (weights[index] ?? 0);
  }
  sum += Math.floor(((numbers[8] ?? 0) * 5) / 10);
  return (10 - (sum % 10)) % 10;
}

/** 번호 하나를 검사한다. 하이픈·공백이 섞여도 숫자만 남겨 본다. */
export function checkBizNumber(raw: string): BizCheck {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  const formatted = formatBizNo(digits);
  if (digits.length === 10 && digits !== '0000000000' && isValidBizNo(digits)) {
    return {
      raw: trimmed,
      digits,
      formatted,
      valid: true,
      status: 'valid',
      expectedCheckDigit: null,
    };
  }
  if (digits.length === 10 && digits === '0000000000') {
    return {
      raw: trimmed,
      digits,
      formatted,
      valid: false,
      status: 'zero',
      expectedCheckDigit: null,
    };
  }
  if (digits.length === 10) {
    return {
      raw: trimmed,
      digits,
      formatted,
      valid: false,
      status: 'checksum',
      expectedCheckDigit: bizCheckDigit(digits.slice(0, 9)),
    };
  }
  return {
    raw: trimmed,
    digits,
    formatted,
    valid: false,
    status: 'length',
    expectedCheckDigit: digits.length === 9 ? bizCheckDigit(digits) : null,
  };
}

/** 줄바꿈·쉼표·세미콜론으로 나눈 목록을 검사한다. 빈 항목은 뺀다. */
export function parseBizNumbers(input: string): BizCheck[] {
  return input
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map(checkBizNumber);
}
