#!/usr/bin/env node
import { resolve } from 'node:path';
/**
 * 학년 하나의 개념 메타데이터 파일을 검사한다.
 *
 *   node scripts/handwriting-concepts-check.mjs 1
 *   node scripts/handwriting-concepts-check.mjs 9
 *
 * 데이터 파일과 개념 파일을 Node의 TypeScript 실행으로 직접 읽는다.
 * (두 파일 모두 `import type`만 쓰므로 런타임 의존성이 없다.)
 */
import { pathToFileURL } from 'node:url';

const SUBJECTS = {
  1: ['korean', 'integrated', 'story', 'thursday', 'life'],
  2: ['korean', 'integrated', 'story', 'thursday', 'life'],
  3: ['science', 'society', 'korean', 'thursday', 'story'],
  4: ['science', 'society', 'korean', 'thursday', 'story'],
  5: ['science', 'society', 'korean', 'thursday', 'history'],
  6: ['science', 'society', 'korean', 'thursday', 'world'],
  7: ['science', 'society', 'korean', 'thursday', 'history'],
  8: ['science', 'society', 'korean', 'thursday', 'history'],
  9: ['science', 'society', 'korean', 'thursday', 'history'],
};

const grade = Number(process.argv[2]);
if (!Number.isInteger(grade) || grade < 1 || grade > 9) {
  console.error('학년(1~9)을 넘겨 주세요.');
  process.exit(2);
}
const prefix = grade >= 7 ? `m${grade - 6}` : `g${grade}`;
const root = resolve(process.cwd());
const load = async (path) => {
  const module = await import(pathToFileURL(resolve(root, path)).href);
  return Object.values(module).find((value) => value && typeof value === 'object');
};

const topics = [];
for (const subject of SUBJECTS[grade]) {
  const list = await load(`src/lib/handwriting/data/${prefix}-${subject}.ts`);
  if (!Array.isArray(list)) {
    console.error(`✗ ${prefix}-${subject}.ts에서 주제 배열을 찾지 못했습니다.`);
    process.exit(1);
  }
  topics.push(...list);
}

const concepts = await load(`src/lib/handwriting/concepts/${prefix}.ts`);
if (!concepts) {
  console.error(`✗ concepts/${prefix}.ts에서 개념 객체를 찾지 못했습니다.`);
  process.exit(1);
}

const titles = topics.map((topic) => topic[0]);
const keys = Object.keys(concepts);
const problems = [];
if (titles.length !== 260) problems.push(`데이터 주제가 ${titles.length}개입니다(260개여야 함).`);
if (keys.length !== titles.length)
  problems.push(`개념이 ${keys.length}개입니다(주제 ${titles.length}개).`);
for (const title of titles) if (!(title in concepts)) problems.push(`누락: ${title}`);
for (const key of keys) if (!titles.includes(key)) problems.push(`주제에 없는 키: ${key}`);

const ids = new Set();
for (const [title, meta] of Object.entries(concepts)) {
  if (!meta || typeof meta !== 'object') {
    problems.push(`${title}: 객체가 아님`);
    continue;
  }
  if (typeof meta.conceptId !== 'string' || !/^[a-z]+\.[gm]\d\.[a-z0-9.-]+$/.test(meta.conceptId)) {
    problems.push(`${title}: conceptId 형식 — ${meta.conceptId}`);
  }
  if (ids.has(meta.conceptId)) problems.push(`${title}: conceptId 중복 — ${meta.conceptId}`);
  ids.add(meta.conceptId);
  if (typeof meta.unit !== 'string' || !meta.unit.trim()) problems.push(`${title}: unit 없음`);
  if (typeof meta.source !== 'string' || !meta.source.trim())
    problems.push(`${title}: source 없음`);
  if (typeof meta.sourceUrl !== 'string' || !meta.sourceUrl.startsWith('https://')) {
    problems.push(`${title}: sourceUrl 형식`);
  }
  if (typeof meta.reviewedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(meta.reviewedAt)) {
    problems.push(`${title}: reviewedAt 형식`);
  }
  if (
    meta.misconception !== undefined &&
    (typeof meta.misconception !== 'string' || !meta.misconception.trim())
  ) {
    problems.push(`${title}: misconception 빈 값`);
  }
}

if (problems.length) {
  console.error(`✗ ${prefix} — 문제 ${problems.length}개`);
  for (const problem of problems.slice(0, 40)) console.error(`  · ${problem}`);
  if (problems.length > 40) console.error(`  · …외 ${problems.length - 40}개`);
  process.exit(1);
}
console.log(`✓ ${prefix} — ${titles.length}주제 / ${keys.length}개념 / conceptId ${ids.size}개`);
