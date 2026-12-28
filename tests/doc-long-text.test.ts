import { describe, expect, it } from 'vitest';
import { FORMS } from '../src/data/forms/index';
import { DOC_NO_HIDDEN } from '../src/lib/doc/format';
import { layoutDocument } from '../src/lib/doc/layout';
import type { DocMetrics, DocOp, FormValues } from '../src/lib/doc/types';

const metrics: DocMetrics = {
  widthOf: (text, sizePt) =>
    [...text].reduce((sum, char) => sum + (char.charCodeAt(0) < 128 ? 0.5 : 0.9), 0) *
    sizePt *
    0.3528,
};
type TextOp = Extract<DocOp, { kind: 'text' }>;

function draw(slug: string, extra: FormValues) {
  const form = FORMS.find((item) => item.slug === slug);
  if (!form) throw new Error(slug);
  const values = { ...form.sample, ...extra };
  const pages = layoutDocument(form, values, metrics, { mode: 'filled' }, form.sampleRows ?? {});
  const texts = pages.map((page) => page.ops.filter((op): op is TextOp => op.kind === 'text'));
  return { pages, texts, all: texts.flat().map((op) => op.text) };
}

describe('긴 글도 잘리지 않는다', () => {
  it('한 쪽보다 긴 본문은 다음 쪽으로 이어진다', () => {
    const body = Array.from({ length: 120 }, (_, i) => `${i + 1}번째 줄`).join('\n');
    const { pages, texts, all } = draw('press-release', { body });
    for (let i = 1; i <= 120; i += 1) expect(all).toContain(`${i}번째 줄`);
    texts.forEach((ops, index) => {
      const height = pages[index]?.height ?? 0;
      for (const op of ops) expect(op.y).toBeLessThan(height - 8);
    });
  });

  it('세금계산서 단가는 끝 숫자까지 나온다', () => {
    const form = FORMS.find((item) => item.slug === 'tax-invoice');
    const group = Object.keys(form?.sampleRows ?? {})[0] as string;
    const rows = { [group]: [{ ...form?.sampleRows?.[group]?.[0], unitPrice: '123456789' }] };
    if (!form) throw new Error('tax-invoice');
    const pages = layoutDocument(form, form.sample, metrics, { mode: 'filled' }, rows);
    const all = pages.flatMap((page) => page.ops).flatMap((op) => ('text' in op ? [op.text] : []));
    expect(all.filter((text) => /\d…/.test(text))).toEqual([]);
  });
});

describe('적은 칸은 빠짐없이 나온다', () => {
  it.each([
    ['career-certificate', 'purpose'],
    ['delivery-confirmation', 'receiverContact'],
    ['shipping-label', 'senderAddress'],
  ])('%s %s', (slug, field) => {
    expect(draw(slug, { [field]: '확인문구' }).all.join('|')).toContain('확인문구');
  });

  it('액자형 문서에 번호가 나오고, 끄면 빠진다', () => {
    for (const slug of ['certificate', 'award', 'appointment', 'commission']) {
      expect(draw(slug, { docNo: 'NO-77' }).all, slug).toContain('NO-77');
      expect(draw(slug, { docNo: 'NO-77', [DOC_NO_HIDDEN]: '1' }).all, slug).not.toContain('NO-77');
    }
  });

  it('초대장 장소를 비워도 인사말이 장소 자리로 올라가지 않는다', () => {
    const at = (place: string) =>
      draw('invitation', { place, message: '인사말' })
        .texts.flat()
        .find((op) => op.text === '인사말')?.y;
    expect(at('')).toBe(at('부산'));
  });
});
