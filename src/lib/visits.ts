/** 사이트 방문자 수 — 좋아요와 같은 익명 방문자 ID를 재사용한다. */
import { readVisitorId } from './likes';

export interface VisitCounts {
  today: number;
  total: number;
}

export function formatVisitCount(count: number): string {
  return new Intl.NumberFormat('ko-KR').format(Math.max(0, Math.trunc(count)));
}

export async function recordVisit(): Promise<VisitCounts | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch('/api/visits', {
        method: 'POST',
        signal: controller.signal,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ visitorId: readVisitorId() }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { today?: unknown; total?: unknown };
      if (typeof data.today !== 'number' || typeof data.total !== 'number') return null;
      return {
        today: Math.max(0, Math.trunc(data.today)),
        total: Math.max(0, Math.trunc(data.total)),
      };
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/**
 * 푸터 숫자 — Cloudflare 페이지뷰(오늘·누적). /api/site-stats(서버에서 5분 캐시)의 집계값만 쓴다.
 * 실패하면 null 이고, 그때는 D1 익명 방문자 수를 대신 보여 준다.
 */
export function pickPageViews(data: unknown): VisitCounts | null {
  const d = data as { today?: { pageViews?: unknown }; totals?: { pageViews?: unknown } } | null;
  const today = d?.today?.pageViews;
  const total = d?.totals?.pageViews;
  if (typeof today !== 'number' || typeof total !== 'number') return null;
  return { today: Math.max(0, Math.trunc(today)), total: Math.max(0, Math.trunc(total)) };
}

export async function fetchPageViews(): Promise<VisitCounts | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch('/api/site-stats', {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return null;
      return pickPageViews(await response.json());
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
