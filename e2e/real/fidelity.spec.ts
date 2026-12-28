/**
 * 실제 파일 «내용이 맞는가» 테스트 — 결과를 우리와 다른 프로그램(mupdf·sharp)으로 열어 원본과 비교한다.
 * 먼저 `npm run corpus:fetch`. matrix.spec.ts가 «멈추지·깨지지 않나»를 보면, 여기는 «사용자가 기대한 결과인가»를 본다.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import JSZip from 'jszip';
import sharp from 'sharp';

const C = (name: string) => join(process.cwd(), 'e2e', '.corpus', name);
const F = (name: string) => join(process.cwd(), 'e2e', 'real', 'files', name);

async function download(page: Page, selector: string): Promise<{ name: string; buffer: Buffer }> {
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
  return { name: d.suggestedFilename(), buffer: readFileSync((await d.path()) as string) };
}

async function mupdfDoc(buffer: Buffer) {
  const mupdf = await import('mupdf');
  return { mupdf, doc: mupdf.Document.openDocument(buffer, 'application/pdf') };
}

async function pdfPageTexts(buffer: Buffer): Promise<string[]> {
  const { doc } = await mupdfDoc(buffer);
  const out: string[] = [];
  for (let i = 0; i < doc.countPages(); i++) {
    out.push(
      doc.loadPage(i).toStructuredText('preserve-whitespace').asText().replace(/\s+/g, ' ').trim(),
    );
  }
  return out;
}

/** 두 그림을 16×16 흑백으로 줄여 평균 밝기 차(0~255)를 잰다. 방향이 틀리면 크게 벌어진다. */
async function imageDistance(a: Buffer, b: Buffer): Promise<number> {
  const small = (buf: Buffer) =>
    sharp(buf).resize(16, 16, { fit: 'fill' }).grayscale().raw().toBuffer();
  const [x, y] = await Promise.all([small(a), small(b)]);
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += Math.abs((x[i] ?? 0) - (y[i] ?? 0));
  return sum / x.length;
}

/** EXIF 방향을 반영한 «사람이 보는» 원본 그림. */
const upright = (file: string) => sharp(readFileSync(file)).rotate().toBuffer();

async function renderPdfPage(buffer: Buffer, index = 0): Promise<Buffer> {
  const { mupdf, doc } = await mupdfDoc(buffer);
  const pix = doc
    .loadPage(index)
    .toPixmap(mupdf.Matrix.scale(0.5, 0.5), mupdf.ColorSpace.DeviceRGB, false);
  return Buffer.from(pix.asPNG());
}

test.describe.configure({ timeout: 180_000 });

test.describe('사진 방향(EXIF) — 휴대폰 사진은 돌려 찍혀도 바로 서야 한다', () => {
  const ORIENTATIONS = [1, 2, 3, 4, 5, 6, 7, 8];

  test('JPG→PDF: EXIF 방향 1~8이 모두 바로 선다', async ({ page }) => {
    await page.goto('/tools/jpg-to-pdf/');
    const files = ORIENTATIONS.map((o) => C(`jpg-exif-landscape-${o}.jpg`));
    await page.setInputFiles('#img-input', files);
    await expect(page.locator('#img-list > *')).toHaveCount(files.length, { timeout: 30_000 });
    await page.click('#img-make');
    await expect(page.locator('#img-result')).toBeVisible({ timeout: 90_000 });
    const { buffer } = await download(page, '#img-download');
    const bad: string[] = [];
    for (const [i, o] of ORIENTATIONS.entries()) {
      const d = await imageDistance(
        await renderPdfPage(buffer, i),
        await upright(files[i] as string),
      );
      if (d > 40) bad.push(`방향${o}: 차이 ${d.toFixed(0)}`);
    }
    expect(bad, '원본과 다르게 돌아간 쪽').toEqual([]);
  });

  for (const o of [3, 6, 8]) {
    test(`이미지 변환(PNG): EXIF 방향 ${o} 사진이 바로 선다`, async ({ page }) => {
      const file = C(`jpg-exif-landscape-${o}.jpg`);
      await page.goto('/tools/image-convert/');
      await page.setInputFiles('#ic-input', file);
      await expect(page.locator('#ic-list li')).toHaveCount(1);
      await page.selectOption('#ic-format', 'image/png');
      await page.click('#ic-convert');
      await expect(page.locator('#ic-result')).toBeVisible({ timeout: 60_000 });
      const { buffer } = await download(page, '#ic-download');
      const meta = await sharp(buffer).metadata();
      expect(meta.width as number, '가로 사진은 가로로').toBeGreaterThan(meta.height as number);
      expect(await imageDistance(buffer, await upright(file))).toBeLessThan(40);
    });
  }

  test('이미지 압축: EXIF 방향 6 사진이 바로 서고, 위치 같은 EXIF가 남지 않는다', async ({
    page,
  }) => {
    const file = C('jpg-exif-landscape-6.jpg');
    await page.goto('/tools/image-compress/');
    await page.setInputFiles('#image-input', file);
    const { buffer } = await (async () => {
      const button = page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
      if (await button.count()) await button.click();
      const control = page
        .locator('main [id$="download"]:visible, main a[download]:visible')
        .first();
      await control.waitFor({ timeout: 60_000 });
      return download(page, 'main [id$="download"]:visible, main a[download]:visible >> nth=0');
    })();
    const meta = await sharp(buffer).metadata();
    expect(meta.width as number).toBeGreaterThan(meta.height as number);
    expect(await imageDistance(buffer, await upright(file))).toBeLessThan(40);
    expect(meta.orientation ?? 1, '방향 정보를 픽셀에 반영했으면 EXIF 방향은 1이거나 없어야').toBe(
      1,
    );
  });
});

