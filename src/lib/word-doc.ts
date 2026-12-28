/**
 * Word(DOC·DOCX) 문서를 페이지로 그린다. 뷰어와 PDF 변환이 같은 결과를 쓰도록 한 곳에 둔다.
 *
 * - DOCX: docx-preview(Apache-2.0)로 원본 용지 크기·여백·머리글/바닥글·Word가 저장한 쪽 나눔을 그대로 쓴다.
 *   그래도 한 쪽에 넘치는 내용은 표는 행 단위, 나머지는 블록 단위로 다음 쪽에 옮긴다.
 * - DOC(구형): 텍스트·표 중심으로 바꾼 뒤 A4 페이지로 나눈다.
 * - 어떤 경우에도 넘친 내용을 말없이 잘라내지 않는다: 잘린 쪽은 overflowPages로 알려 화면에 경고한다.
 */
import DOMPurify from 'dompurify';
import { isDoc } from '@/lib/docx';

/** docx-preview가 만드는 class 접두어. 사이트의 .docx-page 등과 겹치지 않게 따로 둔다. */
export const DOCX_CLASS = 'okdoc';

const ALLOWED_TAGS = [
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'strong',
  'em',
  'u',
  's',
  'del',
  'blockquote',
  'pre',
  'code',
  'br',
  'hr',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'img',
  'a',
  'sup',
  'sub',
  'span',
];

const ALLOWED_ATTR = ['href', 'src', 'alt', 'title', 'colspan', 'rowspan'];

const SANS_FALLBACK =
  "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', NanumGothic, sans-serif";
const SERIF_FALLBACK = "Batang, AppleMyungjo, 'Noto Serif KR', NanumMyeongjo, serif";
const SERIF_FONT = /바탕|명조|궁서|batang|gungsuh|myeongjo|myungjo|times|serif/i;
const GENERIC_FONT = /(^|,)\s*(sans-serif|serif|monospace|cursive|fantasy|system-ui)\s*(,|$)/i;

export interface WordPages {
  /** 페이지 요소(가로·세로 크기는 요소의 offsetWidth·pageHeight). */
  pages: HTMLElement[];
  text: string;
  legacy: boolean;
  warnings: string[];
  /** 내용이 넘쳐 일부가 가려진 쪽 번호(1부터). */
  overflowPages: number[];
}

/** 페이지 요소의 높이(px). 넘친 내용과 상관없이 용지 높이다. */
export function pageHeight(page: HTMLElement): number {
  const height = Number(page.dataset.pageHeight);
  return height > 0 ? height : page.offsetHeight;
}

export function pageWidth(page: HTMLElement): number {
  const width = Number(page.dataset.pageWidth);
  return width > 0 ? width : page.offsetWidth;
}

/** 잘린 쪽이 있으면 화면에 알릴 문장. 없으면 빈 문자열. */
export function overflowMessage(pages: readonly number[]): string {
  if (pages.length === 0) return '';
  const list =
    pages.length > 5
      ? `${pages.slice(0, 5).join(', ')}쪽 외 ${pages.length - 5}곳`
      : `${pages.join(', ')}쪽`;
  return `${list}에 한 쪽보다 큰 표·그림이 있어 일부가 잘릴 수 있습니다. 원본(Word)에서 크기를 줄이거나 나눈 뒤 다시 변환하세요.`;
}

export async function renderWordPages(file: File, host: HTMLElement): Promise<WordPages> {
  host.replaceChildren();
  return isDoc(file.name) ? renderLegacy(file, host) : renderDocx(file, host);
}

/* ───────────── DOCX ───────────── */

