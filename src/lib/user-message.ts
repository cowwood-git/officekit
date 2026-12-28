/**
 * 잡은 오류를 화면에 보일 문구로 바꾼다. 우리가 던진 오류는 한글이라 그대로 쓰고,
 * 라이브러리·브라우저가 던진 영어 오류는 사용자에게 뜻이 없으니 준비한 문구를 쓴다.
 */
export function userMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && /[가-힣]/.test(cause.message) ? cause.message : fallback;
}