test.describe('실제 논문 PDF(14쪽·23쪽)', () => {
  test('합치기: 37쪽, 각 원본의 첫 쪽 글자가 제자리에 있다', async ({ page }) => {
    const a = readFileSync(C('pdf-paper.pdf'));
    const b = readFileSync(C('pdf-review.pdf'));
    const [ta, tb] = [await pdfPageTexts(a), await pdfPageTexts(b)];
    await page.goto('/tools/pdf-merge/');
    await page.setInputFiles('#pdf-input', [C('pdf-paper.pdf'), C('pdf-review.pdf')]);
    await page.click('#pdf-merge');
    await expect(page.locator('#pdf-download')).toBeVisible({ timeout: 60_000 });
    const { buffer } = await download(page, '#pdf-download');
    const out = await pdfPageTexts(buffer);
    expect(out).toHaveLength(ta.length + tb.length);
    expect(out[0]).toBe(ta[0]);
    expect(out[ta.length]).toBe(tb[0]);
    expect(out.at(-1)).toBe(tb.at(-1));
  });

  test('나누기: 2-3쪽을 뽑으면 그 두 쪽의 글자 그대로', async ({ page }) => {
    const src = await pdfPageTexts(readFileSync(C('pdf-paper.pdf')));
    await page.goto('/tools/pdf-split/');
    await page.setInputFiles('#split-input', C('pdf-paper.pdf'));
    await expect(page.locator('#split-file-info')).toContainText('14쪽');
    await page.fill('#split-range', '2-3');
    await page.click('#split-button');
    await expect(page.locator('#split-download')).toBeVisible();
    const { buffer } = await download(page, '#split-download');
    expect(await pdfPageTexts(buffer)).toEqual([src[1], src[2]]);
  });

  test('압축: 쪽 수와 글자(검색 가능)가 그대로 남는다', async ({ page }) => {
    await page.goto('/tools/pdf-compress/');
    await page.setInputFiles('#pc-input', C('pdf-paper.pdf'));
    await expect(page.locator('#pc-file-info')).toContainText('14쪽');
    await page.click('#pc-run');
    await expect(page.locator('#pc-result')).toBeVisible({ timeout: 120_000 });
    const { buffer } = await download(page, '#pc-download');
    const out = await pdfPageTexts(buffer);
    expect(out).toHaveLength(14);
    expect(out[0]).toContain('Trace-based Just-in-Time');
  });

  test('글자 추출: mupdf가 읽은 첫 쪽 문장이 결과에 있다', async ({ page }) => {
    const src = await pdfPageTexts(readFileSync(C('pdf-review.pdf')));
    const probe = (src[0] as string).slice(0, 40);
    await page.goto('/tools/pdf-text/');
    await page.setInputFiles('#pt-input', C('pdf-review.pdf'));
    await expect(page.locator('#pt-panel')).toBeVisible({ timeout: 30_000 });
    await page.click('#pt-extract');
    await expect(page.locator('#pt-output')).toHaveValue(/--- 1페이지 ---/, { timeout: 60_000 });
    const value = (await page.locator('#pt-output').inputValue()).replace(/\s+/g, ' ');
    expect(value).toContain(probe);
    expect(value).toContain('--- 23페이지 ---');
  });

  test('돌려진 쪽(가로 792×612) PDF: 합치기 후에도 가로 그대로', async ({ page }) => {
    await page.goto('/tools/pdf-merge/');
    await page.setInputFiles('#pdf-input', [C('pdf-rotated.pdf'), C('pdf-cmyk.pdf')]);
    await page.click('#pdf-merge');
    await expect(page.locator('#pdf-download')).toBeVisible({ timeout: 60_000 });
    const { buffer } = await download(page, '#pdf-download');
    const { doc } = await mupdfDoc(buffer);
    const [x0, y0, x1, y1] = doc.loadPage(0).getBounds();
    expect(x1 - x0).toBeGreaterThan(y1 - y0);
    expect(doc.countPages()).toBe(6);
  });
});

