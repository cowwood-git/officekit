import { expect, test } from '@playwright/test';

test.describe('퇴직금 계산기', () => {
  test('가이드 예시와 같은 9,900,000원', async ({ page }) => {
    await page.goto('/tools/severance-calc/');
    await page.fill('#sv-hire', '2023-03-02');
    await page.fill('#sv-last', '2026-02-28');
    await page.fill('#sv-monthly', '3,000,000');
    await page.click('#sv-fill');
    await expect(page.locator('#sv-wages')).toHaveValue('9,000,000');
    await page.fill('#sv-bonus', '3600000');
    await expect(page.locator('#sv-amount')).toHaveText('9,900,000원');
    await expect(page.locator('#sv-daily')).toHaveText('110,000원');
    await expect(page.locator('#sv-service')).toHaveText('1,095일');
    await expect(page.locator('#sv-payby')).toHaveText('2026. 3. 15.');
    await expect(page.locator('#sv-steps li')).toHaveCount(5);
  });

  test('1년 미만이면 대상 아님', async ({ page }) => {
    await page.goto('/tools/severance-calc/');
    await page.fill('#sv-hire', '2026-01-02');
    await page.fill('#sv-last', '2026-12-31');
    await page.fill('#sv-wages', '9000000');
    await expect(page.locator('#sv-amount')).toHaveText('대상 아님');
  });

  test('통상임금이 더 크면 통상임금으로 계산', async ({ page }) => {
    await page.goto('/tools/severance-calc/');
    await page.fill('#sv-hire', '2023-03-02');
    await page.fill('#sv-last', '2026-02-28');
    await page.fill('#sv-wages', '6300000');
    await page.fill('#sv-ordinary', '100000');
    await expect(page.locator('#sv-amount')).toHaveText('9,000,000원');
    await expect(page.locator('#sv-note')).toContainText('통상임금');
  });
});
