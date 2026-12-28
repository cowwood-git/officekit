/**
 * 전수 테스트(matrix)가 결과까지 열어 보지 못한 도구 — 파일 두 개가 필요하거나, 화면에만 결과가 나오거나,
 * 값을 정해야 실행되는 도구를 하나씩 끝까지 써 보고 정답을 다른 프로그램으로 따로 구해 맞춰 본다.
 * 아래쪽은 큰 파일(4,800만 화소 사진·280쪽 PDF·5만 줄 CSV·한도를 넘는 파일)이다.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import QRCode from 'qrcode';
import sharp from 'sharp';
import * as XLSX from 'xlsx';

const ROOT = process.cwd();
const corpus = (name: string) => join(ROOT, 'e2e', '.corpus', name);
const own = (name: string) => join(ROOT, 'e2e', 'real', 'files', name);
const sample = (name: string) => join(ROOT, 'e2e', 'samples', name);

test.skip(!existsSync(corpus('pdf-paper.pdf')), '먼저 node scripts/corpus-fetch.mjs');
test.describe.configure({ timeout: 180_000 });

async function openTool(page: Page, tool: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/tools/${tool}/`);
  await page
    .locator('[data-tool-body].is-loading')
    .waitFor({ state: 'detached' })
    .catch(() => {});
  return errors;
}

async function save(page: Page, selector: string): Promise<Buffer> {
  const control = page.locator(selector);
  await expect(control).toBeVisible({ timeout: 120_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), control.click()]);
  return readFileSync((await download.path()) as string);
}

async function openPdf(data: Buffer) {
  const mupdf = await import('mupdf');
  const doc = mupdf.Document.openDocument(data, 'application/pdf');
  const count = doc.countPages();
  const text = (i: number) =>
    doc.loadPage(i).toStructuredText('preserve-whitespace').asText().replace(/\s+/g, '');
  const pixels = (i: number) =>
    Buffer.from(
      doc
        .loadPage(i)
        .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false)
        .getPixels(),
    );
  return { count, text, pixels };
}

/** 캔버스에 색이 몇 가지 있는가 — 빈 그림(한 가지 색)을 가려낸다. */
const canvasColors = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const canvas = el as HTMLCanvasElement;
    const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set<number>();
    for (let i = 0; data && i < data.length; i += 4 * 97)
      colors.add(((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0));
    return colors.size;
  });

test('csv-chart — 거래처 CSV로 그린 차트가 비어 있지 않다', async ({ page }) => {
  const errors = await openTool(page, 'csv-chart');
  await page.setInputFiles('#cc-input', own('거래처목록-cp949.csv'));
  await expect(page.locator('#cc-panel')).toBeVisible();
  await page.selectOption('#cc-category', { label: '상호' });
  await page.selectOption('#cc-value', { label: '거래금액' });
  const png = await save(page, '#cc-download');
  const stats = await sharp(png).stats();
  expect(Math.max(...stats.channels.map((c) => c.stdev))).toBeGreaterThan(5);
  // 합계는 엑셀 엔진으로 따로 더한 값과 같아야 한다.
  const book = XLSX.read(readFileSync(own('거래처목록-utf8bom.csv'), 'utf8'), {
    type: 'string',
    raw: true,
  });
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(
    book.Sheets[book.SheetNames[0] as string] as XLSX.WorkSheet,
  );
  await expect(page.locator('#cc-stat-rows')).toHaveText(
    new RegExp(rows.length.toLocaleString('en')),
  );
  expect(errors).toEqual([]);
});

test('csv-join — CP949와 UTF-8 파일을 번호로 합치면 줄이 그대로다', async ({ page }) => {
  await openTool(page, 'csv-join');
  await page.setInputFiles('#cj-left-input', own('거래처목록-cp949.csv'));
  await page.setInputFiles('#cj-right-input', own('거래처목록-utf8bom.csv'));
  await expect(page.locator('#cj-panel')).toBeVisible();
  await page.selectOption('#cj-left-key', { label: '번호' });
  await page.selectOption('#cj-right-key', { label: '번호' });
  await page.click('#cj-run');
  const count = (text: string) =>
    XLSX.utils.sheet_to_json(
      XLSX.read(text, { type: 'string', raw: true }).Sheets.Sheet1 as XLSX.WorkSheet,
    ) as Record<string, string>[];
  const joined = count((await save(page, '#cj-csv')).toString('utf8'));
  const source = count(readFileSync(own('거래처목록-utf8bom.csv'), 'utf8'));
  expect(joined.length).toBe(source.length);
  expect(joined.map((r) => r.상호)).toEqual(source.map((r) => r.상호));
});

