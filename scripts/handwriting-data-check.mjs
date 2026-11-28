#!/usr/bin/env node
/**
 * 글씨 공부 데이터 파일 하나를 앱 없이 검사한다.
 *
 *   node scripts/handwriting-data-check.mjs src/lib/handwriting/data/g3-science.ts
 *
 * 데이터 파일은 `export const X: readonly RawTopic[] = [ ... ];` 형태의 배열 리터럴만
 * 담으므로, 배열 부분을 잘라 그대로 평가해 검사한다(빌드·의존성 없음).
 */
import { readFileSync } from 'node:fs';

const gradeOf = (file) => {
  const match = /(?:^|\/)([gm])(\d)-/.exec(file);
  if (!match) return null;
  const base = Number(match[2]);
  if (match[1] === 'g') return base >= 1 && base <= 6 ? base : null;
  return base >= 1 && base <= 3 ? base + 6 : null;
};

const LAYOUT = {
  1: { cellMm: 13, perRow: 13 },
  2: { cellMm: 11, perRow: 16 },
  3: { cellMm: 10, perRow: 18 },
  4: { cellMm: 9, perRow: 20 },
  5: { cellMm: 8, perRow: 22 },
  6: { cellMm: 8, perRow: 22 },
  7: { cellMm: 8, perRow: 22 },
  8: { cellMm: 8, perRow: 22 },
  9: { cellMm: 8, perRow: 22 },
};

const MAX_CHARS = { 1: 16, 2: 20, 3: 24, 4: 27, 5: 30, 6: 30, 7: 33, 8: 33, 9: 33 };
const POLITE = /(요|까|죠|네|지)[.?!]$/;

/** cells.ts 의 layoutCells 와 같은 규칙(어절 단위 줄바꿈). */
function rowsOf(text, perRow) {
  const rows = [];
  let row = [];
  for (const word of text.trim().split(/\s+/)) {
    const chars = [...word];
    if (chars.length > perRow) return Infinity;
    const need = row.length === 0 ? chars.length : chars.length + 1;
    if (row.length + need > perRow) {
      rows.push(row);
      row = [];
    }
    if (row.length > 0) row.push('');
    row.push(...chars);
  }
  if (row.length > 0) rows.push(row);
  return rows.length;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('검사할 데이터 파일 경로를 하나 이상 넘겨 주세요.');
  process.exit(2);
}

let failed = false;
for (const file of files) {
  const grade = gradeOf(file);
  const problems = [];
  if (!grade) {
    console.error(`${file}: 파일 이름에서 학년을 알 수 없습니다(g1~g6, m1~m3).`);
    failed = true;
    continue;
  }
  const source = readFileSync(file, 'utf8');
  const match = source.match(/=\s*(\[[\s\S]*\])\s*;?\s*$/);
  if (!match) {
    console.error(`${file}: 배열 리터럴을 찾지 못했습니다.`);
    failed = true;
    continue;
  }
  let topics;
  try {
    // biome-ignore lint/security/noGlobalEval: 저장소 안 데이터 파일의 배열 리터럴만 평가한다.
    topics = eval(match[1]);
  } catch (error) {
    console.error(`${file}: 배열을 읽지 못했습니다 — ${error}`);
    failed = true;
    continue;
  }

  const { perRow } = LAYOUT[grade];
  if (!Array.isArray(topics) || topics.length !== 52) {
    problems.push(`주제 ${Array.isArray(topics) ? topics.length : '?'}개 (52개여야 함)`);
  }
  const titles = new Set();
  const texts = new Set();
  for (const [index, topic] of (topics ?? []).entries()) {
    const at = `${index + 1}번째`;
    if (!Array.isArray(topic) || (topic.length !== 3 && topic.length !== 4)) {
      problems.push(`${at}: 값 ${topic?.length}개`);
      continue;
    }
    const [title, more, lines, subject] = topic;
    if (!title?.trim()) problems.push(`${at}: 제목 없음`);
    if (titles.has(title)) problems.push(`${at}: 제목 중복 — ${title}`);
    titles.add(title);
    if (!more?.trim()) problems.push(`${at}: 한 줄 더 알기 없음`);
    if (subject !== undefined) {
      const allowed = ['과학', '사회', '국어', '수학', '생활', '역사', '세계', '통합', '이야기'];
      if (!allowed.includes(subject)) problems.push(`${at}: 알 수 없는 과목 — ${subject}`);
    }
    if (!Array.isArray(lines) || lines.length < 3 || lines.length > 4) {
      problems.push(`${at}: 문장 ${lines?.length}개`);
      continue;
    }
    for (const line of lines) {
      const [text, blank, extra] = String(line).split('|');
      if (!text || !blank || extra !== undefined) {
        problems.push(`${at}: '문장|빈칸' 형식 아님 — ${line}`);
        continue;
      }
      if (texts.has(text)) problems.push(`${at}: 문장 중복 — ${text}`);
      texts.add(text);
      const first = text.indexOf(blank);
      if (first < 0 || first !== text.lastIndexOf(blank)) {
        problems.push(`${at}: 빈칸 '${blank}' — ${text}`);
      }
      if (/\s/.test(blank)) problems.push(`${at}: 빈칸에 공백 — ${blank}`);
      if ([...blank].length === 1 && !/[0-9]/.test(blank)) {
        problems.push(`${at}: 한 글자 빈칸 '${blank}' — ${text}`);
      }
      if ([...text].length > MAX_CHARS[grade]) {
        problems.push(`${at}: ${[...text].length}자(상한 ${MAX_CHARS[grade]}) — ${text}`);
      }
      const rows = rowsOf(text, perRow);
      if (rows > 2)
        problems.push(`${at}: ${rows === Infinity ? '한 어절이 너무 김' : `${rows}줄`} — ${text}`);
      if (!more?.trim()) continue;
      if (grade <= 4 && !POLITE.test(text)) {
        problems.push(`${at}: 해요체 아님 — ${text}`);
      }
    }
  }

  if (problems.length === 0) {
    console.log(`✓ ${file} — 52주제 통과`);
  } else {
    failed = true;
    console.error(`✗ ${file} — 문제 ${problems.length}개`);
    for (const problem of problems.slice(0, 40)) console.error(`  · ${problem}`);
    if (problems.length > 40) console.error(`  · …외 ${problems.length - 40}개`);
  }
}

process.exit(failed ? 1 : 0);
