/**
 * 양식 극단값 테스트 — 모든 양식에 칸마다 «최대 길이» 글, 큰 금액, 최대 줄 수를 넣고 PDF를 받아
 * mupdf로 연다. ① 넣은 글의 끝표시가 PDF에 있다(잘리지 않음) ② 글이 쪽 밖으로 나가지 않는다
 * ③ 글줄끼리 겹치지 않는다. 결과는 test-results/<프로젝트>-forms.jsonl.
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const FORMS = join(process.cwd(), 'dist', 'forms');
const slugs = existsSync(FORMS)
  ? readdirSync(FORMS).filter((slug) => {
      const file = join(FORMS, slug, 'index.html');
      return existsSync(file) && /<button[^>]* data-download[ >]/.test(readFileSync(file, 'utf8'));
    })
  : [];

interface Line {
  text: string;
  box: [number, number, number, number];
}

async function pdfLines(buffer: Buffer) {
  const mupdf = await import('mupdf');
  const doc = mupdf.Document.openDocument(buffer, 'application/pdf');
  const pages: { bounds: number[]; lines: Line[] }[] = [];
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i);
    const json = JSON.parse(page.toStructuredText('preserve-whitespace').asJSON()) as {
      blocks: {
        lines?: { text: string; bbox: { x: number; y: number; w: number; h: number } }[];
      }[];
    };
    const lines = json.blocks
      .flatMap((block) => block.lines ?? [])
      .filter((line) => line.text.trim())
      .map(
        ({ text, bbox }): Line => ({
          text,
          box: [bbox.x, bbox.y, bbox.x + bbox.w, bbox.y + bbox.h],
        }),
      );
    pages.push({ bounds: page.getBounds(), lines });
  }
  return pages;
}

/** 두 글줄이 작은 쪽 넓이의 35% 넘게 겹치면 사람이 읽을 수 없다. */
function overlaps(lines: Line[]): string[] {
  const out: string[] = [];
  for (const [i, a] of lines.entries()) {
    for (const b of lines.slice(i + 1)) {
      const w = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]);
      const h = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]);
      if (w <= 0 || h <= 0) continue;
      const area = (l: Line) => (l.box[2] - l.box[0]) * (l.box[3] - l.box[1]);
      if ((w * h) / Math.min(area(a), area(b)) > 0.35)
        out.push(`«${a.text.slice(0, 18)}» ↔ «${b.text.slice(0, 18)}»`);
    }
  }
  return out;
}

/**
 * 칸 크기가 정해진 전표·카드. 최대 길이까지 채우면 끝이 «…»로 줄 수밖에 없어, 실제로 흔한 길이(주소·상호 24자, 나머지 14자)로 본다.
 */
const FIXED = new Set([
  'dictation-notebook',
  'invitation',
  'name-badge',
  'shipping-label',
  'standard-receipt',
  'tax-exempt-invoice',
  'tax-invoice',
  'ticket',
  'transaction-spec',
  'transaction-statement',
]);