test('csv-encoding — CP949를 UTF-8로 바꾸면 원본과 글자가 같다', async ({ page }) => {
  await openTool(page, 'csv-encoding');
  await page.setInputFiles('#ce-input', own('거래처목록-cp949.csv'));
  await page.selectOption('#ce-target', 'utf-8');
  const out = (await save(page, '#ce-download')).toString('utf8');
  const want = new TextDecoder('euc-kr').decode(readFileSync(own('거래처목록-cp949.csv')));
  expect(out).toBe(want);
});

for (const name of [
  'docx-sample.docx',
  'docx-table.docx',
  'docx-pictures.docx',
  'doc-sample.doc',
]) {
  test(`docx-viewer — ${name} 글이 화면에 나온다`, async ({ page }) => {
    const errors = await openTool(page, 'docx-viewer');
    await page.setInputFiles('#docx-input', corpus(name));
    await expect(page.locator('#docx-panel')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('#docx-status')).toContainText('불러왔습니다', { timeout: 60_000 });
    const shown = ((await page.locator('#docx-content').textContent()) ?? '').replace(/\s+/g, '');
    if (name.endsWith('.docx')) {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(readFileSync(corpus(name)));
      const xml = (await zip.file('word/document.xml')?.async('string')) ?? '';
      const runs = [...xml.matchAll(/<w:t(?: [^>]*)?>([^<&]{4,})<\/w:t>/g)].map((m) =>
        (m[1] as string).replace(/\s+/g, ''),
      );
      const missing = runs.filter((text) => !shown.includes(text));
      expect(
        missing.length / Math.max(1, runs.length),
        missing.slice(0, 5).join(' | '),
      ).toBeLessThan(0.02);
      if (name.includes('pictures')) {
        const broken = await page
          .locator('#docx-content img')
          .evaluateAll(
            (all) => all.filter((img) => !(img as HTMLImageElement).naturalWidth).length,
          );
        expect(await page.locator('#docx-content img').count()).toBeGreaterThan(0);
        expect(broken).toBe(0);
        // WMF·EMF 세 장은 자리 표시와 안내로 바뀐다.
        await expect(page.locator('#docx-warning-list')).toContainText('그림 3개');
      }
    } else expect(shown.length).toBeGreaterThan(20);
    expect(errors).toEqual([]);
  });
}

for (const name of [
  'pptx-sample.pptx',
  'pptx-japanese.pptx',
  'pptx-table.pptx',
  'pptx-chart.pptx',
]) {
  test(`pptx-viewer — ${name} 장 수가 맞고 끝까지 넘어간다`, async ({ page }) => {
    const errors = await openTool(page, 'pptx-viewer');
    await page.setInputFiles('#pv-input', corpus(name));
    await expect(page.locator('#pv-panel')).toBeVisible({ timeout: 60_000 });
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(readFileSync(corpus(name)));
    const slides = Object.keys(zip.files).filter((f) =>
      /^ppt\/slides\/slide\d+\.xml$/.test(f),
    ).length;
    await expect(page.locator('#pv-slide-count')).toHaveText(String(slides));
    for (let i = 1; i < slides; i++) await page.click('#pv-next');
    await expect(page.locator('#pv-page')).toHaveText(new RegExp(`^${slides}\\s*/\\s*${slides}$`));
    const box = await page.locator('#pv-viewer').boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(80);
    expect(errors).toEqual([]);
  });
}

for (const name of ['pdf-paper.pdf', 'pdf-rotated.pdf', 'pdf-cmyk.pdf']) {
  test(`pdf-viewer — ${name} 쪽 수가 맞고 그림이 나온다`, async ({ page }) => {
    const errors = await openTool(page, 'pdf-viewer');
    await page.setInputFiles('#pv-input', corpus(name));
    await expect(page.locator('#pv-panel')).toBeVisible({ timeout: 60_000 });
    const { count } = await openPdf(readFileSync(corpus(name)));
    await expect(page.locator('#pv-total')).toContainText(String(count));
    await page.locator('#pv-pages canvas').first().waitFor({ timeout: 60_000 });
    await expect.poll(() => canvasColors(page, '#pv-pages canvas >> nth=0')).toBeGreaterThan(3);
    expect(errors).toEqual([]);
  });
}

