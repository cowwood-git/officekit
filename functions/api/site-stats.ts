import { type Env, jsonResponse } from '../_lib/likes';

/** Cloudflare 통계 — 서버에서만 API 토큰을 쓰고 브라우저에는 집계값만 보낸다. */
interface StatsEnv extends Env {
  CF_ANALYTICS_TOKEN?: string;
  CF_ZONE_ID?: string;
}

interface Context {
  request: Request;
  env: StatsEnv;
  waitUntil(promise: Promise<unknown>): void;
}

interface DayRow {
  dimensions: { date: string };
  sum: { requests: number; pageViews: number };
  uniq: { uniques: number };
}

interface Day {
  date: string;
  uniques: number;
  pageViews: number;
  requests: number;
}

const DEFAULT_ZONE_ID = '61366a042e1a32afbb6d6f2497b527ea';
const SITE_START = '2026-11-13'; // 옷깃 공개일
const DAYS =
  'query($zone:String!,$from:Date!,$to:Date!){viewer{zones(filter:{zoneTag:$zone}){httpRequests1dGroups(limit:100,filter:{date_geq:$from,date_leq:$to}){dimensions{date} sum{requests pageViews} uniq{uniques}}}}}';
const PATHS =
  'query($zone:String!,$from:Time!,$to:Time!){viewer{zones(filter:{zoneTag:$zone}){httpRequestsAdaptiveGroups(limit:8,filter:{datetime_geq:$from,datetime_leq:$to},orderBy:[count_DESC]){count dimensions{clientRequestPath}}}}}';

function utcDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function shiftDay(day: string, amount: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

function graphql<T>(token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  return fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  }).then(async (response) => {
    const body = (await response.json()) as { data?: T; errors?: unknown[] };
    if (!response.ok || body.errors?.length || !body.data) {
      throw new Error(`Cloudflare GraphQL ${response.status}`);
    }
    return body.data;
  });
}

export async function onRequestGet(ctx: Context): Promise<Response> {
  const token = ctx.env.CF_ANALYTICS_TOKEN;
  if (!token) {
    return jsonResponse(
      { error: 'not-configured', message: 'CF_ANALYTICS_TOKEN이 설정되지 않았습니다.' },
      503,
      { 'Cache-Control': 'no-store' },
    );
  }

  const cache = await caches.open('site-stats');
  const cacheKey = new Request('https://officekit.kr/api/site-stats', {
    headers: { Accept: 'application/json' },
  });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const zone = ctx.env.CF_ZONE_ID ?? DEFAULT_ZONE_ID;
  const today = utcDay();
  const from = shiftDay(today, -6);
  const isoStart = `${from}T00:00:00Z`;
  const isoEnd = `${today}T23:59:59Z`;

  try {
    const daysData = await graphql<{
      viewer: { zones: Array<{ httpRequests1dGroups: DayRow[] }> };
    }>(token, DAYS, { zone, from: SITE_START, to: today });
    const rows = daysData.viewer.zones[0]?.httpRequests1dGroups ?? [];
    const days: Day[] = rows
      .map((row) => ({
        date: row.dimensions.date,
        uniques: row.uniq.uniques,
        pageViews: row.sum.pageViews,
        requests: row.sum.requests,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    let paths: Array<{ path: string; count: number }> = [];
    try {
      const pathData = await graphql<{
        viewer: {
          zones: Array<{
            httpRequestsAdaptiveGroups: Array<{
              count: number;
              dimensions: { clientRequestPath: string };
            }>;
          }>;
        };
      }>(token, PATHS, { zone, from: isoStart, to: isoEnd });
      paths = (pathData.viewer.zones[0]?.httpRequestsAdaptiveGroups ?? []).map((row) => ({
        path: row.dimensions.clientRequestPath,
        count: row.count,
      }));
    } catch {
      // 경로 통계는 부가 정보 — 실패해도 전체 페이지는 보여 준다.
    }

    const todays = days.find((day) => day.date === today) ?? {
      date: today,
      uniques: 0,
      pageViews: 0,
      requests: 0,
    };
    const totals = days.reduce(
      (acc, day) => ({
        pageViews: acc.pageViews + day.pageViews,
        requests: acc.requests + day.requests,
        dailyUniques: acc.dailyUniques + day.uniques,
      }),
      { pageViews: 0, requests: 0, dailyUniques: 0 },
    );
    const response = jsonResponse(
      {
        generatedAt: new Date().toISOString(),
        timezone: 'UTC',
        today: todays,
        days: days.filter((day) => day.date >= from),
        totals: { ...totals, since: SITE_START },
        topPaths: paths,
      },
      200,
      { 'Cache-Control': 'public, max-age=300' },
    );
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch {
    return jsonResponse(
      { error: 'upstream', message: 'Cloudflare 통계를 불러오지 못했습니다.' },
      502,
      { 'Cache-Control': 'no-store' },
    );
  }
}
