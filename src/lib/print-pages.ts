/**
 * 브라우저 인쇄 창으로 «글자 선택 가능한 PDF»를 만든다.
 * 페이지마다 @page 이름을 붙여 원본 용지 크기·방향(가로/세로)을 그대로 쓴다.
 * 파일은 어디에도 보내지 않는다: 인쇄 창에서 대상을 «PDF로 저장»으로 고르면 된다.
 */

export interface PrintPage {
  /** 인쇄할 내용(복제해서 쓴다). */
  node: Node;
  /** 용지 크기(CSS px, 96dpi). */
  width: number;
  height: number;
}

const ROOT_ID = 'ok-print-root';
const STYLE_ID = 'ok-print-style';

function cleanup(): void {
  document.getElementById(ROOT_ID)?.remove();
  document.getElementById(STYLE_ID)?.remove();
}

function px(value: number): string {
  return `${Math.round(value * 100) / 100}px`;
}

export function printPages(pages: readonly PrintPage[]): void {
  if (pages.length === 0) return;
  cleanup();

  const sizes: string[] = [];
  const root = document.createElement('div');
  root.id = ROOT_ID;
  root.setAttribute('aria-hidden', 'true');

  for (const page of pages) {
    const size = `${px(page.width)} ${px(page.height)}`;
    let index = sizes.indexOf(size);
    if (index < 0) {
      sizes.push(size);
      index = sizes.length - 1;
    }
    const sheet = document.createElement('div');
    sheet.className = 'ok-print-page';
    sheet.style.cssText = `page:okp${index};width:${px(page.width)};height:${px(page.height)};`;
    const clone = page.node.cloneNode(true);
    if (clone instanceof HTMLElement || clone instanceof SVGElement) {
      clone.removeAttribute('hidden');
      clone.style.zoom = '';
      clone.style.margin = '0';
      clone.style.boxShadow = 'none';
    }
    sheet.append(clone);
    root.append(sheet);
  }

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
@media screen { #${ROOT_ID} { display: none !important; } }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not(#${ROOT_ID}) { display: none !important; }
  #${ROOT_ID} { display: block !important; }
  #${ROOT_ID} .ok-print-page { position: relative; overflow: hidden; break-after: page; break-inside: avoid; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #${ROOT_ID} .ok-print-page:last-child { break-after: auto; }
  #${ROOT_ID} .ok-print-page > svg { display: block; width: 100%; height: 100%; }
}
@page { size: ${sizes[0]}; margin: 0; }
${sizes.map((size, index) => `@page okp${index} { size: ${size}; margin: 0; }`).join('\n')}
`;

  document.head.append(style);
  document.body.append(root);
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
}