test.describe('엑셀에서 저장한 한글 CSV(CP949·CRLF·따옴표 안 줄바꿈)', () => {
  test('표 보기: 한글이 깨지지 않고 60행이다', async ({ page }) => {
    await page.goto('/tools/sheet-viewer/');
    await page.setInputFiles('#sv-input', F('거래처목록-cp949.csv'));
    await expect(page.locator('#sv-page-info')).toContainText('60행', { timeout: 30_000 });
    await expect(page.locator('#sv-table')).toContainText('가나상사');
    await expect(page.locator('#sv-table')).toContainText('서울특별시 강남구');
    await expect(page.locator('#sv-table')).not.toContainText('�');
  });

  test('인코딩 변환: CP949를 알아보고 UTF-8 결과가 원본 글자와 같다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', F('거래처목록-cp949.csv'));
    await expect(page.locator('#ce-detected')).toHaveText('EUC-KR (CP949)');
    await page.selectOption('#ce-target', 'utf-8');
    const { buffer } = await download(page, 'main [id$="download"]:visible >> nth=0');
    const expected = readFileSync(F('거래처목록-utf8bom.csv')).subarray(3).toString('utf8');
    expect(buffer.toString('utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n')).toBe(
      expected.replace(/\r\n/g, '\n'),
    );
  });
});

test.describe('MS Office가 만든 파일', () => {
  for (const id of ['pptx-sample', 'pptx-table', 'pptx-chart', 'pptx-japanese']) {
    test(`PPT→PDF ${id}: PDF 쪽 수 = 슬라이드 수`, async ({ page }) => {
      const zip = await JSZip.loadAsync(readFileSync(C(`${id}.pptx`)));
      const slides = Object.keys(zip.files).filter((n) =>
        /^ppt\/slides\/slide\d+\.xml$/.test(n),
      ).length;
      await page.goto('/tools/pptx-to-pdf/');
      await page.setInputFiles('#tp-input', C(`${id}.pptx`));
      await expect(page.locator('#tp-slide-count')).toHaveText(`${slides}장`, { timeout: 60_000 });
      await page.click('#tp-convert');
      await expect(page.locator('#tp-result')).toBeVisible({ timeout: 150_000 });
      const { buffer } = await download(page, '#tp-download');
      const { doc } = await mupdfDoc(buffer);
      expect(doc.countPages()).toBe(slides);
    });
  }
});

