import { expect, test } from '@playwright/test';

test.describe('연차휴가 계산기', () => {
  test('3년째 근로를 마치면 16일, 다음 해도 16일', async ({ page }) => {
    await page.goto('/tools/annual-leave/');
    await page.fill('#al-ref', '2026-12-22');
    await page.fill('#al-hire', '2023-03-02');
    await expect(page.locator('#al-service')).toHaveText('3년 9개월 21일');
    await expect(page.locator('#al-active')).toHaveText('16일');
    await expect(page.locator('#al-total')).toHaveText('57일');
    await expect(page.locator('#al-next')).toHaveText('2027. 3. 2. +16일');
    await expect(page.locator('#al-rows tr[data-state="사용 가능"]')).toHaveCount(1);
  });

  test('딱 1년 일하고 퇴사하면 11일', async ({ page }) => {
    await page.goto('/tools/annual-leave/');
    await page.fill('#al-hire', '2026-01-01');
    await page.fill('#al-ref', '2026-12-31');
    await expect(page.locator('#al-total')).toHaveText('11일');
    await expect(page.locator('#al-rows tr')).toHaveCount(11 + 4);
    await expect(page.locator('#al-rows tr[data-state="예정"]').first()).toContainText('1년 근로');
  });

  test('기준일이 입사일보다 앞이면 알려 준다', async ({ page }) => {
    await page.goto('/tools/annual-leave/');
    await page.fill('#al-hire', '2026-05-01');
    await page.fill('#al-ref', '2026-04-30');
    await expect(page.locator('#al-error')).toBeVisible();
    await expect(page.locator('#al-total')).toHaveText('-');
  });
});
