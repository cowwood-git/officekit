import { expect, test } from '@playwright/test';

test.describe('연장·야간·휴일수당 계산기', () => {
  test('시급 10,320원으로 연장·휴일·야간 가산을 겹쳐 계산한다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.fill('#ot-ext', '2');
    await page.fill('#ot-night-ext', '1');
    await page.fill('#ot-hol', '10');
    await page.fill('#ot-night-hol', '2');
    await page.fill('#ot-night-normal', '1');
    await expect(page.locator('#ot-ext-out')).toHaveText('36,120원');
    await expect(page.locator('#ot-hol-out')).toHaveText('175,440원');
    await expect(page.locator('#ot-night-out')).toHaveText('5,160원');
    await expect(page.locator('#ot-total')).toHaveText('216,720원');
    await expect(page.locator('#ot-lines tr')).toHaveCount(6);
    await expect(page.locator('#ot-lines tr[data-line="ext-night"]')).toContainText('2배');
    await expect(page.locator('#ot-lines tr[data-line="holiday-over"]')).toContainText('41,280원');
    await expect(page.locator('#ot-lines tr[data-line="holiday-night"]')).toContainText('0.5배');
  });

  test('월급을 209시간으로 나눠 시급을 환산한다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.selectOption('#ot-mode', 'monthly');
    await expect(page.locator('#ot-wage-label')).toHaveText('월급(세전)');
    await page.fill('#ot-wage', '3000000');
    await page.fill('#ot-ext', '1');
    await expect(page.locator('#ot-total')).toHaveText('21,531원');
    await expect(page.locator('#ot-note')).toContainText('209시간');
  });

  test('상시 5명 미만은 가산 없이 100%만 계산한다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.fill('#ot-ext', '2');
    await page.fill('#ot-night-ext', '2');
    await page.fill('#ot-hol', '10');
    await page.fill('#ot-night-hol', '2');
    await page.uncheck('#ot-five');
    await expect(page.locator('#ot-ext-out')).toHaveText('20,640원');
    await expect(page.locator('#ot-hol-out')).toHaveText('103,200원');
    await expect(page.locator('#ot-night-out')).toHaveText('0원');
    await expect(page.locator('#ot-total')).toHaveText('123,840원');
    await expect(page.locator('#ot-lines tr')).toHaveCount(2);
    await expect(page.locator('#ot-note')).toContainText('5명 미만');
  });

  test('휴일 8시간 이내와 연장 12시간 초과 경고를 안내한다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.fill('#ot-hol', '8');
    await expect(page.locator('#ot-hol-out')).toHaveText('123,840원');
    await expect(page.locator('#ot-note')).toContainText('8시간 이내');

    await page.fill('#ot-hol', '');
    await page.fill('#ot-ext', '13');
    await expect(page.locator('#ot-note')).toContainText('주 12시간');
  });

  test('야간 시간이 원래 근로시간보다 크면 알려 준다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.fill('#ot-ext', '1');
    await page.fill('#ot-night-ext', '2');
    await expect(page.locator('#ot-error')).toContainText('연장근로 시간보다');
    await expect(page.locator('#ot-total')).toHaveText('-');

    await page.fill('#ot-ext', '');
    await page.fill('#ot-night-ext', '');
    await page.fill('#ot-hol', '4');
    await page.fill('#ot-night-hol', '5');
    await expect(page.locator('#ot-error')).toContainText('휴일근로 시간보다');
  });

  test('처음부터는 기본값으로 되돌린다', async ({ page }) => {
    await page.goto('/tools/overtime-pay/');
    await page.selectOption('#ot-mode', 'monthly');
    await page.fill('#ot-wage', '3000000');
    await page.fill('#ot-ext', '1');
    await expect(page.locator('#ot-total')).not.toHaveText('-');
    await page.click('#ot-reset');
    await expect(page.locator('#ot-mode')).toHaveValue('hourly');
    await expect(page.locator('#ot-wage')).toHaveValue('10,320');
    await expect(page.locator('#ot-ext')).toHaveValue('');
    await expect(page.locator('#ot-total')).toHaveText('-');
    await expect(page.locator('#ot-five')).toBeChecked();
  });
});
