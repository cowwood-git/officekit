import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runFlows, runFlowsFor } from '../src/data/workflow-run';
import { WORKFLOWS } from '../src/data/workflows';
import {
  isRunExpired,
  parseRunState,
  pickFiles,
  RUN_TTL_MS,
  type RunFlow,
  STEP_ACCEPT,
  stepIndexFor,
  upcoming,
} from '../src/lib/workflow-run';

const flow = (steps: Array<[string, boolean?]>): RunFlow => ({
  slug: 'f',
  title: 'F',
  href: '/workflows/f/',
  steps: steps.map(([tool, optional]) => ({
    tool,
    title: tool,
    toolTitle: tool,
    href: `/tools/${tool}/`,
    optional: Boolean(optional),
    accept: STEP_ACCEPT[tool] ?? '',
  })),
});

describe('흐름 데이터', () => {
  it('흐름 모드 흐름의 모든 도구에 accept 가 정해져 있고, 도구 화면의 첫 파일 입력과 같다', () => {
    for (const run of runFlows()) {
      for (const step of run.steps) {
        expect(STEP_ACCEPT, step.tool).toHaveProperty(step.tool);
        let page = readFileSync(`src/pages/tools/${step.tool}.astro`, 'utf8');
        // 입력이 공용 패널에 있는 도구(예: 이미지 크기 조절)는 그 패널까지 본다.
        for (const [, panel] of page.matchAll(/from '@\/components\/(panels\/\w+\.astro)'/g)) {
          page += readFileSync(`src/components/${panel}`, 'utf8');
        }
        const first = page.match(
          /type="file"[^>]*?accept="([^"]*)"|accept="([^"]*)"[^>]*?type="file"/,
        );
        const fallback = page.match(/accept = '([^']*)'/); // 패널 기본값(accept={accept})
        if (STEP_ACCEPT[step.tool]) {
          expect(first?.[1] ?? first?.[2] ?? fallback?.[1], step.tool).toBe(STEP_ACCEPT[step.tool]);
        }
      }
    }
  });

  it('run:false 흐름은 빠진다', () => {
    const off = WORKFLOWS.filter((item) => item.run === false).map((item) => item.slug);
    expect(off).toContain('open-office');
    expect(runFlows().map((item) => item.slug)).not.toContain('open-office');
  });

  it('도구 화면에는 그 도구가 든 흐름만 싣는다', () => {
    expect(runFlowsFor('pdf-compress').map((item) => item.slug)).toEqual(['submit-pdf']);
    expect(runFlowsFor('없는-도구')).toEqual([]);
  });
});

describe('상태', () => {
  it('깨진 값은 무시한다', () => {
    expect(parseRunState(null)).toBeNull();
    expect(parseRunState('{')).toBeNull();
    expect(parseRunState('{"flow":"a"}')).toBeNull();
    expect(parseRunState('{"flow":"a","step":1,"startedAt":5}')).toEqual({
      flow: 'a',
      step: 1,
      startedAt: 5,
    });
  });

  it('2시간이 지나거나 미래 시각이면 만료', () => {
    const state = { flow: 'a', step: 0, startedAt: 1000 };
    expect(isRunExpired(state, 1000 + RUN_TTL_MS - 1)).toBe(false);
    expect(isRunExpired(state, 1000 + RUN_TTL_MS)).toBe(true);
    expect(isRunExpired(state, 999)).toBe(true);
  });
});

describe('단계 찾기', () => {
  const sign = flow([
    ['pdf-redact', true],
    ['pdf-sign'],
    ['pdf-merge', true],
    ['pdf-protect', true],
  ]);
  const twice = flow([['pdf-merge'], ['pdf-compress'], ['pdf-merge']]);

  it('상태가 가리키는 단계 → 그 뒤 가장 가까운 단계 → 처음 단계', () => {
    expect(stepIndexFor(twice, 'pdf-merge', 2)).toBe(2);
    expect(stepIndexFor(twice, 'pdf-merge', 1)).toBe(2);
    expect(stepIndexFor(twice, 'pdf-merge', 5)).toBe(0);
    expect(stepIndexFor(sign, 'qr-reader', 0)).toBe(-1);
  });

  it('다음 단계는 첫 필수 단계까지, 남은 게 모두 선택이면 끝낼 수 있다', () => {
    expect(upcoming(sign, 0)).toEqual({ targets: [1], canFinish: false });
    expect(upcoming(sign, 1)).toEqual({ targets: [2, 3], canFinish: true });
    expect(upcoming(sign, 3)).toEqual({ targets: [], canFinish: true });
    const photo = flow([
      ['heic-to-jpg', true],
      ['image-crop'],
      ['image-resize'],
      ['image-compress'],
    ]);
    expect(upcoming(photo, 1)).toEqual({ targets: [2], canFinish: false });
  });
});

describe('넘길 파일', () => {
  const pdf = { name: 'a.pdf', type: 'application/pdf' };
  const png = { name: 'chart.png', type: 'image/png' };
  const csv = { name: 'data.csv', type: 'text/csv' };

  it('결과 중 받는 것을 먼저', () => {
    expect(pickFiles([pdf], [], STEP_ACCEPT['pdf-compress'] ?? '')).toEqual([pdf]);
  });

  it('결과를 못 받으면 이 화면에 넣었던 파일(차트 → 표 PDF 는 원본 표)', () => {
    expect(pickFiles([png], [csv], STEP_ACCEPT['csv-pdf'] ?? '')).toEqual([csv]);
  });

  it('입력이 없는 도구에는 파일을 넘기지 않는다', () => {
    expect(pickFiles([png], [csv], '')).toEqual([]);
  });
});