async function renderDocx(file: File, host: HTMLElement): Promise<WordPages> {
  const { renderAsync } = await import('docx-preview');
  await renderAsync(file, host, host, {
    className: DOCX_CLASS,
    inWrapper: false,
    breakPages: true,
    ignoreLastRenderedPageBreak: false,
    ignoreWidth: false,
    ignoreHeight: false,
    ignoreFonts: true,
    renderHeaders: true,
    renderFooters: true,
    renderFootnotes: true,
    renderEndnotes: true,
    renderComments: false,
    renderChanges: false,
    renderAltChunks: false,
    useBase64URL: true,
    experimental: false,
  });

  sanitizeRendered(host);
  await waitForImages(host);
  const unreadable = replaceUnreadableImages(host);

  const sections = Array.from(host.querySelectorAll<HTMLElement>(`:scope > section.${DOCX_CLASS}`));
  for (const section of sections) fixPageBox(section);
  applyFontFallbacks(host);

  const pages: HTMLElement[] = [];
  for (const section of sections) {
    let current: HTMLElement | null = section;
    let guard = 0;
    while (current && guard < 2000) {
      pages.push(current);
      fitSmallOverflow(current);
      current = splitOverflow(current);
      guard += 1;
    }
  }

  const overflowPages = pages
    .map((page, index) => (isOverflowing(page) ? index + 1 : 0))
    .filter((number) => number > 0);
  pages.forEach((page, index) => {
    page.dataset.pageNumber = String(index + 1);
  });

  const text = pages
    .flatMap((page) => Array.from(page.querySelectorAll<HTMLElement>(':scope > article')))
    // innerText: 문단·표 칸 사이 줄바꿈을 살린다(textContent는 다 붙는다).
    // biome-ignore lint/performance/useDomNodeTextContent: 줄바꿈이 필요하다
    .map((article) => article.innerText.trim())
    .filter(Boolean)
    .join('\n\n');

  return { pages, text, legacy: false, warnings: unreadableMessage(unreadable), overflowPages };
}

/** 링크·첨부를 안전하게: 허용한 주소만 남기고 실행될 수 있는 요소는 지운다. */
function sanitizeRendered(root: HTMLElement): void {
  for (const element of root.querySelectorAll(
    'script, iframe, object, embed, form, input, button',
  )) {
    element.remove();
  }
  for (const anchor of root.querySelectorAll('a')) {
    const href = anchor.getAttribute('href');
    if (href !== null && !isSafeHref(href)) anchor.removeAttribute('href');
    if (anchor.hasAttribute('href') && !anchor.getAttribute('href')?.startsWith('#')) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer nofollow';
    }
  }
  for (const image of root.querySelectorAll('img')) {
    const src = image.getAttribute('src') ?? '';
    if (!/^(data:image\/|blob:)/i.test(src)) image.removeAttribute('src');
  }
}

export function isSafeHref(href: string): boolean {
  const value = href.trim();
  if (value.startsWith('#')) return true;
  return /^(https?:|mailto:|tel:)/i.test(value);
}

/** 용지 크기를 고정한다. min-height로 두면 넘친 내용만큼 늘어나 쪽이 길어진다. */
function fixPageBox(section: HTMLElement): void {
  const minHeight = section.style.minHeight;
  if (minHeight) {
    section.style.height = minHeight;
    section.style.minHeight = '';
  }
  // 용지 정보가 없는 문서는 Word 기본값(A4, 여백 2.54cm)으로 둔다.
  if (!section.style.width) section.style.width = '210mm';
  if (!section.style.height) section.style.height = '297mm';
  if (!section.style.paddingTop) section.style.padding = '25.4mm';
  section.style.background = '#ffffff';
  section.dataset.pageWidth = String(section.offsetWidth);
  section.dataset.pageHeight = String(section.offsetHeight);
}

function isOverflowing(page: HTMLElement): boolean {
  return page.scrollHeight > page.clientHeight + 2 || page.scrollWidth > page.clientWidth + 2;
}

/** 글꼴이 없는 기기에서도 한글이 보이도록 대체 글꼴을 덧붙인다(맑은 고딕 → Malgun Gothic …). */
function applyFontFallbacks(root: HTMLElement): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  const seen = new Map<string, string>();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node as HTMLElement;
    if (element.tagName === 'STYLE') continue;
    const family = getComputedStyle(element).fontFamily;
    if (!family || GENERIC_FONT.test(family)) continue;
    let next = seen.get(family);
    if (!next) {
      next = `${family}, ${SERIF_FONT.test(family) ? SERIF_FALLBACK : SANS_FALLBACK}`;
      seen.set(family, next);
    }
    element.style.fontFamily = next;
  }
}

