import { expect, test } from '@playwright/test';
import { captureDownload } from './fixtures';

const sample = '이름,금액\n홍길동,1000\n';

test.describe('CSV 인코딩 변환', () => {
  test('UTF-8 파일을 자동 감지하고 BOM 있는 UTF-8로 내려받는다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', {
      name: '매출.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(sample, 'utf8'),
    });
    await expect(page.locator('#ce-panel')).toBeVisible();
    await expect(page.locator('#ce-detected')).toHaveText('UTF-8');
    await expect(page.locator('#ce-preview')).toContainText('홍길동,1000');
    await expect(page.locator('#ce-target')).toHaveValue('utf-8-bom');

    const { buffer, name } = await captureDownload(page, () => page.click('#ce-download'));
    expect(name).toBe('매출-utf-8-bom.csv');
    expect(Array.from(buffer.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(buffer.subarray(3).toString('utf8')).toBe(sample);
  });

  test('UTF-8을 EUC-KR(CP949) 바이트로 바꾼다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', {
      name: '가나.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('가,나\n', 'utf8'),
    });
    await page.selectOption('#ce-target', 'euc-kr');
    const { buffer, name } = await captureDownload(page, () => page.click('#ce-download'));
    expect(name).toBe('가나-euc-kr.csv');
    expect(Array.from(buffer)).toEqual([0xb0, 0xa1, 0x2c, 0xb3, 0xaa, 0x0a]);
  });

  test('CP949 파일을 자동 감지해 UTF-8로 바꾼다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', {
      name: 'old.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from([0xb0, 0xa1, 0x2c, 0xb3, 0xaa, 0x0a]),
    });
    await expect(page.locator('#ce-detected')).toHaveText('EUC-KR (CP949)');
    await expect(page.locator('#ce-preview')).toContainText('가,나');
    await page.selectOption('#ce-target', 'utf-8');
    const { buffer, name } = await captureDownload(page, () => page.click('#ce-download'));
    expect(name).toBe('old-utf-8.csv');
    expect(buffer.toString('utf8')).toBe('가,나\n');
  });

  test('CP949로 표현할 수 없는 이모지는 안내하고 내려받기를 막는다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', {
      name: 'emoji.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('이름😀\n', 'utf8'),
    });
    await page.selectOption('#ce-target', 'euc-kr');
    await expect(page.locator('#ce-error')).toBeVisible();
    await expect(page.locator('#ce-error')).toContainText('😀');
    await expect(page.locator('#ce-download')).toBeHidden();
  });

  test('다른 파일을 누르면 패널을 닫는다', async ({ page }) => {
    await page.goto('/tools/csv-encoding/');
    await page.setInputFiles('#ce-input', {
      name: 'sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(sample, 'utf8'),
    });
    await expect(page.locator('#ce-panel')).toBeVisible();
    await page.click('#ce-clear');
    await expect(page.locator('#ce-panel')).toBeHidden();
  });
});
