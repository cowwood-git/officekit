import type { SourceNote } from '../types';

/**
 * 2026-11-21 지식 검수에서 실제로 고친 고위험 문장의 구체 출처.
 * 모든 문장은 이미 주제의 단원 출처를 기본으로 갖고, 여기 있는 문장만 더 구체적인
 * 출처로 덮어쓴다. 키는 `${topic.id}:${문장순서}`다.
 */
export const HIGH_RISK_SOURCES: Readonly<Record<string, SourceNote>> = {
  'g1-w27-1:0': {
    text: '한글 자모 표기: 밤 = ㅂ+ㅏ+ㅁ',
    url: 'https://www.korean.go.kr/',
  },
  'g1-w29-1:0': {
    text: '한글 자모 표기: 걷다 = ㄱ+ㅓ+ㄷ+ㄷ+ㅏ',
    url: 'https://www.korean.go.kr/',
  },
  'g1-w39-1:1': {
    text: '표준 발음법 제9항: 받침 ㅊ의 대표음은 ㄷ',
    url: 'https://www.korean.go.kr/',
  },
  'g1-w16-3:0': {
    text: '한국민족문화대백과 「호랑이와 곶감」',
    url: 'https://encykorea.aks.ac.kr/Article/E0063735',
  },
  'g2-w15-3:1': {
    text: '「삼년 고개」 전설: 넘어지면 3년씩 더 산다는 이야기',
    url: 'https://www.idomin.com/news/articleView.html?idxno=87677',
  },
  'g2-w14-3:2': {
    text: '비룡소 「팥죽 할멈과 호랑이」',
    url: 'https://bir.co.kr/book/11206/',
  },
  'g2-w26-3:0': {
    text: '방정환 「호랑이 형님」',
    url: 'https://ko.wikisource.org/wiki/%ED%98%B8%EB%9E%91%EC%9D%B4_%ED%98%95%EB%8B%98',
  },
  'g2-w26-3:1': {
    text: '방정환 「호랑이 형님」',
    url: 'https://ko.wikisource.org/wiki/%ED%98%B8%EB%9E%91%EC%9D%B4_%ED%98%95%EB%8B%98',
  },
  'g2-w26-3:2': {
    text: '방정환 「호랑이 형님」',
    url: 'https://ko.wikisource.org/wiki/%ED%98%B8%EB%9E%91%EC%9D%B4_%ED%98%95%EB%8B%98',
  },
  'g2-w23-3:2': {
    text: '한국민족문화대백과 「거울을 처음 본 사람들」',
    url: 'https://encykorea.aks.ac.kr/Article/E0001862',
  },
  'g2-w36-1:1': {
    text: '표준 활용: 계시다 → 계신다고',
    url: 'https://www.korean.go.kr/',
  },
  'g3-w22-3:1': {
    text: '표준 발음법 제23항: 국밥[국빱]',
    url: 'https://www.korean.go.kr/',
  },
  'g3-w29-3:1': {
    text: '국립국어원, ‘안’과 ‘않다’의 쓰임',
    url: 'https://www.korean.go.kr/',
  },
  'g3-w50-4:0': {
    text: '소방청, 화재 시 대피 우선·안전한 곳에서 신고',
    url: 'https://www.nfa.go.kr/',
  },
  'g4-w24-1:0': {
    text: '안전보건공단 3N 수칙: 허리는 펴고 무릎을 굽혀',
    url: 'https://oshri.kosha.or.kr/',
  },
  'g4-w50-1:0': {
    text: '금성출판사 티칭백과 「증산 작용」',
    url: 'https://dic.kumsung.co.kr/web/smart/detail.do?findBookId=24&headwordId=588',
  },
  'g4-w36-2:2': {
    text: '택시는 정해진 노선 없이 목적지로 이동',
    url: 'https://www.joongang.co.kr/article/23643485',
  },
  'g4-w44-5:2': {
    text: '한국민족문화대백과 「연오랑 세오녀 설화」',
    url: 'https://encykorea.aks.ac.kr/Article/E0036876',
  },
  'g6-w02-3:1': {
    text: '국립국어원, 다의어와 동음이의어의 구분',
    url: 'https://www.korean.go.kr/',
  },
  'g6-w46-4:2': {
    text: '국토지리정보원, 축척이 클수록 좁은 지역을 자세히',
    url: 'https://www.ngii.go.kr/child/content.do?sq=248',
  },
  'g6-w20-1:3': {
    text: '금성출판사 티칭백과 「볼록렌즈에 맺어지는 상」',
    url: 'https://dic.kumsung.co.kr/web/smart/detail.do?findBookId=25&headwordId=874',
  },
  'm1-w05-5:0': {
    text: '금성출판사 역사 1 자습서, 페르시아의 서아시아 재통일',
    url: 'https://www.jihak.co.kr/',
  },
  'm2-w08-3:3': {
    text: '표준 발음법 제13항: 연음',
    url: 'https://www.korean.go.kr/',
  },
  'm2-w13-3:1': {
    text: '표준 발음법 제14항: 값도[갑또]',
    url: 'https://www.korean.go.kr/',
  },
  'm2-w05-4:2': {
    text: '중2 수학: 연속 할인은 남은 비율의 곱',
    url: 'https://www.ncic.go.kr/',
  },
  'm2-w30-1:1': {
    text: '중2 과학: 평면거울은 앞뒤를 뒤집는다',
    url: 'https://www.ncic.go.kr/',
  },
  'm3-w02-3:2': {
    text: 'EBS 음운 변동: 교체',
    url: 'https://m.cafe.daum.net/dulsai/WDG8/35',
  },
  'm3-w05-3:3': {
    text: 'EBS 음운 변동: 축약',
    url: 'https://m.cafe.daum.net/dulsai/WDG8/35',
  },
  'm3-w31-1:0': {
    text: '중3 과학: 독립의 법칙',
    url: 'https://www.ncic.go.kr/',
  },
};
