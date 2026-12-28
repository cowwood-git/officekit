import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { captureDownload } from './fixtures';

/** 사파리처럼 캔버스 필터가 없는 브라우저를 흉내 낸다. 값을 넣어도 오류 없이 무시된다. */
async function withoutCanvasFilter(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    Reflect.deleteProperty(CanvasRenderingContext2D.prototype, 'filter');
  });
}

/** 1px 줄무늬. 흐려지지 않으면 검정·흰색이 그대로 남는다. */
async function stripes(alpha = 255) {
  const size = 200;
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const at = (y * size + x) * 4;
      data.fill(x % 2 === 0 ? 0 : 255, at, at + 3);
      // alpha가 0이면 한 줄 걸러 투명하게 둔다.
      data[at + 3] = alpha === 0 && x % 2 === 1 ? 0 : 255;
    }
  }
  const buffer = await sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer();
  return { name: 'stripes.png', mimeType: 'image/png', buffer };
}

async function pixels(buffer: Buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  return (x: number, y: number) => [...data.subarray((y * info.width + x) * 4).subarray(0, 4)];
}

async function hide(page: import('@playwright/test').Page, mode: string, alpha = 255) {
  await page.goto('/tools/image-mosaic/');
  await page.setInputFiles('#mosaic-input', await stripes(alpha));
  await expect(page.locator('#mosaic-panel')).toBeVisible();
  await page.click(`#mosaic-modes button[data-mode="${mode}"]`);
  await page.selectOption('#mosaic-format', 'image/png');
  await page.click('#mosaic-apply');
  await expect(page.locator('#mosaic-result')).toBeVisible();
  return pixels((await captureDownload(page, () => page.click('#mosaic-download'))).buffer);
}

test.describe('캔버스 필터가 없는 브라우저(사파리)', () => {
  test('블러로 가린 곳이 실제로 흐려진다', async ({ page }) => {
    await withoutCanvasFilter(page);
    const at = await hide(page, 'blur');
    const [even = 0] = at(100, 100);
    const [odd = 0] = at(101, 100);
    expect(Math.abs(even - odd)).toBeLessThan(10);
    expect(even).toBeGreaterThan(100);
    expect(even).toBeLessThan(155);
    // 가리지 않은 곳은 원본 그대로다.
    expect(at(10, 10)[0]).toBe(0);
    expect(at(11, 10)[0]).toBe(255);
  });

  test('이미지 필터가 크롬과 같은 색으로 저장된다', async ({ page, browser }) => {
    const gradient = Buffer.alloc(120 * 80 * 3);
    for (let index = 0; index < 120 * 80; index += 1) {
      gradient[index * 3] = (index % 120) * 2;
      gradient[index * 3 + 1] = Math.floor(index / 120) * 3;
      gradient[index * 3 + 2] = 90;
    }
    const buffer = await sharp(gradient, { raw: { width: 120, height: 80, channels: 3 } })
      .png()
      .toBuffer();
    const run = async (target: import('@playwright/test').Page) => {
      await target.goto('/tools/image-filter/');
      await target.setInputFiles('#if-input', { name: 'g.png', mimeType: 'image/png', buffer });
      await expect(target.locator('#if-panel')).toBeVisible();
      for (const [id, value] of [
        ['brightness', '120'],
        ['contrast', '130'],
        ['saturation', '150'],
        ['grayscale', '30'],
        ['sepia', '40'],
        ['blur', '3'],
      ]) {
        await target.fill(`#if-${id}`, value as string);
      }
      await target.selectOption('#if-format', 'image/png');
      await target.click('#if-apply');
      await expect(target.locator('#if-result')).toBeVisible({ timeout: 20_000 });
      return pixels((await captureDownload(target, () => target.click('#if-download'))).buffer);
    };
    const native = await run(page);
    const context = await browser.newContext({ acceptDownloads: true });
    const safari = await context.newPage();
    await withoutCanvasFilter(safari);
    const own = await run(safari);
    await context.close();
    for (const [x, y] of [
      [60, 40],
      [20, 20],
      [100, 60],
      [90, 12],
    ] as const) {
      const [left, right] = [native(x, y), own(x, y)];
      for (let index = 0; index < 4; index += 1) {
        expect(Math.abs((left[index] ?? 0) - (right[index] ?? 0))).toBeLessThanOrEqual(4);
      }
    }
  });
});

test('WebP를 못 만드는 브라우저(사파리)에서도 진짜 WebP로 저장된다', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      original.call(this, callback, type === 'image/webp' ? 'image/png' : type, quality);
    };
  });
  await page.goto('/tools/image-rotate/');
  await page.setInputFiles('#ir-input', await stripes());
  await expect(page.locator('#ir-panel')).toBeVisible();
  await page.selectOption('#ir-format', 'image/webp');
  await page.click('#ir-right');
  await page.click('#ir-apply');
  await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });
  const { buffer, name } = await captureDownload(page, () => page.click('#ir-download'));
  expect(name).toMatch(/\.webp$/);
  expect((await sharp(buffer).metadata()).format).toBe('webp');
});

test('투명한 부분이 있는 그림도 가린 자리에 원본이 비치지 않는다', async ({ page }) => {
  for (const mode of ['mosaic', 'blur']) {
    const at = await hide(page, mode, 0);
    const even = at(100, 100);
    const odd = at(101, 100);
    expect(Math.abs((even[3] ?? 0) - (odd[3] ?? 0))).toBeLessThan(12);
  }
});
