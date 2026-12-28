import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { extractPdfText } from './pdf-text';

test.describe('견적서 양식', () => {
  test('예시를 채우면 줄별 금액과 합계가 계산되고 미리보기가 바뀐다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await expect(page.getByRole('heading', { name: '견적서 양식' })).toBeVisible();

    await page.getByRole('button', { name: '예시 채우기' }).click();
    await expect(page.locator('[data-field="supplierCompany"]')).toHaveValue('옷깃');
    await expect(page.locator('[data-field="buyerCompany"]')).toHaveValue('거래처 주식회사');
    await expect(page.locator('[data-row]')).toHaveCount(2);
    await expect(page.locator('[data-row-computed="amount"]').first()).toHaveText('1,000,000원');
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,210,000원');

    const preview = page.locator('[data-preview-stage] svg');
    await expect(preview).toContainText('견적서');
    await expect(preview).toContainText('웹사이트 디자인');
    await expect(preview).toContainText('1,210,000원');
  });

  test('부가세 표시 안 함 — 미리보기와 PDF에 부가세·공급가액이 없다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();
    const preview = page.locator('[data-preview-stage] svg');
    await expect(preview).toContainText('1,210,000원');
    await expect(preview).toContainText('공급가액');

    await page.locator('[data-field="noVat"]').check();
    await expect(page.locator('[data-field="vatMode"]')).toBeHidden();
    await expect(preview).toContainText('1,100,000원');
    await expect(preview).not.toContainText('부가세');
    await expect(preview).not.toContainText('공급가액');
    await expect(preview).not.toContainText('1,210,000원');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PDF 만들기' }).click();
    const path = await (await downloadPromise).path();
    expect(path).toBeTruthy();
    if (!path) return;
    const text = (await extractPdfText(await readFile(path))).join('\n');
    expect(text).toContain('1,100,000');
    expect(text).not.toContain('부가세');
    expect(text).not.toContain('공급가액');

    // 다시 끄면 부가세 별도로 돌아온다.
    await page.locator('[data-field="noVat"]').uncheck();
    await expect(page.locator('[data-field="vatMode"]')).toBeVisible();
    await expect(preview).toContainText('1,210,000원');
  });

  test('단가에 -를 붙이면 할인 줄이 되어 합계에서 빠진다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();

    await page.click('[data-row-add]');
    const last = page.locator('[data-row]').last();
    await last.locator('[data-row-field="name"]').fill('할인');
    await last.locator('[data-row-field="quantity"]').fill('1');
    const price = last.locator('[data-row-field="unitPrice"]');
    await expect(price).not.toHaveAttribute('inputmode', 'numeric');
    await price.fill('-100000');
    await price.blur();

    await expect(price).toHaveValue('-100,000');
    await expect(last.locator('[data-row-computed="amount"]')).toHaveText('-100,000원');
    // 1,100,000 - 100,000 = 1,000,000 + 부가세 100,000
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,100,000원');
    await expect(page.locator('[data-preview-stage] svg')).toContainText('-100,000원');
  });

  test('손잡이를 끌거나 방향키로 품목 순서를 바꾼다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();
    await page.click('[data-row-add]');
    await page.locator('[data-row]').last().locator('[data-row-field="name"]').fill('셋째');
    const names = page.locator('[data-row-field="name"]');
    const nameValues = () =>
      names.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
    await expect.poll(nameValues).toEqual(['웹사이트 디자인', '유지보수', '셋째']);

    // 셋째 줄 손잡이를 첫 줄 위로 끈다.
    const handle = page.locator('[data-row]').nth(2).locator('[data-row-handle]');
    // 손잡이에 올라가(스크롤·안정·가림 없음 대기) 누른 뒤 그 자리에서 잰 좌표로 끈다.
    await handle.hover();
    await page.mouse.down();
    const from = await handle.boundingBox();
    const to = await page.locator('[data-row]').first().boundingBox();
    if (!from || !to) throw new Error('row box');
    await page.mouse.move(from.x + from.width / 2, to.y + 4, { steps: 8 });
    await page.mouse.up();
    await expect.poll(nameValues).toEqual(['셋째', '웹사이트 디자인', '유지보수']);
    await expect(page.locator('[data-row]').first().locator('[data-row-handle]')).toHaveAttribute(
      'aria-label',
      '품목 1 순서 옮기기',
    );
    await expect(page.locator('[data-preview-stage] svg')).toContainText('셋째');

    // 방향키 ↓ 로 한 칸 내린다.
    await page.locator('[data-row]').first().locator('[data-row-handle]').focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(nameValues).toEqual(['웹사이트 디자인', '셋째', '유지보수']);
    await expect(page.locator('[data-row]').nth(1).locator('[data-row-handle]')).toBeFocused();
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,210,000원');
  });

  test('품목을 추가·삭제하면 금액과 합계가 따라 바뀐다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();

    await page.click('[data-row-add]');
    const last = page.locator('[data-row]').last();
    await last.locator('[data-row-field="name"]').fill('추가 품목');
    await last.locator('[data-row-field="quantity"]').fill('3');
    await last.locator('[data-row-field="unitPrice"]').fill('200000');

    await expect(last.locator('[data-row-computed="amount"]')).toHaveText('600,000원');
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,870,000원');

    await last.locator('[data-row-remove]').click();
    await expect(page.locator('[data-row]')).toHaveCount(2);
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,210,000원');
  });

  test('부가세 포함으로 바꾸면 공급가액과 부가세를 역산한다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();
    await page.selectOption('[data-field="vatMode"]', '부가세 포함');
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,100,000원');

    const preview = page.locator('[data-preview-stage] svg');
    await expect(preview).toContainText('1,100,000원');
    await expect(preview).toContainText('부가세 포함');
  });

  test('한 장 유지 + 붙임으로 바꾸면 본문과 품목 내역서를 분리한다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();

    await page.check('input[name="items-layout"][value="attachment"]');
    await expect(page.locator('[data-page-label]')).toHaveText('1 / 2');
    await expect(page.locator('[data-layout-hint]')).toContainText('붙임');
    await expect(page.locator('[data-preview-stage] svg')).toContainText('붙임 1. 품목 내역서');

    await page.locator('[data-page-next]').click();
    await expect(page.locator('[data-preview-stage] svg')).toContainText(
      '본 붙임은 본문 견적서의 일부입니다.',
    );

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PDF 만들기' }).click();
    const download = await downloadPromise;
    const path = await download.path();
    expect(path).toBeTruthy();
    if (!path) return;
    const bytes = await readFile(path);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
  });

  test('본문에 이어서로 되돌리면 다시 한 장이 된다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();
    await page.check('input[name="items-layout"][value="attachment"]');
    await expect(page.locator('[data-page-label]')).toHaveText('1 / 2');

    await page.check('input[name="items-layout"][value="body"]');
    await expect(page.locator('[data-page-label]')).toHaveText('1 / 1');
    await expect(page.locator('[data-layout-hint]')).toContainText('본문');
  });

  test('비고의 양식에 넣기를 끄면 미리보기에서 빠지고 새로고침해도 유지된다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();
    const preview = page.locator('[data-preview-stage] svg');
    await expect(preview).toContainText('계약 후 30일');

    const toggle = page.locator('[data-block-visible="note"]');
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await expect(preview).not.toContainText('계약 후 30일');
    await expect(preview).not.toContainText('비고');
    await expect(page.locator('[data-field="note"]')).toHaveClass(/is-muted/);

    // 초안 저장(0.4초 뒤)이 끝난 다음 새로고침한다.
    await expect
      .poll(() => page.evaluate(() => JSON.stringify(Object.values(localStorage))))
      .toContain('hiddenBlocks');
    await page.reload();
    await expect(page.locator('[data-block-visible="note"]')).not.toBeChecked();
    await expect(page.locator('[data-preview-stage] svg')).not.toContainText('계약 후 30일');

    await page.locator('[data-block-visible="note"]').check();
    await expect(page.locator('[data-preview-stage] svg')).toContainText('계약 후 30일');
  });

  test('견적서 PDF를 내려받는다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '예시 채우기' }).click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PDF 만들기' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('견적서');

    const path = await download.path();
    expect(path).toBeTruthy();
    if (!path) return;
    const bytes = await readFile(path);
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
  });

  test('필수 항목이 없으면 PDF를 만들지 않는다', async ({ page }) => {
    await page.goto('/forms/quote/');
    await page.getByRole('button', { name: '초기화' }).click();
    await page.getByRole('button', { name: 'PDF 만들기' }).click();
    const error = page.locator('[data-form-error]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('공급자 상호');
  });
});

test.describe('거래명세서 양식', () => {
  test('견적서와 분리된 거래명세서 화면에서 예시를 채운다', async ({ page }) => {
    await page.goto('/forms/statement/');
    await expect(page.getByRole('heading', { name: '거래명세서 양식' })).toBeVisible();

    await page.getByRole('button', { name: '예시 채우기' }).click();
    await expect(page.locator('[data-field="docNo"]')).toHaveValue(/^ST-/);
    await expect(page.locator('[data-row]')).toHaveCount(2);
    await expect(page.locator('[data-row-summary="items"]')).toHaveText('1,210,000원');

    const preview = page.locator('[data-preview-stage] svg');
    await expect(preview).toContainText('거래명세서');
    await expect(preview).toContainText('거래일');
    await expect(preview).toContainText('1,210,000원');
  });

  test('거래명세서 PDF를 내려받는다', async ({ page }) => {
    await page.goto('/forms/statement/');
    await page.getByRole('button', { name: '예시 채우기' }).click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PDF 만들기' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('거래명세서');
  });
});
