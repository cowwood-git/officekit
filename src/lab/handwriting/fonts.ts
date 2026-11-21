/**
 * 따라쓰기 글꼴 후보. 손글씨 글꼴 파일은 저장소에 넣지 않는다(재배포 조건이 글꼴마다 다르다).
 * 저장소 밖 `lab-fonts/`(git 제외)에 두면 개발 서버가 `/lab-fonts/`로 내어 준다.
 */
export interface LabFont {
  readonly id: string;
  readonly label: string;
  readonly family: string;
  readonly url: string;
}

export const FALLBACK_FONT = 'nanum';

export const FONTS: readonly LabFont[] = [
  {
    id: 'school',
    label: '학교안심 받아쓰기',
    family: 'Lab School',
    url: '/lab-fonts/school.woff2',
  },
  { id: 'euiyeon', label: '온글잎 의연체', family: 'Lab Euiyeon', url: '/lab-fonts/euiyeon.woff' },
  { id: 'seoyun', label: '이서윤체', family: 'Lab Seoyun', url: '/lab-fonts/seoyun.woff' },
  { id: 'kyobo', label: '교보 손글씨 2019', family: 'Lab Kyobo', url: '/lab-fonts/kyobo.woff' },
  { id: 'eunsuk', label: '광복 이은숙체', family: 'Lab Eunsuk', url: '/lab-fonts/eunsuk.woff2' },
  {
    id: FALLBACK_FONT,
    label: '나눔고딕 (기본)',
    family: 'Lab Nanum',
    url: '/fonts/NanumGothic-OfficeKit.ttf',
  },
];
