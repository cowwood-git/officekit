/**
 * 페이지를 정말 떠날 때만 뒷정리한다. 돌려준 함수를 부르면 등록을 푼다.
 *
 * 사파리·크롬은 다른 화면으로 가도 이 화면을 통째로 보관했다가 «뒤로»에서 그대로 되살린다
 * (persisted). 이때 파일과 결과를 지우면, 돌아왔을 때 결과는 보이는데 내려받기가 안 된다.
 */
export function onPageLeave(run: () => unknown): () => void {
  const listener = (event: PageTransitionEvent) => {
    if (!event.persisted) void run();
  };
  window.addEventListener('pagehide', listener);
  return () => window.removeEventListener('pagehide', listener);
}