for (const slug of slugs) {
  test(`양식 극단값 ${slug}`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/forms/${slug}/`);
    await page.getByRole('button', { name: '예시 채우기' }).click();
    const confirm = page.locator('[data-confirm-ok]:visible');
    if (await confirm.count()) await confirm.click();

    // 줄을 최대까지 늘린다.
    for (const add of await page.locator('[data-row-add]').all()) {
      for (let n = 0; n < 60; n++) {
        if (!(await add.isVisible()) || (await add.isDisabled())) break;
        const before = await page.locator('[data-row-field]').count();
        await add.click();
        if ((await page.locator('[data-row-field]').count()) === before) break;
      }
    }

    const marks = await page.evaluate((fixed) => {
      const filler = '가나다라마바사 아자차카타파하 ';
      const list: { mark: string; where: string }[] = [];
      let seq = 0;
      const set = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const visible = (el: HTMLElement) => el.offsetParent !== null && !el.closest('[hidden]');
      const cells = [
        ...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          'input[data-field], textarea[data-field], input[data-row-field], textarea[data-row-field]',
        ),
      ].filter(visible);
      for (const el of cells) {
        const type = el.dataset.rowType ?? el.type;
        const where = el.dataset.field ?? el.getAttribute('aria-label') ?? '';
        if (type === 'number' && !el.value) {
          set(el, '1');
          continue;
        }
        if (type === 'date' && !el.value && el.dataset.rowField) {
          set(el, '2026-11-18');
          continue;
        }
        if (type === 'money') {
          set(el, '123456789');
          continue;
        }
        if (!['text', 'textarea'].includes(type)) continue;
        // 숫자·날짜·시각처럼 형식이 정해진 칸은 예시 값을 그대로 둔다.
        const example = el.placeholder.replace(/^예:/, '').trim();
        if (example && /^[\d\s\-:.,/()%+]*$/.test(example)) continue;
        if (el.inputMode && el.inputMode !== 'text') continue;
        const max = Math.min(
          fixed
            ? /주소|상호|행사|품목$|받는|보내는|place|address|company/i.test(where)
              ? 24
              : 14
            : 5000,
          el.maxLength > 0 ? el.maxLength : 80,
        );
        if (max < 12) continue;
        seq += 1;
        const mark = `끝${String(seq).padStart(3, '0')}Z`;
        set(
          el,
          (filler.repeat(Math.ceil(max / filler.length)) + '').slice(0, max - mark.length) + mark,
        );
        list.push({ mark, where });
      }
      for (const el of document.querySelectorAll<HTMLSelectElement>(
        'select[data-field], select[data-row-field]',
      )) {
        const choice = [...el.options].find((option) => option.value);
        if (!visible(el) || el.value || !choice) continue;
        el.value = choice.value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return list;
    }, FIXED.has(slug));

    const waiting = page.waitForEvent('download', { timeout: 60_000 }).catch(() => null);
    await page.locator('button[data-download]').first().click();
    const error = page.locator('[data-form-error]');
    const first = await Promise.race([
      waiting,
      error.waitFor({ state: 'visible', timeout: 60_000 }).then(
        () => 'error' as const,
        () => null,
      ),
    ]);
    const problems: string[] = [];
    let pages = 0;
    const notice = first === 'error' ? (await error.innerText()).slice(0, 120) : '';
    // 줄마다 연차를 채우면 부여 연차를 넘는다 — 바른 안내다.
    if (first === 'error' && /부여 연차를 넘/.test(notice)) pages = 0;
    else if (first === 'error') problems.push(`안내: ${notice}`);
    else if (!first) problems.push('PDF가 나오지 않음');
    else {
      const result = await pdfLines(readFileSync((await first.path()) as string));
      pages = result.length;
      // 칸 안에서 줄이 바뀌면 끝표시도 나뉜다. 같은 칸의 줄이 이어지도록 왼쪽·가운데·오른쪽 맞춤 순서로도 읽는다.
      const orders = [
        () => 0,
        ({ box }: Line) => box[0],
        ({ box }: Line) => (box[0] + box[2]) / 2,
        ({ box }: Line) => box[2],
      ];
      const all = orders
        .map((key, n) =>
          result
            .map((p) =>
              (n === 0
                ? p.lines
                : [...p.lines].sort(
                    (a, b) => Math.round(key(a)) - Math.round(key(b)) || a.box[1] - b.box[1],
                  )
              )
                .map((l) => l.text)
                .join(''),
            )
            .join(''),
        )
        .join('|')
        .replace(/\s+/g, '');
      // 문서번호는 머리글 한 줄이라 줄여 적는 것이 맞다.
      // 정해진 칸의 규격·좌석·명찰 비고는 몇 글자짜리이고, 받아쓰기 낱말은 열 글자까지라고 안내한다.
      const short = (where: string) => FIXED.has(slug) && /규격|좌석|낱말|명찰.*비고/.test(where);
      const lost = marks.filter(
        (m) => m.where !== 'docNo' && !short(m.where) && !all.includes(m.mark),
      );
      if (lost.length)
        problems.push(
          `잘림 ${lost.length}/${marks.length}: ${lost
            .slice(0, 4)
            .map((m) => m.where)
            .join(', ')}`,
        );
      for (const [i, p] of result.entries()) {
        const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = p.bounds;
        const out = p.lines.filter(
          ({ box }) => box[0] < x0 - 1 || box[1] < y0 - 1 || box[2] > x1 + 1 || box[3] > y1 + 1,
        );
        if (out.length) problems.push(`${i + 1}쪽 밖으로 나감: «${out[0]?.text.slice(0, 20)}»`);
        const hit = overlaps(p.lines);
        if (hit.length) problems.push(`${i + 1}쪽 겹침 ${hit.length}: ${hit[0]}`);
      }
    }
    const wide = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= width + 1) return '';
      const el = [...document.querySelectorAll('main *')].find((node) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.right > width + 1;
      });
      return `${document.documentElement.scrollWidth - width}px ${el?.tagName}.${el?.className}`;
    });
    if (wide) problems.push(`화면이 옆으로 넘침 ${wide}`);
    if (errors.length) problems.push(`스크립트 오류: ${errors[0]}`);
    mkdirSync('test-results', { recursive: true });
    appendFileSync(
      join('test-results', `${test.info().project.name}-forms.jsonl`),
      `${JSON.stringify({ slug, pages, marks: marks.length, problems })}\n`,
    );
    if (problems.length && first && first !== 'error') {
      await first.saveAs(join('test-results', 'forms-extreme', `${slug}.pdf`)); // 눈으로 볼 수 있게 남긴다
    }
    expect(problems).toEqual([]);
  });
}
