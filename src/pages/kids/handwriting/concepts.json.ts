import type { APIRoute } from 'astro';
import { buildConceptEntries } from '@/lib/handwriting/concepts-index';
import { CONCEPTS, TOPICS } from '@/lib/handwriting/topics-static';

/**
 * 개념 찾기 페이지가 읽는 정적 JSON. 2,340개를 HTML에 인라인하지 않아
 * 검색 페이지 HTML을 가볍게 유지한다. 빌드 때 한 번만 만들어진다.
 */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildConceptEntries(TOPICS, CONCEPTS)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
