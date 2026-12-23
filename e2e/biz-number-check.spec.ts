import { expect, test } from '@playwright/test';

test.describe('사업자등록번호 검증기', () => {
  test('여러 번호의 정상·체크섬 오류·0·9자리를 구분한다', async ({ page }) => {
    await page.goto('/tools/biz-number-check/');
    await page.fill('#bz-input', '123-45-67891\n123-45-67890\n000-00-00000\n123456789');
    await expect(page.locator('#bz-total')).toHaveText('4개');
    await expect(page.locator('#bz-valid')).toHaveText('1개');
    await expect(page.locator('#bz-invalid')).toHaveText('3개');
    const rows = page.locator('#bz-rows tr');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText('123-45-67891');
    await expect(rows.nth(0)).toContainText('정상');
    await expect(rows.nth(1)).toContainText('마지막 숫자는 1입니다');
    await expect(rows.nth(2)).toContainText('모두 0');
    await expect(rows.nth(3)).toContainText('마지막 검증번호는 1입니다');
  });

  test('하이픈 없이 넣어도 형식을 맞춰 준다', async ({ page }) => {
    await page.goto('/tools/biz-number-check/');
    await page.fill('#bz-input', '2208162517, 124 81 00998');
    await expect(page.locator('#bz-valid')).toHaveText('2개');
    await expect(page.locator('#bz-invalid')).toHaveText('0개');
    await expect(page.locator('#bz-rows tr').nth(0)).toContainText('220-81-62517');
    await expect(page.locator('#bz-rows tr').nth(1)).toContainText('124-81-00998');
  });

  test('지우면 결과를 비운다', async ({ page }) => {
    await page.goto('/tools/biz-number-check/');
    await page.fill('#bz-input', '123-45-67891');
    await expect(page.locator('#bz-total')).toHaveText('1개');
    await page.click('#bz-clear');
    await expect(page.locator('#bz-input')).toHaveValue('');
    await expect(page.locator('#bz-total')).toHaveText('-');
    await expect(page.locator('#bz-rows tr')).toHaveCount(0);
  });
});
