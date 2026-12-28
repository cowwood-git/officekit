/**
 * 파일 여는 함수를 «마지막에 고른 파일»이 남도록 감싼다.
 *
 * 큰 파일을 잘못 고르고 바로 다른 파일을 고르면, 늦게 끝난 앞 파일이 뒤 파일을 덮어썼다.
 * 하나씩 차례로 열고, 기다리는 사이 새 파일이 오면 기다리던 것은 건너뛴다.
 * 파일 말고 글자 인자(왼쪽·오른쪽 표처럼 넣는 자리)가 있으면 자리마다 따로 센다.
 */
export function latestFile<Args extends unknown[]>(
  run: (...args: Args) => Promise<void>,
): (...args: Args) => Promise<void> {
  const turns = new Map<string, number>();
  let queue: Promise<void> = Promise.resolve();
  return (...args) => {
    const place = args.filter((arg) => typeof arg === 'string').join('|');
    const turn = (turns.get(place) ?? 0) + 1;
    turns.set(place, turn);
    const job = queue.then(() => (turns.get(place) === turn ? run(...args) : undefined));
    queue = job.catch(() => {});
    return job;
  };
}
