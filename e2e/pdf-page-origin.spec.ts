import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { decodePDFRawStream, PDFDocument, PDFName, PDFRawStream, StandardFonts } from 'pdf-lib';
import { captureDownload } from './fixtures';

/** 여백을 잘라 왼쪽 아래가 (100, 200)인 PDF. 보이는 크기는 400×500pt다. */
async function shiftedPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([700, 900]);
  page.drawText('BASE', { x: 150, y: 600, size: 20, font });
  page.setCropBox(100, 200, 400, 500);
  return {
    name: 'shifted.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await doc.save()),
  };
}

async function streams(buffer: Buffer) {
  const doc = await PDFDocument.load(buffer);
  const parts: string[] = [];
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.has(PDFName.of('Width'))) continue;
    try {
      parts.push(Buffer.from(decodePDFRawStream(object).decode()).toString('latin1'));
    } catch {
      // 풀 수 없는 스트림은 글·배치 명령이 아니다.
    }
  }
  return parts.join('\n');
}

async function textAt(buffer: Buffer, text: string) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    standardFontDataUrl: `${join(process.cwd(), 'public', 'pdfjs', 'standard_fonts')}/`,
  });
  const page = await (await task.promise).getPage(1);
  const { items } = await page.getTextContent();
  const item = items.find((entry) => 'str' in entry && entry.str === text);
  if (!item || !('transform' in item)) throw new Error(`${text} 글자를 찾지 못했습니다.`);
  const spot = { x: item.transform[4] as number, y: item.transform[5] as number };
  await task.destroy();
  return spot;
}

async function runTool(
  page: import('@playwright/test').Page,
  slug: string,
  id: string,
  prepare?: () => Promise<unknown>,
) {
  await page.goto(`/tools/${slug}/`);
  await page.setInputFiles(`#${id}-input`, await shiftedPdf());
  await expect(page.locator(`#${id}-panel`)).toBeVisible({ timeout: 20_000 });
  await prepare?.();
  await page.click(`#${id}-apply`);
  await expect(page.locator(`#${id}-result`)).toBeVisible({ timeout: 30_000 });
  return (await captureDownload(page, () => page.click(`#${id}-download`))).buffer;
}

test.describe('여백을 잘라 둔 PDF에서도 자리가 맞는다', () => {
  test('페이지 번호가 보이는 쪽 아래 가운데에 찍힌다', async ({ page }) => {
    const buffer = await runTool(page, 'pdf-page-number', 'pn', async () => {
      await page.selectOption('#pn-format', 'number');
      await page.selectOption('#pn-position', 'bottom-center');
    });
    const spot = await textAt(buffer, '1');
    expect(spot.x).toBeGreaterThan(285);
    expect(spot.x).toBeLessThan(305);
    expect(spot.y).toBeGreaterThan(200);
    expect(spot.y).toBeLessThan(260);
  });

  for (const [name, slug, id] of [
    ['머리글', 'pdf-header-footer', 'hf'],
    ['워터마크', 'pdf-watermark', 'pw'],
  ] as const) {
    test(`${name} 그림이 보이는 쪽을 덮는다`, async ({ page }) => {
      const content = await streams(await runTool(page, slug, id));
      expect(content).toMatch(/1 0 0 1 100 200 cm/);
      expect(content).toMatch(/400 0 0 500 0 0 cm/);
    });
  }

  test('여백 자르기는 보이는 쪽에서 더 자른다', async ({ page }) => {
    const buffer = await runTool(page, 'pdf-crop', 'pc');
    const box = (await PDFDocument.load(buffer)).getPage(0).getMediaBox();
    expect(box.x).toBeCloseTo(128.35, 1);
    expect(box.y).toBeCloseTo(228.35, 1);
    expect(box.width).toBeCloseTo(343.31, 1);
    expect(box.height).toBeCloseTo(443.31, 1);
  });

  for (const [name, slug, id] of [
    ['크기 바꾸기', 'pdf-resize', 'pr'],
    ['모아찍기', 'pdf-nup', 'nu'],
  ] as const) {
    test(`${name}는 보이는 부분만 새 종이에 앉힌다`, async ({ page }) => {
      const content = await streams(await runTool(page, slug, id));
      // 원본 좌표를 (0, 0)으로 옮기는 값이 쪽 상자에 들어간다.
      expect(content).toContain('BT');
      const doc = await PDFDocument.load(
        await captureDownload(page, () => page.click(`#${id}-download`)).then((r) => r.buffer),
      );
      const forms = doc.context
        .enumerateIndirectObjects()
        .map(([, object]) => (object instanceof PDFRawStream ? object.dict : null))
        .filter((dict) => dict?.get(PDFName.of('Subtype')) === PDFName.of('Form'));
      expect(forms[0]?.get(PDFName.of('BBox'))?.toString()).toBe('[ 100 200 500 700 ]');
      expect(forms[0]?.get(PDFName.of('Matrix'))?.toString()).toBe('[ 1 0 0 1 -100 -200 ]');
    });
  }
});
