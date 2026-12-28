import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { fixture } from './fixtures';

/** 이름이 slow로 시작하는 파일은 읽는 데 1초 걸리게 한다 — 큰 파일을 흉내 낸다. */
const slowRead = () => {
  for (const method of ['arrayBuffer', 'text'] as const) {
    const original = Blob.prototype[method] as () => Promise<never>;
    Blob.prototype[method] = async function (this: Blob) {
      if (this instanceof File && this.name.startsWith('slow')) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      return original.call(this);
    };
  }
};

const cases = [
  ['csv-stats', 'sample.csv', 'text/csv'],
  ['csv-table', 'sample.csv', 'text/csv'],
  ['sheet-viewer', 'sample.xlsx', ''],
  ['pdf-split', 'pages.pdf', 'application/pdf'],
  ['pdf-text', 'pages.pdf', 'application/pdf'],
  ['pdf-viewer', 'pages.pdf', 'application/pdf'],
] as const;

test.describe('파일을 잘못 고르고 바로 다시 고르기', () => {
  for (const [tool, source, mimeType] of cases) {
    test(`${tool}: 늦게 열린 앞 파일이 나중 파일을 덮어쓰지 않는다`, async ({ page }) => {
      await page.addInitScript(slowRead);
      await page.goto(`/tools/${tool}/`);
      const buffer = readFileSync(fixture(source));
      const extension = source.split('.').pop();
      const input = page.locator('[data-tool-body] input[type=file]').first();
      await input.setInputFiles({ name: `slow.${extension}`, mimeType, buffer });
      await input.setInputFiles({ name: `right.${extension}`, mimeType, buffer });
      const body = page.locator('[data-tool-body]');
      await page.waitForTimeout(2500);
      await expect(body).toContainText(`right.${extension}`);
      await expect(body).not.toContainText(`slow.${extension}`);
    });
  }
});