/** 글꼴 차이로 조금(5% 이내) 넘친 쪽은 내용을 살짝 줄여 한 쪽에 맞춘다(Word와 같은 쪽수 유지). */
const MIN_FIT_SCALE = 0.95;

function fitSmallOverflow(page: HTMLElement): void {
  if (page.scrollHeight <= page.clientHeight + 2) return;
  const articles = Array.from(page.querySelectorAll<HTMLElement>(':scope > article'));
  if (articles.length === 0) return;
  const ratio = page.clientHeight / page.scrollHeight;
  if (ratio < MIN_FIT_SCALE - 0.01) return;
  for (let scale = Math.min(0.995, ratio); scale >= MIN_FIT_SCALE; scale -= 0.01) {
    for (const article of articles) article.style.zoom = scale.toFixed(3);
    if (page.scrollHeight <= page.clientHeight + 2) {
      page.dataset.fitScale = scale.toFixed(3);
      return;
    }
  }
  for (const article of articles) article.style.zoom = '';
}

/** 페이지 아래로 넘친 블록을 새 페이지로 옮기고, 새 페이지를 돌려준다. 넘치지 않으면 null. */
function splitOverflow(page: HTMLElement): HTMLElement | null {
  if (page.scrollHeight <= page.clientHeight + 2) return null;

  const articles = Array.from(page.querySelectorAll<HTMLElement>(':scope > article'));
  if (articles.length === 0) return null;

  const pageRect = page.getBoundingClientRect();
  const styles = getComputedStyle(page);
  const after = Array.from(page.children).filter(
    (child) =>
      child.tagName !== 'STYLE' && child.tagName !== 'ARTICLE' && child.tagName !== 'HEADER',
  ) as HTMLElement[];
  // 바닥글은 음수 margin으로 아래 여백 안에 들어가므로, margin까지 더한 실제 차지 높이만 뺀다.
  const reserved = after.reduce((sum, element) => {
    const box = getComputedStyle(element);
    const outer =
      element.offsetHeight +
      Number.parseFloat(box.marginTop || '0') +
      Number.parseFloat(box.marginBottom || '0');
    return sum + Math.max(0, outer);
  }, 0);
  const limit =
    pageRect.top + pageHeight(page) - Number.parseFloat(styles.paddingBottom || '0') - reserved;

  // 넘치기 시작한 블록 찾기
  let cutArticle = -1;
  let cutIndex = -1;
  articles.forEach((article, a) => {
    if (cutArticle >= 0) return;
    const blocks = Array.from(article.children) as HTMLElement[];
    const b = blocks.findIndex((block) => block.getBoundingClientRect().bottom > limit + 1);
    if (b >= 0) {
      cutArticle = a;
      cutIndex = b;
    }
  });
  const firstArticle = articles[cutArticle];
  if (!firstArticle) return null; // 블록이 아닌 것이 넘침(각주 등) — 더 나눌 수 없다.
  const blocks = Array.from(firstArticle.children) as HTMLElement[];
  const cutBlock = blocks[cutIndex];
  if (!cutBlock) return null;

  const next = page.cloneNode(false) as HTMLElement;
  next.removeAttribute('data-page-number');
  const header = page.querySelector(':scope > header');
  if (header) next.append(header.cloneNode(true));

  const continuation = firstArticle.cloneNode(false) as HTMLElement;
  next.append(continuation);

  let start = cutIndex;
  const isFirstBlockOfPage = cutArticle === 0 && cutIndex === 0;

  if (cutBlock.tagName === 'TABLE') {
    const rest = splitTableAt(cutBlock as HTMLTableElement, limit, !isFirstBlockOfPage);
    if (rest) {
      continuation.append(rest);
      start = cutIndex + 1;
    }
  } else if (isFirstBlockOfPage) {
    // 한 블록이 한 쪽보다 크다 — 그 블록은 이 쪽에 두고(경고), 다음 블록부터 옮긴다.
    start = cutIndex + 1;
  }

  for (const block of blocks.slice(start)) continuation.append(block);
  for (const article of articles.slice(cutArticle + 1)) next.append(article);
  // 넘쳐서 옮길 것이 하나도 없으면 새 페이지를 만들지 않는다.
  const moved = Array.from(next.querySelectorAll(':scope > article')).some(
    (article) => article.childNodes.length > 0,
  );
  if (!moved) return null;

  for (const element of after) next.append(element.cloneNode(true));
  // 각주·바닥글은 원래 쪽에도 그대로 둔다(각주 위치를 정확히 나누진 않는다).
  page.after(next);

  // 계산이 어긋나 아직 넘치면, 이 쪽의 마지막 블록을 하나씩 더 넘긴다.
  for (let guard = 0; guard < 50 && page.scrollHeight > page.clientHeight + 2; guard += 1) {
    const last = Array.from(page.querySelectorAll<HTMLElement>(':scope > article'))
      .reverse()
      .find((article) => article.children.length > 0);
    if (!last) break;
    const totalBlocks = Array.from(page.querySelectorAll(':scope > article')).reduce(
      (sum, article) => sum + article.children.length,
      0,
    );
    if (totalBlocks <= 1) break;
    const block = last.lastElementChild;
    if (!block) break;
    continuation.prepend(block);
  }
  return next;
}

