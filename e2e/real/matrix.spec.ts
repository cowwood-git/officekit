/**
 * 실제 파일 전수 테스트 — 파일을 받는 모든 도구(tools.json)에, 받는 형식에 맞는 «실제 프로그램이 만든 파일»과
 * «이상한 파일»을 넣어 사용자처럼 써 본다. 먼저 `node scripts/corpus-fetch.mjs`로 자료를 받는다.
 *
 * 실제 파일: ① 넣으면 화면이 반응한다(멈추거나 무시하지 않음) ② 거절 안내가 뜨면 실패(정상 파일이니까)
 *   ③ 실행 버튼이 있으면 누르고, 결과를 내려받을 수 있으면 받아서 «다른 프로그램»으로 열어 본다
 *   (PDF는 mupdf, 이미지는 sharp, xlsx·docx·zip은 zip 구조) ④ 그동안 잡히지 않은 스크립트 오류가 없다.
 * 이상한 파일: 빈·잘린·손상·확장자 속임 파일에 «안내(role=alert)»를 보여야 한다. 아무 말 없이 무시하거나
 *   스크립트 오류로 멈추면 실패. 반응은 했지만 안내가 없으면 주석(annotation)으로 남긴다.
 * 결과는 test-results/<프로젝트>-report.jsonl 에 한 줄씩(도구·파일·판정·메모) 모인다.
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { type Download, expect, type Page, test } from '@playwright/test';
import JSZip from 'jszip';
import sharp from 'sharp';

interface ToolInput {
  id: string;
  accept: string;
  multiple: boolean;
}
interface Tool {
  tool: string;
  inputs: ToolInput[];
}

const ROOT = process.cwd();
const CORPUS = join(ROOT, 'e2e', '.corpus');
const HOSTILE = join(CORPUS, 'hostile');
const reportPath = () => join(ROOT, 'test-results', `${test.info().project.name}-report.jsonl`);
const corpus: { files: { id: string; path: string; mayReject?: string }[] } = JSON.parse(
  readFileSync(join(ROOT, 'e2e', 'real', 'corpus.json'), 'utf8'),
);
/** 거절해도 되는 실제 파일(파일 이름 → 이유). */
const MAY_REJECT = new Map(
  corpus.files
    .filter((f) => f.mayReject)
    .map((f) => [`${f.id}${extname(f.path).toLowerCase()}`, f.mayReject as string]),
);
/**
 * 파일은 멀쩡하지만 그 도구가 쓸 내용이 없을 때의 바른 안내. 앞의 도구에서 이 안내가 나오면 통과다.
 * (xlsx-conditional의 첫 시트는 설명글뿐이고 Summary 시트는 비어 있다.)
 */
const NOTHING_TO_USE: Record<string, RegExp> = {
  'barcode-generator': /코드를 찾지 못했습니다/,
  'csv-chart': /머리글과 데이터가 있는 표가 필요/,
  'label-print': /주소를 찾지 못했습니다/,
  'pdf-form-fill': /양식 필드가 없습니다/,
  'qr-batch': /내용을 찾지 못했습니다/,
  'xlsx-sheets': /Summary\.csv: 글자 없음/,
};
const tools: Tool[] = JSON.parse(readFileSync(join(ROOT, 'e2e', 'real', 'tools.json'), 'utf8'));

const listFiles = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /\.[a-z0-9]+$/i.test(f) && !f.endsWith('.json') && !f.endsWith('.txt'))
        .map((f) => join(dir, f))
    : [];
const REAL = [
  ...listFiles(CORPUS),
  ...listFiles(join(ROOT, 'e2e', 'real', 'files')),
  ...listFiles(join(ROOT, 'e2e', 'samples')),
];
const BAD = listFiles(HOSTILE);

const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.zip': 'application/zip',
  '.csv': 'text/csv',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

/** accept 문자열이 이 파일을 받는가. 빈 accept는 «아무 파일» — 대표 몇 개만 쓴다. */
function accepts(accept: string, file: string): boolean {
  const ext = extname(file).toLowerCase();
  if (!accept) return ['.pdf', '.jpg', '.hwp', '.zip', '.csv'].includes(ext);
  const mime = MIME[ext] ?? '';
  return accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .some((t) => t === ext || t === mime || (t.endsWith('/*') && mime.startsWith(t.slice(0, -1))));
}

/** 같은 확장자만 잔뜩 넣지 않게 확장자별로 돌아가며 고른다. */
function pickFiles(files: string[], max: number): string[] {
  const byExt = new Map<string, string[]>();
  for (const f of files) {
    const ext = extname(f).toLowerCase();
    byExt.set(ext, [...(byExt.get(ext) ?? []), f]);
  }
  const out: string[] = [];
  for (let round = 0; out.length < max; round++) {
    let added = false;
    for (const list of byExt.values()) {
      const file = list[round];
      if (file && out.length < max) {
        out.push(file);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}

const HEAVY = new Set([
  'image-ocr',
  'pdf-ocr',
  'remove-background',
  'hwpx-to-pdf',
  'pptx-to-pdf',
  'docx-to-pdf',
  'gif-maker',
]);
const MAX_REAL = Number(process.env.REAL_MAX ?? 8);

function record(row: Record<string, unknown>): void {
  mkdirSync(join(ROOT, 'test-results'), { recursive: true });
  appendFileSync(reportPath(), `${JSON.stringify(row)}\n`);
}

/** 좁은 화면에서 본문이 옆으로 넘치면 그 폭(px)과 넘친 요소를 돌려준다. */
async function overflow(page: Page): Promise<string> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const over = document.documentElement.scrollWidth - width;
    if (over <= 1) return '';
    const wide = [...document.querySelectorAll('main *')].find((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.right > width + 1;
    });
    return `${over}px (${wide?.tagName.toLowerCase()}#${wide?.id}.${wide?.className})`;
  });
}

