import { expect, test } from '@playwright/test';
import { fixture } from './fixtures';

test.describe('설정을 바꾸면 옛 결과를 치운다', () => {
  test('라벨: 주소를 고치거나 줄을 지우면 옛 PDF를 내려받을 수 없다', async ({ page }) => {
    await page.goto('/tools/label-print/');
    const body = page.locator('[data-tool-body]');
    const download = body.locator('[id$="-result"] a[download]');
    const make = body.locator('#lp-generate');
    await make.click();
    await expect(download).toBeVisible();
    await body.locator('[data-field="name"]').first().fill('새 이름');
    await expect(download).toBeHidden();
    await make.click();
    await expect(download).toBeVisible();
    await body.locator('[data-remove]').first().click();
    await expect(download).toBeHidden();
  });

  test('이미지 → PDF: 용지를 바꾸면 옛 PDF가 사라진다', async ({ page }) => {
    await page.goto('/tools/jpg-to-pdf/');
    await page.locator('#img-input').setInputFiles(fixture('big.jpg'));
    await page.locator('#img-make').click();
    const download = page.locator('#img-result a[download]');
    await expect(download).toBeVisible();
    await page.locator('#img-page-mode').selectOption('image');
    await expect(download).toBeHidden();
  });

  test('PDF 정보: 만든 뒤 제목을 바로 고치면 옛 파일이 남지 않는다', async ({ page }) => {
    await page.goto('/tools/pdf-metadata/');
    const body = page.locator('[data-tool-body]');
    await body.locator('input[type=file]').first().setInputFiles(fixture('pages.pdf'));
    await page.locator('#pm-title').fill('첫 제목');
    await body.locator('button.btn-primary, #pm-apply').first().click();
    const download = page.locator('#pm-result a[download]');
    await expect(download).toBeVisible();
    await page.locator('#pm-title').fill('둘째 제목');
    await expect(download).toBeHidden();
  });

  test('PDF 암호: 암호를 고치면 옛 암호로 잠근 파일이 남지 않는다', async ({ page }) => {
    await page.goto('/tools/pdf-protect/');
    await page.locator('#pp-input').setInputFiles(fixture('pages.pdf'));
    await page.locator('#pp-password').fill('first-pass-1');
    await page.locator('#pp-confirm').fill('first-pass-1');
    await page.locator('#pp-apply').click();
    const download = page.locator('#pp-download');
    await expect(download).toBeVisible();
    // 암호를 눈으로 확인하는 것만으로는 결과가 사라지지 않는다.
    await page.locator('#pp-show').check();
    await expect(download).toBeVisible();
    await page.locator('#pp-password').fill('second-pass-2');
    await expect(download).toBeHidden();
  });

  test('PDF 서식: 값을 고치면 옛 파일이 남지 않는다', async ({ page }) => {
    await page.goto('/tools/pdf-form-fill/');
    await page.locator('#pf-input').setInputFiles(fixture('form.pdf'));
    const field = page.locator('#pf-fields input[type=text], #pf-fields textarea').first();
    await field.fill('첫 값');
    await page.locator('#pf-apply').click();
    const download = page.locator('#pf-download');
    await expect(download).toBeVisible();
    await page.locator('#pf-filter').fill('a');
    await expect(download).toBeVisible();
    await page.locator('#pf-filter').fill('');
    await field.fill('둘째 값');
    await expect(download).toBeHidden();
  });

  test('CSV → JSON: 원본을 고치면 옛 결과를 치우고, 결과를 고치면 고친 글을 받는다', async ({
    page,
  }) => {
    await page.goto('/tools/csv-json/');
    await page.fill('#cj-source', 'a,b\n1,2');
    await page.click('#cj-convert');
    const download = page.locator('#cj-download');
    await expect(download).toBeVisible();
    await page.fill('#cj-output', '{"고침":true}');
    const saved = await download.evaluate(async (link) =>
      (await fetch((link as HTMLAnchorElement).href)).text(),
    );
    expect(saved).toBe('{"고침":true}');
    await page.fill('#cj-source', 'a,b\n3,4');
    await expect(download).toBeHidden();
    await expect(page.locator('#cj-output')).toHaveValue('');
  });
});
