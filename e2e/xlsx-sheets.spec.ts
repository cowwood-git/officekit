import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { captureDownload } from './fixtures';

function workbook(sheets: Record<string, unknown[][]>): Buffer {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

const xlsxMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

test.describe('엑셀 시트 분리·병합', () => {
  test('두 시트를 CSV로 나누면 BOM 있는 CSV 두 개가 ZIP으로 묶인다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', {
      name: '장부.xlsx',
      mimeType: xlsxMime,
      buffer: workbook({
        매출: [
          ['날짜', '금액'],
          ['1월', 100],
        ],
        재고: [
          ['품목', '수량'],
          ['펜', 5],
        ],
      }),
    });
    await expect(page.locator('#xs-panel')).toBeVisible();
    await expect(page.locator('#xs-split-file-info')).toContainText('시트 2개');
    await expect(page.locator('#xs-sheet-list input[type=checkbox]')).toHaveCount(2);
    await page.click('#xs-split-run');
    const { buffer, name } = await captureDownload(page, () => page.click('#xs-split-download'));
    expect(name).toBe('장부-시트분리.zip');
    const zip = await JSZip.loadAsync(buffer);
    const files = Object.keys(zip.files).sort();
    expect(files).toEqual(['장부-매출.csv', '장부-재고.csv']);
    const csv = await zip.file('장부-매출.csv')?.async('uint8array');
    expect(Array.from(csv?.slice(0, 3) ?? [])).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(csv?.slice(3));
    expect(text).toContain('날짜,금액');
    expect(text).toContain('1월,100');
  });

  test('시트 하나만 골라 XLSX로 나누면 파일 하나를 바로 받는다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', {
      name: '장부.xlsx',
      mimeType: xlsxMime,
      buffer: workbook({
        매출: [
          ['날짜', '금액'],
          ['1월', 100],
        ],
        재고: [
          ['품목', '수량'],
          ['펜', 5],
        ],
      }),
    });
    await page.locator('#xs-sheet-list input[data-sheet="재고"]').uncheck();
    await page.selectOption('#xs-format', 'xlsx');
    await page.click('#xs-split-run');
    const { buffer, name } = await captureDownload(page, () => page.click('#xs-split-download'));
    expect(name).toBe('장부-매출.xlsx');
    const back = XLSX.read(buffer, { type: 'buffer' });
    expect(back.SheetNames).toEqual(['매출']);
  });

  test('여러 파일의 시트를 그대로 모으고 중복 이름을 바꾼다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', [
      {
        name: 'a.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({
          매출: [
            ['날짜', '금액'],
            ['1월', 100],
          ],
          공통: [['x'], ['1']],
        }),
      },
      {
        name: 'b.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({
          매출: [
            ['날짜', '금액'],
            ['2월', 200],
          ],
          비고: [['메모'], ['확인']],
        }),
      },
    ]);
    await expect(page.locator('#xs-panel-merge')).toBeVisible();
    await expect(page.locator('#xs-merge-files li')).toHaveCount(2);
    await page.click('#xs-merge-run');
    const { buffer, name } = await captureDownload(page, () => page.click('#xs-merge-download'));
    expect(name).toBe('합친시트.xlsx');
    const merged = XLSX.read(buffer, { type: 'buffer' });
    expect(merged.SheetNames).toEqual(['매출', '공통', '매출_2', '비고']);
  });

  test('첫 시트 데이터를 헤더 한 번만 남기고 이어 붙인다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', [
      {
        name: '1월.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({
          표: [
            ['이름', '점수'],
            ['가', 1],
          ],
        }),
      },
      {
        name: '2월.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({
          표: [
            ['이름', '점수'],
            ['나', 2],
          ],
        }),
      },
    ]);
    await page.selectOption('#xs-merge-mode', 'append');
    await expect(page.locator('#xs-header-wrap')).toBeVisible();
    await page.click('#xs-merge-run');
    const { buffer } = await captureDownload(page, () => page.click('#xs-merge-download'));
    const merged = XLSX.read(buffer, { type: 'buffer' });
    expect(merged.SheetNames).toEqual(['합친표']);
    const rows = XLSX.utils.sheet_to_json<string[]>(merged.Sheets['합친표'] ?? {}, { header: 1 });
    expect(rows).toEqual([
      ['이름', '점수'],
      ['가', 1],
      ['나', 2],
    ]);
  });

  test('파일이 여러 개면 나누기 탭에서 파일을 고를 수 있다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', [
      {
        name: 'a.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({ 매출: [['a'], ['1']] }),
      },
      {
        name: 'b.xlsx',
        mimeType: xlsxMime,
        buffer: workbook({ 재고: [['b'], ['2']] }),
      },
    ]);
    await expect(page.locator('#xs-panel-merge')).toBeVisible();
    await page.click('#xs-tab-split');
    await expect(page.locator('#xs-file-select-wrap')).toBeVisible();
    await expect(page.locator('#xs-file-select option')).toHaveCount(2);
    await page.selectOption('#xs-file-select', '1');
    await expect(page.locator('#xs-sheet-list')).toContainText('재고');
  });

  test('엑셀이 아닌 파일은 안내하고 패널을 열지 않는다', async ({ page }) => {
    await page.goto('/tools/xlsx-sheets/');
    await page.setInputFiles('#xs-input', {
      name: 'bad.xlsx',
      mimeType: xlsxMime,
      buffer: Buffer.from('not an excel file'),
    });
    await expect(page.locator('#xs-error')).toContainText('bad.xlsx');
    await expect(page.locator('#xs-panel')).toBeHidden();
  });
});
