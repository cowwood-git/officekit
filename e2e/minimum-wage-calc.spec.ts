import { expect, test } from '@playwright/test';

test.describe('최저임금 월급 계산기', () => {
  test('2027년 주 40시간은 월 2,236,300원·209시간', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.selectOption('#mw-year', '2027');
    await page.fill('#mw-hours', '40');
    await expect(page.locator('#mw-hourly')).toHaveText('10,700원');
    await expect(page.locator('#mw-monthly')).toHaveText('2,236,300원');
    await expect(page.locator('#mw-hours-out')).toHaveText('209시간');
    await expect(page.locator('#mw-holiday')).toHaveText('371,952원');
    await expect(page.locator('#mw-note')).toContainText('주휴 8시간');
  });

  test('2026년 주 20시간은 104시간·1,073,280원', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.selectOption('#mw-year', '2026');
    await page.fill('#mw-hours', '20');
    await expect(page.locator('#mw-monthly')).toHaveText('1,073,280원');
    await expect(page.locator('#mw-hours-out')).toHaveText('104시간');
  });

  test('주 14시간은 주휴 없이 61시간·652,700원(2027)', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.selectOption('#mw-year', '2027');
    await page.fill('#mw-hours', '14');
    await expect(page.locator('#mw-hours-out')).toHaveText('61시간');
    await expect(page.locator('#mw-monthly')).toHaveText('652,700원');
    await expect(page.locator('#mw-holiday')).toHaveText('0원');
    await expect(page.locator('#mw-note')).toContainText('15시간 미만');
  });

  test('수습 감액을 적용하면 9,630원·2,012,670원', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.selectOption('#mw-year', '2027');
    await page.check('#mw-probation');
    await expect(page.locator('#mw-hourly')).toHaveText('9,630원');
    await expect(page.locator('#mw-monthly')).toHaveText('2,012,670원');
    await expect(page.locator('#mw-note')).toContainText('감액');
  });

  test('받는 월급이 최저임금 이상인지 비교한다', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.selectOption('#mw-year', '2027');
    await page.fill('#mw-offered', '2200000');
    await expect(page.locator('#mw-check')).toContainText('미달');
    await expect(page.locator('#mw-check')).toContainText('36,300원');

    await page.fill('#mw-offered', '2300000');
    await expect(page.locator('#mw-check')).toContainText('충족');
    await expect(page.locator('#mw-check')).toContainText('63,700원');

    await page.fill('#mw-offered', 'abc');
    await expect(page.locator('#mw-check')).toContainText('숫자로');
  });

  test('처음부터는 기본값으로 되돌린다', async ({ page }) => {
    await page.goto('/tools/minimum-wage-calc/');
    await page.fill('#mw-hours', '20');
    await page.check('#mw-probation');
    await page.fill('#mw-offered', '1000000');
    await page.click('#mw-reset');
    await expect(page.locator('#mw-hours')).toHaveValue('40');
    await expect(page.locator('#mw-probation')).not.toBeChecked();
    await expect(page.locator('#mw-offered')).toHaveValue('');
    await expect(page.locator('#mw-check')).toHaveText('');
  });
});
