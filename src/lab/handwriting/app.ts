import { layoutCells } from './cells';
import { FALLBACK_FONT, FONTS } from './fonts';
import {
  buildPage,
  type Density,
  PAGES_PER_WEEK,
  pageLabels,
  type ReviewItem,
  type StudyPage,
} from './schedule';
import { GRADES, TOPICS } from './topics';
import type { Grade } from './types';

const STORE_KEY = 'officekit.lab.handwriting.v1';

interface Prefs {
  grade: Grade;
  page: number;
  font: string;
  density: Density;
}

const DEFAULT_PREFS: Prefs = { grade: 4, page: 0, font: 'school', density: 'normal' };

const esc = (text: string): string => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const saved = JSON.parse(raw) as Partial<Prefs>;
    return {
      grade: GRADES.includes(saved.grade as Grade) ? (saved.grade as Grade) : DEFAULT_PREFS.grade,
      page: Number.isInteger(saved.page) ? (saved.page as number) : 0,
      font: typeof saved.font === 'string' ? saved.font : DEFAULT_PREFS.font,
      density: saved.density === 'light' ? 'light' : 'normal',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(prefs));
  } catch {
    // 저장소를 못 쓰면 다음에 기본값으로 시작할 뿐이다.
  }
}

const cell = (text = ''): string => `<span class="cell">${esc(text)}</span>`;

function grid(rows: readonly (readonly string[])[], trace: boolean, kind: string): string {
  const body = rows
    .map((row) => `<div class="row">${row.map((ch) => cell(trace ? ch : '')).join('')}</div>`)
    .join('');
  return `<div class="grid ${kind}">${body}</div>`;
}

const agoLabel = (ago: number): string => (ago === 0 ? '이번 주' : `${ago}일 전`);

function reviewList(items: readonly ReviewItem[]): string {
  if (items.length === 0) return '';
  const lines = items
    .map(
      (item) =>
        `<li><span class="q">${esc(item.before)}<span class="blank">${[...item.blank]
          .map(() => cell())
          .join(
            '',
          )}</span>${esc(item.after)}</span><span class="ago">${agoLabel(item.ago)}</span></li>`,
    )
    .join('');
  return `<section class="review"><h3>다시 떠올리기 <small>빈칸에 알맞은 말을 써 보세요</small></h3><ol>${lines}</ol></section>`;
}

function head(grade: Grade, meta: string): string {
  return `<header class="sheet-head"><div><strong>옷깃 키즈 · 글씨 공부</strong><span>${grade}학년 · ${esc(meta)}</span></div><div class="who">이름 <i></i> 날짜 <i></i></div></header>`;
}

function answers(list: readonly string[]): string {
  return `<p class="answers">정답 ${list.map((text, i) => `${i + 1}) ${esc(text)}`).join('&nbsp;&nbsp;')}</p>`;
}

function renderPage(page: StudyPage): string {
  if (page.kind === 'daily') {
    const sentences = page.sentences
      .map((sentence, i) => {
        const rows = layoutCells(sentence.text);
        return `<li class="sentence"><span class="num">${i + 1}</span>${grid(rows, true, 'trace')}${grid(rows, false, 'self')}</li>`;
      })
      .join('');
    return `<section class="sheet">${head(page.grade, `${page.week + 1}주 ${page.weekday}요일 · ${page.day + 1}일째`)}
      <h2 class="topic"><span class="subject">${esc(page.topic.subject)}</span>${esc(page.topic.title)}</h2>
      <ol class="sentences">${sentences}</ol>
      ${reviewList(page.reviews)}
      <footer class="sheet-foot"><div><p class="more"><b>한 줄 더 알기</b> ${esc(page.topic.more)}</p>${
        page.reviews.length > 0 ? answers(page.reviews.map((item) => item.blank)) : ''
      }</div><div class="stamp">참 잘했어요</div></footer>
    </section>`;
  }

  const dictation = page.dictation
    .map((text, i) => {
      const rows = layoutCells(text);
      return `<li class="sentence"><span class="num">${i + 1}</span>${grid(rows, false, 'self')}</li>`;
    })
    .join('');
  return `<section class="sheet">${head(page.grade, `${page.week + 1}주 토요일 · 받아쓰기 시험`)}
    <h2 class="topic"><span class="subject">시험</span>이번 주 받아쓰기</h2>
    <p class="guide">어른이 맨 아래 거꾸로 적힌 문장을 천천히 두 번씩 불러 주세요.</p>
    <ol class="sentences">${dictation}</ol>
    ${reviewList(page.reviews)}
    <footer class="sheet-foot"><div>${answers([
      ...page.dictation,
      ...page.reviews.map((item) => `(빈칸) ${item.blank}`),
    ])}</div><div class="stamp">참 잘했어요</div></footer>
  </section>`;
}