async function snapshot(page: Page) {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const main = document.querySelector('main') ?? document.body;
    const alerts = [...main.querySelectorAll('[role="alert"], .error')]
      .filter(visible)
      .map((el) => (el as HTMLElement).innerText.trim())
      .filter(Boolean);
    return {
      text: (main as HTMLElement).innerText,
      media: [...main.querySelectorAll('canvas, img, svg, video, table, li')].filter(visible)
        .length,
      alerts,
    };
  });
}

/** 파일을 넣은 뒤 화면이 반응할 때까지 기다린다. 반응: 안내가 뜸, 글이 늘어남, 그림·표·목록이 생김. */
async function waitReaction(
  page: Page,
  before: Awaited<ReturnType<typeof snapshot>>,
  timeout: number,
) {
  const start = Date.now();
  let now = before;
  while (Date.now() - start < timeout) {
    await page.waitForTimeout(500);
    now = await snapshot(page);
    if (now.alerts.length > before.alerts.length) return { reacted: true, ...now };
    if (
      (now.text !== before.text && !/(중…|중\.\.\.)/.test(now.text)) ||
      now.media > before.media
    ) {
      // 잠깐 더 기다려 뒤늦게 뜨는 안내까지 본다.
      await page.waitForTimeout(1500);
      return { reacted: true, ...(await snapshot(page)) };
    }
  }
  return { reacted: false, ...now };
}

/** 받은 결과를 다른 프로그램으로 열어 본다. 문제가 있으면 이유 문자열, 괜찮으면 null. */
async function inspectOutput(name: string, buffer: Buffer): Promise<string | null> {
  if (buffer.length === 0) return '빈 파일';
  const ext = extname(name).toLowerCase();
  try {
    if (ext === '.pdf') {
      const mupdf = await import('mupdf');
      const doc = mupdf.Document.openDocument(buffer, 'application/pdf');
      if (doc.needsPassword()) return null; // 암호 걸기 도구의 정상 결과
      const n = doc.countPages();
      if (n < 1) return 'PDF 쪽 0개';
      doc.loadPage(0).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false);
      return null;
    }
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(ext)) {
      const meta = await sharp(buffer).metadata();
      if (!meta.width || !meta.height) return '이미지 크기 없음';
      await sharp(buffer).stats();
      return null;
    }
    if (['.xlsx', '.docx', '.pptx', '.hwpx', '.zip'].includes(ext)) {
      const zip = await JSZip.loadAsync(buffer);
      if (Object.keys(zip.files).length === 0) return 'ZIP 안이 빔';
      if (ext === '.xlsx' && !zip.file('xl/workbook.xml')) return 'xlsx에 workbook.xml 없음';
      if (ext === '.docx' && !zip.file('word/document.xml')) return 'docx에 document.xml 없음';
      return null;
    }
    if (['.csv', '.tsv', '.txt', '.json', '.ics', '.vcf', '.svg', '.html'].includes(ext)) {
      return buffer.toString('utf8').trim().length ? null : '글자 없음';
    }
    return null;
  } catch (error) {
    return `열리지 않음: ${(error as Error).message.slice(0, 120)}`;
  }
}

const primaryButton = (page: Page) =>
  page.locator('main button.btn:not(.btn-secondary):visible:enabled').first();
const downloadControl = (page: Page) =>
  page.locator('main [id$="download"]:visible, main a[download]:visible').first();

async function runAndDownload(
  page: Page,
  timeout: number,
): Promise<{ note: string; problem: string | null }> {
  const button = primaryButton(page);
  if ((await button.count()) === 0) return { note: '실행 버튼 없음', problem: null };
  const label = ((await button.innerText()).trim() || '(이름 없음)').slice(0, 20);
  if (label.startsWith('복사')) return { note: '복사 도구 — 받을 결과 없음', problem: null };
  const known = new Set((await snapshot(page)).alerts);
  let download: Download | null = null;
  page.once('download', (d) => {
    download = d;
  });
  await button.click();
  // 바로 내려받기 · 받기 단추 · 새 안내 중 먼저 나오는 것을 본다.
  const control = downloadControl(page);
  const deadline = Date.now() + timeout;
  while (!download && Date.now() < deadline) {
    await page.waitForTimeout(300);
    if (download) break;
    const fresh = (await snapshot(page)).alerts.filter((text) => !known.has(text));
    if (fresh.length) {
      const text = fresh.join(' / ').slice(0, 160);
      // «코드·이미지를 찾지 못했습니다»는 그 파일에 없다는 바른 안내다.
      const failed =
        !/찾지 못/.test(text) &&
        /못했|못합|실패|오류|손상|열 수 없|지원하지|문제가 발생/.test(text);
      return {
        note: `«${label}» 후 안내: ${text}`,
        problem: failed ? `실행 후 실패 안내: ${text}` : null,
      };
    }
    if (await control.isVisible()) {
      const wait = page.waitForEvent('download', { timeout: 30_000 }).catch(() => null);
      await control.click();
      download = await wait;
      if (!download)
        return {
          note: `«${label}» 실행 — 받기 단추가 내려받기를 안 함`,
          problem: '내려받기 안 됨',
        };
    }
  }
  if (!download) return { note: `«${label}» 실행 — 받을 결과 없음`, problem: null };
  return inspectDownload(label, download);
}

