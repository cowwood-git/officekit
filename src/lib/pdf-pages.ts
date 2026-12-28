import type { PDFDict, PDFDocument, PDFObject, PDFPage } from 'pdf-lib';

export interface PageArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 화면에 실제로 보이는 쪽 영역(CropBox와 MediaBox가 겹치는 곳).
 * 여백을 자른 PDF는 왼쪽 아래가 (0, 0)이 아니므로, 쪽 위에 무엇을 얹거나
 * 더 자를 때는 getSize()가 아니라 이 영역을 기준으로 삼아야 자리가 맞는다.
 */
export function visibleArea(page: Pick<PDFPage, 'getCropBox' | 'getMediaBox'>): PageArea {
  const media = normalized(page.getMediaBox());
  const crop = normalized(page.getCropBox());
  const x = Math.max(media.x, crop.x);
  const y = Math.max(media.y, crop.y);
  const width = Math.min(media.x + media.width, crop.x + crop.width) - x;
  const height = Math.min(media.y + media.height, crop.y + crop.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : media;
}

function normalized(box: PageArea): PageArea {
  return {
    x: Math.min(box.x, box.x + box.width),
    y: Math.min(box.y, box.y + box.height),
    width: Math.abs(box.width),
    height: Math.abs(box.height),
  };
}

/**
 * 고른 쪽만 새 문서로 옮긴다.
 *
 * pdf-lib의 copyPages는 쪽이 가리키는 것을 모두 따라가 복사한다. 목차 링크나 입력 양식이
 * 빼기로 한 쪽을 가리키면 그 쪽의 원본 글까지 결과 파일에 숨어 들어간다.
 * 그래서 복사하는 동안만 나머지 쪽과 그 쪽의 주석·입력란을 비워 두고, 끝나면 되돌린다.
 * 함께 옮긴 쪽끼리의 링크는 새 문서의 쪽으로 다시 이어 준다(그냥 두면 눌러도 움직이지 않는다).
 */
export async function copyOnlyPages(
  output: PDFDocument,
  source: PDFDocument,
  indices: number[],
): Promise<PDFPage[]> {
  const { PDFArray, PDFDict, PDFName, PDFNumber } = await import('pdf-lib');
  const keep = new Set(indices);
  const pages = source.getPages();
  const marker = PDFName.of('OfficekitPageIndex');

  const annotationsOf = (page: PDFPage): PDFDict[] => {
    const list = page.node.lookup(PDFName.of('Annots'));
    if (!(list instanceof PDFArray)) return [];
    return Array.from({ length: list.size() }, (_, index) => list.lookup(index)).filter(
      (item): item is PDFDict => item instanceof PDFDict,
    );
  };

  const kept = new Set<PDFDict>();
  const dropped = new Set<PDFDict>();
  pages.forEach((page, index) => {
    if (keep.has(index)) for (const item of annotationsOf(page)) kept.add(item);
  });
  pages.forEach((page, index) => {
    if (keep.has(index)) return;
    dropped.add(page.node);
    for (const item of annotationsOf(page)) if (!kept.has(item)) dropped.add(item);
  });

  // 입력값은 칸(주석)이 아니라 부모 필드에 있을 수 있다. 칸이 모두 빠진 필드도 비운다.
  for (const item of dropped) {
    const parent = item.lookup(PDFName.of('Parent'));
    if (!(parent instanceof PDFDict) || dropped.has(parent)) continue;
    const kids = parent.lookup(PDFName.of('Kids'));
    if (!(kids instanceof PDFArray) || !parent.has(PDFName.of('T'))) continue;
    const all = Array.from({ length: kids.size() }, (_, index) => kids.lookup(index));
    if (all.every((kid) => kid instanceof PDFDict && dropped.has(kid))) dropped.add(parent);
  }

  const saved: [PDFDict, [Parameters<PDFDict['set']>[0], PDFObject][]][] = [];
  try {
    for (const dict of dropped) {
      const entries = dict.entries();
      saved.push([dict, entries]);
      for (const [key] of entries) if (key !== PDFName.of('Type')) dict.delete(key);
    }
    pages.forEach((page, index) => {
      page.node.set(marker, PDFNumber.of(index));
    });
    const copied = await output.copyPages(source, indices);
    const targets = new Map(indices.map((index, order) => [index, copied[order]]));
    for (const page of copied) {
      for (const item of annotationsOf(page)) {
        const action = item.lookup(PDFName.of('A'));
        const destination =
          action instanceof PDFDict
            ? action.lookup(PDFName.of('D'))
            : item.lookup(PDFName.of('Dest'));
        if (!(destination instanceof PDFArray) || destination.size() === 0) continue;
        const stub = destination.lookup(0);
        const index = stub instanceof PDFDict ? stub.lookup(marker) : undefined;
        const target = index instanceof PDFNumber ? targets.get(index.asNumber()) : undefined;
        if (target) destination.set(0, target.ref);
      }
    }
    for (const [, object] of output.context.enumerateIndirectObjects()) {
      if (object instanceof PDFDict) object.delete(marker);
    }
    return copied;
  } finally {
    for (const page of pages) page.node.delete(marker);
    for (const [dict, entries] of saved) for (const [key, value] of entries) dict.set(key, value);
  }
}
