/**
 * 흐름 모드 화면 데이터(빌드 때만 쓴다 — 도구 데이터 전체를 화면 스크립트에 싣지 않게).
 * 순수 로직은 src/lib/workflow-run.ts.
 */
import { getTool } from '@/data/tools';
import { WORKFLOWS } from '@/data/workflows';
import { type RunFlow, STEP_ACCEPT } from '@/lib/workflow-run';

/** 흐름 모드로 돌릴 수 있는 흐름(run !== false)을 화면용 데이터로. */
export function runFlows(): RunFlow[] {
  return WORKFLOWS.filter((flow) => flow.run !== false).map((flow) => ({
    slug: flow.slug,
    title: flow.title,
    href: `/workflows/${flow.slug}/`,
    steps: flow.steps.map((step) => ({
      tool: step.tool,
      title: step.title,
      toolTitle: getTool(step.tool)?.title.ko ?? step.title,
      href: `/tools/${step.tool}/`,
      optional: Boolean(step.optional),
      accept: STEP_ACCEPT[step.tool] ?? '',
    })),
  }));
}

/** 이 도구가 들어 있는 흐름만(도구 화면 HTML 을 가볍게). */
export function runFlowsFor(toolSlug: string): RunFlow[] {
  return runFlows().filter((flow) => flow.steps.some((step) => step.tool === toolSlug));
}
