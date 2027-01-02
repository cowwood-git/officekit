import { expect, test } from '@playwright/test';

test.describe('월급 실수령액 계산기', () => {
  test('월 300만 원·1인은 2,615,380원을 받는다(2027년 요율)', async ({ page }) => {
    await page.goto('/tools/net-pay/');
    await page.selectOption('#np-year', '2027');
    await page.fill('#np-gross', '3,000,000');
    await expect(page.locator('#np-net')).toHaveText('2,615,380원');
    await expect(page.locator('#np-insurance')).toHaveText('302,840원');
    await expect(page.locator('#np-tax')).toHaveText('81,780원');
    await expect(page.locator('[data-line="pension"]')).toHaveText('150,000원');
    await expect(page.locator('[data-line="income"]')).toHaveText('74,350원');
  });

  test('비과세·가족·자녀를 반영하고 잘못된 자녀 수는 안내한다', async ({ page }) => {
    await page.goto('/tools/net-pay/');
    await page.selectOption('#np-year', '2027');
    await page.fill('#np-gross', '3200000');
    await page.fill('#np-nontax', '200000');
    await page.fill('#np-family', '3');
    await page.fill('#np-children', '1');
    // 31,940 − 20,830 = 11,110
    await expect(page.locator('[data-line="income"]')).toHaveText('11,110원');
    await expect(page.locator('[data-line="local"]')).toHaveText('1,110원');
    await page.fill('#np-family', '1');
    await expect(page.locator('#np-error')).toBeVisible();
    await expect(page.locator('#np-net')).toHaveText('-');
  });

  test('처음부터는 입력을 비운다', async ({ page }) => {
    await page.goto('/tools/net-pay/');
    await page.fill('#np-gross', '3000000');
    await expect(page.locator('#np-net')).not.toHaveText('-');
    await page.click('#np-reset');
    await expect(page.locator('#np-gross')).toHaveValue('');
    await expect(page.locator('#np-net')).toHaveText('-');
  });
});
