import { expect, test } from '@playwright/test';

test.describe('한영 타자 변환기', () => {
  test('영타를 한타로 바꾸고 방향을 알려 준다', async ({ page }) => {
    await page.goto('/tools/korean-ime-convert/');
    await page.fill('#ki-input', 'dkssudgktpdy');
    await expect(page.locator('#ki-output')).toHaveValue('안녕하세요');
    await expect(page.locator('#ki-resolved')).toHaveText('영타 → 한타');

    await page.fill('#ki-input', 'rhoscksgdk');
    await expect(page.locator('#ki-output')).toHaveValue('괜찮아');
    await page.fill('#ki-input', 'rkqtl');
    await expect(page.locator('#ki-output')).toHaveValue('갑시');
  });

  test('한타를 영타로 바꾸고 방향을 직접 고를 수 있다', async ({ page }) => {
    await page.goto('/tools/korean-ime-convert/');
    await page.selectOption('#ki-direction', 'ko-en');
    await page.fill('#ki-input', '값이');
    await expect(page.locator('#ki-output')).toHaveValue('rkqtdl');
    await expect(page.locator('#ki-resolved')).toHaveText('한타 → 영타');

    await page.selectOption('#ki-direction', 'en-ko');
    await page.fill('#ki-input', 'Rk');
    await expect(page.locator('#ki-output')).toHaveValue('까');
  });

  test('섞인 글은 자동으로 한글만 영타로 바꾼다', async ({ page }) => {
    await page.goto('/tools/korean-ime-convert/');
    await page.fill('#ki-input', 'I love ㅛㅐㅕ');
    await expect(page.locator('#ki-output')).toHaveValue('I love you');
  });

  test('결과를 입력으로 옮기고 지우기를 한다', async ({ page }) => {
    await page.goto('/tools/korean-ime-convert/');
    await page.fill('#ki-input', 'dkssud');
    await expect(page.locator('#ki-output')).toHaveValue('안녕');
    await page.click('#ki-swap');
    await expect(page.locator('#ki-input')).toHaveValue('안녕');
    await expect(page.locator('#ki-output')).toHaveValue('dkssud');
    await expect(page.locator('#ki-status')).toContainText('옮겼습니다');

    await page.click('#ki-clear');
    await expect(page.locator('#ki-input')).toHaveValue('');
    await expect(page.locator('#ki-output')).toHaveValue('');
  });
});