/**
 * 표를 limit 아래로 넘친 행에서 둘로 나눈다. 뒤쪽 표(새 요소)를 돌려준다.
 * allowWhole이면 첫 행부터 넘칠 때 표 전체를 다음 쪽으로 넘긴다.
 */
function splitTableAt(
  table: HTMLTableElement,
  limit: number,
  allowWhole: boolean,
): HTMLTableElement | null {
  const rows = Array.from(table.rows).filter((row) => row.parentElement?.tagName !== 'THEAD');
  let index = rows.findIndex((row) => row.getBoundingClientRect().bottom > limit + 1);
  if (index < 0) return null;
  if (index === 0) {
    if (allowWhole) {
      // 표 전체를 옮긴다: 빈 껍데기 대신 원래 표를 그대로 돌려준다.
      table.remove();
      return table;
    }
    if (rows.length < 2) return null;
    index = 1; // 첫 행이 한 쪽보다 크다 — 그 행만 남기고 나머지를 옮긴다.
  }

  const rest = table.cloneNode(false) as HTMLTableElement;
  for (const child of Array.from(table.children)) {
    if (child.tagName === 'COLGROUP' || child.tagName === 'CAPTION') {
      rest.append(child.cloneNode(true));
    } else if (child.tagName === 'THEAD') {
      rest.append(child.cloneNode(true)); // 머리 행은 다음 쪽에도 반복
    }
  }
  const groups = new Map<Element, HTMLElement>();
  for (const row of rows.slice(index)) {
    const parent = row.parentElement;
    if (!parent || parent === table) {
      rest.append(row);
      continue;
    }
    let group = groups.get(parent);
    if (!group) {
      group = parent.cloneNode(false) as HTMLElement;
      groups.set(parent, group);
      rest.append(group);
    }
    group.append(row);
  }
  for (const group of table.querySelectorAll('tbody, tfoot')) {
    if (group.children.length === 0) group.remove();
  }
  return rest;
}

/* ───────────── DOC(구형) ───────────── */

async function renderLegacy(file: File, host: HTMLElement): Promise<WordPages> {
  const [{ toMarkdown }, { marked }] = await Promise.all([import('@mdgate/doc'), import('marked')]);
  const markdown = await toMarkdown(new Uint8Array(await file.arrayBuffer()));
  const html = await marked.parse(markdown);
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
  });
  const pages = await paginateWordHtml(clean, host);
  for (const anchor of host.querySelectorAll('a')) {
    const href = anchor.getAttribute('href');
    if (href !== null && !isSafeHref(href)) anchor.removeAttribute('href');
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer nofollow';
  }
  const overflowPages = pages
    .map((page, index) => {
      const inner = page.querySelector<HTMLElement>('.docx-page-inner');
      return inner && inner.scrollHeight > inner.clientHeight + 2 ? index + 1 : 0;
    })
    .filter((number) => number > 0);
  return {
    pages,
    text: markdown,
    legacy: true,
    warnings: ['구형 .doc은 텍스트·표 중심으로 변환되어 서식·이미지가 일부 빠질 수 있습니다.'],
    overflowPages,
  };
}

