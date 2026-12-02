import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { captureDownload, fixture } from './fixtures';

test.describe('이미지 회전·뒤집기', () => {
  test('오른쪽으로 90° 회전하면 가로·세로가 바뀐다', async ({ page }) => {
    await page.goto('/tools/image-rotate/');
    await page.setInputFiles('#ir-input', fixture('big.jpg'));
    await expect(page.locator('#ir-panel')).toBeVisible();
    await expect(page.locator('#ir-info')).toContainText('1200 × 800');

    await page.click('#ir-right');
    await expect(page.locator('#ir-info')).toContainText('800 × 1200');

    await page.click('#ir-apply');
    await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });
    const { buffer, name } = await captureDownload(page, () => page.click('#ir-download'));
    expect(name).toBe('big-rotated.jpg');

    const meta = await sharp(buffer).metadata();
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(1200);
  });

  test('좌우 반전은 크기를 바꾸지 않는다', async ({ page }) => {
    await page.goto('/tools/image-rotate/');
    await page.setInputFiles('#ir-input', fixture('big.jpg'));
    await expect(page.locator('#ir-panel')).toBeVisible();

    await page.click('#ir-flip-h');
    await expect(page.locator('#ir-flip-h')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#ir-apply');
    await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });

    const { buffer } = await captureDownload(page, () => page.click('#ir-download'));
    const meta = await sharp(buffer).metadata();
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(800);
  });

  test('초기화하면 원래 방향으로 돌아간다', async ({ page }) => {
    await page.goto('/tools/image-rotate/');
    await page.setInputFiles('#ir-input', fixture('big.jpg'));
    await expect(page.locator('#ir-panel')).toBeVisible();

    await page.click('#ir-left');
    await page.click('#ir-right');
    await page.click('#ir-flip-v');
    await page.click('#ir-reset-transform');
    await expect(page.locator('#ir-info')).toContainText('1200 × 800');
    await expect(page.locator('#ir-flip-v')).toHaveAttribute('aria-pressed', 'false');
  });

  test('오른쪽 90° 회전은 왼쪽 절반을 위로 보낸다(찌그러짐 없음)', async ({ page }) => {
    // 왼쪽 절반 빨강, 오른쪽 절반 파랑인 300×200 이미지.
    const half = (r: number, g: number, b: number) =>
      sharp({ create: { width: 150, height: 200, channels: 3, background: { r, g, b } } })
        .png()
        .toBuffer();
    const buffer = await sharp({
      create: { width: 300, height: 200, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .composite([
        { input: await half(220, 0, 0), left: 0, top: 0 },
        { input: await half(0, 0, 220), left: 150, top: 0 },
      ])
      .png()
      .toBuffer();

    await page.goto('/tools/image-rotate/');
    await page.setInputFiles('#ir-input', { name: 'split.png', mimeType: 'image/png', buffer });
    await expect(page.locator('#ir-panel')).toBeVisible();
    await page.click('#ir-right');
    await page.selectOption('#ir-format', 'image/png');
    await page.click('#ir-apply');
    await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });
    const { buffer: out } = await captureDownload(page, () => page.click('#ir-download'));

    const { data, info } = await sharp(out)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(200);
    expect(info.height).toBe(300);
    const pixel = (x: number, y: number) => {
      const i = (y * info.width + x) * 3;
      return [data[i], data[i + 1], data[i + 2]];
    };
    // 위쪽 끝·아래쪽 끝 가운데: 빨강·파랑이 화면 끝까지 차 있어야 한다.
    expect(pixel(100, 5)[0]).toBeGreaterThan(180);
    expect(pixel(100, 5)[2]).toBeLessThan(60);
    expect(pixel(100, 294)[2]).toBeGreaterThan(180);
    expect(pixel(100, 294)[0]).toBeLessThan(60);
    // 왼쪽·오른쪽 끝도 비어 있지 않다(찌그러지면 검정·투명이 생긴다).
    expect(pixel(3, 75)[0]).toBeGreaterThan(180);
    expect(pixel(196, 225)[2]).toBeGreaterThan(180);
  });

  test('1° 단위 기울기 보정 — 빈 모서리를 자르면 비율 유지, 끄면 넓어진다', async ({ page }) => {
    await page.goto('/tools/image-rotate/');
    await page.setInputFiles('#ir-input', fixture('big.jpg'));
    await expect(page.locator('#ir-panel')).toBeVisible();

    for (let i = 0; i < 5; i += 1) await page.click('#ir-fine-plus');
    await expect(page.locator('#ir-fine-value')).toHaveText('+5°');
    await expect(page.locator('#ir-guide')).toBeVisible();

    const r = (5 * Math.PI) / 180;
    const k = Math.min(
      1200 / (1200 * Math.cos(r) + 800 * Math.sin(r)),
      800 / (1200 * Math.sin(r) + 800 * Math.cos(r)),
    );
    await page.click('#ir-apply');
    await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });
    let download = await captureDownload(page, () => page.click('#ir-download'));
    let meta = await sharp(download.buffer).metadata();
    expect(meta.width).toBe(Math.round(1200 * k));
    expect(meta.height).toBe(Math.round(800 * k));

    await page.uncheck('#ir-crop');
    await page.click('#ir-apply');
    await expect(page.locator('#ir-result')).toBeVisible({ timeout: 20_000 });
    download = await captureDownload(page, () => page.click('#ir-download'));
    meta = await sharp(download.buffer).metadata();
    expect(meta.width).toBe(Math.round(1200 * Math.cos(r) + 800 * Math.sin(r)));
    expect(meta.height).toBe(Math.round(1200 * Math.sin(r) + 800 * Math.cos(r)));

    await page.click('#ir-reset-transform');
    await expect(page.locator('#ir-fine-value')).toHaveText('0°');
    await expect(page.locator('#ir-guide')).toBeHidden();
    await expect(page.locator('#ir-info')).toContainText('1200 × 800');
  });
});
