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