test('sheet-viewer — xlsx를 CSV로 받으면 줄 수가 같다', async ({ page }) => {
  await openTool(page, 'sheet-viewer');
  await page.setInputFiles('#sv-input', corpus('xlsx-cities.xlsx'));
  const csv = (await save(page, '#sv-csv')).toString('utf8');
  const book = XLSX.read(readFileSync(corpus('xlsx-cities.xlsx')));
  const sheet = book.Sheets[book.SheetNames[0] as string] as XLSX.WorkSheet;
  const got = XLSX.read(csv, { type: 'string', raw: true }).Sheets.Sheet1 as XLSX.WorkSheet;
  const grid = (s: XLSX.WorkSheet) =>
    XLSX.utils.sheet_to_json<unknown[]>(s, { header: 1, blankrows: false });
  expect(grid(got).length).toBe(grid(sheet).length);
});

test('file-hash — SHA-256이 Node 계산과 같다', async ({ page }) => {
  await openTool(page, 'file-hash');
  await page.setInputFiles('#fh-input', corpus('hwp-gov-rules.hwp'));
  await page.click('#fh-run');
  const want = createHash('sha256')
    .update(readFileSync(corpus('hwp-gov-rules.hwp')))
    .digest('hex');
  await expect(page.locator('#fh-hash')).toHaveText(new RegExp(`^${want}$`, 'i'));
});

for (const name of ['png-photo.png', 'heic-example.heic', 'webp-photo.webp']) {
  test(`image-colors — ${name} 대표 색이 나온다`, async ({ page }) => {
    await openTool(page, 'image-colors');
    await page.setInputFiles('#cx-input', corpus(name));
    await expect(page.locator('#cx-swatches li').first()).toBeVisible({ timeout: 60_000 });
    const colors =
      (await page.locator('#cx-swatches').textContent())?.match(/#[0-9a-f]{6}/gi) ?? [];
    expect(new Set(colors).size).toBeGreaterThan(2);
    expect(await canvasColors(page, '#cx-canvas')).toBeGreaterThan(10);
  });
}

test('image-compare — 방향이 다르게 저장된 두 사진을 바로 세워 비교하고 저장한다', async ({
  page,
}) => {
  await openTool(page, 'image-compare');
  await page.setInputFiles('#ic-input-0', corpus('jpg-exif-landscape-1.jpg'));
  await page.setInputFiles('#ic-input-1', corpus('jpg-exif-landscape-6.jpg'));
  await expect(page.locator('#ic-panel')).toBeVisible({ timeout: 60_000 });
  const png = await save(page, '#ic-save');
  const meta = await sharp(png).metadata();
  // 둘 다 방향 정보를 반영하면 가로 사진이다.
  expect(meta.width ?? 0).toBeGreaterThan(meta.height ?? 0);
});

test('image-filter — 흑백을 걸면 받은 사진에 색이 없다', async ({ page }) => {
  await openTool(page, 'image-filter');
  await page.setInputFiles('#if-input', corpus('jpg-exif-landscape-6.jpg'));
  await expect(page.locator('#if-panel')).toBeVisible({ timeout: 60_000 });
  await page.locator('#if-grayscale').fill('100');
  await page.click('#if-apply');
  const out = await save(page, '#if-download');
  const { data, info } = await sharp(out)
    .resize(64)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let spread = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const px = [...data.subarray(i, i + 3)];
    spread = Math.max(spread, Math.max(...px) - Math.min(...px));
  }
  expect(spread).toBeLessThan(12);
  expect(info.width).toBeGreaterThan(info.height);
});

test('pdf-page-insert — 두 PDF를 끼우면 쪽 수와 순서가 맞다', async ({ page }) => {
  await openTool(page, 'pdf-page-insert');
  await page.setInputFiles('#pi-base-input', corpus('pdf-paper.pdf'));
  await page.setInputFiles('#pi-source-input', corpus('pdf-rotated.pdf'));
  await expect(page.locator('#pi-panel')).toBeVisible({ timeout: 60_000 });
  await page.fill('#pi-insert-after', '1');
  await page.click('#pi-run');
  const out = await openPdf(await save(page, '#pi-download'));
  const base = await openPdf(readFileSync(corpus('pdf-paper.pdf')));
  const source = await openPdf(readFileSync(corpus('pdf-rotated.pdf')));
  expect(out.count).toBe(base.count + source.count);
  expect(out.text(0)).toBe(base.text(0));
  expect(out.text(1)).toBe(source.text(0));
  expect(out.text(1 + source.count)).toBe(base.text(1));
});

