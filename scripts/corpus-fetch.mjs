#!/usr/bin/env node
/**
 * 실제 파일 테스트 자료(e2e/real/corpus.json)를 e2e/.corpus/ 에 받는다.
 * - 원본은 공개 저장소의 «고정 커밋» 파일이라 내용이 바뀌지 않는다. sha256이 다르면 멈춘다.
 * - 이미 받아 해시가 맞는 파일은 건너뛴다(CI 캐시용).
 * - 받은 뒤 «이상한 파일»(빈 파일·잘린 파일·확장자 속임·중간 손상)을 hostile/ 에 만든다.
 * 사용: node scripts/corpus-fetch.mjs [--update-hashes]
 *   --update-hashes : 목록에 새 파일을 더했을 때 sha256 칸을 채운다(사람이 확인 후 커밋).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const ROOT = process.cwd();
const MANIFEST = join(ROOT, 'e2e', 'real', 'corpus.json');
const OUT = join(ROOT, 'e2e', '.corpus');
const HOSTILE = join(OUT, 'hostile');
const update = process.argv.includes('--update-hashes');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
mkdirSync(HOSTILE, { recursive: true });

async function download(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'officekit-corpus' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

let fetched = 0;
let bad = 0;
for (const file of manifest.files) {
  const name = `${file.id}${extname(file.path).toLowerCase()}`;
  const dest = join(OUT, name);
  if (file.sha256 && existsSync(dest) && sha256(readFileSync(dest)) === file.sha256) continue;
  const url = `https://raw.githubusercontent.com/${file.repo}/${file.commit}/${file.path
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
  const buf = await download(url);
  const hash = sha256(buf);
  if (!file.sha256 && update) file.sha256 = hash;
  if (file.sha256 !== hash) {
    console.error(`✗ ${file.id}: sha256 다름 (${hash})`);
    bad++;
    continue;
  }
  writeFileSync(dest, buf);
  fetched++;
}
if (update) writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);

// 이상한 파일: 원본 몇 개를 망가뜨려 만든다(결정적 — 매번 같은 바이트).
const pick = (id) => {
  const f = manifest.files.find((x) => x.id === id);
  return readFileSync(join(OUT, `${id}${extname(f.path).toLowerCase()}`));
};
const corrupt = (buf) => {
  const out = Buffer.from(buf);
  // 앞 1KB(머리)는 두고, 그 뒤를 일정 간격으로 뒤집는다.
  for (let i = 1024; i < out.length; i += 97) out[i] ^= 0xff;
  return out;
};
const hostile = {
  'empty.pdf': Buffer.alloc(0),
  'empty.jpg': Buffer.alloc(0),
  'truncated.pdf': pick('pdf-paper').subarray(0, 40_000),
  'truncated.jpg': pick('jpg-exif-landscape-6').subarray(0, 20_000),
  'truncated.hwpx': pick('hwpx-picture').subarray(0, 30_000),
  'truncated.docx': pick('docx-sample').subarray(0, 4_000),
  'corrupt.pdf': corrupt(pick('pdf-review')),
  'corrupt.hwp': corrupt(pick('hwp-picture')),
  'jpeg-named.pdf': pick('jpg-exif-landscape-1'),
  'pdf-named.jpg': pick('pdf-rotated'),
  'pdf-named.hwpx': pick('pdf-rotated'),
  'text-named.docx': Buffer.from('이건 워드 파일이 아니라 그냥 글자입니다.\n'),
};
for (const [name, buf] of Object.entries(hostile)) writeFileSync(join(HOSTILE, name), buf);

// 형식만 바꾼 파일: 실제 사진을 PNG·WebP로, 실제 문서 몇 개를 ZIP으로(한글 파일 이름 포함).
const { default: sharp } = await import('sharp');
const { default: JSZip } = await import('jszip');
const photo = pick('jpg-exif-landscape-6');
writeFileSync(join(OUT, 'png-photo.png'), await sharp(photo).rotate().resize(900).png().toBuffer());
writeFileSync(
  join(OUT, 'webp-photo.webp'),
  await sharp(photo).rotate().resize(900).webp().toBuffer(),
);
const zip = new JSZip();
zip.file('계약서/그림.hwp', pick('hwp-picture'));
zip.file('계약서/견적.pdf', pick('pdf-rotated'));
zip.file('사진.jpg', photo);
writeFileSync(
  join(OUT, 'zip-docs.zip'),
  await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
);

console.log(
  `실제 파일 ${manifest.files.length}개(새로 받음 ${fetched}) · 이상한 파일 ${Object.keys(hostile).length}개 → e2e/.corpus/`,
);
if (bad) process.exit(1);
