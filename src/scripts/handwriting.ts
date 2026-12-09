import { SPRITE_URL } from '@/data/sprite';
import {
  addDays,
  mondayOf,
  monthGrid,
  pageIndexFor,
  todayString,
  weekdayIndex,
} from '@/lib/handwriting/calendar';
import { layoutCells } from '@/lib/handwriting/cells';
import { DEFAULT_FONT, FALLBACK_FONT, FONTS } from '@/lib/handwriting/fonts';
import { layoutStyle, sheetLayout } from '@/lib/handwriting/layout';
import { pdfFileName } from '@/lib/handwriting/pdf-name';
import {
  buildPage,
  DAYS_PER_WEEK,
  type DailyPage,
  type Density,
  type FridayMode,
  gradeLabel,
  PAGES_PER_WEEK,
  pageCount,
  pageLabel,
  type ReviewItem,
  type StudyPage,
  splitBlank,
  type TestPage,
} from '@/lib/handwriting/schedule';
import { GRADES, loadTopics } from '@/lib/handwriting/topics';
import type { Grade, Sentence, Topic } from '@/lib/handwriting/types';
import { saveSheetsAsPdf } from '@/scripts/handwriting-pdf';

const STORE_KEY = 'officekit.lab.handwriting.v2';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 단면은 한 장에 새 문장과 복습을 모두, 양면은 앞면 새 문장·뒷면 복습. */
type PrintMode = 'single' | 'duplex';

interface Prefs {
  grade: Grade;
  /** 공책 1주 월요일. 고르는 날짜가 어느 요일이든 그 주 월요일로 맞춘다. */
  start: string;
  date: string;
  font: string;
  density: Density;
  mode: PrintMode;
  friday: FridayMode;
}

function defaultPrefs(): Prefs {
  const today = todayString();
  return {
    grade: 5,
    start: mondayOf(today),
    date: today,
    font: DEFAULT_FONT,
    density: 'normal',
    mode: 'single',
    friday: 'topic',
  };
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
      mode: saved.mode === 'duplex' ? 'duplex' : 'single',
      friday: saved.friday === 'writing' ? 'writing' : 'topic',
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

const MISS_KEY = 'officekit.lab.handwriting.misses.v1';
const MISS_LIMIT = 300;

interface MissRecord {
  /** `${topic.id}:${sentenceIndex}` */
  readonly key: string;
  /** 오답을 기록한 장 날짜(YYYY-MM-DD). */
  readonly date: string;
  readonly grade: Grade;
}

function loadMisses(): MissRecord[] {
  try {
    const raw = localStorage.getItem(MISS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is MissRecord =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as MissRecord).key === 'string' &&
          /^[gm]\d-w\d{2}-\d+:\d+$/.test((item as MissRecord).key) &&
          typeof (item as MissRecord).date === 'string' &&
          DATE_RE.test((item as MissRecord).date) &&
          GRADES.includes((item as MissRecord).grade),
      )
      .slice(-MISS_LIMIT);
  } catch {
    return [];
  }
}

function saveMisses(list: readonly MissRecord[]): void {
  try {
    localStorage.setItem(MISS_KEY, JSON.stringify(list.slice(-MISS_LIMIT)));
  } catch {
    // 저장소를 못 쓰면 기록하지 못할 뿐, 인쇄는 계속 된다.
  }
}

const cell = (text = ''): string => `<span class="cell">${esc(text)}</span>`;

function grid(
  rows: readonly (readonly string[])[],
  trace: boolean,
  kind: string,
  label = '',
): string {
  const body = rows
    .map((row) => `<div class="row">${row.map((ch) => cell(trace ? ch : '')).join('')}</div>`)
    .join('');
  const name = label ? `<span class="grid-label">${esc(label)}</span>` : '';
  return `<div class="grid ${kind}">${name}${body}</div>`;
}

// ago는 달력 날짜가 아니라 '공부한 날' 수다. 주말을 빼고 세므로 '일 전' 대신 '번 전 공부'로 적는다.
const agoLabel = (ago: number): string =>
  ago < 0 ? '지난번' : ago === 0 ? '이번 주' : `${ago}번 전 공부`;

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

const icon = (name: string): string =>
  `<svg class="app-icon-svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="${SPRITE_URL}#i-${name}"></use></svg>`;

const WEEKDAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'] as const;

