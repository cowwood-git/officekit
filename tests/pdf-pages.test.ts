import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFString,
  StandardFonts,
} from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { copyOnlyPages, visibleArea } from '../src/lib/pdf-pages';

const hex = (text: string) => Buffer.from(text, 'latin1').toString('hex').toUpperCase();

async function rawText(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  let all = '';
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (object instanceof PDFRawStream) {
      try {
        all += Buffer.from(decodePDFRawStream(object).decode()).toString('latin1');
      } catch {
        // 그림처럼 풀 수 없는 것은 글이 아니다.
      }
    } else all += object.toString();
  }
  return all;
}

/** 1쪽(비밀)과, 1쪽으로 가는 링크·같은 묶음의 입력란이 있는 2쪽 */
async function linkedPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [secret, open] = [doc.addPage([400, 400]), doc.addPage([400, 400])];
  secret.drawText('SECRETBODY', { x: 50, y: 300, font });
  open.drawText('PUBLICBODY', { x: 50, y: 300, font });
  const { context } = doc;
  const link = context.register(
    context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [50, 290, 150, 320],
      Dest: [secret.ref, 'Fit'],
    }),
  );
  const group = context.nextRef();
  const field = context.nextRef();
  const widget = context.nextRef();
  const other = context.nextRef();
  context.assign(widget, context.obj({ Subtype: 'Widget', Rect: [0, 0, 9, 9], Parent: field }));
  context.assign(
    field,
    context.obj({
      T: PDFString.of('jumin'),
      V: PDFString.of('SECRETVALUE'),
      Kids: [widget],
      Parent: group,
    }),
  );
  context.assign(
    other,
    context.obj({
      Subtype: 'Widget',
      Rect: [0, 0, 9, 9],
      T: PDFString.of('name'),
      V: PDFString.of('PUBLICVALUE'),
      Parent: group,
    }),
  );
  context.assign(group, context.obj({ T: PDFString.of('person'), Kids: [field, other] }));
  secret.node.set(PDFName.of('Annots'), context.obj([widget]));
  open.node.set(PDFName.of('Annots'), context.obj([link, other]));
  return PDFDocument.load(await doc.save());
}

describe('copyOnlyPages', () => {
  it('빠진 쪽의 글과 입력값이 링크·양식을 타고 따라오지 않는다', async () => {
    const source = await linkedPdf();
    const output = await PDFDocument.create();
    for (const page of await copyOnlyPages(output, source, [1])) output.addPage(page);
    const text = await rawText(await output.save());
    expect(text).toContain(hex('PUBLICBODY'));
    expect(text).toContain('PUBLICVALUE');
    expect(text).not.toContain(hex('SECRETBODY'));
    expect(text).not.toContain('SECRETVALUE');
  });

  it('원본은 그대로 되돌려 다음 묶음도 옮길 수 있다', async () => {
    const source = await linkedPdf();
    const first = await PDFDocument.create();
    await copyOnlyPages(first, source, [1]);
    const second = await PDFDocument.create();
    for (const page of await copyOnlyPages(second, source, [0])) second.addPage(page);
    const text = await rawText(await second.save());
    expect(text).toContain(hex('SECRETBODY'));
    expect(text).toContain('SECRETVALUE');
    expect(text).not.toContain(hex('PUBLICBODY'));
    expect(source.getPage(0).node.lookup(PDFName.of('Annots'))).toBeInstanceOf(PDFArray);
  });
});

describe('copyOnlyPages의 링크', () => {
  it('함께 옮긴 쪽끼리는 링크가 새 쪽으로 이어지고 표식은 남지 않는다', async () => {
    const output = await PDFDocument.create();
    output.addPage([100, 100]);
    for (const page of await copyOnlyPages(output, await linkedPdf(), [0, 1])) output.addPage(page);
    const bytes = await output.save();
    const saved = await PDFDocument.load(bytes);
    const link = saved.getPage(2).node.lookup(PDFName.of('Annots'), PDFArray).lookup(0, PDFDict);
    const destination = link.lookup(PDFName.of('Dest'), PDFArray);
    expect(destination.get(0)).toBe(saved.getPage(1).ref);
    expect(await rawText(bytes)).not.toContain('OfficekitPageIndex');
  });
});

describe('visibleArea', () => {
  it('CropBox와 MediaBox가 겹치는 곳을 쓴다', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 500]);
    expect(visibleArea(page)).toEqual({ x: 0, y: 0, width: 400, height: 500 });
    page.setMediaBox(100, 50, 400, 500);
    page.setCropBox(120, 0, 200, 300);
    expect(visibleArea(page)).toEqual({ x: 120, y: 50, width: 200, height: 250 });
    page.setCropBox(900, 900, 10, 10);
    expect(visibleArea(page)).toEqual({ x: 100, y: 50, width: 400, height: 500 });
  });
});
