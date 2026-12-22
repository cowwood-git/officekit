import { expect, test } from '@playwright/test';

test.describe('급여 일할계산기', () => {
  test('한 달 전체를 재직하면 세 방식 모두 월급 전액', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-12');
    await page.dispatchEvent('#pp-month', 'change');
    await expect(page.locator('#pp-start')).toHaveValue('2026-12-01');
    await expect(page.locator('#pp-end')).toHaveValue('2026-12-31');
    await page.fill('#pp-salary', '3000000');
    await expect(page.locator('#pp-amount')).toHaveText('3,000,000원');
    await expect(page.locator('#pp-days')).toHaveText('31일 / 31일');
    await expect(page.locator('#pp-diff')).toHaveText('0원');
    await expect(page.locator('#pp-methods tr')).toHaveCount(3);
  });

  test('2026년 12월 15일 입사·주 5일제는 1,645,161원', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-12');
    await page.dispatchEvent('#pp-month', 'change');
    await page.fill('#pp-start', '2026-12-15');
    await page.fill('#pp-salary', '3000000');
    await expect(page.locator('#pp-amount')).toHaveText('1,645,161원');
    await expect(page.locator('#pp-days')).toHaveText('17일 / 31일');
    await expect(page.locator('#pp-paid-days')).toHaveText('15일 / 27일');
    await expect(page.locator('#pp-diff')).toHaveText('54,839원');
    const calendar = page.locator('#pp-methods tr[data-method="calendar"]');
    await expect(calendar).toContainText('3,000,000원 ÷ 31일 × 17일');
    await expect(calendar).toContainText('1,645,161원');
    await expect(page.locator('#pp-methods tr[data-method="paid-days"]')).toContainText(
      '1,666,666원',
    );
    await expect(page.locator('#pp-methods tr[data-method="thirty"]')).toContainText('1,700,000원');
  });

  test('주 6일제는 유급일 기준도 역일 기준과 같다', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-12');
    await page.dispatchEvent('#pp-month', 'change');
    await page.fill('#pp-start', '2026-12-15');
    await page.fill('#pp-salary', '3000000');
    await page.selectOption('#pp-workweek', '6');
    await expect(page.locator('#pp-paid-days')).toHaveText('17일 / 31일');
    const paid = page.locator('#pp-methods tr[data-method="paid-days"]');
    await expect(paid).toContainText('1,645,161원');
  });

  test('2026년 2월은 28일까지, 15일 입사는 1,500,000원', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-02');
    await page.dispatchEvent('#pp-month', 'change');
    await expect(page.locator('#pp-end')).toHaveValue('2026-02-28');
    await page.fill('#pp-start', '2026-02-15');
    await page.fill('#pp-salary', '3000000');
    await expect(page.locator('#pp-amount')).toHaveText('1,500,000원');
    await expect(page.locator('#pp-days')).toHaveText('14일 / 28일');
  });

  test('잘못된 날짜를 알려 준다', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-12');
    await page.dispatchEvent('#pp-month', 'change');
    await page.fill('#pp-salary', '3000000');
    await page.fill('#pp-start', '2026-11-30');
    await expect(page.locator('#pp-error')).toBeVisible();
    await expect(page.locator('#pp-amount')).toHaveText('-');

    await page.fill('#pp-start', '2026-12-20');
    await page.fill('#pp-end', '2026-12-10');
    await expect(page.locator('#pp-error')).toContainText('뒤');
  });

  test('처음부터는 입력을 비우고 기준월을 되돌린다', async ({ page }) => {
    await page.goto('/tools/prorated-pay/');
    await page.fill('#pp-month', '2026-02');
    await page.dispatchEvent('#pp-month', 'change');
    await page.fill('#pp-salary', '2500000');
    await expect(page.locator('#pp-amount')).not.toHaveText('-');
    await page.click('#pp-reset');
    await expect(page.locator('#pp-salary')).toHaveValue('');
    await expect(page.locator('#pp-amount')).toHaveText('-');
    await expect(page.locator('#pp-workweek')).toHaveValue('5');
  });
});