async function inspectDownload(label: string, download: Download) {
  const path = await download.path();
  const name = download.suggestedFilename();
  const problem = path ? await inspectOutput(name, readFileSync(path)) : '내려받기 경로 없음';
  return { note: `«${label}» → ${name}`, problem: problem ? `${name}: ${problem}` : null };
}

for (const t of tools) {
  const input = t.inputs[0] as ToolInput;
  const heavy = HEAVY.has(t.tool);
  const reactTimeout = heavy ? 120_000 : 45_000;

  test.describe(t.tool, () => {
    test.describe.configure({ timeout: heavy ? 300_000 : 150_000 });

    for (const file of pickFiles(
      REAL.filter((f) => accepts(input.accept, f)),
      MAX_REAL,
    )) {
      const fname = file.split('/').pop() as string;
      test(`실제 ${fname}`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(`/tools/${t.tool}/`);
        const before = await snapshot(page);
        await page.setInputFiles(`#${input.id}`, file);
        const after = await waitReaction(page, before, reactTimeout);
        let wide = await overflow(page);
        let verdict = 'ok';
        let note = '';
        if (!after.reacted) verdict = 'no-reaction';
        else if (
          after.alerts.length > before.alerts.length &&
          // 읽지 못한 그림을 알릴 뿐 파일은 연다 — 결과물까지 끝까지 확인한다.
          !after.alerts.every((alert) => /점선 상자로 자리만 표시/.test(alert))
        ) {
          verdict = MAY_REJECT.has(fname) ? 'ok' : 'rejected';
          note = `${MAY_REJECT.has(fname) ? '거절 허용 — ' : ''}${after.alerts.join(' / ').slice(0, 200)}`;
        } else {
          const run = await runAndDownload(page, reactTimeout);
          note = run.note;
          const refused = run.problem?.startsWith('실행 후 실패 안내') && MAY_REJECT.has(fname);
          if (run.problem && !refused) {
            verdict = 'bad-output';
            note = `${run.note} · ${run.problem}`;
          }
        }
        if (NOTHING_TO_USE[t.tool]?.test(note)) verdict = 'ok';
        wide ||= await overflow(page);
        if (wide && verdict === 'ok') {
          verdict = 'overflow';
          note += ` · 옆으로 넘침 ${wide}`;
        }
        if (errors.length) {
          verdict = verdict === 'ok' ? 'script-error' : verdict;
          note += ` · 스크립트 오류: ${errors.join(' / ').slice(0, 200)}`;
        }
        record({ tool: t.tool, file: fname, kind: 'real', verdict, note });
        expect.soft(errors, '잡히지 않은 스크립트 오류').toEqual([]);
        expect(verdict, note).toBe('ok');
      });
    }

    if (!input.accept) return; // 아무 파일이나 받는 도구(해시·이름 바꾸기·ZIP 만들기)는 «이상한 파일»이 없다.
    for (const file of BAD.filter((f) => accepts(input.accept, f))) {
      const fname = file.split('/').pop() as string;
      test(`이상한 ${fname}`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(`/tools/${t.tool}/`);
        const before = await snapshot(page);
        await page.setInputFiles(`#${input.id}`, file);
        const after = await waitReaction(page, before, reactTimeout);
        let verdict = 'ok';
        let note = after.alerts.join(' / ').slice(0, 200);
        if (!after.reacted) verdict = 'silent';
        else if (after.alerts.length <= before.alerts.length) {
          // 반응은 했는데 안내가 없다 — 실행까지 눌러 결과가 깨졌는지 본다.
          const run = await runAndDownload(page, 30_000);
          note = run.note;
          if (run.problem && !run.problem.startsWith('실행 후 실패 안내')) verdict = 'bad-output';
          else if (!run.problem) {
            verdict = 'no-warning';
            test.info().annotations.push({ type: '안내 없음', description: run.note });
          }
        }
        if (errors.length) {
          verdict = 'script-error';
          note += ` · 스크립트 오류: ${errors.join(' / ').slice(0, 200)}`;
        }
        record({ tool: t.tool, file: fname, kind: 'hostile', verdict, note });
        expect(['ok', 'no-warning'], note).toContain(verdict);
      });
    }
  });
}
