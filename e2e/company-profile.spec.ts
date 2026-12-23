import { expect, test } from '@playwright/test';

test.describe('공용 회사 정보 프로필', () => {
  test('견적서에서 저장한 회사 정보를 양식에서 불러온다', async ({ page }) => {
    await page.goto('/tools/quote-generator/');
    await page.fill('#q-supplier-company', '공용회사');
    await page.fill('#q-supplier-biz', '123-45-67891');
    await page.fill('#q-supplier-ceo', '홍길동');
    await page.fill('#q-supplier-address', '서울시 강남구 1');
    await page.fill('#q-supplier-contact', '010-1234-5678');
    await page
      .locator('[data-company-preset]')
      .getByRole('button', { name: '현재 정보 저장' })
      .click();
    await expect(page.locator('[data-company-status]')).toContainText('저장됨: 공용회사');

    await page.goto('/forms/quote/');
    await page.locator('[data-company-preset]').getByRole('button', { name: '불러오기' }).click();
    await expect(page.locator('[data-field="supplierCompany"]')).toHaveValue('공용회사');
    await expect(page.locator('[data-field="supplierBiz"]')).toHaveValue('123-45-67891');
    await expect(page.locator('[data-field="supplierAddress"]')).toHaveValue('서울시 강남구 1');
  });

  test('예전 견적서 저장소에 있던 정보도 읽는다', async ({ page }) => {
    await page.goto('/tools/quote-generator/');
    await page.evaluate(() => {
      localStorage.removeItem('officekit.forms.company.v1');
      localStorage.setItem(
        'officekit-quote-company',
        JSON.stringify({
          company: '옛회사',
          businessNumber: '111-11-11111',
          representative: '김대표',
          address: '부산시',
          contact: '051-111-1111',
        }),
      );
    });
    await page.reload();
    await expect(page.locator('#q-supplier-company')).toHaveValue('옛회사');
    await expect(page.locator('#q-save-company')).toBeChecked();
    await expect(page.locator('[data-company-status]')).toContainText('옛회사');

    await page.goto('/forms/quote/');
    await page.locator('[data-company-preset]').getByRole('button', { name: '불러오기' }).click();
    await expect(page.locator('[data-field="supplierCompany"]')).toHaveValue('옛회사');
  });

  test('견적서에서 저장해도 양식 프로필의 로고는 남는다', async ({ page }) => {
    await page.goto('/tools/quote-generator/');
    await page.evaluate(() => {
      localStorage.setItem(
        'officekit.forms.company.v1',
        JSON.stringify({
          company: '로고회사',
          businessNumber: '',
          representative: '',
          address: '',
          contact: '',
          logo: { src: 'data:image/png;base64,AAAA', width: 120, height: 60 },
          seal: null,
        }),
      );
    });
    await page.reload();
    await expect(page.locator('#q-supplier-company')).toHaveValue('로고회사');
    await page.fill('#q-supplier-company', '새이름');
    await page
      .locator('[data-company-preset]')
      .getByRole('button', { name: '현재 정보 저장' })
      .click();
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('officekit.forms.company.v1') ?? '{}'),
    );
    expect(stored.company).toBe('새이름');
    expect(stored.logo).toEqual({ src: 'data:image/png;base64,AAAA', width: 120, height: 60 });
  });

  test('지우기는 확인을 거쳐 공용 프로필을 지운다', async ({ page }) => {
    await page.goto('/tools/quote-generator/');
    await page.fill('#q-supplier-company', '지울회사');
    await page
      .locator('[data-company-preset]')
      .getByRole('button', { name: '현재 정보 저장' })
      .click();
    await expect(page.locator('[data-company-status]')).toContainText('저장됨: 지울회사');

    await page.locator('[data-company-preset]').getByRole('button', { name: '지우기' }).click();
    await expect(page.locator('[data-confirm-dialog]')).toBeVisible();
    await page.locator('[data-confirm-dialog]').getByRole('button', { name: '계속' }).click();
    await expect(page.locator('[data-company-status]')).toContainText('지웠습니다');

    await page.reload();
    await expect(page.locator('#q-supplier-company')).toHaveValue('');
    await expect(page.locator('#q-save-company')).not.toBeChecked();
    const stored = await page.evaluate(() => localStorage.getItem('officekit.forms.company.v1'));
    expect(stored).toBeNull();
  });
});