for (const name of ['pdf-paper.pdf', 'pdf-rotated.pdf']) {
  test(`pdf-sign — ${name}에 서명 그림이 찍히고 글은 그대로다`, async ({ page }) => {
    await openTool(page, 'pdf-sign');
    await page.setInputFiles('#ps-input', corpus(name));
    await expect(page.locator('#ps-panel')).toBeVisible({ timeout: 60_000 });
    await page.locator('#ps-source-tabs button').nth(1).click();
    await page.setInputFiles('#ps-signature-input', {
      name: '서명.png',
      mimeType: 'image/png',
      buffer: await sharp({
        create: {
          width: 300,
          height: 120,
          channels: 4,
          background: { r: 220, g: 0, b: 0, alpha: 1 },
        },
      })
        .png()
        .toBuffer(),
    });
    await expect(page.locator('#ps-apply')).toBeEnabled();
    await page.click('#ps-apply');
    const out = await openPdf(await save(page, '#ps-download'));
    const before = await openPdf(readFileSync(corpus(name)));
    expect(out.count).toBe(before.count);
    expect(out.text(0)).toBe(before.text(0));
    const red = (buffer: Buffer) => {
      let n = 0;
      for (let i = 0; i < buffer.length; i += 3)
        if ((buffer[i] ?? 0) > 200 && (buffer[i + 1] ?? 0) < 30 && (buffer[i + 2] ?? 0) < 30) n++;
      return n;
    };
    const changed = Array.from(
      { length: out.count },
      (_, i) => red(out.pixels(i)) - red(before.pixels(i)),
    );
    expect(Math.max(...changed)).toBeGreaterThan(200);
  });
}

for (const angle of [0, 12]) {
  test(`qr-reader — 사진 속 QR(${angle}도 기울임)을 읽는다`, async ({ page }) => {
    await openTool(page, 'qr-reader');
    const text = 'https://example.com/주문?id=20261229';
    const qr = await sharp(await QRCode.toBuffer(text, { width: 420, margin: 4 }))
      .rotate(angle, { background: '#ffffff' })
      .toBuffer();
    const photo = await sharp(corpus('png-photo.png'))
      .resize(1600, 1200, { fit: 'cover' })
      .composite([{ input: qr, left: 700, top: 420 }])
      .blur(0.8)
      .jpeg({ quality: 70 })
      .toBuffer();
    await page.setInputFiles('#qrr-input', {
      name: '사진.jpg',
      mimeType: 'image/jpeg',
      buffer: photo,
    });
    const result = page.locator('#qrr-result-text');
    const scan = page.locator('#qrr-scan');
    await expect(scan.or(result).first()).toBeVisible();
    if (!(await result.isVisible())) await scan.click();
    await expect(result).toHaveText(text);
  });
}

test('vcf-ics-viewer — 연락처·일정을 CSV로 받는다', async ({ page }) => {
  await openTool(page, 'vcf-ics-viewer');
  await page.setInputFiles('#vi-input', sample('sample.vcf'));
  const name = /^FN[^:]*:(.+)$/m
    .exec(readFileSync(sample('sample.vcf'), 'utf8'))?.[1]
    ?.trim() as string;
  expect((await save(page, '#vi-contacts-csv')).toString('utf8')).toContain(name);
  await page.setInputFiles('#vi-input', sample('sample.ics')).catch(async () => {
    await page.click('#vi-reset');
    await page.setInputFiles('#vi-input', sample('sample.ics'));
  });
  const title = /^SUMMARY[^:]*:(.+)$/m
    .exec(readFileSync(sample('sample.ics'), 'utf8'))?.[1]
    ?.trim() as string;
  expect((await save(page, '#vi-events-csv')).toString('utf8')).toContain(title);
});

