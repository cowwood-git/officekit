import { expect, test } from '@playwright/test';

test.describe('도구 준비 게이트', () => {
  test('준비가 끝나기 전에는 본문을 비활성화하고, 끝나면 연다', async ({ page }) => {
    // 스크립트를 붙잡아 두어 «준비 전» 상태를 확실히 본다(빠른 PC에서는 곧바로 열린다).
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/*.js', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/tools/pdf-merge/', { waitUntil: 'commit' });
    const body = page.locator('[data-tool-body]');

    await expect(body).toHaveClass(/is-loading/);
    await expect(body).toHaveAttribute('aria-busy', 'true');
    await expect(body).toHaveJSProperty('inert', true);
    release();

    await expect(body).not.toHaveClass(/is-loading/, { timeout: 5000 });
    await expect(body).not.toHaveAttribute('aria-busy');
    await expect(body).toHaveJSProperty('inert', false);
    await expect(page.locator('[data-tool-loading-status]')).toHaveText('도구 준비 완료');
  });
});
