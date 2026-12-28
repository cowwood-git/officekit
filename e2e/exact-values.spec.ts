import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { captureDownload, fixture } from './fixtures';

test.describe('넣은 값이 그대로 나온다', () => {
  test('JSON 정리: 긴 번호의 끝자리가 바뀌지 않는다', async ({ page }) => {
    await page.goto('/tools/json-tools/');
    await page.locator('textarea').first().fill('{"id":12345678901234567890,"price":1.50}');
    await expect
      .poll(() =>
        page
          .locator('textarea')
          .evaluateAll((all) => all.map((t) => (t as HTMLTextAreaElement).value)),
      )
      .toContain('{\n  "id": 12345678901234567890,\n  "price": 1.50\n}');
  });

  test('JSON → CSV: 13자리 시각이 1.7E+12로 바뀌지 않는다', async ({ page }) => {
    await page.goto('/tools/csv-json/');
    await page.locator('#cj-modes [data-mode="json2csv"]').click();
    await page.fill('#cj-source', '[{"t":1735430000123,"ok":true}]');
    await page.click('#cj-convert');
    await expect(page.locator('#cj-output')).toHaveValue('t,ok\n1735430000123,true');
  });

  test('DPI 변경: 이름이 같은 사진 두 장이 모두 ZIP에 담긴다', async ({ page }) => {
    await page.goto('/tools/image-dpi/');
    const input = page.locator('#id-input');
    await input.setInputFiles(fixture('big.jpg'));
    await expect(page.locator('#id-rows tr')).toHaveCount(1);
    await input.setInputFiles(fixture('big.jpg'));
    await expect(page.locator('#id-rows tr')).toHaveCount(2);
    await page.click('#id-apply');
    const { buffer } = await captureDownload(page, () => page.click('#id-download'));
    expect(Object.keys((await JSZip.loadAsync(buffer)).files)).toHaveLength(2);
  });
});
