import { type Env, isSameOrigin, isValidVisitorId, jsonResponse, visitorHash } from '../_lib/likes';
import { clampCount, kstDayKey, type VisitCounts } from '../_lib/visits';

interface Context {
  request: Request;
  env: Env;
}

interface Body {
  visitorId?: unknown;
}

async function counts(env: Env, day: string): Promise<VisitCounts> {
  const todayRow = await env.LIKES_DB.prepare('SELECT COUNT(*) AS n FROM site_visits WHERE day = ?')
    .bind(day)
    .first<{ n: number }>();
  const totalRow = await env.LIKES_DB.prepare(
    'SELECT COUNT(DISTINCT visitor_hash) AS n FROM site_visits',
  ).first<{ n: number }>();
  return { today: clampCount(todayRow?.n), total: clampCount(totalRow?.n) };
}

export async function onRequestGet({ env }: Context): Promise<Response> {
  return jsonResponse(await counts(env, kstDayKey()), 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  if (!isSameOrigin(request)) {
    return jsonResponse({ error: 'origin' }, 403);
  }
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ error: 'content-type' }, 415);
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return jsonResponse({ error: 'invalid-json' }, 400);
  }
  if (!isValidVisitorId(body.visitorId)) {
    return jsonResponse({ error: 'visitor' }, 400);
  }

  const day = kstDayKey();
  const hash = await visitorHash(body.visitorId, env);
  const now = new Date().toISOString();
  await env.LIKES_DB.prepare(
    `INSERT OR IGNORE INTO site_visits (day, visitor_hash, first_seen)
     VALUES (?, ?, ?)`,
  )
    .bind(day, hash, now)
    .run();

  return jsonResponse(await counts(env, day), 200, { 'Cache-Control': 'no-store' });
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: { Allow: 'GET, POST, OPTIONS' } });
}
