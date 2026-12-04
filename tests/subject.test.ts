import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { getForm } from '../src/data/forms';
import { layoutDocument } from '../src/lib/doc/layout';
import { ptToMm } from '../src/lib/doc/theme';
import type { DocPage } from '../src/lib/doc/types';
import { buildHwpx } from '../src/lib/hwpx-native';

const metrics = {
  widthOf: (text: string, sizePt: number, weight: 'regular' | 'bold'): number =>
    text.length * ptToMm(sizePt) * (weight === 'bold' ? 0.95 : 0.9),
};
const allText = (pages: DocPage[]): string[] =>
  pages.flatMap((page) => page.ops.flatMap((op) => (op.kind === 'text' ? [op.text] : [])));

const CASES = [
  ['quote', '건명'],
  ['purchase-order', '건명'],
  ['delivery-confirmation', '건명'],
  ['delivery-note', '건명'],
  ['supply-contract', '계약명'],
  ['budget-plan', '사업명'],
] as const;

describe('건명', () => {
  for (const [slug, label] of CASES) {
    const form = getForm(slug);
    it(`${slug}: 적으면 ${label} 줄을 그리고, 비우면 뺀다. 빈 양식에는 남긴다`, () => {
      if (!form) throw new Error(slug);
      const sample = form.sample ?? {};
      const rows = form.sampleRows ?? {};
      expect(sample.subject, slug).toBeTruthy();

      const filled = allText(layoutDocument(form, sample, metrics, { mode: 'filled' }, rows));
      expect(filled).toContain(label);
      expect(filled).toContain(sample.subject);

      const empty = allText(
        layoutDocument(form, { ...sample, subject: '' }, metrics, { mode: 'filled' }, rows),
      );
      expect(empty).not.toContain(label);

      const blank = allText(layoutDocument(form, {}, metrics, { mode: 'blank' }, {}));
      expect(blank).toContain(label);
    });
  }

  it('거래명세서에는 건명을 넣지 않는다', () => {
    const statement = getForm('statement');
    expect(statement?.fields.some((field) => field.id === 'subject')).toBe(false);
  });

  it('한글 파일에도 적은 건명만 들어간다', async () => {
    const form = getForm('quote');
    if (!form) throw new Error('quote');
    const unzip = async (bytes: Uint8Array) => {
      const zip = await JSZip.loadAsync(bytes);
      const xml = await Promise.all(
        Object.values(zip.files)
          .filter((file) => file.name.endsWith('.xml'))
          .map((file) => file.async('string')),
      );
      return xml.join('');
    };
    const base = {
      values: form.sample ?? {},
      rows: form.sampleRows ?? {},
      mode: 'filled' as const,
    };
    expect(await unzip(await buildHwpx(form, base))).toContain('홈페이지 리뉴얼 디자인');
    const none = await unzip(
      await buildHwpx(form, { ...base, values: { ...base.values, subject: '' } }),
    );
    expect(none).not.toContain('건명');
  });
});