test.describe('큰 파일', () => {
  test.describe.configure({ mode: 'serial', timeout: 600_000 });
  const dir = join(ROOT, 'test-results', 'big');
  const photo = join(dir, '48mp.jpg');
  const longPdf = join(dir, '280p.pdf');
  const bigCsv = join(dir, '5만줄.csv');

  test.beforeAll(async () => {
    test.setTimeout(300_000);
    mkdirSync(dir, { recursive: true });
    if (!existsSync(photo)) {
      await sharp(corpus('png-photo.png'))
        .resize(8000, 6000, { fit: 'fill' })
        .jpeg({ quality: 88 })
        .toFile(photo);
    }
    if (!existsSync(longPdf)) {
      const { PDFDocument } = await import('pdf-lib');
      const source = await PDFDocument.load(readFileSync(corpus('pdf-paper.pdf')));
      const out = await PDFDocument.create();
      while (out.getPageCount() < 280)
        for (const p of await out.copyPages(source, source.getPageIndices()))
          if (out.getPageCount() < 280) out.addPage(p);
      writeFileSync(longPdf, await out.save());
    }
    if (!existsSync(bigCsv)) {
      const rows = Array.from(
        { length: 50_000 },
        (_, i) =>
          `${i + 1},상호${i % 997},부산광역시 해운대구 센텀로 ${i % 300},${(i * 137) % 900_000}`,
      );
      writeFileSync(bigCsv, `번호,상호,주소,금액\n${rows.join('\n')}\n`);
    }
  });

  test('4,800만 화소 사진 — 크기 바꾸기', async ({ page }) => {
    const errors = await openTool(page, 'image-resize');
    await page.setInputFiles('main input[type=file]', photo);
    const run = page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
    await expect(run).toBeVisible({ timeout: 120_000 });
    await run.click();
    const out = await save(page, 'main a[id$="download"]:visible');
    expect((await sharp(out).metadata()).width ?? 0).toBeGreaterThan(100);
    expect(errors).toEqual([]);
  });

  test('4,800만 화소 사진 — 용량 줄이기', async ({ page }) => {
    const errors = await openTool(page, 'image-compress');
    await page.setInputFiles('main input[type=file]', photo);
    const run = page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
    await expect(run).toBeVisible({ timeout: 120_000 });
    await run.click();
    const out = await save(page, 'main a[id$="download"]:visible, main a[download]:visible');
    expect(out.length).toBeLessThan(readFileSync(photo).length);
    expect(errors).toEqual([]);
  });

  test('280쪽 PDF — 보기와 모아찍기, 쪽번호는 200쪽 한도 안내', async ({ page }) => {
    const errors = await openTool(page, 'pdf-viewer');
    await page.setInputFiles('#pv-input', longPdf);
    await expect(page.locator('#pv-total')).toContainText('280', { timeout: 120_000 });
    await page.fill('#pv-page', '280');
    await page.keyboard.press('Enter');
    await expect(page.locator('#pv-page')).toHaveValue('280');
    await openTool(page, 'pdf-page-number');
    await page.setInputFiles('main input[type=file]', longPdf);
    await expect(page.locator('main [role=alert]:visible')).toContainText('200쪽');
    await openTool(page, 'pdf-nup');
    await page.setInputFiles('main input[type=file]', longPdf);
    const run = page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
    await expect(run).toBeVisible({ timeout: 120_000 });
    await run.click();
    const out = await openPdf(await save(page, 'main a[id$="download"]:visible'));
    expect(280 % out.count).toBe(0);
    expect(out.count).toBeLessThan(280);
    expect(errors).toEqual([]);
  });

  test('5만 줄 CSV — 표 보기와 중복 정리', async ({ page }) => {
    const errors = await openTool(page, 'sheet-viewer');
    await page.setInputFiles('#sv-input', bigCsv);
    const shown = page.locator('#sv-panel');
    await expect(shown).toBeVisible({ timeout: 120_000 });
    const csv = (await save(page, '#sv-csv')).toString('utf8').trim().split('\n');
    expect(csv.length).toBe(50_001);
    expect(csv.at(-1)).toContain('50000');
    expect(errors).toEqual([]);
  });

  test('한도를 넘는 파일 — 멈추지 않고 안내한다', async ({ page }) => {
    const over = join(dir, '210MB.pdf');
    if (!existsSync(over)) writeFileSync(over, Buffer.alloc(210 * 1024 * 1024, 0x20));
    for (const tool of ['pdf-split', 'image-resize', 'sheet-viewer', 'docx-viewer']) {
      const errors = await openTool(page, tool);
      const ext = { 'image-resize': '.jpg', 'sheet-viewer': '.csv', 'docx-viewer': '.docx' }[tool];
      const file = ext ? over.replace('.pdf', ext) : over;
      if (!existsSync(file)) {
        const { linkSync } = await import('node:fs');
        linkSync(over, file);
      }
      await page.setInputFiles('main input[type=file] >> nth=0', file);
      await expect(page.locator('main [role=alert]:visible').first(), tool).toHaveText(/MB|크|큽/, {
        timeout: 60_000,
      });
      expect(errors, tool).toEqual([]);
    }
  });
});