test.describe('실제 한글 문서(HWP·HWPX)', () => {
  for (const id of [
    'hwp-picture',
    'hwp-header-footer',
    'hwp-report',
    'hwp-gov-rules',
    'hwpx-picture',
    'hwpx-project-plan',
    'hwpx-gov-plan',
  ]) {
    test(`뷰어 ${id}: 쪽이 그려지고 본문 글자가 있다`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const ext = id.startsWith('hwpx') ? 'hwpx' : 'hwp';
      await page.goto('/tools/hwpx-viewer/');
      await page.setInputFiles('#hv-input', C(`${id}.${ext}`));
      await expect(page.locator('#hv-panel')).toBeVisible({ timeout: 120_000 });
      const total = Number(await page.locator('#hv-stat-total').innerText());
      expect(total).toBeGreaterThan(0);
      await expect(page.locator('#hv-content .hwp-svg-page svg').first()).toBeVisible();
      const glyphs = await page
        .locator('#hv-content .hwp-svg-page svg')
        .first()
        .locator('text, path, image, use, rect')
        .count();
      expect(glyphs, '첫 쪽에 글자·선이 하나도 없음').toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('아이폰 HEIC 두 장 이상 쓰는 도구', () => {
  for (const tool of ['image-collage', 'image-merge']) {
    test(`${tool}: HEIC와 JPG를 함께 넣어 결과를 받는다`, async ({ page }) => {
      await page.goto(`/tools/${tool}/`);
      const input = page.locator('main input[type="file"]').first();
      await input.setInputFiles([C('heic-example.heic'), C('jpg-exif-landscape-1.jpg')]);
      const run = page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
      await run.click({ timeout: 60_000 });
      const control = 'main [id$="download"]:visible >> nth=0';
      await page.locator(control).waitFor({ timeout: 60_000 });
      const { buffer } = await download(page, control);
      const { channels } = await sharp(buffer).stats();
      expect(Math.max(...channels.map((c) => c.stdev)), '빈 그림이 아님').toBeGreaterThan(10);
    });
  }
});

test('한글 뷰어: 효과가 걸린 그림 4개가 모두 보인다(자르기 범위가 그림 안)', async ({ page }) => {
  // @rhwp/core 0.9.0은 그림 효과가 있으면 원본 크기를 잘못 읽어 네 번째 그림이 빈 칸이었다(0.9.1에서 고침).
  await page.goto('/tools/hwpx-viewer/');
  await page.setInputFiles('#hv-input', C('hwp-picture.hwp'));
  await page.locator('#hv-content .hwp-svg-page svg').first().waitFor({ timeout: 60_000 });
  const boxes = await page
    .locator('#hv-content .hwp-svg-page svg svg:has(> image)')
    .evaluateAll((els) =>
      els.map((el) => (el.getAttribute('viewBox') ?? '').split(/\s+/).map(Number)),
    );
  expect(boxes).toHaveLength(4);
  for (const [x = -1, y = -1, w = 0, h = 0] of boxes) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(w).toBeGreaterThan(100);
    expect(y + h).toBeLessThanOrEqual(110.5);
  }
});

test.describe('값을 넣어야 결과가 나오는 PDF 도구', () => {
  test('암호 걸기 → 풀기: 실제 논문이 잠기고, 풀면 글자가 원본과 같다', async ({ page }) => {
    const src = await pdfPageTexts(readFileSync(C('pdf-paper.pdf')));
    await page.goto('/tools/pdf-protect/');
    await page.setInputFiles('#pp-input', C('pdf-paper.pdf'));
    await page.fill('#pp-password', '견적2027!');
    await page.fill('#pp-confirm', '견적2027!');
    await page.click('#pp-apply');
    await expect(page.locator('#pp-result')).toBeVisible({ timeout: 90_000 });
    const locked = await download(page, '#pp-download');
    const { doc } = await mupdfDoc(locked.buffer);
    expect(doc.needsPassword()).toBe(true);
    expect(doc.authenticatePassword('틀린암호')).toBe(0);
    expect(doc.authenticatePassword('견적2027!')).not.toBe(0);

    // 잠긴 파일을 다른 도구에 넣으면 한글로 이유를 알려 준다.
    const file = { name: '잠긴.pdf', mimeType: 'application/pdf', buffer: locked.buffer };
    for (const tool of ['pdf-merge', 'pdf-page-insert', 'pdf-organize', 'pdf-compress']) {
      await page.goto(`/tools/${tool}/`);
      await page.locator('main input[type="file"]').first().setInputFiles(file);
      const alert = page.locator('main [role="alert"]:visible').filter({ hasText: '암호' });
      await expect(alert.first(), tool).toBeVisible({ timeout: 30_000 });
      await expect(alert.first(), tool).not.toContainText('PDFDocument');
    }

    await page.goto('/tools/pdf-unlock/');
    await page.setInputFiles('#pu-input', file);
    await page.fill('#pu-password', '견적2027!');
    await page.click('#pu-apply');
    await expect(page.locator('#pu-result')).toBeVisible({ timeout: 90_000 });
    const opened = await download(page, '#pu-download');
    expect(await pdfPageTexts(opened.buffer)).toEqual(src);
  });

  test('가리기: 덮은 쪽의 글자가 파일에서 실제로 사라지고 다른 쪽은 그대로다', async ({ page }) => {
    const src = await pdfPageTexts(readFileSync(C('pdf-paper.pdf')));
    await page.goto('/tools/pdf-redact/');
    await page.setInputFiles('#rd-input', C('pdf-paper.pdf'));
    await expect(page.locator('#rd-preview-label')).toContainText('1 / 14쪽', { timeout: 30_000 });
    await page.waitForFunction(
      () => !document.querySelector('[data-tool-body]')?.classList.contains('is-loading'),
    );
    const overlay = page.locator('#rd-overlay');
    await overlay.scrollIntoViewIfNeeded();
    const size = await overlay.boundingBox();
    if (!size) throw new Error('미리보기 없음');
    // 제목이 있는 위쪽 1/4을 덮는다.
    await overlay.dragTo(overlay, {
      sourcePosition: { x: size.width * 0.05, y: size.height * 0.05 },
      targetPosition: { x: size.width * 0.95, y: size.height * 0.25 },
    });
    await expect(page.locator('#rd-preview-label')).toContainText('가리기 1개');
    await page.click('#rd-apply');
    await expect(page.locator('#rd-result')).toBeVisible({ timeout: 90_000 });
    const { buffer } = await download(page, '#rd-download');
    const out = await pdfPageTexts(buffer);
    expect(out).toHaveLength(14);
    expect(out[0]).not.toContain('Trace-based');
    expect(out[1]).toBe(src[1]);
    // 화면에만 덮은 것이 아니라 원본 글자 자료 자체가 없어야 한다.
    expect(buffer.includes(Buffer.from('Trace-based'))).toBe(false);
  });
});
