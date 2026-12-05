/** 사이트 방문 집계 — 개인정보 없이 «날짜 + 익명 해시»만 남긴다. */

export interface VisitCounts {
  today: number;
  total: number;
}

/** 한국 시간 자정 기준 YYYY-MM-DD. (한국은 DST가 없어 9시간 고정) */
export function kstDayKey(now = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function clampCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}
