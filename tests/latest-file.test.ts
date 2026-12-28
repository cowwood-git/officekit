import { describe, expect, it } from 'vitest';
import { latestFile } from '../src/lib/latest-file';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

describe('latestFile', () => {
  it('느린 앞 파일이 나중에 고른 파일을 덮어쓰지 않고, 건너뛸 것은 건너뛴다', async () => {
    const opened: string[] = [];
    const open = latestFile(async (file: { name: string; ms: number }) => {
      await wait(file.ms);
      opened.push(file.name);
    });
    void open({ name: '큰 파일', ms: 30 });
    await wait(5);
    void open({ name: '중간', ms: 1 });
    await open({ name: '마지막', ms: 1 });
    expect(opened).toEqual(['큰 파일', '마지막']);
  });

  it('왼쪽·오른쪽처럼 자리가 다르면 둘 다 연다', async () => {
    const opened: string[] = [];
    const open = latestFile(async (_file: object, side: string) => {
      opened.push(side);
    });
    void open({}, 'left');
    await open({}, 'right');
    expect(opened).toEqual(['left', 'right']);
  });

  it('앞 파일에서 오류가 나도 다음 파일은 열린다', async () => {
    const open = latestFile(async (bad: boolean) => {
      if (bad) throw new Error('깨진 파일');
    });
    const first = open(true);
    await expect(first).rejects.toThrow('깨진 파일');
    await expect(open(false)).resolves.toBeUndefined();
  });
});
