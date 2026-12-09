/**
 * 작업 흐름 «순서대로 이어 하기» — 흐름 모드일 때만 도구 화면에 단계 표시줄과 «다음 단계» 버튼을 띄운다.
 *
 * - 작업 흐름 페이지의 «이 순서로 시작»이 이 탭에 상태를 만든다(sessionStorage, 2시간).
 * - 결과가 나오면 다음 단계 도구로 결과 파일을 넘긴다. 넘기는 길은 공통 handOff() 하나뿐이다.
 * - 흐름 모드가 아니면 아무것도 하지 않는다(평소 «이 파일로 이어서»가 그대로).
 */
import {
  isRunExpired,
  parseRunState,
  pickFiles,
  RUN_KEY,
  type RunFlow,
  type RunState,
  stepIndexFor,
  upcoming,
} from '../lib/workflow-run';
import { handOff, lastInputFile } from './file-flow';

const article = document.querySelector<HTMLElement>('article.tool[data-tool-slug]');
const body = document.querySelector<HTMLElement>('[data-tool-body]');
const slug = article?.dataset.toolSlug ?? '';
const dataEl = document.getElementById('workflow-run-data');
const FLOWS: RunFlow[] = dataEl ? JSON.parse(dataEl.textContent || '[]') : [];

function readState(): RunState | null {
  try {
    return parseRunState(sessionStorage.getItem(RUN_KEY));
  } catch {
    return null;
  }
}

function writeState(state: RunState | null): void {
  try {
    if (state) sessionStorage.setItem(RUN_KEY, JSON.stringify(state));
    else sessionStorage.removeItem(RUN_KEY);
  } catch {
    // 저장이 막힌 브라우저는 흐름 모드 없이 평소처럼 쓴다.
  }
}

const isShown = (el: HTMLElement) => el.getClientRects().length > 0 && !el.closest('[hidden]');

function resultLinks(): HTMLAnchorElement[] {
  if (!body) return [];
  return Array.from(body.querySelectorAll<HTMLAnchorElement>('a[download][href^="blob:"]')).filter(
    (link) => link.download && isShown(link),
  );
}

async function resultFiles(): Promise<File[]> {
  const files: File[] = [];
  for (const link of resultLinks()) {
    try {
      const blob = await (await fetch(link.href)).blob();
      files.push(new File([blob], link.download, { type: blob.type }));
    } catch {
      // 이미 해제된 결과는 건너뛴다.
    }
  }
  return files;
}

function inputFiles(): File[] {
  const files: File[] = [];
  for (const input of body?.querySelectorAll<HTMLInputElement>('input[type="file"]') ?? []) {
    files.push(...Array.from(input.files ?? []));
  }
  const last = lastInputFile();
  if (last && !files.some((file) => file.name === last.name && file.size === last.size))
    files.push(last);
  return files;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function start(): void {
  if (!article || !body || FLOWS.length === 0) return;
  const state = readState();
  if (!state) return;
  if (isRunExpired(state, Date.now())) {
    writeState(null);
    return;
  }
  const flow = FLOWS.find((item) => item.slug === state.flow);
  if (!flow) return; // 이 도구가 없는 흐름 — 흐름은 유지하고 이 화면은 평소대로.
  const index = stepIndexFor(flow, slug, state.step);
  if (index < 0) return;
  if (index !== state.step) writeState({ ...state, step: index });
  document.documentElement.dataset.workflowRun = flow.slug;

  /** 다른 단계로 이동 — 받을 수 있는 파일이 있으면 같이 넘긴다. */
  const goTo = async (target: number, trigger: HTMLElement) => {
    const step = flow.steps[target];
    if (!step) return;
    trigger.setAttribute('aria-busy', 'true');
    writeState({ flow: flow.slug, step: target, startedAt: state.startedAt });
    const files = target > index ? pickFiles(await resultFiles(), inputFiles(), step.accept) : [];
    if (files.length > 0) await handOff(step.tool, files, step.href);
    else window.location.href = step.href;
  };

  const leave = (message: string) => {
    writeState(null);
    delete document.documentElement.dataset.workflowRun;
    bar.remove();
    for (const old of document.querySelectorAll('[data-workflow-next]')) old.remove();
    observer.disconnect();
    const done = el('p', 'workflow-run-done', message);
    done.setAttribute('role', 'status');
    body.before(done);
  };

  // ---- 단계 표시줄 ----
  const bar = el('nav', 'workflow-run-bar');
  bar.setAttribute('aria-label', '작업 흐름 단계');
  const head = el('div', 'workflow-run-head');
  const title = el('a', 'workflow-run-title', `작업 흐름 · ${flow.title}`);
  title.href = flow.href;
  const count = el('span', 'workflow-run-count', `${index + 1} / ${flow.steps.length}단계`);
  const exit = el('button', 'workflow-run-exit', '흐름 나가기');
  exit.type = 'button';
  exit.addEventListener('click', () =>
    leave('작업 흐름에서 나왔어요. 이 도구는 평소처럼 쓸 수 있습니다.'),
  );
  head.append(title, count, exit);
  const list = el('ol', 'workflow-run-steps');
  flow.steps.forEach((step, i) => {
    const item = el('li', i < index ? 'is-done' : i === index ? 'is-current' : '');
    const label = `${i + 1}. ${step.title}${step.optional ? ' (선택)' : ''}`;
    if (i === index) {
      item.textContent = label;
      item.setAttribute('aria-current', 'step');
    } else {
      const link = el('a', '', label);
      link.href = step.href;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        void goTo(i, link);
      });
      item.append(link);
    }
    list.append(item);
  });
  bar.append(head, list);
  article.prepend(bar);

  // ---- 결과가 나오면 «다음 단계» ----
  const { targets, canFinish } = upcoming(flow, index);
  let shownKey = '';
  const render = () => {
    const links = resultLinks();
    const key = links.map((link) => link.href).join('|');
    if (key === shownKey) return;
    shownKey = key;
    for (const old of document.querySelectorAll('[data-workflow-next]')) old.remove();
    const anchor = links[0];
    if (!anchor) return;
    const box = el('div', 'workflow-run-next');
    box.dataset.workflowNext = '';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', '작업 흐름 다음 단계');
    if (targets.length === 0) {
      box.append(
        el('p', 'workflow-run-msg', '마지막 단계예요. 결과 파일을 저장했다면 흐름을 끝내세요.'),
      );
    }
    targets.forEach((target, i) => {
      const step = flow.steps[target];
      if (!step) return;
      const button = el(
        'button',
        i === 0 ? 'btn workflow-run-go' : 'btn btn-secondary workflow-run-go',
        i === 0 ? `다음 단계: ${step.title} →` : `건너뛰고 ${step.title} →`,
      );
      button.type = 'button';
      button.addEventListener('click', () => void goTo(target, button));
      box.append(button);
    });
    if (canFinish) {
      const finish = el(
        'button',
        'btn btn-secondary workflow-run-finish',
        targets.length ? '여기서 끝내기' : '흐름 끝내기',
      );
      finish.type = 'button';
      finish.addEventListener('click', () =>
        leave(`«${flow.title}» 흐름을 마쳤어요. 결과 파일을 저장했는지 확인하세요.`),
      );
      box.append(finish);
    }
    (anchor.closest('.tool-actions') ?? anchor).after(box);
  };
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      render();
    });
  });
  observer.observe(body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['href', 'hidden', 'download', 'class'],
  });
  render();
}

start();