export function makeWordPage(number: number): { page: HTMLElement; inner: HTMLElement } {
  const page = document.createElement('article');
  page.className = 'docx-page';
  page.style.width = '794px';
  page.style.height = '1123px';
  page.dataset.pageWidth = '794';
  page.dataset.pageHeight = '1123';
  page.dataset.pageNumber = String(number);
  const inner = document.createElement('div');
  inner.className = 'docx-page-inner';
  const label = document.createElement('span');
  label.className = 'docx-page-number';
  label.textContent = String(number);
  page.append(inner, label);
  return { page, inner };
}

/**
 * 옛 Word의 WMF·EMF 그림은 브라우저가 읽지 못해 «깨진 그림» 표시만 남는다.
 * 크기는 그대로 두고 빈자리임을 알 수 있는 상자로 바꾼다. 바꾼 개수를 돌려준다.
 */
function replaceUnreadableImages(root: HTMLElement): number {
  const broken = Array.from(root.querySelectorAll('img')).filter(
    (image) => image.complete && image.naturalWidth === 0,
  );
  for (const image of broken) {
    const box = document.createElement('span');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', '표시할 수 없는 그림');
    box.style.cssText = image.style.cssText;
    box.style.display = 'inline-block';
    box.style.boxSizing = 'border-box';
    box.style.border = '1px dashed #9aa3ad';
    box.style.background = '#f4f5f6';
    if (!box.style.width) box.style.width = image.width ? `${image.width}px` : '80px';
    if (!box.style.height) box.style.height = image.height ? `${image.height}px` : '40px';
    image.replaceWith(box);
  }
  return broken.length;
}

export function unreadableMessage(count: number): string[] {
  if (count === 0) return [];
  return [
    `그림 ${count}개는 브라우저가 읽지 못하는 형식(WMF·EMF 등)이라 점선 상자로 자리만 표시했습니다. Word에서 PNG로 바꿔 넣으면 나옵니다.`,
  ];
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          const timer = window.setTimeout(resolve, 1500);
          const done = () => {
            window.clearTimeout(timer);
            resolve();
          };
          image.addEventListener('load', done, { once: true });
          image.addEventListener('error', done, { once: true });
        }),
    ),
  );
}

/** host 안에 A4 페이지를 만들고, 넘치는 블록을 다음 페이지로 옮긴다(표는 행 단위로 나눈다). */
export async function paginateWordHtml(html: string, host: HTMLElement): Promise<HTMLElement[]> {
  host.replaceChildren();
  const flow = document.createElement('div');
  flow.innerHTML = html;
  await waitForImages(flow);

  const pages: HTMLElement[] = [];
  const addPage = (): HTMLElement => {
    const { page, inner } = makeWordPage(pages.length + 1);
    host.append(page);
    pages.push(page);
    return inner;
  };
  const overflows = (inner: HTMLElement) => inner.scrollHeight > inner.clientHeight + 1;

  let inner = addPage();
  for (const original of Array.from(flow.childNodes)) {
    let node: Node = original;
    inner.append(node);
    let guard = 0;
    while (overflows(inner) && guard < 1000) {
      guard += 1;
      const alone = inner.firstChild === node && inner.childNodes.length === 1;
      if (node instanceof HTMLTableElement) {
        const limit =
          inner.getBoundingClientRect().top +
          inner.clientHeight -
          Number.parseFloat(getComputedStyle(inner).paddingBottom || '0');
        const rest = splitTableAt(node, limit, !alone);
        if (rest) {
          inner = addPage();
          inner.append(rest);
          node = rest;
          continue;
        }
      }
      if (alone) break; // 한 블록이 한 쪽보다 크다 — 그대로 두고 경고로 알린다.
      inner.removeChild(node);
      inner = addPage();
      inner.append(node);
    }
  }

  return pages;
}
