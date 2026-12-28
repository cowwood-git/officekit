import { onPageLeave } from '@/lib/page-leave';
export interface PdfFont {
  readonly family: string;
  readonly file: string;
}

/** 다운로드가 끝나기 전에 페이지를 떠나도 Object URL을 붙잡지 않는다. */
const objectUrls = new Set<string>();
const revokeAll = (): void => {
  for (const url of objectUrls) URL.revokeObjectURL(url);
  objectUrls.clear();
};
if (typeof window !== 'undefined') {
  onPageLeave(revokeAll);
}

/**
 * 화면에 이미 렌더링된 `.sheet`들을 이미지로 만들어 A4 PDF 한 파일로 저장한다.
 * 브라우저 보안상 인쇄 대화상자 없이 시스템 PDF 저장을 부를 수는 없어서,
 * 같은 화면을 캔버스로 굽고 pdf-lib로 묶는 방식이다(텍스트 선택은 불가).
 */
export async function saveSheetsAsPdf(
  sheets: readonly HTMLElement[],
  fileName: string,
  font: PdfFont | null,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  if (sheets.length === 0) throw new Error('PDF로 만들 장이 없습니다.');

  const [{ PDFDocument }, { toJpeg }] = await Promise.all([
    import('pdf-lib'),
    import('html-to-image'),
  ]);
  await document.fonts.ready;

  const fontCss = font
    ? `@font-face{font-family:'${font.family}';src:url('${new URL(font.file, location.href).href}') format('${
        font.file.endsWith('.woff2') ? 'woff2' : 'truetype'
      }');font-display:block;}`
    : '';

  const pdf = await PDFDocument.create();
  pdf.setTitle(fileName.replace(/\.pdf$/, ''));
  pdf.setCreator('오피스킷 글씨 공부');
  pdf.setProducer('오피스킷');
  pdf.setCreationDate(new Date());

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  // 장 수가 많으면 메모리를 아끼려고 해상도를 한 단계 낮춘다(인쇄에는 충분).
  const pixelRatio = sheets.length > 8 ? 2 : 2.5;
  const quality = sheets.length > 8 ? 0.9 : 0.94;

  for (const [index, sheet] of sheets.entries()) {
    onProgress?.(index + 1, sheets.length);
    const dataUrl = await toJpeg(sheet, {
      quality,
      pixelRatio,
      backgroundColor: '#ffffff',
      cacheBust: true,
      fontEmbedCSS: fontCss,
      style: { margin: '0', boxShadow: 'none', transform: 'none' },
    });
    const bytes = await (await fetch(dataUrl)).arrayBuffer();
    const image = await pdf.embedJpg(bytes);
    const page = pdf.addPage([pageWidth, pageHeight]);
    page.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
  }

  const output = await pdf.save();
  const blob = new Blob([new Uint8Array(output)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  objectUrls.add(url);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
    objectUrls.delete(url);
  }, 15_000);
}
