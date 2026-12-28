/**
 * 모든 양식에서 «적은 칸은 문서에 나온다». 칸마다 다른 표시를 넣고 PDF 배치·HWPX·엑셀에서 찾는다.
 */
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { FORMS } from '../src/data/forms';
import { layoutDocument } from '../src/lib/doc/layout';
import type { DocMetrics, FormRows, FormValues } from '../src/lib/doc/types';
import { buildFormWorkbook } from '../src/lib/form-xlsx';
import { buildHwpxParts } from '../src/lib/hwpx-native/document';

/** 글자 폭을 0에 가깝게 두어 줄바꿈·줄임이 표시를 끊지 않게 한다. */
const metrics: DocMetrics = { widthOf: (text) => text.length * 0.01 };

const flat = (text: string) => text.replace(/<[^>]*>/g, '').replace(/\s+/g, '');

describe('적은 칸은 PDF·HWPX·엑셀에 모두 나온다', () => {
  for (const form of FORMS) {
    it(form.slug, () => {
      const values: FormValues = { ...form.sample };
      const marks: [string, string][] = [];
      let seq = 0;
      const mark = (where: string) => {
        seq += 1;
        const text = `표${String(seq).padStart(3, '0')}`;
        marks.push([where, text]);
        return text;
      };
      for (const field of form.fields) {
        if (field.type !== 'text' && field.type !== 'textarea') continue;
        if (/^[\d\s\-:.,/()%+]*$/.test((field.placeholder ?? '').replace(/^예:/, ''))) {
          if (field.placeholder) continue;
        }
        values[field.id] = mark(field.id);
      }
      const rows: FormRows = structuredClone(form.sampleRows ?? {}) as FormRows;
      for (const group of form.groups ?? []) {
        const first = rows[group.id]?.[0];
        if (!first) continue;
        for (const column of group.columns) {
          if (column.type === 'text') first[column.id] = mark(`${group.id}.${column.id}`);
        }
      }
      const pages = layoutDocument(form, values, metrics, { mode: 'filled' }, rows);
      const pdf = flat(
        pages
          .flatMap((p) => p.ops)
          .map((op) => (op.kind === 'text' ? op.text : ''))
          .join(''),
      );
      const parts = buildHwpxParts(form, {
        mode: 'filled',
        // 화면(form-runner)도 계산 값을 합쳐 넘긴다.
        values: { ...values, ...form.compute?.(values, rows) },
        rows,
      });
      const hwpx = flat(parts.sectionXml);
      const missing = (text: string) => marks.filter(([, m]) => !text.includes(m)).map(([w]) => w);
      const book = XLSX.read(buildFormWorkbook(form, values, rows));
      const xlsx = flat(
        book.SheetNames.map((name) => XLSX.utils.sheet_to_csv(book.Sheets[name] ?? {})).join(''),
      );
      expect({ pdf: missing(pdf), hwpx: missing(hwpx), xlsx: missing(xlsx) }).toEqual({
        pdf: [],
        hwpx: [],
        xlsx: [],
      });
    });
  }
});
