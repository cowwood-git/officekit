/**
 * 변환 정확도: 내용이 잘리지 않고(끝표시가 PDF에 있음), 가로 용지는 가로로 남는지 확인한다.
 * - 「PDF로 저장」(이미지 PDF): 쪽 수·쪽 크기를 확인한다.
 * - 「글자 선택 가능한 PDF」(인쇄 창): 인쇄를 page.pdf()로 대신 받아 글자를 직접 읽는다.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { fixture } from './fixtures';
import { extractPdfText } from './pdf-text';

const SAMPLES = join(process.cwd(), 'e2e', 'samples');

interface PdfInfo {
  count: number;
  sizes: { width: number; height: number }[];
}

async function pdfInfo(bytes: Buffer | Uint8Array): Promise<PdfInfo> {
  const pdf = await PDFDocument.load(bytes);
  return {
    count: pdf.getPageCount(),
    sizes: pdf.getPages().map((page) => ({ width: page.getWidth(), height: page.getHeight() })),
  };
}

/** 이미지 PDF를 만들어 내려받는다. */
async function rasterPdf(page: Page, prefix: string): Promise<PdfInfo> {
  await page.click(`#${prefix}-convert`);
  await expect(page.locator(`#${prefix}-download`)).toBeVisible({ timeout: 90_000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click(`#${prefix}-download`),
  ]);
  const path = await download.path();
  expect(path).toBeTruthy();
  return pdfInfo(readFileSync(path as string));
}

/** 「글자 선택 가능한 PDF」 버튼으로 인쇄 화면을 만든 뒤, 그 인쇄 결과를 PDF로 받는다. */
async function printedPdf(
  page: Page,
  buttonId: string,
): Promise<{ info: PdfInfo; text: string[] }> {
  await page.evaluate(() => {
    (window as unknown as { __printed: boolean }).__printed = false;
    window.print = () => {
      (window as unknown as { __printed: boolean }).__printed = true;
    };
  });
  await page.click(`#${buttonId}`);
  await page.waitForFunction(() => (window as unknown as { __printed: boolean }).__printed);
  const buffer = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  return { info: await pdfInfo(buffer), text: await extractPdfText(buffer) };
}

const isLandscape = (size: { width: number; height: number }) => size.width > size.height;
const compact = (text: string) => text.replace(/\s+/g, '');

async function openDocx(page: Page, file: string): Promise<number> {
  await page.goto('/tools/docx-to-pdf/');
  await page.setInputFiles('#dp-input', file);
  await expect(page.locator('#dp-panel')).toBeVisible({ timeout: 60_000 });
  const label = (await page.locator('#dp-page-count').textContent()) ?? '';
  return Number.parseInt(label, 10);
}

test.describe('변환 정확도(잘림·용지 방향)', () => {
  test.describe.configure({ timeout: 120_000 });

  test('긴 글 DOCX는 여러 쪽으로 나뉘고 마지막 줄까지 PDF에 담긴다', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const pages = await openDocx(page, fixture('long-text.docx'));
    expect(pages).toBeGreaterThan(2);
    await expect(page.locator('#dp-warning')).toBeHidden();

    const raster = await rasterPdf(page, 'dp');
    expect(raster.count).toBe(pages);

    const printed = await printedPdf(page, 'dp-print');
    expect(printed.info.count).toBe(pages);
    const all = compact(printed.text.join(' '));
    expect(all).toContain(compact('1번째 문단'));
    expect(all).toContain(compact('160번째 문단'));
    expect(compact(printed.text.at(-1) ?? '')).toContain(compact('마지막 줄 끝표시'));
    expect(errors).toEqual([]);
  });

  test('긴 표는 행 단위로 다음 쪽에 이어지고 빠지는 행이 없다', async ({ page }) => {
    const pages = await openDocx(page, fixture('long-table.docx'));
    expect(pages).toBeGreaterThan(2);
    await expect(page.locator('#dp-warning')).toBeHidden();

    const raster = await rasterPdf(page, 'dp');
    expect(raster.count).toBe(pages);

    const printed = await printedPdf(page, 'dp-print');
    const all = compact(printed.text.join(' '));
    for (let row = 1; row <= 120; row += 1) {
      expect(all).toContain(compact(`행 ${row}내용 ${row}`));
    }
    expect(compact(printed.text.at(-1) ?? '')).toContain(compact('표 다음 끝표시'));
  });

  test('가로 DOCX는 PDF에서도 가로 용지다', async ({ page }) => {
    const pages = await openDocx(page, fixture('landscape.docx'));
    expect(pages).toBeGreaterThanOrEqual(1);

    const raster = await rasterPdf(page, 'dp');
    expect(raster.count).toBe(pages);
    expect(raster.sizes.every(isLandscape)).toBe(true);

    const printed = await printedPdf(page, 'dp-print');
    expect(printed.info.sizes.every(isLandscape)).toBe(true);
    expect(compact(printed.text.join(' '))).toContain(compact('가로 끝표시'));
  });

  test('한 쪽 양식 DOCX는 1쪽 그대로, 서명란까지 담긴다', async ({ page }) => {
    const pages = await openDocx(page, fixture('one-page-form.docx'));
    expect(pages).toBe(1);
    await expect(page.locator('#dp-warning')).toBeHidden();

    const raster = await rasterPdf(page, 'dp');
    expect(raster.count).toBe(1);
    expect(isLandscape(raster.sizes[0] as { width: number; height: number })).toBe(false);

    const printed = await printedPdf(page, 'dp-print');
    expect(printed.info.count).toBe(1);
    expect(compact(printed.text[0] ?? '')).toContain(compact('신청인 서명란 끝표시'));
  });

  test('가로 HWPX는 PDF에서도 가로 용지다', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/tools/hwpx-to-pdf/');
    await page.setInputFiles('#hp-input', join(SAMPLES, 'landscape.hwpx'));
    await expect(page.locator('#hp-page-count')).toHaveText('6쪽', { timeout: 60_000 });

    const raster = await rasterPdf(page, 'hp');
    expect(raster.count).toBe(6);
    expect(raster.sizes.every(isLandscape)).toBe(true);

    const printed = await printedPdf(page, 'hp-print');
    expect(printed.info.count).toBe(6);
    expect(printed.info.sizes.every(isLandscape)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('세로 HWPX는 세로 그대로다', async ({ page }) => {
    await page.goto('/tools/hwpx-to-pdf/');
    await page.setInputFiles('#hp-input', join(SAMPLES, 'pages.hwpx'));
    await expect(page.locator('#hp-page-count')).toHaveText('6쪽', { timeout: 60_000 });
    const raster = await rasterPdf(page, 'hp');
    expect(raster.sizes.some(isLandscape)).toBe(false);
  });

  test('DOCX 뷰어도 같은 쪽 나눔을 쓰고 인쇄는 원본 용지를 따른다', async ({ page }) => {
    await page.goto('/tools/docx-viewer/');
    await page.setInputFiles('#docx-input', fixture('landscape.docx'));
    await expect(page.locator('#docx-panel')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('#docx-content > section').first()).toBeVisible();
    const printed = await printedPdf(page, 'docx-print');
    expect(printed.info.sizes.every(isLandscape)).toBe(true);
    expect(compact(printed.text.join(' '))).toContain(compact('가로 끝표시'));
  });
});