function dateText(value: string): string {
  const [y, m, d] = value.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAY_NAMES[weekdayIndex(value)]})`;
}

function head(grade: Grade, meta: string, date: string): string {
  return `<header class="sheet-head"><div><strong>오피스킷 키즈 · 글씨 공부</strong><span>${esc(gradeLabel(grade))} · ${esc(meta)}</span></div><div class="who">이름 <i></i> <b>${esc(dateText(date))}</b></div></header>`;
}

function answers(list: readonly string[]): string {
  return `<p class="answers">정답 ${list.map((text, i) => `${i + 1}) ${esc(text)}`).join('&nbsp;&nbsp;')}</p>`;
}

const foot = (body: string): string =>
  `<footer class="sheet-foot"><div>${body}</div><div class="stamp">참 잘했어요</div></footer>`;

/** 문장 연습 칸. 단면은 4줄, 양면 앞면은 6줄이다. */
function practiceList(
  sentences: readonly Sentence[],
  layout: ReturnType<typeof sheetLayout>,
  rounds: 4 | 6,
): string {
  const blank = Array.from({ length: layout.perRow }, () => '');
  return sentences
    .map((sentence, i) => {
      const rows = layoutCells(sentence.text, layout.perRow);
      // 두 줄 문장은 두 줄이 한 번이다. 4줄이면 1회, 6줄이면 2회.
      const copies = rounds === 6 ? (rows.length === 1 ? 3 : 2) : rows.length === 1 ? 2 : 1;
      const blankRows = rounds - copies * rows.length;
      let body = '';
      for (let copy = 0; copy < copies; copy++) {
        body += grid(rows, true, 'trace', copies > 1 ? `따라 ${copy + 1}` : '따라');
      }
      if (rows.length === 1) {
        for (let line = 0; line < blankRows; line++) {
          body += grid([blank], false, 'self', `혼자 ${line + 1}`);
        }
      } else {
        body += grid(
          Array.from({ length: blankRows }, () => blank),
          false,
          'self',
          '혼자',
        );
      }
      return `<li class="sentence"><span class="num">${i + 1}</span>${body}</li>`;
    })
    .join('');
}

function renderDaily(
  page: DailyPage,
  date: string,
  mode: PrintMode,
  priority: readonly ReviewItem[] = [],
): string {
  const layout = sheetLayout(page.grade);
  // 지난번 틀린 문장을 일반 복습보다 먼저 보여 준다. 같은 문장이 겹치면 한 번만.
  const reviewKeys = new Set(
    page.reviews.map((item) => `${item.before}${item.blank}${item.after}`),
  );
  const reviews = [
    ...priority.filter((item) => !reviewKeys.has(`${item.before}${item.blank}${item.after}`)),
    ...page.reviews,
  ];
  const open = `<section class="sheet guide-${layout.guide}" style="${layoutStyle(layout)}">`;
  const meta = `${page.week + 1}주 ${page.weekday}요일 · ${page.day + 1}일째`;
  const front = `${open}${head(page.grade, mode === 'duplex' ? `앞면 · ${meta}` : meta, date)}
    <h2 class="topic"><span class="subject">${esc(page.topic.subject)}</span>${esc(page.topic.title)}</h2>
    <ol class="sentences">${practiceList(page.sentences, layout, mode === 'duplex' ? 6 : 4)}</ol>
    ${
      mode === 'duplex'
        ? `<p class="guide">따라쓰기로 익힌 뒤 빈칸에 혼자 써 보세요. 복습은 뒷면에 있습니다.</p>`
        : reviewList(reviews)
    }
    ${foot(
      `<p class="more"><b>한 줄 더 알기</b> ${esc(page.topic.more)}</p>${
        mode === 'single' && reviews.length > 0 ? answers(reviews.map((item) => item.blank)) : ''
      }${selfCheck()}`,
    )}
  </section>`;

  if (mode === 'single' || reviews.length === 0) return front;

  const empty = [
    Array.from({ length: layout.perRow }, () => ''),
    Array.from({ length: layout.perRow }, () => ''),
  ];
  const back = `${open}${head(page.grade, `뒷면 · ${meta} · 복습`, date)}
    <h2 class="topic"><span class="subject">복습</span>어제까지 배운 문장</h2>
    <p class="guide">빈칸에 알맞은 말을 써 보세요. 답은 맨 아래에 거꾸로 적혀 있습니다.</p>
    ${reviewList(reviews)}
    <section class="reflect"><h3>틀린 문장은 한 번 더 <small>기억이 안 났던 문장을 골라 써 보세요</small></h3>${grid(
      empty,
      false,
      'self',
    )}</section>
    ${foot(answers(reviews.map((item) => item.blank)))}
  </section>`;
  return front + back;
}

function renderTest(page: TestPage, date: string, mode: PrintMode): string {
  const layout = sheetLayout(page.grade);
  const open = `<section class="sheet guide-${layout.guide}" style="${layoutStyle(layout)}">`;
  const meta = `${page.week + 1}주 토요일 · 받아쓰기 시험`;
  const dictation = page.dictation
    .map((text, i) => {
      const rows = layoutCells(text, layout.perRow);
      return `<li class="sentence"><span class="num">${i + 1}</span>${grid(rows, false, 'self')}</li>`;
    })
    .join('');
  const front = `${open}${head(page.grade, mode === 'duplex' ? `앞면 · ${meta}` : meta, date)}
    <h2 class="topic"><span class="subject">시험</span>이번 주 받아쓰기</h2>
    <p class="guide">어른이 맨 아래 거꾸로 적힌 문장을 천천히 두 번씩 불러 주세요.</p>
    <ol class="sentences">${dictation}</ol>
    ${
      mode === 'duplex'
        ? `<p class="guide">빈칸 복습은 뒷면에 있습니다.</p>`
        : reviewList(page.reviews)
    }
    ${foot(
      answers([
        ...page.dictation,
        ...(mode === 'single' ? page.reviews.map((item) => `(빈칸) ${item.blank}`) : []),
      ]),
    )}
  </section>`;

  if (mode === 'single' || page.reviews.length === 0) return front;

  const back = `${open}${head(page.grade, `뒷면 · ${meta} · 복습`, date)}
    <h2 class="topic"><span class="subject">복습</span>이번 주 문장 빈칸</h2>
    <p class="guide">받아쓰기로 쓴 문장과 다른 문장을 빈칸으로 다시 확인합니다.</p>
    ${reviewList(page.reviews)}
    ${foot(answers(page.reviews.map((item) => `(빈칸) ${item.blank}`)))}
  </section>`;
  return front + back;
}

function renderPage(
  page: StudyPage,
  date: string,
  mode: PrintMode,
  priority: readonly ReviewItem[] = [],
): string {
  if (page.kind === 'daily') return renderDaily(page, date, mode, priority);
  if (page.kind === 'test') return renderTest(page, date, mode);
  if (page.kind === 'writing') {
    return renderWeekWriting(page.grade, page.topics, date, '금요일 · 이번 주 문장 잇기');
  }

  const layout = sheetLayout(page.grade);
  const empty = [
    Array.from({ length: layout.perRow }, () => ''),
    Array.from({ length: layout.perRow }, () => ''),
  ];
  return `<section class="sheet guide-${layout.guide}" style="${layoutStyle(layout)}">${head(
    page.grade,
    `${page.week + 1}주 일요일 · 오래 기억하기`,
    date,
  )}
    <h2 class="topic"><span class="subject">복습</span>지난 공부 다시 꺼내기</h2>
    <p class="guide">이번 주 문장과 몇 주 전에 배운 문장을 섞었습니다. 기억이 안 나도 먼저 떠올려 본 뒤 답을 확인하세요.</p>
    ${reviewList(page.reviews)}
    <section class="reflect"><h3>이번 주 가장 기억에 남는 문장 <small>${esc(page.titles.join(' · '))}</small></h3>${grid(
      empty,
      false,
      'self',
    )}</section>
    ${foot(answers(page.reviews.map((item) => item.blank)))}
  </section>`;
}

/** 인쇄물 맨 아래의 자기 점검. 브라우저 상태와 무관한 종이 체크박스다. */
function selfCheck(): string {
  return `<p class="self-check"><b>스스로 점검</b><span>□ 칸에 맞게</span><span>□ 또박또박</span><span>□ 끝까지</span></p>`;
}

/** 오답만 모아 다시 쓰는 한 장. 현재 학년의 칸 규격을 그대로 쓴다. */
function renderMissSheet(grade: Grade, sentences: readonly Sentence[], date: string): string {
  const layout = sheetLayout(grade);
  return `<section class="sheet guide-${layout.guide}" style="${layoutStyle(layout)}">
    ${head(grade, '오답 복습 · 틀린 문장', date)}
    <h2 class="topic"><span class="subject">복습</span>틀린 문장 다시 쓰기</h2>
    <p class="guide">지난번에 틀린 문장입니다. 따라 쓰고 빈칸에 혼자 써 보세요.</p>
    <ol class="sentences">${practiceList(sentences, layout, 4)}</ol>
    ${foot('<p class="more"><b>한 번 더</b> 틀린 문장은 다음 장에서도 다시 만나요.</p>')}
  </section>`;
}

const shortDate = (value: string): string =>
  `${Number(value.slice(5, 7))}/${Number(value.slice(8))}`;

/** 주간 묶음의 표지. 7일 체크와 양면 인쇄 순서를 종이에 남긴다. */
function renderWeekCover(
  grade: Grade,
  week: number,
  weekTopics: readonly Topic[],
  monday: string,
  mode: PrintMode,
  friday: FridayMode,
): string {
  const layout = sheetLayout(grade);
  const days = ['월', '화', '수', '목', '금', '토', '일'];
  const topics = weekTopics
    .map(
      (topic) => `<li><span class="subject">${esc(topic.subject)}</span>${esc(topic.title)}</li>`,
    )
    .join('');
  const checks = days
    .map(
      (day, index) =>
        `<li><span>${day}</span><small>${shortDate(addDays(monday, index))}</small><i class="cover-box"></i></li>`,
    )
    .join('');
  const fridayNote =
    friday === 'writing'
      ? ' 금요일은 새 문장 대신 이번 주 문장으로 짧은 글을 씁니다.'
      : ' 마지막에 이번 주 문장 잇기 장이 옵니다.';
  const note =
    mode === 'duplex'
      ? `양면(긴 쪽 넘김)으로 인쇄하세요. 표지 뒤 빈 면 다음에 월요일부터 이어집니다.${fridayNote}`
      : `단면으로 인쇄하면 표지 다음에 월요일 장이 이어집니다.${fridayNote}`;
  return `<section class="sheet cover guide-${layout.guide}" style="${layoutStyle(layout)}">
    <div class="cover-top"><strong>오피스킷 키즈 · 글씨 공부</strong><span>${esc(gradeLabel(grade))}</span></div>
    <div class="cover-week"><b>${week + 1}주</b><span>${dateText(monday)} ~ ${dateText(addDays(monday, 6))}</span></div>
    <h2 class="cover-title">이번 주 공부</h2>
    <ol class="cover-topics">${topics}</ol>
    <section class="cover-check"><h3>이번 주 체크</h3><ul>${checks}</ul></section>
    <p class="cover-note">${note}</p>
    <p class="cover-goal">이번 주 목표 <i></i></p>
    <div class="stamp">참 잘했어요</div>
  </section>`;
}

/** 주말에 이번 주 문장을 엮어 짧은 글을 쓰는 장. */
function renderWeekWriting(
  grade: Grade,
  weekTopics: readonly Topic[],
  date: string,
  meta = '이번 주 문장 잇기',
): string {
  const layout = sheetLayout(grade);
  const bank = weekTopics
    .map(
      (topic, index) =>
        `<li><b>${index + 1}</b><span class="subject">${esc(topic.subject)}</span>${esc(
          topic.sentences[0]?.text ?? topic.title,
        )}</li>`,
    )
    .join('');
  const rows = Array.from({ length: 6 }, () => Array.from({ length: layout.perRow }, () => ''));
  return `<section class="sheet guide-${layout.guide}" style="${layoutStyle(layout)}">
    ${head(grade, meta, date)}
    <h2 class="topic"><span class="subject">쓰기</span>이번 주 문장으로 짧은 글 짓기</h2>
    <p class="guide">아래 문장을 하나씩 넣어 5~6문장짜리 짧은 글을 써 보세요. 순서를 바꾸어도 좋습니다.</p>
    <ol class="word-bank">${bank}</ol>
    <div class="write-area">${grid(rows, false, 'self')}</div>
    ${foot(`<p class="more"><b>한 번 더</b> 다 쓴 글은 소리 내어 읽어 보세요.</p>${selfCheck()}`)}
  </section>`;
}

/** 양면 인쇄에서 표지와 첫 장 사이를 맞추기 위한 빈 면. */
function renderBlankSheet(grade: Grade): string {
  const layout = sheetLayout(grade);
  return `<section class="sheet blank guide-${layout.guide}" style="${layoutStyle(layout)}">
    <p>이 면은 양면 인쇄 순서를 맞추기 위한 빈 면입니다.</p>
  </section>`;
}

const countPages = (html: string): number => (html.match(/<section class="sheet/g) ?? []).length;

function renderGap(date: string, message: string): string {
  return `<section class="sheet gap"><p><b>${esc(dateText(date))}</b>${esc(message)}</p></section>`;
}

const loaded = new Map<string, Promise<boolean>>();

/** 글꼴은 고를 때에만 내려받는다(손글씨 원본 파일은 수 MB라 처음부터 다 받지 않는다). */
function loadFont(id: string): Promise<boolean> {
  const font = FONTS.find((item) => item.id === id);
  if (!font) return Promise.resolve(false);
  let pending = loaded.get(id);
  if (!pending) {
    const face = new FontFace(font.family, `url(${font.file})`);
    pending = face.load().then(
      () => {
        document.fonts.add(face);
        return true;
      },
      () => false,
    );
    loaded.set(id, pending);
  }
  return pending;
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
  const modeSelect = $<HTMLSelectElement>('hw-mode');
  const fridaySelect = $<HTMLSelectElement>('hw-friday');
  const printButton = $<HTMLButtonElement>('hw-print');
  const pdfButton = $<HTMLButtonElement>('hw-pdf');
  const weekPrintButton = $<HTMLButtonElement>('hw-print-week');
  const pdfWeekButton = $<HTMLButtonElement>('hw-pdf-week');
  const missPdfButton = $<HTMLButtonElement>('hw-miss-pdf');
  const missPrintButton = $<HTMLButtonElement>('hw-miss-print');
  const pdfStatus = $<HTMLParagraphElement>('hw-pdf-status');
  const copyNameButton = $<HTMLButtonElement>('hw-copy-name');
  const info = $<HTMLParagraphElement>('hw-info');
  const calendar = $<HTMLDivElement>('hw-calendar');
  const sheets = $<HTMLDivElement>('hw-sheets');
  const status = $<HTMLParagraphElement>('hw-status');
  const root = $<HTMLElement>('hw-root');
  const available = new Set((root.dataset.fonts ?? FALLBACK_FONT).split(','));
  const choices = FONTS.filter((font) => available.has(font.id));

  const prefs = loadPrefs();
  // 개념 찾기에서 넘어오는 딥링크: ?grade=6&topic=g6-w01-1
  const params = new URLSearchParams(location.search);
  const urlGrade = Number(params.get('grade'));
  if (GRADES.includes(urlGrade as Grade)) prefs.grade = urlGrade as Grade;
  const urlDate = params.get('date');
  if (urlDate && DATE_RE.test(urlDate)) prefs.date = urlDate;
  let month = prefs.date;
  fontSelect.innerHTML = choices
    .map((font) => `<option value="${font.id}">${esc(font.label)}</option>`)
    .join('');
  if (!available.has(prefs.font))
    prefs.font = available.has(DEFAULT_FONT) ? DEFAULT_FONT : FALLBACK_FONT;

  gradeSelect.innerHTML = GRADES.map(
    (grade) => `<option value="${grade}">${esc(gradeLabel(grade))}</option>`,
  ).join('');

  let topics: readonly Topic[] = [];
  let loadingGrade: Grade | null = null;
  let currentPage: StudyPage | null = null;
  const indexOf = (date: string): number => pageIndexFor(prefs.start, date);
  const inRange = (index: number): boolean =>
    topics.length > 0 && index >= 0 && index < pageCount(topics);

  const pageFor = (date: string): StudyPage | null => {
    const index = indexOf(date);
    if (!inRange(index)) return null;
    return buildPage(prefs.grade, topics, index, prefs.density, prefs.friday);
  };

  /** 지난 평일에 기록한 오답 중 최근 2개. 현재 장보다 이전 날짜만 쓴다. */
  const priorityItems = (grade: Grade, date: string): ReviewItem[] => {
    const byId = new Map(topics.map((topic) => [topic.id, topic]));
    const seen = new Set<string>();
    return loadMisses()
      .filter((miss) => miss.grade === grade && miss.date < date)
      .sort((a, b) => b.date.localeCompare(a.date))
      .flatMap((miss) => {
        if (seen.has(miss.key)) return [];
        seen.add(miss.key);
        const at = miss.key.lastIndexOf(':');
        const topic = byId.get(miss.key.slice(0, at));
        const sentence = topic?.sentences[Number(miss.key.slice(at + 1))];
        if (!topic || !sentence) return [];
        return [
          {
            ...splitBlank(sentence),
            blank: sentence.blank,
            ago: -1,
            topic: topic.title,
          },
        ];
      })
      .slice(0, 2);
  };

  const sheetFor = (date: string): string => {
    const index = indexOf(date);
    if (index < 0) return renderGap(date, ' — 시작 주보다 앞선 날입니다. 시작 주를 바꿔 보세요.');
    if (!inRange(index)) return renderGap(date, ' — 이 학년 공책이 끝난 뒤입니다.');
    const page = buildPage(prefs.grade, topics, index, prefs.density, prefs.friday);
    const priority = page.kind === 'daily' ? priorityItems(page.grade, date) : [];
    return renderPage(page, date, prefs.mode, priority);
  };

  /** 화면과 인쇄 제목에 쓸 PDF 파일 이름. */
  const nameFor = (page: StudyPage | null): string | null => {
    if (!page) return null;
    const common = {
      grade: prefs.grade,
      date: prefs.date,
      mode: prefs.mode,
      font: prefs.font,
      density: prefs.density,
      week: page.week + 1,
    };
    if (page.kind === 'daily')
      return pdfFileName({ ...common, kind: 'daily', topic: page.topic.title });
    if (page.kind === 'writing') return pdfFileName({ ...common, kind: 'writing' });
    if (page.kind === 'test') return pdfFileName({ ...common, kind: 'test' });
    return pdfFileName({ ...common, kind: 'sunday' });
  };

  const weekName = (): string => {
    const monday = mondayOf(prefs.date);
    const week = Math.max(1, Math.floor(indexOf(monday) / PAGES_PER_WEEK) + 1);
    return pdfFileName({
      grade: prefs.grade,
      date: monday,
      endDate: addDays(monday, 6),
      mode: prefs.mode,
      font: prefs.font,
      density: prefs.density,
      kind: 'week',
      week,
    });
  };

  const missName = (): string =>
    pdfFileName({
      grade: prefs.grade,
      date: prefs.date,
      mode: 'single',
      font: prefs.font,
      kind: 'miss',
    });

  /** 인쇄 대화상자가 PDF 기본 이름으로 쓰도록 문서 제목을 잠깐 바꾼다. */
  const printWithTitle = (name: string, render?: () => void): void => {
    const previous = document.title;
    document.title = name.replace(/\.pdf$/, '');
    render?.();
    window.addEventListener(
      'afterprint',
      () => {
        document.title = previous;
        sync();
      },
      { once: true },
    );
    window.print();
  };

  const pdfFont = () => {
    const font = FONTS.find((item) => item.id === prefs.font);
    return font ? { family: font.family, file: font.file } : null;
  };

  let pdfBusy = false;
  const exportPdf = async (name: string, render?: () => void): Promise<void> => {
    if (pdfBusy) return;
    pdfBusy = true;
    const buttons = [
      pdfButton,
      pdfWeekButton,
      missPdfButton,
      printButton,
      weekPrintButton,
      missPrintButton,
    ];
    buttons.forEach((button) => {
      button.disabled = true;
    });
    pdfStatus.textContent = 'PDF 만드는 중…';
    try {
      if (render) render();
      await loadFont(prefs.font);
      await document.fonts.ready;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      const elements = Array.from(sheets.querySelectorAll<HTMLElement>('.sheet'));
      await saveSheetsAsPdf(elements, name, pdfFont(), (done, total) => {
        pdfStatus.textContent = `PDF 만드는 중… ${done}/${total}쪽`;
      });
      pdfStatus.textContent = 'PDF를 저장했습니다.';
    } catch (error) {
      console.error(error);
      pdfStatus.textContent = 'PDF를 만들지 못했습니다. «인쇄»에서 PDF로 저장해 주세요.';
    } finally {
      pdfBusy = false;
      buttons.forEach((button) => {
        button.disabled = false;
      });
      sync();
    }
  };

  const missList = $<HTMLDivElement>('hw-miss-list');
  const missStatus = $<HTMLParagraphElement>('hw-miss-status');
  const filenameLine = $<HTMLParagraphElement>('hw-filename');
  const weekFilenameLine = $<HTMLParagraphElement>('hw-week-filename');

  const renderMissEditor = (page: StudyPage | null): void => {
    if (!page || page.kind !== 'daily') {
      missList.innerHTML = '<p class="hint">평일 장에서 그날 새 문장을 기록할 수 있습니다.</p>';
      return;
    }
    const topic = page.topic;
    const saved = new Set(
      loadMisses()
        .filter((miss) => miss.grade === page.grade && miss.date === prefs.date)
        .map((miss) => miss.key),
    );
    missList.innerHTML = page.sentences
      .map(
        (sentence, index) =>
          `<label class="hw-miss-item"><input type="checkbox" value="${index}" ${
            saved.has(`${topic.id}:${index}`) ? 'checked' : ''
          }><span class="hw-miss-num">${index + 1}</span><span>${esc(sentence.text)}</span></label>`,
      )
      .join('');
  };

  const conceptDetails = $<HTMLDetailsElement>('hw-concept');
  const conceptBody = $<HTMLDivElement>('hw-concept-body');

  /** 파일럿 개념 메타데이터를 화면에만 보여 준다. 인쇄물에는 넣지 않는다. */
  const renderConceptNote = (page: StudyPage | null): void => {
    if (!page || page.kind !== 'daily' || !page.topic.concept) {
      conceptDetails.hidden = true;
      conceptBody.innerHTML = '';
      return;
    }
    const concept = page.topic.concept;
    const source = concept.sourceUrl
      ? `<a href="${esc(concept.sourceUrl)}" rel="noopener" target="_blank">${esc(concept.source)}</a>`
      : esc(concept.source);
    const specific = page.topic.sentences
      .map((sentence, index) => ({ sentence, index }))
      .filter(({ sentence }) => sentence.source && sentence.source !== concept.source);
    conceptDetails.hidden = false;
    conceptBody.innerHTML = `<dl>
      <dt>개념 ID</dt><dd><code>${esc(concept.conceptId)}</code></dd>
      <dt>단원</dt><dd>${esc(concept.unit)}</dd>
      <dt>출처</dt><dd>${source}</dd>
      ${
        concept.misconception
          ? `<dt>흔한 오해와 바로잡기</dt><dd class="hw-concept-misconception">${esc(concept.misconception)}</dd>`
          : ''
      }
      <dt>검수일</dt><dd>${esc(concept.reviewedAt)}</dd>
      ${
        specific.length
          ? `<dt>문장별 보강 출처</dt><dd><ul class="hw-concept-sentences">${specific
              .map(({ sentence, index }) => {
                const note = sentence.sourceUrl
                  ? `<a href="${esc(sentence.sourceUrl)}" rel="noopener" target="_blank">${esc(sentence.source ?? '')}</a>`
                  : esc(sentence.source ?? '');
                return `<li><b>${index + 1}</b> ${esc(sentence.text)} — ${note}</li>`;
              })
              .join('')}</ul></dd>`
          : ''
      }
    </dl>
    <p class="hw-concept-note">화면에만 보이며 인쇄물에는 들어가지 않습니다.</p>`;
  };

  /** 현재 학년의 오답을 모아 한 장으로 만든다. 기록은 브라우저에만 있다. */
  const missSheet = (): { html: string; count: number } | null => {
    const layout = sheetLayout(prefs.grade);
    const max = Math.max(1, Math.min(6, Math.floor((275 - 80) / (4 * layout.cellMm))));
    const byId = new Map(topics.map((topic) => [topic.id, topic]));
    const seen = new Set<string>();
    const sentences: Sentence[] = [];
    for (const miss of loadMisses()
      .filter((item) => item.grade === prefs.grade)
      .sort((a, b) => b.date.localeCompare(a.date))) {
      if (seen.has(miss.key)) continue;
      seen.add(miss.key);
      const at = miss.key.lastIndexOf(':');
      const topic = byId.get(miss.key.slice(0, at));
      const sentence = topic?.sentences[Number(miss.key.slice(at + 1))];
      if (sentence) sentences.push(sentence);
      if (sentences.length >= max) break;
    }
    if (sentences.length === 0) {
      missStatus.textContent = '이 학년에 기록된 오답이 없습니다.';
      return null;
    }
    return {
      html: renderMissSheet(prefs.grade, sentences, prefs.date),
      count: sentences.length,
    };
  };

  const printMissSheet = (): void => {
    const built = missSheet();
    if (!built) return;
    missStatus.textContent = `오답 ${built.count}문장을 인쇄합니다.`;
    printWithTitle(missName(), () => {
      sheets.innerHTML = built.html;
    });
  };

  const exportMissPdf = (): void => {
    const built = missSheet();
    if (!built) return;
    missStatus.textContent = `오답 ${built.count}문장을 PDF로 만듭니다.`;
    void exportPdf(missName(), () => {
      sheets.innerHTML = built.html;
    });
  };

  const applyFont = (): void => {
    const id = prefs.font;
    const family = FONTS.find((item) => item.id === id)?.family ?? 'HW Nanum';
    status.textContent = '글꼴을 불러오는 중…';
    void loadFont(id).then((ok) => {
      if (prefs.font !== id) return;
      status.textContent = ok ? '' : '글꼴을 불러오지 못해 기본 글꼴로 보여 줍니다.';
      root.style.setProperty(
        '--trace-font',
        ok ? `'${family}', 'HW Nanum', sans-serif` : `'HW Nanum', sans-serif`,
      );
    });
  };

  const renderCalendar = (): void => {
    const today = todayString();
    const current = month.slice(0, 7);
    const days = monthGrid(month)
      .map((day) => {
        const label = pageLabel(topics, indexOf(day), prefs.friday);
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
    calendar.innerHTML = `<div class="cal-head"><button type="button" class="hw-step" data-month="-1" aria-label="이전 달">${icon('caret-left')}</button><strong>${y}년 ${m}월</strong><button type="button" class="hw-step" data-month="1" aria-label="다음 달">${icon('caret-right')}</button></div>
      <div class="cal-grid">${WEEKDAY_NAMES.map((name) => `<i>${name}</i>`).join('')}${days}</div>`;
  };

  const sync = (): void => {
    gradeSelect.value = String(prefs.grade);
    startInput.value = prefs.start;
    dateInput.value = prefs.date;
    fontSelect.value = prefs.font;
    densitySelect.value = prefs.density;
    modeSelect.value = prefs.mode;
    fridaySelect.value = prefs.friday;
    savePrefs(prefs);
    // 학년 데이터는 동적 import로 받으므로, 아직 오지 않았으면 화면을 비워 둔다.
    if (loadingGrade !== null || topics.length === 0) {
      printButton.disabled = true;
      pdfButton.disabled = true;
      copyNameButton.disabled = true;
      return;
    }
    const index = indexOf(prefs.date);
    const last = addDays(prefs.start, pageCount(topics) - 1);
    info.textContent = inRange(index)
      ? `${Math.floor(index / PAGES_PER_WEEK) + 1}주째 · 공책은 ${dateText(last)}까지`
      : `공책 기간: ${dateText(prefs.start)} ~ ${dateText(last)}`;
    printButton.disabled = !inRange(index);
    pdfButton.disabled = !inRange(index);
    applyFont();
    renderCalendar();
    currentPage = pageFor(prefs.date);
    sheets.innerHTML = sheetFor(prefs.date);
    renderMissEditor(currentPage);
    renderConceptNote(currentPage);
    const dayName = nameFor(currentPage);
    filenameLine.dataset.name = dayName ?? '';
    filenameLine.textContent = dayName ? `이 날 PDF 이름: ${dayName}` : '';
    copyNameButton.disabled = !dayName;
    weekFilenameLine.textContent = `이번 주 PDF 이름: ${weekName()}`;
  };

  /** 고른 학년의 1년치만 받아 온다. 빠르게 여러 번 바꿔도 마지막 선택만 반영한다. */
  const loadGrade = async (grade: Grade): Promise<void> => {
    loadingGrade = grade;
    status.textContent = '문장을 불러오는 중…';
    try {
      const loaded = await loadTopics(grade);
      if (loadingGrade !== grade) return;
      topics = loaded;
    } catch {
      if (loadingGrade !== grade) return;
      status.textContent = '문장을 불러오지 못했습니다. 잠시 뒤 새로 고쳐 주세요.';
      loadingGrade = null;
      sync();
      return;
    }
    loadingGrade = null;
    status.textContent = '';
    sync();
  };

  const setDate = (date: string): void => {
    prefs.date = date;
    month = date;
    pdfStatus.textContent = '';
    sync();
  };

  gradeSelect.addEventListener('change', () => {
    prefs.grade = Number(gradeSelect.value) as Grade;
    pdfStatus.textContent = '';
    savePrefs(prefs);
    void loadGrade(prefs.grade);
  });
  startInput.addEventListener('change', () => {
    if (DATE_RE.test(startInput.value)) prefs.start = mondayOf(startInput.value);
    pdfStatus.textContent = '';
    sync();
  });
  dateInput.addEventListener('change', () => {
    if (DATE_RE.test(dateInput.value)) setDate(dateInput.value);
    else sync();
  });
  fontSelect.addEventListener('change', () => {
    pdfStatus.textContent = '';
    prefs.font = fontSelect.value;
    sync();
  });
  densitySelect.addEventListener('change', () => {
    pdfStatus.textContent = '';
    prefs.density = densitySelect.value === 'light' ? 'light' : 'normal';
    sync();
  });
  modeSelect.addEventListener('change', () => {
    pdfStatus.textContent = '';
    prefs.mode = modeSelect.value === 'duplex' ? 'duplex' : 'single';
    sync();
  });
  fridaySelect.addEventListener('change', () => {
    pdfStatus.textContent = '';
    prefs.friday = fridaySelect.value === 'writing' ? 'writing' : 'topic';
    sync();
  });
  $('hw-miss-save').addEventListener('click', () => {
    const page = currentPage;
    if (!page || page.kind !== 'daily') {
      missStatus.textContent = '평일 장에서만 기록할 수 있습니다.';
      return;
    }
    const checked = new Set<number>();
    for (const input of missList.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
      if (input.checked) checked.add(Number(input.value));
    }
    const rest = loadMisses().filter(
      (miss) => !(miss.grade === page.grade && miss.date === prefs.date),
    );
    for (const index of checked) {
      rest.push({ key: `${page.topic.id}:${index}`, date: prefs.date, grade: page.grade });
    }
    saveMisses(rest);
    missStatus.textContent = '저장했습니다. 다음 평일 장부터 반영됩니다.';
    renderMissEditor(page);
  });
  missPrintButton.addEventListener('click', printMissSheet);
  missPdfButton.addEventListener('click', exportMissPdf);
  $('hw-miss-clear').addEventListener('click', () => {
    if (!window.confirm(`${gradeLabel(prefs.grade)} 오답 기록을 모두 지울까요?`)) return;
    saveMisses(loadMisses().filter((miss) => miss.grade !== prefs.grade));
    missStatus.textContent = '이 학년의 오답 기록을 지웠습니다.';
    renderMissEditor(currentPage);
  });
  $('hw-copy-name').addEventListener('click', async () => {
    const name = filenameLine.dataset.name;
    if (!name) return;
    try {
      await navigator.clipboard.writeText(name);
      pdfStatus.textContent = 'PDF 파일 이름을 복사했습니다.';
    } catch {
      pdfStatus.textContent = '복사하지 못했습니다. 이름을 직접 선택해 주세요.';
    }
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
  printButton.addEventListener('click', () => {
    const name = nameFor(currentPage);
    if (name) printWithTitle(name);
  });
  pdfButton.addEventListener('click', () => {
    const name = nameFor(currentPage);
    if (name) void exportPdf(name);
  });
  /** 표지·7일·문장 잇기까지 이번 주 묶음을 만든다. 인쇄와 PDF가 같은 결과를 쓴다. */
  const renderWeekPack = (): string => {
    const monday = mondayOf(prefs.date);
    const week = Array.from({ length: PAGES_PER_WEEK }, (_, i) => addDays(monday, i)).filter(
      (day) => inRange(indexOf(day)),
    );
    if (week.length === 0) return '';
    const weekIndex = Math.max(0, Math.floor(indexOf(monday) / PAGES_PER_WEEK));
    const weekTopics = topics.slice(
      weekIndex * DAYS_PER_WEEK,
      weekIndex * DAYS_PER_WEEK + DAYS_PER_WEEK,
    );
    const sunday = addDays(monday, 6);
    const hasSunday = week.includes(sunday);
    const cover = renderWeekCover(
      prefs.grade,
      weekIndex,
      weekTopics,
      monday,
      prefs.mode,
      prefs.friday,
    );
    const blank = prefs.mode === 'duplex' ? renderBlankSheet(prefs.grade) : '';
    let body = '';
    for (const day of week) {
      if (day === sunday) continue;
      let html = sheetFor(day);
      // 양면에서는 하루가 홀수 면이면 다음 날 앞면이 뒤집히지 않도록 빈 면을 넣는다.
      if (prefs.mode === 'duplex' && countPages(html) % 2 === 1) {
        html += renderBlankSheet(prefs.grade);
      }
      body += html;
    }
    if (hasSunday) {
      let html = sheetFor(sunday);
      if (prefs.friday === 'writing') {
        if (prefs.mode === 'duplex') html += renderBlankSheet(prefs.grade);
      } else {
        html += renderWeekWriting(prefs.grade, weekTopics, sunday);
      }
      body += html;
    } else if (prefs.friday !== 'writing') {
      body += renderWeekWriting(prefs.grade, weekTopics, sunday);
    }
    return `${cover}${blank}${body}`;
  };

  weekPrintButton.addEventListener('click', () => {
    printWithTitle(weekName(), () => {
      sheets.innerHTML = renderWeekPack();
    });
  });

  pdfWeekButton.addEventListener('click', () => {
    const html = renderWeekPack();
    if (!html) {
      pdfStatus.textContent = '이 주에는 만들 장이 없습니다. 시작 주를 확인해 주세요.';
      return;
    }
    void exportPdf(weekName(), () => {
      sheets.innerHTML = html;
    });
  });

  await loadGrade(prefs.grade);

  const topicId = params.get('topic');
  if (topicId) {
    const index = topics.findIndex((topic) => topic.id === topicId);
    if (index >= 0) {
      prefs.date = addDays(prefs.start, Math.floor(index / 5) * 7 + (index % 5));
      month = prefs.date;
      savePrefs(prefs);
      sync();
    }
  }
  if (params.has('grade') || params.has('topic') || params.has('date')) {
    history.replaceState({}, '', location.pathname);
  }
}
