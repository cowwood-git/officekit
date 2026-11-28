/**
 * 따라쓰기 글꼴. 모두 웹사이트 탑재(임베딩)가 허용된 글꼴만 둔다(눈누 약관 확인 2026-11-21).
 * 광복 이은숙체는 임베딩 금지라 넣지 않는다.
 *
 * 학교안심 받아쓰기만 OFL이라 형식을 바꿔도 된다. 나머지는 "수정·형식 변환·개작 금지"라
 * 저작권자가 배포한 원본 파일을 그대로 올린다(서브셋·woff 변환 금지). 파일이 크니
 * 고를 때에만 내려받는다.
 *
 * 재배포 금지 글꼴(의연체·이서윤체)은 공개 저장소에 올리면 재배포가 되므로 git 에서 뺀다
 * (.gitignore). 배포는 로컬 dist 를 올리므로 사이트에는 실린다 — 새 클론에서는 원본을
 * 출처에서 받아 public/fonts/handwriting/ 에 넣어야 한다. 교보 손글씨는 원본 파일이 없어 뺐다.
 */
export interface HandwritingFont {
  readonly id: string;
  readonly label: string;
  readonly family: string;
  /** `public/` 기준 경로. */
  readonly file: string;
  readonly credit: string;
  readonly license: string;
  readonly source: string;
}

export const FALLBACK_FONT = 'nanum';
export const DEFAULT_FONT = 'school';

export const FONTS: readonly HandwritingFont[] = [
  {
    id: 'school',
    label: '학교안심 받아쓰기',
    family: 'HW School',
    file: '/fonts/handwriting/school.woff2',
    credit: '한국교육학술정보원(KERIS)',
    license: 'SIL OFL 1.1',
    source: 'https://copyright.keris.or.kr/',
  },
  {
    id: 'euiyeon',
    label: '온글잎 의연체',
    family: 'HW Euiyeon',
    file: '/fonts/handwriting/ownglyph-euiyeon.ttf',
    credit: '온글잎((주)보이저엑스)',
    license: '무료(상업 이용·웹 탑재 가능, 수정·재배포 금지)',
    source: 'https://www.ownglyph.com/',
  },
  {
    id: 'seoyun',
    label: '이서윤체',
    family: 'HW Seoyun',
    file: '/fonts/handwriting/leeseoyun.ttf',
    credit: '흥국생명',
    license: '무료(상업 이용 가능, 원본 그대로 사용)',
    source: 'https://noonnu.cc/font_page/872',
  },
  {
    id: FALLBACK_FONT,
    label: '나눔고딕',
    family: 'HW Nanum',
    file: '/fonts/NanumGothic-OfficeKit.ttf',
    credit: 'NAVER',
    license: 'SIL OFL 1.1',
    source: 'https://hangeul.naver.com/',
  },
];