async function loadFonts(): Promise<Set<string>> {
  const ready = new Set<string>();
  await Promise.all(
    FONTS.map(async (font) => {
      try {
        const face = new FontFace(font.family, `url(${font.url})`);
        await face.load();
        document.fonts.add(face);
        ready.add(font.id);
      } catch {
        // 파일이 없으면 선택지에서 '파일 없음'으로 보여 준다.
      }
    }),
  );
  return ready;
}

export async function start(): Promise<void> {
  const $ = <T extends HTMLElement>(id: string): T => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`#${id} 없음`);
    return element as T;
  };
  const gradeSelect = $<HTMLSelectElement>('hw-grade');
  const pageSelect = $<HTMLSelectElement>('hw-page');
  const fontSelect = $<HTMLSelectElement>('hw-font');
  const densitySelect = $<HTMLSelectElement>('hw-density');
  const sheets = $<HTMLDivElement>('hw-sheets');
  const status = $<HTMLParagraphElement>('hw-status');

  const prefs = loadPrefs();
  const ready = await loadFonts();

  fontSelect.innerHTML = FONTS.map(
    (font) =>
      `<option value="${font.id}"${ready.has(font.id) ? '' : ' disabled'}>${esc(font.label)}${
        ready.has(font.id) ? '' : ' (파일 없음)'
      }</option>`,
  ).join('');
  if (!ready.has(prefs.font)) prefs.font = ready.has('school') ? 'school' : FALLBACK_FONT;
  const missing = FONTS.filter((font) => !ready.has(font.id)).map((font) => font.label);
  status.textContent = missing.length
    ? `글꼴 파일이 없어 고를 수 없는 것: ${missing.join(', ')} — lab-fonts/ 폴더에 넣으면 됩니다.`
    : '';

  gradeSelect.innerHTML = GRADES.map(
    (grade) => `<option value="${grade}">${grade}학년</option>`,
  ).join('');

  const fillPages = (): void => {
    pageSelect.innerHTML = pageLabels(TOPICS[prefs.grade])
      .map((label, i) => `<option value="${i}">${esc(label)}</option>`)
      .join('');
    prefs.page = Math.min(Math.max(prefs.page, 0), pageSelect.options.length - 1);
  };

  const applyFont = (): void => {
    const font = FONTS.find((item) => item.id === prefs.font);
    document.documentElement.style.setProperty(
      '--trace-font',
      `'${font?.family ?? 'Lab Nanum'}', 'Lab Nanum', sans-serif`,
    );
  };

  const show = (indexes: readonly number[]): void => {
    sheets.innerHTML = indexes
      .map((index) => renderPage(buildPage(prefs.grade, TOPICS[prefs.grade], index, prefs.density)))
      .join('');
  };

  const sync = (): void => {
    gradeSelect.value = String(prefs.grade);
    pageSelect.value = String(prefs.page);
    fontSelect.value = prefs.font;
    densitySelect.value = prefs.density;
    applyFont();
    show([prefs.page]);
    savePrefs(prefs);
  };

  gradeSelect.addEventListener('change', () => {
    prefs.grade = Number(gradeSelect.value) as Grade;
    fillPages();
    sync();
  });
  pageSelect.addEventListener('change', () => {
    prefs.page = Number(pageSelect.value);
    sync();
  });
  fontSelect.addEventListener('change', () => {
    prefs.font = fontSelect.value;
    sync();
  });
  densitySelect.addEventListener('change', () => {
    prefs.density = densitySelect.value === 'light' ? 'light' : 'normal';
    sync();
  });
  $('hw-prev').addEventListener('click', () => {
    prefs.page = Math.max(prefs.page - 1, 0);
    sync();
  });
  $('hw-next').addEventListener('click', () => {
    prefs.page = Math.min(prefs.page + 1, pageSelect.options.length - 1);
    sync();
  });
  $('hw-print').addEventListener('click', () => window.print());
  $('hw-print-week').addEventListener('click', () => {
    const first = Math.floor(prefs.page / PAGES_PER_WEEK) * PAGES_PER_WEEK;
    show(Array.from({ length: PAGES_PER_WEEK }, (_, i) => first + i));
    window.addEventListener('afterprint', () => show([prefs.page]), { once: true });
    window.print();
  });

  fillPages();
  sync();
}
