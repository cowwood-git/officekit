/**
 * 도구의 설정이나 내용을 바꾸면 만들어 둔 결과를 치운다.
 *
 * 그대로 두면 화면에는 새 설정이 보이는데 내려받는 파일은 옛 설정으로 만든 것이 된다.
 * 파일 고르기와 결과 상자 안의 조작은 세지 않는다. 결과와 상관없는 칸(검색·암호 보기)은
 * ignore로 뺀다.
 */
export function clearOnChange(clear: () => void, ignore: Array<Element | null> = []): void {
  const body = document.querySelector('[data-tool-body]');
  // change는 듣지 않는다. 칸을 떠날 때도 와서, 방금 만든 결과를 내려받으려는 순간 지울 수 있다.
  body?.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target instanceof HTMLInputElement && target.type === 'file') return;
    if (ignore.includes(target)) return;
    if (target.closest('[id$="-result"]')) return;
    clear();
  });
}
