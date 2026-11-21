import { addDays, mondayOf, monthGrid, pageIndexFor, todayString, weekdayIndex } from './calendar';
import { layoutCells, ROW_CELLS } from './cells';
import { FALLBACK_FONT, FONTS } from './fonts';
import {
  buildPage,
  type Density,
  gradeLabel,
  PAGES_PER_WEEK,
  pageCount,
  pageLabel,
  type ReviewItem,
  type StudyPage,
} from './schedule';
import { GRADES, TOPICS } from './topics';
import type { Grade } from './types';

const STORE_KEY = 'officekit.lab.handwriting.v2';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

interface Prefs {
  grade: Grade;
  /** 공책 1주 월요일. 고르는 날짜가 어느 요일이든 그 주 월요일로 맞춘다. */
  start: string;
  date: string;
  font: string;
  density: Density;
}

function defaultPrefs(): Prefs {
  const today = todayString();
  return { grade: 5, start: mondayOf(today), date: today, font: 'school', density: 'normal' };
}

const esc = (text: string): string => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function loadPrefs(): Prefs {
  const base = defaultPrefs();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Prefs>;
    const date = (value: unknown, fallback: string): string =>
      typeof value === 'string' && DATE_RE.test(value) ? value : fallback;
    return {
      grade: GRADES.includes(saved.grade as Grade) ? (saved.grade as Grade) : base.grade,
      start: mondayOf(date(saved.start, base.start)),
      date: date(saved.date, base.date),
      font: typeof saved.font === 'string' ? saved.font : base.font,
      density: saved.density === 'light' ? 'light' : 'normal',
    };
  } catch {
    return base;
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

const WEEKDAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'] as const;

function dateText(value: string): string {
  const [y, m, d] = value.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAY_NAMES[weekdayIndex(value)]})`;
}

function head(grade: Grade, meta: string, date: string): string {
  return `<header class="sheet-head"><div><strong>옷깃 키즈 · 글씨 공부</strong><span>${esc(gradeLabel(grade))} · ${esc(meta)}</span></div><div class="who">이름 <i></i> <b>${esc(dateText(date))}</b></div></header>`;
}

function answers(list: readonly string[]): string {
  return `<p class="answers">정답 ${list.map((text, i) => `${i + 1}) ${esc(text)}`).join('&nbsp;&nbsp;')}</p>`;
}

const foot = (body: string): string =>
  `<footer class="sheet-foot"><div>${body}</div><div class="stamp">참 잘했어요</div></footer>`;

function renderPage(page: StudyPage, date: string): string {
  if (page.kind === 'daily') {
    const sentences = page.sentences
      .map((sentence, i) => {
        const rows = layoutCells(sentence.text);
        return `<li class="sentence"><span class="num">${i + 1}</span>${grid(rows, true, 'trace')}${grid(rows, false, 'self')}</li>`;
      })
      .join('');
    return `<section class="sheet">${head(page.grade, `${page.week + 1}주 ${page.weekday}요일 · ${page.day + 1}일째`, date)}
      <h2 class="topic"><span class="subject">${esc(page.topic.subject)}</span>${esc(page.topic.title)}</h2>
      <ol class="sentences">${sentences}</ol>
      ${reviewList(page.reviews)}
      ${foot(
        `<p class="more"><b>한 줄 더 알기</b> ${esc(page.topic.more)}</p>${
          page.reviews.length > 0 ? answers(page.reviews.map((item) => item.blank)) : ''
        }`,
      )}
    </section>`;
  }

  if (page.kind === 'test') {
    const dictation = page.dictation
      .map((text, i) => {
        const rows = layoutCells(text);
        return `<li class="sentence"><span class="num">${i + 1}</span>${grid(rows, false, 'self')}</li>`;
      })
      .join('');
    return `<section class="sheet">${head(page.grade, `${page.week + 1}주 토요일 · 받아쓰기 시험`, date)}
      <h2 class="topic"><span class="subject">시험</span>이번 주 받아쓰기</h2>
      <p class="guide">어른이 맨 아래 거꾸로 적힌 문장을 천천히 두 번씩 불러 주세요.</p>
      <ol class="sentences">${dictation}</ol>
      ${reviewList(page.reviews)}
      ${foot(answers([...page.dictation, ...page.reviews.map((item) => `(빈칸) ${item.blank}`)]))}
    </section>`;
  }

  const empty = [
    Array.from({ length: ROW_CELLS }, () => ''),
    Array.from({ length: ROW_CELLS }, () => ''),
  ];
  return `<section class="sheet">${head(page.grade, `${page.week + 1}주 일요일 · 오래 기억하기`, date)}
    <h2 class="topic"><span class="subject">복습</span>지난 공부 다시 꺼내기</h2>
    <p class="guide">이번 주 문장과 몇 주 전에 배운 문장을 섞었습니다. 기억이 안 나도 먼저 떠올려 본 뒤 답을 확인하세요.</p>
    ${reviewList(page.reviews)}
    <section class="reflect"><h3>이번 주 가장 기억에 남는 문장 <small>${esc(page.titles.join(' · '))}</small></h3>${grid(empty, false, 'self')}</section>
    ${foot(answers(page.reviews.map((item) => item.blank)))}
  </section>`;
}

function renderGap(date: string, message: string): string {
  return `<section class="sheet gap"><p><b>${esc(dateText(date))}</b>${esc(message)}</p></section>`;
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
  const startInput = $<HTMLInputElement>('hw-start');
  const dateInput = $<HTMLInputElement>('hw-date');
  const fontSelect = $<HTMLSelectElement>('hw-font');
  const densitySelect = $<HTMLSelectElement>('hw-density');
  const printButton = $<HTMLButtonElement>('hw-print');
  const info = $<HTMLParagraphElement>('hw-info');
  const calendar = $<HTMLDivElement>('hw-calendar');
  const sheets = $<HTMLDivElement>('hw-sheets');
  const status = $<HTMLParagraphElement>('hw-status');

  const prefs = loadPrefs();
  let month = prefs.date;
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
    (grade) => `<option value="${grade}">${esc(gradeLabel(grade))}</option>`,
  ).join('');

  const topics = () => TOPICS[prefs.grade];
  const indexOf = (date: string): number => pageIndexFor(prefs.start, date);
  const inRange = (index: number): boolean => index >= 0 && index < pageCount(topics());

  const sheetFor = (date: string): string => {
    const index = indexOf(date);
    if (index < 0) return renderGap(date, ' — 시작 주보다 앞선 날입니다. 시작 주를 바꿔 보세요.');
    if (!inRange(index)) return renderGap(date, ' — 이 학년 공책이 끝난 뒤입니다.');
    return renderPage(buildPage(prefs.grade, topics(), index, prefs.density), date);
  };

  const applyFont = (): void => {
    const font = FONTS.find((item) => item.id === prefs.font);
    document.documentElement.style.setProperty(
      '--trace-font',
      `'${font?.family ?? 'Lab Nanum'}', 'Lab Nanum', sans-serif`,
    );
  };

  const renderCalendar = (): void => {
    const today = todayString();
    const current = month.slice(0, 7);
    const days = monthGrid(month)
      .map((day) => {
        const label = pageLabel(topics(), indexOf(day));
        const classes = [
          'day',
          day.slice(0, 7) === current ? '' : 'other',
          label ? '' : 'off',
          day === prefs.date ? 'selected' : '',
          day === today ? 'today' : '',
          weekdayIndex(day) >= 5 ? 'weekend' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<button type="button" class="${classes}" data-date="${day}"><b>${Number(day.slice(8))}</b><span>${esc(label ?? '')}</span></button>`;
      })
      .join('');
    const [y, m] = current.split('-').map(Number);
    calendar.innerHTML = `<div class="cal-head"><button type="button" data-month="-1" aria-label="이전 달">◀</button><strong>${y}년 ${m}월</strong><button type="button" data-month="1" aria-label="다음 달">▶</button></div>
      <div class="cal-grid">${WEEKDAY_NAMES.map((name) => `<i>${name}</i>`).join('')}${days}</div>`;
  };

  const sync = (): void => {
    gradeSelect.value = String(prefs.grade);
    startInput.value = prefs.start;
    dateInput.value = prefs.date;
    fontSelect.value = prefs.font;
    densitySelect.value = prefs.density;
    const index = indexOf(prefs.date);
    const last = addDays(prefs.start, pageCount(topics()) - 1);
    info.textContent = inRange(index)
      ? `${Math.floor(index / PAGES_PER_WEEK) + 1}주째 · 공책은 ${dateText(last)}까지`
      : `공책 기간: ${dateText(prefs.start)} ~ ${dateText(last)}`;
    printButton.disabled = !inRange(index);
    applyFont();
    renderCalendar();
    sheets.innerHTML = sheetFor(prefs.date);
    savePrefs(prefs);
  };

  const setDate = (date: string): void => {
    prefs.date = date;
    month = date;
    sync();
  };

  gradeSelect.addEventListener('change', () => {
    prefs.grade = Number(gradeSelect.value) as Grade;
    sync();
  });
  startInput.addEventListener('change', () => {
    if (DATE_RE.test(startInput.value)) prefs.start = mondayOf(startInput.value);
    sync();
  });
  dateInput.addEventListener('change', () => {
    if (DATE_RE.test(dateInput.value)) setDate(dateInput.value);
    else sync();
  });
  fontSelect.addEventListener('change', () => {
    prefs.font = fontSelect.value;
    sync();
  });
  densitySelect.addEventListener('change', () => {
    prefs.density = densitySelect.value === 'light' ? 'light' : 'normal';
    sync();
  });
  $('hw-prev').addEventListener('click', () => setDate(addDays(prefs.date, -1)));
  $('hw-next').addEventListener('click', () => setDate(addDays(prefs.date, 1)));
  $('hw-today').addEventListener('click', () => setDate(todayString()));
  calendar.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!target) return;
    if (target.dataset.date) setDate(target.dataset.date);
    else if (target.dataset.month) {
      const shift = new Date(`${month.slice(0, 7)}-15T00:00:00Z`);
      shift.setUTCMonth(shift.getUTCMonth() + Number(target.dataset.month));
      month = shift.toISOString().slice(0, 10);
      renderCalendar();
    }
  });
  printButton.addEventListener('click', () => window.print());
  $('hw-print-week').addEventListener('click', () => {
    const monday = mondayOf(prefs.date);
    const week = Array.from({ length: PAGES_PER_WEEK }, (_, i) => addDays(monday, i)).filter(
      (day) => inRange(indexOf(day)),
    );
    if (week.length === 0) return;
    sheets.innerHTML = week.map(sheetFor).join('');
    window.addEventListener('afterprint', () => sync(), { once: true });
    window.print();
  });

  sync();
}
