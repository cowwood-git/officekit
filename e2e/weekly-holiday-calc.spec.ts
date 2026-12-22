import { expect, test } from '@playwright/test';

test.describe('주휴수당 계산기', () => {
  test('2027년 최저임금·주 20시간 개근은 주휴 42,800원', async ({ page }) => {
    await page.goto('/tools/weekly-holiday-calc/');
    await page.selectOption('#wh-year', '2027');
    await expect(page.locator('#wh-wage')).toHaveValue('10,700');
    await page.fill('#wh-hours', '20');
    await expect(page.locator('#wh-weekly')).toHaveText('42,800원');
    await expect(page.locator('#wh-hours-out')).toHaveText('4시간');
    await expect(page.locator('#wh-monthly')).toHaveText('185,976원');
    await expect(page.locator('#wh-total')).toHaveText('256,800원');
    await expect(page.locator('#wh-note')).toContainText('4시간분');
  });

  test('15시간 미만은 0원이고 15시간부터 3시간분이 생긴다', async ({ page }) => {
    await page.goto('/tools/weekly-holiday-calc/');
    await page.selectOption('#wh-year', '2026');
    await page.fill('#wh-hours', '14');
    await expect(page.locator('#wh-weekly')).toHaveText('0원');
    await expect(page.locator('#wh-hours-out')).toHaveText('0시간');
    await expect(page.locator('#wh-note')).toContainText('15시간 미만');

    await page.fill('#wh-hours', '15');
    await expect(page.locator('#wh-weekly')).toHaveText('30,960원');
    await expect(page.locator('#wh-hours-out')).toHaveText('3시간');
    await expect(page.locator('#wh-monthly')).toHaveText('134,529원');
    await expect(page.locator('#wh-total')).toHaveText('185,760원');
  });

  test('개근하지 않으면 주휴수당만 0원이 된다', async ({ page }) => {
    await page.goto('/tools/weekly-holiday-calc/');
    await page.selectOption('#wh-year', '2027');
    await page.fill('#wh-hours', '20');
    await page.uncheck('#wh-attended');
    await expect(page.locator('#wh-weekly')).toHaveText('0원');
    await expect(page.locator('#wh-total')).toHaveText('214,000원');
    await expect(page.locator('#wh-note')).toContainText('개근');
  });

  test('40시간을 넘으면 8시간 상한과 시급 직접 입력을 반영한다', async ({ page }) => {
    await page.goto('/tools/weekly-holiday-calc/');
    await page.selectOption('#wh-year', '2027');
    await page.fill('#wh-hours', '45');
    await expect(page.locator('#wh-hours-out')).toHaveText('8시간');
    await expect(page.locator('#wh-weekly')).toHaveText('85,600원');
    await expect(page.locator('#wh-note')).toContainText('40시간');

    await page.fill('#wh-hours', '20');
    await page.fill('#wh-wage', '10000');
    await expect(page.locator('#wh-year')).toHaveValue('custom');
    await expect(page.locator('#wh-weekly')).toHaveText('40,000원');
    await expect(page.locator('#wh-monthly')).toHaveText('173,810원');
  });

  test('처음부터는 기본값(주 20시간·개근)으로 되돌린다', async ({ page }) => {
    await page.goto('/tools/weekly-holiday-calc/');
    await page.fill('#wh-hours', '10');
    await page.uncheck('#wh-attended');
    await expect(page.locator('#wh-weekly')).toHaveText('0원');
    await page.click('#wh-reset');
    await expect(page.locator('#wh-hours')).toHaveValue('20');
    await expect(page.locator('#wh-attended')).toBeChecked();
    await expect(page.locator('#wh-weekly')).not.toHaveText('0원');
  });
});
