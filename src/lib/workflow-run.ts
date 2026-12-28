/**
 * 작업 흐름 «순서대로 이어 하기»(흐름 모드)의 순수 로직.
 *
 * 작업 흐름 페이지에서 «이 순서로 시작»을 누르면 이 탭(sessionStorage)에 흐름 상태가 생기고,
 * 각 단계 도구 화면이 단계 표시줄과 «다음 단계» 버튼을 띄운다(src/scripts/workflow-run.ts).
 * 결과 파일은 공통 handOff() 로만 넘긴다 — 서버로 가지 않고, 따로 보관하지 않는다.
 */
import { matchesAccept } from './file-flow';

/** 흐름 상태를 두는 sessionStorage 키. 탭을 닫으면 사라진다. */
export const RUN_KEY = 'officekit-workflow-run';
/** 이보다 오래된 흐름은 끝난 것으로 본다. */
export const RUN_TTL_MS = 2 * 60 * 60 * 1000;

/**
 * 단계 도구가 «받는» 파일 형식(그 도구 화면의 주 파일 input accept 와 같게 둔다).
 * 빈 문자열은 파일 없이 시작하는 도구(QR 만들기). tests/workflow-run.test.ts 가 화면과 대조한다.
 */
export const STEP_ACCEPT: Record<string, string> = {
  'docx-to-pdf': '.doc,.docx',
  'pdf-merge': 'application/pdf,.pdf',
  'pdf-compress': 'application/pdf,.pdf',
  'pdf-protect': 'application/pdf,.pdf',
  'pdf-redact': 'application/pdf,.pdf',
  'pdf-sign': 'application/pdf,.pdf',
  'heic-to-jpg': '.heic,.heif,image/heic,image/heif',
  'image-crop': 'image/*,.heic,.heif',
  'image-resize': 'image/*,.heic,.heif',
  'image-compress': 'image/jpeg,image/png,image/webp',
  'csv-clean': '.csv,.tsv,.xlsx,.xls,.ods',
  'csv-pivot': '.csv,.tsv,.xlsx,.xls,.ods',
  'csv-chart': '.csv,.tsv,.xlsx,.xls,.ods',
  'csv-pdf': '.csv,.tsv,.xlsx,.xls,.ods',
  'qr-generate': '',
  'qr-reader': 'image/*,.heic,.heif',
};

export interface RunStep {
  tool: string;
  title: string;
  toolTitle: string;
  href: string;
  optional: boolean;
  accept: string;
}

export interface RunFlow {
  slug: string;
  title: string;
  href: string;
  steps: RunStep[];
}

export interface RunState {
  flow: string;
  step: number;
  startedAt: number;
}

export function isRunExpired(state: RunState, now: number): boolean {
  return !(now - state.startedAt >= 0 && now - state.startedAt < RUN_TTL_MS);
}

export function parseRunState(raw: string | null): RunState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<RunState>;
    if (
      typeof value.flow !== 'string' ||
      typeof value.step !== 'number' ||
      typeof value.startedAt !== 'number'
    ) {
      return null;
    }
    return { flow: value.flow, step: value.step, startedAt: value.startedAt };
  } catch {
    return null;
  }
}

/**
 * 지금 도구가 흐름의 몇 번째 단계인가. 같은 도구가 두 번 나오면(합치기·암호) 상태가 가리키는 단계를,
 * 아니면 그 뒤에서 가장 가까운 단계를, 그것도 없으면 처음 나오는 단계를 고른다. 없으면 -1.
 */
export function stepIndexFor(flow: RunFlow, toolSlug: string, hint: number): number {
  if (flow.steps[hint]?.tool === toolSlug) return hint;
  const after = flow.steps.findIndex((step, index) => index > hint && step.tool === toolSlug);
  if (after >= 0) return after;
  return flow.steps.findIndex((step) => step.tool === toolSlug);
}

/**
 * 이 단계 다음에 갈 수 있는 단계들 — 바로 다음 단계부터, 첫 «필수» 단계까지(선택 단계는 건너뛸 수 있으니).
 * canFinish: 남은 단계가 모두 선택이면(또는 마지막이면) 여기서 끝낼 수 있다.
 */
export function upcoming(flow: RunFlow, index: number): { targets: number[]; canFinish: boolean } {
  const targets: number[] = [];
  for (let next = index + 1; next < flow.steps.length; next += 1) {
    targets.push(next);
    if (!flow.steps[next]?.optional) return { targets, canFinish: false };
  }
  return { targets, canFinish: true };
}

interface FileLike {
  name: string;
  type: string;
}

/**
 * 다음 단계로 넘길 파일: 이 화면의 결과 중 다음 도구가 받는 것 → 없으면 이 화면에 넣었던 파일 중 받는 것.
 * (예: 차트 결과는 그림이라 «표 → PDF»가 못 받는다 → 차트를 만든 그 표를 넘긴다.)
 * 다음 도구가 파일을 받지 않으면(accept 빈 값이 아니라 도구 자체가 입력 없음) 빈 목록.
 */
export function pickFiles<T extends FileLike>(results: T[], inputs: T[], accept: string): T[] {
  if (!accept) return [];
  const fromResults = results.filter((file) => matchesAccept(file, accept));
  if (fromResults.length > 0) return fromResults;
  return inputs.filter((file) => matchesAccept(file, accept));
}
