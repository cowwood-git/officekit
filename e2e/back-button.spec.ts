import { expect, type Page, test } from '@playwright/test';
import { fixture } from './fixtures';

/**
 * 사파리·크롬이 «뒤로»에 대비해 화면을 보관했다가 되살리는 상황을 흉내 낸다.
 * (시험용 크롬은 이 보관을 지원하지 않아 같은 신호를 직접 보낸다.)
 */
const leaveAndComeBack = (page: Page) =>
  page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });

const linkWorks = (page: Page, selector: string) =>
  page.locator(selector).evaluate(async (link) => {
    try {
      return (await fetch((link as HTMLAnchorElement).href)).ok;
    } catch {
      return false;
    }
  });

test.describe('다른 화면에 갔다가 «뒤로» 돌아오기', () => {
  test('이미지 합치기: 만들어 둔 결과를 그대로 내려받을 수 있다', async ({ page }) => {
    await page.goto('/tools/image-merge/');
    await page.locator('#im-input').setInputFiles([fixture('big.jpg'), fixture('exif.jpg')]);
    await page.locator('#im-apply').click();
    await expect(page.locator('#im-result')).toBeVisible();
    await leaveAndComeBack(page);
    await expect(page.locator('#im-result')).toBeVisible();
    expect(await linkWorks(page, '#im-download')).toBe(true);
  });

  test('이미지 합치기: 품질을 바꾸면 옛 결과를 치운다', async ({ page }) => {
    await page.goto('/tools/image-merge/');
    await page.locator('#im-input').setInputFiles([fixture('big.jpg'), fixture('exif.jpg')]);
    await page.locator('#im-apply').click();
    await expect(page.locator('#im-result')).toBeVisible();
    await page.locator('#im-quality').fill('0.6');
    await expect(page.locator('#im-result')).toBeHidden();
  });

  test('PDF 나누기: 열어 둔 PDF가 남아 있다', async ({ page }) => {
    await page.goto('/tools/pdf-split/');
    const body = page.locator('[data-tool-body]');
    await body.locator('input[type=file]').first().setInputFiles(fixture('pages.pdf'));
    await expect(body).toContainText('pages.pdf');
    const before = await body.innerText();
    await leaveAndComeBack(page);
    expect(await body.innerText()).toBe(before);
  });
});
