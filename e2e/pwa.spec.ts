import { expect, test } from '@playwright/test';

test.describe('PWA 오프라인', () => {
  test('셸 캐시·오프라인 폴백', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect
      .poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
      .toBe(true);

    const cached = await page.evaluate(async () => {
      const keys = await caches.keys();
      const cache = keys[0] ? await caches.open(keys[0]) : null;
      const requests = cache ? await cache.keys() : [];
      return requests.map((request) => new URL(request.url).pathname);
    });
    expect(cached).toEqual(expect.arrayContaining(['/', '/offline/']));

    await context.setOffline(true);

    await page.reload();
    await expect(page.locator('h1')).toContainText('내 파일은 서버로 보내지 않고');

    await page.goto('/tools/pdf-compress/');
    await expect(page.locator('h1')).toContainText('인터넷에 연결되어 있지 않습니다');

    await context.setOffline(false);
  });

  test('manifest와 아이콘', async ({ request }) => {
    for (const path of ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png']) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
    }
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.name).toContain('오피스킷');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    const shortcuts: Array<{ url: string }> = manifest.shortcuts;
    expect(shortcuts.length).toBeGreaterThanOrEqual(4);
    expect(shortcuts.map((item) => item.url)).toContain('/tools/text-counter/');

    const handlers: Array<{ action: string; accept: Record<string, string[]> }> =
      manifest.file_handlers;
    expect(handlers.length).toBeGreaterThanOrEqual(5);
    for (const handler of handlers) {
      expect(handler.action).toMatch(/^\/tools\/[a-z0-9-]+\/$/);
      const entries = Object.entries(handler.accept);
      expect(entries.length).toBeGreaterThan(0);
      for (const [mime, extensions] of entries) {
        expect(mime).toMatch(/^[\w.+-]+\/[\w.+-]+$/);
        expect(Array.isArray(extensions)).toBe(true);
        for (const ext of extensions) expect(ext).toMatch(/^\.[a-z0-9]+$/i);
      }
    }
    const pdf = handlers.find((handler) => handler.action === '/tools/pdf-viewer/');
    expect(pdf?.accept['application/pdf']).toEqual(['.pdf']);
    const sheet = handlers.find((handler) => handler.action === '/tools/sheet-viewer/');
    expect(sheet?.accept['text/csv']).toEqual(['.csv']);
    expect(
      sheet?.accept['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ).toEqual(['.xlsx']);
  });
});
