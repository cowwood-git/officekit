import { expect, type Page, test } from '@playwright/test';
import sharp from 'sharp';
import { captureDownload, fixture } from './fixtures';

/** 파란 단색 600×400 PNG — 흰 글자가 들어간 자리를 픽셀로 찾는다. */
async function bluePng(): Promise<Buffer> {
  return sharp({
    create: { width: 600, height: 400, channels: 3, background: { r: 20, g: 60, b: 200 } },
  })
    .png()
    .toBuffer();
}

/** 결과 PNG에서 흰색에 가까운 픽셀의 수와 무게중심. */
async function whitePixels(buffer: Buffer) {
  const { data, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let count = 0;
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * 3;
      if ((data[i] ?? 0) > 200 && (data[i + 1] ?? 0) > 200 && (data[i + 2] ?? 0) > 200) {
        count += 1;
        sumX += x;
        sumY += y;
      }
    }
  }
  return { count, x: count ? sumX / count : -1, y: count ? sumY / count : -1, info };
}

async function openWithBlue(page: Page) {
  await page.goto('/tools/image-text/');
  await page.setInputFiles('#it-input', {
    name: 'blue.png',
    mimeType: 'image/png',
    buffer: await bluePng(),
  });
  await expect(page.locator('#it-panel')).toBeVisible();
  await page.selectOption('#it-format', 'image/png');
  await page.uncheck('#it-shadow');
}

async function save(page: Page) {
  await page.click('#it-apply');
  await expect(page.locator('#it-result')).toBeVisible({ timeout: 20_000 });
  return captureDownload(page, () => page.click('#it-download'));
}

test.describe('이미지에 글자 넣기', () => {
  test('글자를 원본 해상도 그대로 원하는 위치에 그린다', async ({ page }) => {
    await openWithBlue(page);
    await page.fill('#it-text', '가나다');
    await page.fill('#it-size', '20');
    await page.selectOption('#it-position', 'top-left');

    const { buffer, name } = await save(page);
    expect(name).toBe('blue-text.png');
    const white = await whitePixels(buffer);
    expect(white.info.width).toBe(600);
    expect(white.info.height).toBe(400);
    expect(white.count).toBeGreaterThan(500);
    // 위 왼쪽에 놓았으니 흰 글자의 무게중심이 왼쪽 위 사분면에 있다.
    expect(white.x).toBeLessThan(300);
    expect(white.y).toBeLessThan(200);
  });

  test('미리보기에서 끌어 옮긴 자리에 저장된다', async ({ page }) => {
    await openWithBlue(page);
    await page.fill('#it-text', '끌기');
    await page.fill('#it-size', '15');
    await page.selectOption('#it-position', 'center');

    const box = await page.locator('#it-canvas').boundingBox();
    if (!box) throw new Error('canvas');
    // 가운데에서 오른쪽 아래로 끌어 옮긴다.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 6 });
    await page.mouse.up();

    const white = await whitePixels((await save(page)).buffer);
    expect(white.count).toBeGreaterThan(300);
    expect(white.x).toBeGreaterThan(400);
    expect(white.y).toBeGreaterThan(260);
  });

  test('글자 상자를 추가·삭제하고, 빈 글은 저장하지 않는다', async ({ page }) => {
    await openWithBlue(page);
    await expect(page.locator('#it-layers .it-layer')).toHaveCount(1);
    await expect(page.locator('#it-remove')).toBeDisabled();

    await page.click('#it-add');
    await expect(page.locator('#it-layers .it-layer')).toHaveCount(2);
    await expect(page.locator('#it-text')).toHaveValue('새 글자');
    await expect(page.locator('#it-info')).toContainText('글자 2개');

    await page.click('#it-remove');
    await expect(page.locator('#it-layers .it-layer')).toHaveCount(1);

    await page.fill('#it-text', '   ');
    await page.click('#it-apply');
    await expect(page.locator('#it-error')).toContainText('넣을 글자를 입력하세요');
    await expect(page.locator('#it-result')).toBeHidden();
  });

  test('사진만 바꾸면 글자 상자를 그대로 둔다', async ({ page }) => {
    await openWithBlue(page);
    await page.fill('#it-text', '그대로');
    await page.setInputFiles('#it-input', fixture('big.jpg'));
    await expect(page.locator('#it-info')).toContainText('1200 × 800');
    await expect(page.locator('#it-text')).toHaveValue('그대로');
  });

  test('손글씨 글꼴을 불러와 저장한다', async ({ page }) => {
    await openWithBlue(page);
    await page.fill('#it-text', '손글씨');
    await page.fill('#it-size', '20');
    const fontResponse = page.waitForResponse((response) =>
      response.url().endsWith('/fonts/handwriting/school.woff2'),
    );
    await page.selectOption('#it-font', 'hand');
    expect((await fontResponse).ok()).toBe(true);
    const white = await whitePixels((await save(page)).buffer);
    expect(white.count).toBeGreaterThan(300);
    await expect(page.locator('#it-error')).toBeHidden();
  });

  test('이미지 워터마크에서 같은 파일을 넘겨받는다', async ({ page }) => {
    await page.goto('/tools/image-watermark/');
    await page.setInputFiles('#wm-input', fixture('big.jpg'));
    await page.getByRole('link', { name: /이미지에 글자 넣기로/ }).click();
    await expect(page).toHaveURL(/\/tools\/image-text\/$/);
    await expect(page.locator('#it-panel')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#it-info')).toContainText('1200 × 800');
  });
});
