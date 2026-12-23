import { expect, test } from '@playwright/test';

/** 설치된 PWA의 파일 연결(file_handlers)을 흉내 내기 위해 launchQueue 를 미리 심는다. */
async function installLaunchQueue(page: import('@playwright/test').Page): Promise<void> {
  await page.addInitScript(() => {
    const holder = window as unknown as {
      __launchConsumer?: (params: { files: Array<{ getFile(): Promise<File> }> }) => Promise<void>;
    };
    Object.defineProperty(window, 'launchQueue', {
      configurable: true,
      value: {
        setConsumer(
          consumer: (params: { files: Array<{ getFile(): Promise<File> }> }) => Promise<void>,
        ) {
          holder.__launchConsumer = consumer;
        },
      },
    });
  });
}

test.describe('PWA 파일 연결(런치 큐)', () => {
  test('launchQueue로 넘어온 CSV를 시트 뷰어가 바로 연다', async ({ page }) => {
    await installLaunchQueue(page);
    await page.goto('/tools/sheet-viewer/');
    await page.waitForFunction(() => {
      const holder = window as unknown as { __launchConsumer?: unknown };
      return typeof holder.__launchConsumer === 'function';
    });
    await page.evaluate(async () => {
      const holder = window as unknown as {
        __launchConsumer: (params: { files: Array<{ getFile(): Promise<File> }> }) => Promise<void>;
      };
      const bytes = new TextEncoder().encode('이름,금액\n홍길동,1000\n');
      const file = new File([bytes], '명단.csv', { type: 'text/csv' });
      await holder.__launchConsumer({ files: [{ getFile: async () => file }] });
    });
    await expect(page.locator('#sv-panel')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#sv-file-info')).toContainText('명단.csv');
    await expect(page.locator('#sv-table')).toContainText('홍길동');
    await expect(page.locator('[data-flow-notice]')).toContainText('파일 연결로 열었어요');
  });

  test('이 도구가 받지 않는 파일이 오면 열지 않는다', async ({ page }) => {
    await installLaunchQueue(page);
    await page.goto('/tools/sheet-viewer/');
    await page.waitForFunction(() => {
      const holder = window as unknown as { __launchConsumer?: unknown };
      return typeof holder.__launchConsumer === 'function';
    });
    await page.evaluate(async () => {
      const holder = window as unknown as {
        __launchConsumer: (params: { files: Array<{ getFile(): Promise<File> }> }) => Promise<void>;
      };
      const file = new File(['not a sheet'], '메모.txt', { type: 'text/plain' });
      await holder.__launchConsumer({ files: [{ getFile: async () => file }] });
    });
    await expect(page.locator('#sv-panel')).toBeHidden();
    await expect(page.locator('[data-flow-notice]')).toHaveCount(0);
  });
});
