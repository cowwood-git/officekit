import type { ConceptMeta } from '../types';

/**
 * 중학교 2학년 260주제 개념 메타데이터.
 *
 * - `conceptId`는 학년·과목을 넘어 같은 개념을 찾기 위한 안정적인 ID다.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름이다.
 * - `source`는 단원 수준 출처다. 개별 문장·실험은 교과서로 확인했다.
 * - `misconception`은 실제로 고치기 쉬운 오해가 분명한 주제에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (subject: string, unit: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} 중학교 2학년 · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const science = (unit: string) => meta('과학', unit);
const society = (unit: string) => meta('사회', unit);
const korean = (unit: string) => meta('국어', unit);
const math = (unit: string) => meta('수학', unit);
const life = (unit: string) => meta('생활', unit);
const history = (unit: string) => meta('역사', unit);

export const M2_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // 과학
  '물질의 특성': {
    conceptId: 'science.m2.properties.characteristic',
    ...science('물질의 특성'),
  },
  밀도: {
    conceptId: 'science.m2.properties.density',
    ...science('물질의 특성'),
  },
  '밀도와 부력': {
    conceptId: 'science.m2.properties.buoyancy',
    ...science('물질의 특성'),
  },
  용해도: {
    conceptId: 'science.m2.properties.solubility',
    ...science('물질의 특성'),
  },
  '용해도와 온도': {
    conceptId: 'science.m2.properties.solubility-temperature',
    ...science('물질의 특성'),
    misconception:
      '기체의 용해도도 온도가 높을수록 커진다고 생각하기 쉽지만, 기체는 온도가 높을수록 물에 덜 녹는다.',
  },
  '결정 석출': {
    conceptId: 'science.m2.properties.crystallization',
    ...science('물질의 특성'),
  },
  끓는점: {
    conceptId: 'science.m2.properties.boiling-point',
    ...science('물질의 특성'),
  },
  '끓는점과 압력': {
    conceptId: 'science.m2.properties.boiling-pressure',
    ...science('물질의 특성'),
  },
  녹는점: {
    conceptId: 'science.m2.properties.melting-point',
    ...science('물질의 특성'),
  },
  어는점: {
    conceptId: 'science.m2.properties.freezing-point',
    ...science('물질의 특성'),
  },
  '어는점 내림': {
    conceptId: 'science.m2.properties.freezing-point-depression',
    ...science('물질의 특성'),
    misconception:
      '소금을 뿌리면 눈이 더 빨리 언다고 생각하기 쉽지만, 어는점이 내려가 오히려 더 늦게 언다.',
  },
  '물질의 구별': {
    conceptId: 'science.m2.properties.identification',
    ...science('물질의 특성'),
  },
  혼합물: {
    conceptId: 'science.m2.separation.mixture',
    ...science('혼합물의 분리'),
  },
  거르기: {
    conceptId: 'science.m2.separation.filtration',
    ...science('혼합물의 분리'),
  },
  증발: {
    conceptId: 'science.m2.separation.evaporation',
    ...science('혼합물의 분리'),
  },
  증류: {
    conceptId: 'science.m2.separation.distillation',
    ...science('혼합물의 분리'),
  },
  '분별 증류': {
    conceptId: 'science.m2.separation.fractional-distillation',
    ...science('혼합물의 분리'),
  },
  '밀도 차': {
    conceptId: 'science.m2.separation.density-difference',
    ...science('혼합물의 분리'),
  },
  재결정: {
    conceptId: 'science.m2.separation.recrystallization',
    ...science('혼합물의 분리'),
  },
  크로마토그래피: {
    conceptId: 'science.m2.separation.chromatography',
    ...science('혼합물의 분리'),
  },
  '혼합물 분리의 활용': {
    conceptId: 'science.m2.separation.separation-uses',
    ...science('혼합물의 분리'),
  },
  '상태 변화와 열': {
    conceptId: 'science.m2.state.heat',
    ...science('물질의 상태 변화'),
    misconception:
      '얼음이 녹는 동안에도 온도가 계속 오른다고 생각하기 쉽지만, 다 녹을 때까지 온도는 0℃로 일정하다.',
  },
  '기화와 액화': {
    conceptId: 'science.m2.state.vaporization-liquefaction',
    ...science('물질의 상태 변화'),
  },
  승화: {
    conceptId: 'science.m2.state.sublimation',
    ...science('물질의 상태 변화'),
  },
  '상태 변화와 입자': {
    conceptId: 'science.m2.state.particles',
    ...science('물질의 상태 변화'),
  },
  '상태 변화의 이용': {
    conceptId: 'science.m2.state.applications',
    ...science('물질의 상태 변화'),
  },
  '물의 상태 변화와 부피': {
    conceptId: 'science.m2.state.water-volume',
    ...science('물질의 상태 변화'),
    misconception:
      '물이 얼면 부피가 줄어든다고 생각하기 쉽지만, 물은 얼 때 부피가 오히려 늘어난다.',
  },
  '빛의 합성': {
    conceptId: 'science.m2.light.synthesis',
    ...science('빛과 파동'),
    misconception: '빨강·초록·파랑 빛을 모두 겹치면 검정이 된다고 생각하기 쉽지만, 흰색이 된다.',
  },
  '물체의 색': {
    conceptId: 'science.m2.light.color',
    ...science('빛과 파동'),
  },
  '빛의 반사': {
    conceptId: 'science.m2.light.reflection',
    ...science('빛과 파동'),
  },
  '평면 거울': {
    conceptId: 'science.m2.light.plane-mirror',
    ...science('빛과 파동'),
  },
  '빛의 굴절': {
    conceptId: 'science.m2.light.refraction',
    ...science('빛과 파동'),
  },
  렌즈: {
    conceptId: 'science.m2.light.lens',
    ...science('빛과 파동'),
  },
  파동: {
    conceptId: 'science.m2.light.wave',
    ...science('빛과 파동'),
  },
  소리: {
    conceptId: 'science.m2.light.sound',
    ...science('빛과 파동'),
    misconception: '소리는 진공에서도 전달된다고 생각하기 쉽지만, 매질이 없으면 전달되지 않는다.',
  },
  영양소: {
    conceptId: 'science.m2.body.nutrients',
    ...science('소화·호흡·배설'),
  },
  소화: {
    conceptId: 'science.m2.body.digestion',
    ...science('소화·호흡·배설'),
  },
  '소화 효소': {
    conceptId: 'science.m2.body.enzymes',
    ...science('소화·호흡·배설'),
  },
  소화계: {
    conceptId: 'science.m2.body.digestive-system',
    ...science('소화·호흡·배설'),
  },
  순환계: {
    conceptId: 'science.m2.body.circulatory-system',
    ...science('소화·호흡·배설'),
  },
  호흡계: {
    conceptId: 'science.m2.body.respiratory-system',
    ...science('소화·호흡·배설'),
  },
  배설계: {
    conceptId: 'science.m2.body.excretory-system',
    ...science('소화·호흡·배설'),
  },
  광합성: {
    conceptId: 'science.m2.plant.photosynthesis',
    ...science('식물과 에너지'),
  },
  '광합성 산물': {
    conceptId: 'science.m2.plant.products',
    ...science('식물과 에너지'),
  },
  '증산 작용': {
    conceptId: 'science.m2.plant.transpiration',
    ...science('식물과 에너지'),
  },
  '식물의 호흡': {
    conceptId: 'science.m2.plant.respiration',
    ...science('식물과 에너지'),
  },
  '물관과 체관': {
    conceptId: 'science.m2.plant.vascular-tissue',
    ...science('식물과 에너지'),
  },
  '전류와 전압': {
    conceptId: 'science.m2.electricity.current-voltage',
    ...science('전기와 자기'),
    misconception:
      '전압이 커지면 전류도 항상 커진다고 생각하기 쉽지만, 저항이 크면 전류는 작아진다.',
  },
  '옴의 법칙': {
    conceptId: 'science.m2.electricity.ohms-law',
    ...science('전기와 자기'),
  },
  '저항의 연결': {
    conceptId: 'science.m2.electricity.resistance',
    ...science('전기와 자기'),
  },
  '전류와 자기장': {
    conceptId: 'science.m2.electricity.magnetic-field',
    ...science('전기와 자기'),
  },
  '전자기 유도': {
    conceptId: 'science.m2.electricity.induction',
    ...science('전기와 자기'),
    misconception:
      '자석을 가까이 대기만 해도 전류가 계속 흐른다고 생각하기 쉽지만, 자기장이 변할 때만 전류가 유도된다.',
  },
  // 사회
  '인권의 뜻': {
    conceptId: 'society.m2.rights.meaning',
    ...society('인권과 헌법'),
  },
  '인권의 특징': {
    conceptId: 'society.m2.rights.characteristics',
    ...society('인권과 헌법'),
  },
  '세계 인권 선언': {
    conceptId: 'society.m2.rights.udhr',
    ...society('인권과 헌법'),
  },
  '시민 혁명과 인권': {
    conceptId: 'society.m2.rights.revolutions',
    ...society('인권과 헌법'),
  },
  '헌법과 인권': {
    conceptId: 'society.m2.rights.constitution',
    ...society('인권과 헌법'),
  },
  '인권 침해와 구제': {
    conceptId: 'society.m2.rights.remedies',
    ...society('인권과 헌법'),
  },
  국가인권위원회: {
    conceptId: 'society.m2.rights.commission',
    ...society('인권과 헌법'),
  },
  '아동의 권리': {
    conceptId: 'society.m2.rights.children',
    ...society('인권과 헌법'),
  },
  '노동 인권': {
    conceptId: 'society.m2.rights.labor',
    ...society('인권과 헌법'),
  },
  '인권 감수성': {
    conceptId: 'society.m2.rights.sensitivity',
    ...society('인권과 헌법'),
  },
  '헌법의 지위': {
    conceptId: 'society.m2.constitution.supreme',
    ...society('헌법과 국가 기관'),
  },
  '국민 주권': {
    conceptId: 'society.m2.constitution.popular-sovereignty',
    ...society('헌법과 국가 기관'),
  },
  법치주의: {
    conceptId: 'society.m2.constitution.rule-of-law',
    ...society('헌법과 국가 기관'),
  },
  '기본권의 종류': {
    conceptId: 'society.m2.constitution.fundamental-rights',
    ...society('헌법과 국가 기관'),
  },
  국회: {
    conceptId: 'society.m2.constitution.legislature',
    ...society('헌법과 국가 기관'),
  },
  '대통령과 행정부': {
    conceptId: 'society.m2.constitution.executive',
    ...society('헌법과 국가 기관'),
  },
  '법원의 역할': {
    conceptId: 'society.m2.constitution.judiciary',
    ...society('헌법과 국가 기관'),
  },
  '헌법 재판소': {
    conceptId: 'society.m2.constitution.constitutional-court',
    ...society('헌법과 국가 기관'),
  },
  '지방 자치': {
    conceptId: 'society.m2.constitution.local-autonomy',
    ...society('헌법과 국가 기관'),
  },
  '법의 위계': {
    conceptId: 'society.m2.constitution.hierarchy',
    ...society('헌법과 국가 기관'),
  },
  '정치의 뜻': {
    conceptId: 'society.m2.politics.meaning',
    ...society('민주 정치와 시민 참여'),
  },
  '민주 정치의 원리': {
    conceptId: 'society.m2.politics.principles',
    ...society('민주 정치와 시민 참여'),
  },
  '선거의 원칙': {
    conceptId: 'society.m2.politics.election',
    ...society('민주 정치와 시민 참여'),
  },
  '정당의 역할': {
    conceptId: 'society.m2.politics.parties',
    ...society('민주 정치와 시민 참여'),
  },
  '시민 단체': {
    conceptId: 'society.m2.politics.civic-groups',
    ...society('민주 정치와 시민 참여'),
  },
  '여론과 미디어': {
    conceptId: 'society.m2.politics.media',
    ...society('민주 정치와 시민 참여'),
  },
  '경제 활동': {
    conceptId: 'society.m2.economy.activity',
    ...society('경제 생활과 시장'),
  },
  희소성: {
    conceptId: 'society.m2.economy.scarcity',
    ...society('경제 생활과 시장'),
    misconception:
      '희소성은 자원의 양이 절대적으로 적다는 뜻이라고 생각하기 쉽지만, 욕구에 비해 상대적으로 부족하다는 뜻이다.',
  },
  기회비용: {
    conceptId: 'society.m2.economy.opportunity-cost',
    ...society('경제 생활과 시장'),
    misconception:
      '기회비용은 실제로 지출한 돈만 뜻한다고 생각하기 쉽지만, 선택 때문에 포기한 가장 가치 있는 대안까지 포함한다.',
  },
  '합리적 선택': {
    conceptId: 'society.m2.economy.rational-choice',
    ...society('경제 생활과 시장'),
  },
  '시장의 기능': {
    conceptId: 'society.m2.economy.market',
    ...society('경제 생활과 시장'),
  },
  '수요와 공급': {
    conceptId: 'society.m2.economy.supply-demand',
    ...society('경제 생활과 시장'),
  },
  '기업의 역할': {
    conceptId: 'society.m2.economy.firms',
    ...society('경제 생활과 시장'),
  },
  '소비자의 권리': {
    conceptId: 'society.m2.economy.consumers',
    ...society('경제 생활과 시장'),
  },
  '소비자 보호': {
    conceptId: 'society.m2.economy.consumer-protection',
    ...society('경제 생활과 시장'),
  },
  '신용 관리': {
    conceptId: 'society.m2.economy.credit',
    ...society('경제 생활과 시장'),
  },
  '금융 생활': {
    conceptId: 'society.m2.economy.finance',
    ...society('경제 생활과 시장'),
  },
  '국제 사회의 특징': {
    conceptId: 'society.m2.world.features',
    ...society('국제 사회와 평화'),
  },
  '국제 연합': {
    conceptId: 'society.m2.world.un',
    ...society('국제 사회와 평화'),
  },
  '국제 연합의 역할': {
    conceptId: 'society.m2.world.un-roles',
    ...society('국제 사회와 평화'),
  },
  '국제 경제 기구': {
    conceptId: 'society.m2.world.economic-organizations',
    ...society('국제 사회와 평화'),
  },
  '국제 분쟁과 평화': {
    conceptId: 'society.m2.world.conflict-peace',
    ...society('국제 사회와 평화'),
  },
  '개발 격차': {
    conceptId: 'society.m2.world.development-gap',
    ...society('국제 사회와 평화'),
  },
  '국제 교류': {
    conceptId: 'society.m2.world.exchange',
    ...society('국제 사회와 평화'),
  },
  '지구촌 문제': {
    conceptId: 'society.m2.world.global-issues',
    ...society('국제 사회와 평화'),
  },
  '문화의 뜻': {
    conceptId: 'society.m2.culture.meaning',
    ...society('문화의 다양성'),
  },
  '문화를 보는 관점': {
    conceptId: 'society.m2.culture.perspectives',
    ...society('문화의 다양성'),
  },
  '문화 상대주의의 한계': {
    conceptId: 'society.m2.culture.relativism-limits',
    ...society('문화의 다양성'),
    misconception:
      '문화 상대주의는 모든 문화를 무조건 옳다고 인정하는 것이라고 생각하기 쉽지만, 인권 같은 보편적 기준을 무시하는 것은 아니다.',
  },
  '문화 변동': {
    conceptId: 'society.m2.culture.change',
    ...society('문화의 다양성'),
  },
  '한류와 문화 교류': {
    conceptId: 'society.m2.culture.hallyu',
    ...society('문화의 다양성'),
  },
  '다문화 사회': {
    conceptId: 'society.m2.culture.multicultural',
    ...society('문화의 다양성'),
  },
  '문화 다양성 존중': {
    conceptId: 'society.m2.culture.diversity',
    ...society('문화의 다양성'),
  },
  // 국어
  '음운의 뜻': {
    conceptId: 'korean.m2.phonology.meaning',
    ...korean('음운'),
  },
  '음운과 음절': {
    conceptId: 'korean.m2.phonology.phoneme-syllable',
    ...korean('음운'),
  },
  '자음과 모음': {
    conceptId: 'korean.m2.phonology.consonants-vowels',
    ...korean('음운'),
  },
  '모음 체계': {
    conceptId: 'korean.m2.phonology.vowel-system',
    ...korean('음운'),
  },
  '자음 체계': {
    conceptId: 'korean.m2.phonology.consonant-system',
    ...korean('음운'),
  },
  '음절의 구성': {
    conceptId: 'korean.m2.phonology.syllable-structure',
    ...korean('음운'),
  },
  '음운 변동': {
    conceptId: 'korean.m2.phonology.sound-change',
    ...korean('음운'),
  },
  '음절의 끝소리 규칙': {
    conceptId: 'korean.m2.phonology.final-consonant',
    ...korean('음운'),
    misconception:
      '받침 ㅅ은 항상 [ㅅ]으로 발음된다고 생각하기 쉽지만, 음절 끝에서는 [ㄷ]으로 발음된다.',
  },
  비음화: {
    conceptId: 'korean.m2.phonology.nasalization',
    ...korean('음운'),
  },
  유음화: {
    conceptId: 'korean.m2.phonology.liquidization',
    ...korean('음운'),
  },
  구개음화: {
    conceptId: 'korean.m2.phonology.palatalization',
    ...korean('음운'),
  },
  된소리되기: {
    conceptId: 'korean.m2.phonology.tensification',
    ...korean('음운'),
  },
  탈락: {
    conceptId: 'korean.m2.phonology.deletion',
    ...korean('음운'),
  },
  첨가: {
    conceptId: 'korean.m2.phonology.insertion',
    ...korean('음운'),
  },
  '품사의 분류': {
    conceptId: 'korean.m2.parts.classification',
    ...korean('품사'),
  },
  명사: {
    conceptId: 'korean.m2.parts.noun',
    ...korean('품사'),
  },
  대명사: {
    conceptId: 'korean.m2.parts.pronoun',
    ...korean('품사'),
  },
  수사: {
    conceptId: 'korean.m2.parts.numeral',
    ...korean('품사'),
  },
  동사: {
    conceptId: 'korean.m2.parts.verb',
    ...korean('품사'),
  },
  형용사: {
    conceptId: 'korean.m2.parts.adjective',
    ...korean('품사'),
  },
  관형사: {
    conceptId: 'korean.m2.parts.determiner',
    ...korean('품사'),
  },
  부사: {
    conceptId: 'korean.m2.parts.adverb',
    ...korean('품사'),
  },
  조사: {
    conceptId: 'korean.m2.parts.particle',
    ...korean('품사'),
  },
  감탄사: {
    conceptId: 'korean.m2.parts.interjection',
    ...korean('품사'),
  },
  활용: {
    conceptId: 'korean.m2.parts.conjugation',
    ...korean('품사'),
  },
  '불규칙 활용': {
    conceptId: 'korean.m2.parts.irregular',
    ...korean('품사'),
  },
  '문장의 성분': {
    conceptId: 'korean.m2.sentence.constituents',
    ...korean('문장'),
  },
  '주어와 서술어': {
    conceptId: 'korean.m2.sentence.subject-predicate',
    ...korean('문장'),
  },
  '목적어와 보어': {
    conceptId: 'korean.m2.sentence.object-complement',
    ...korean('문장'),
  },
  '부속 성분': {
    conceptId: 'korean.m2.sentence.subordinate',
    ...korean('문장'),
  },
  '독립 성분': {
    conceptId: 'korean.m2.sentence.independent',
    ...korean('문장'),
  },
  '홑문장과 겹문장': {
    conceptId: 'korean.m2.sentence.simple-compound',
    ...korean('문장'),
  },
  '이어진 문장': {
    conceptId: 'korean.m2.sentence.coordinated',
    ...korean('문장'),
  },
  '안은 문장': {
    conceptId: 'korean.m2.sentence.embedded',
    ...korean('문장'),
  },
  '문학의 갈래': {
    conceptId: 'korean.m2.literature.genres',
    ...korean('문학'),
  },
  '시의 특성': {
    conceptId: 'korean.m2.literature.poetry-features',
    ...korean('문학'),
  },
  '시의 표현': {
    conceptId: 'korean.m2.literature.poetry-expression',
    ...korean('문학'),
  },
  '소설의 구성': {
    conceptId: 'korean.m2.literature.novel-structure',
    ...korean('문학'),
  },
  '인물과 시점': {
    conceptId: 'korean.m2.literature.character-viewpoint',
    ...korean('문학'),
  },
  수필: {
    conceptId: 'korean.m2.literature.essay',
    ...korean('문학'),
  },
  희곡: {
    conceptId: 'korean.m2.literature.drama',
    ...korean('문학'),
  },
  설화: {
    conceptId: 'korean.m2.literature.folk-tale',
    ...korean('문학'),
  },
  '고전 소설': {
    conceptId: 'korean.m2.literature.classical-novel',
    ...korean('문학'),
  },
  '문학의 기능': {
    conceptId: 'korean.m2.literature.function',
    ...korean('문학'),
  },
  '읽기의 과정': {
    conceptId: 'korean.m2.reading.process',
    ...korean('읽기와 쓰기'),
  },
  요약하기: {
    conceptId: 'korean.m2.reading.summarizing',
    ...korean('읽기와 쓰기'),
  },
  '추론하며 읽기': {
    conceptId: 'korean.m2.reading.inference',
    ...korean('읽기와 쓰기'),
  },
  '비판적으로 읽기': {
    conceptId: 'korean.m2.reading.critical-reading',
    ...korean('읽기와 쓰기'),
  },
  '매체 자료 읽기': {
    conceptId: 'korean.m2.reading.media',
    ...korean('읽기와 쓰기'),
  },
  '설명하는 글 쓰기': {
    conceptId: 'korean.m2.reading.expository-writing',
    ...korean('읽기와 쓰기'),
  },
  '주장하는 글 쓰기': {
    conceptId: 'korean.m2.reading.argumentative-writing',
    ...korean('읽기와 쓰기'),
  },
  고쳐쓰기: {
    conceptId: 'korean.m2.reading.revision',
    ...korean('읽기와 쓰기'),
  },
  // 수학
  '유리수와 소수': {
    conceptId: 'math.m2.rational.rational-numbers',
    ...math('유리수와 순환소수'),
  },
  '유한소수와 무한소수': {
    conceptId: 'math.m2.rational.terminating-repeating',
    ...math('유리수와 순환소수'),
  },
  순환소수: {
    conceptId: 'math.m2.rational.repeating-decimal',
    ...math('유리수와 순환소수'),
  },
  '순환소수를 분수로': {
    conceptId: 'math.m2.rational.repeating-to-fraction',
    ...math('유리수와 순환소수'),
  },
  지수법칙: {
    conceptId: 'math.m2.expression.exponent-rules',
    ...math('식의 계산'),
  },
  '지수법칙의 나눗셈': {
    conceptId: 'math.m2.expression.exponent-division',
    ...math('식의 계산'),
  },
  '단항식의 곱셈과 나눗셈': {
    conceptId: 'math.m2.expression.monomial-ops',
    ...math('식의 계산'),
  },
  '다항식의 덧셈과 뺄셈': {
    conceptId: 'math.m2.expression.polynomial-add-sub',
    ...math('식의 계산'),
  },
  '단항식과 다항식의 곱셈': {
    conceptId: 'math.m2.expression.distributive',
    ...math('식의 계산'),
  },
  '등식의 성질': {
    conceptId: 'math.m2.inequality.equality-property',
    ...math('일차부등식'),
  },
  '부등식의 성질': {
    conceptId: 'math.m2.inequality.inequality-property',
    ...math('일차부등식'),
    misconception:
      '부등식의 양변에 음수를 곱해도 부등호 방향이 그대로라고 생각하기 쉽지만, 방향이 바뀐다.',
  },
  '일차부등식의 풀이': {
    conceptId: 'math.m2.inequality.linear-inequality',
    ...math('일차부등식'),
  },
  '일차부등식의 활용': {
    conceptId: 'math.m2.inequality.inequality-application',
    ...math('일차부등식'),
  },
  '연립방정식의 뜻': {
    conceptId: 'math.m2.system.meaning',
    ...math('연립방정식'),
  },
  가감법: {
    conceptId: 'math.m2.system.elimination',
    ...math('연립방정식'),
  },
  대입법: {
    conceptId: 'math.m2.system.substitution',
    ...math('연립방정식'),
  },
  '연립방정식의 활용': {
    conceptId: 'math.m2.system.application',
    ...math('연립방정식'),
  },
  '일차함수의 뜻': {
    conceptId: 'math.m2.linear.meaning',
    ...math('일차함수'),
  },
  '일차함수의 그래프': {
    conceptId: 'math.m2.linear.graph',
    ...math('일차함수'),
  },
  기울기: {
    conceptId: 'math.m2.linear.slope',
    ...math('일차함수'),
  },
  'x절편과 y절편': {
    conceptId: 'math.m2.linear.intercepts',
    ...math('일차함수'),
  },
  '그래프의 평행이동': {
    conceptId: 'math.m2.linear.translation',
    ...math('일차함수'),
  },
  '일차함수의 식 구하기': {
    conceptId: 'math.m2.linear.equation',
    ...math('일차함수'),
  },
  '일차함수와 일차방정식': {
    conceptId: 'math.m2.linear.relation',
    ...math('일차함수'),
  },
  '삼각형의 내각과 외각': {
    conceptId: 'math.m2.geometry.triangle-angles',
    ...math('도형의 성질'),
  },
  '이등변삼각형의 성질': {
    conceptId: 'math.m2.geometry.isosceles',
    ...math('도형의 성질'),
  },
  '삼각형의 외심': {
    conceptId: 'math.m2.geometry.circumcenter',
    ...math('도형의 성질'),
    misconception:
      '삼각형의 외심은 항상 삼각형 안에 있다고 생각하기 쉽지만, 둔각삼각형에서는 삼각형 밖에 있다.',
  },
  '삼각형의 내심': {
    conceptId: 'math.m2.geometry.incenter',
    ...math('도형의 성질'),
  },
  '평행사변형의 성질': {
    conceptId: 'math.m2.geometry.parallelogram',
    ...math('도형의 성질'),
  },
  '여러 가지 사각형': {
    conceptId: 'math.m2.geometry.quadrilaterals',
    ...math('도형의 성질'),
  },
  '경우의 수': {
    conceptId: 'math.m2.probability.counting',
    ...math('확률'),
  },
  '확률의 뜻': {
    conceptId: 'math.m2.probability.meaning',
    ...math('확률'),
  },
  '확률의 계산': {
    conceptId: 'math.m2.probability.calculation',
    ...math('확률'),
  },
  '사건이 일어나지 않을 확률': {
    conceptId: 'math.m2.probability.complement',
    ...math('확률'),
  },
  '확률의 활용': {
    conceptId: 'math.m2.probability.application',
    ...math('확률'),
  },
  // 생활
  '용돈 기입장': {
    conceptId: 'life.m2.money.allowance-ledger',
    ...life('생활 속 경제'),
  },
  '할인율 계산': {
    conceptId: 'life.m2.money.discount',
    ...life('생활 속 경제'),
  },
  '교통카드와 거스름돈': {
    conceptId: 'life.m2.money.change',
    ...life('생활 속 경제'),
  },
  '전기 요금과 절약': {
    conceptId: 'life.m2.money.electricity-bill',
    ...life('생활 속 경제'),
  },
  '단위 환산': {
    conceptId: 'life.m2.measure.unit-conversion',
    ...life('생활 속 측정'),
  },
  '요리 속 비율': {
    conceptId: 'life.m2.measure.recipe-ratio',
    ...life('생활 속 측정'),
  },
  '지도 축척': {
    conceptId: 'life.m2.measure.map-scale',
    ...life('생활 속 측정'),
  },
  '수면과 집중': {
    conceptId: 'life.m2.health.sleep',
    ...life('건강 관리'),
  },
  '스마트폰과 눈 건강': {
    conceptId: 'life.m2.health.eye-health',
    ...life('건강 관리'),
  },
  '바른 자세': {
    conceptId: 'life.m2.health.posture',
    ...life('건강 관리'),
  },
  '자전거 안전': {
    conceptId: 'life.m2.safety.bicycle',
    ...life('안전과 응급'),
  },
  '응급 처치': {
    conceptId: 'life.m2.safety.first-aid',
    ...life('안전과 응급'),
  },
  '식중독 예방': {
    conceptId: 'life.m2.safety.food-safety',
    ...life('안전과 응급'),
  },
  '물 절약': {
    conceptId: 'life.m2.environment.water',
    ...life('환경과 시민 생활'),
  },
  분리배출: {
    conceptId: 'life.m2.environment.recycling',
    ...life('환경과 시민 생활'),
  },
  '인터넷 예절': {
    conceptId: 'life.m2.environment.netiquette',
    ...life('환경과 시민 생활'),
  },
  '개인 정보 보호': {
    conceptId: 'life.m2.environment.privacy',
    ...life('환경과 시민 생활'),
  },
  // 역사
  '역사의 의미와 기록': {
    conceptId: 'history.m2.intro.meaning',
    ...history('역사의 의미'),
  },
  '선사 시대의 구분': {
    conceptId: 'history.m2.prehistory.division',
    ...history('선사 시대'),
  },
  '구석기 시대': {
    conceptId: 'history.m2.prehistory.paleolithic',
    ...history('선사 시대'),
  },
  '신석기 시대': {
    conceptId: 'history.m2.prehistory.neolithic',
    ...history('선사 시대'),
  },
  '청동기 시대': {
    conceptId: 'history.m2.prehistory.bronze',
    ...history('선사 시대'),
  },
  '철기 시대와 여러 나라': {
    conceptId: 'history.m2.prehistory.iron-age',
    ...history('선사 시대'),
  },
  '고조선의 건국': {
    conceptId: 'history.m2.prehistory.gojoseon-founding',
    ...history('선사 시대'),
    misconception:
      '고조선이 기원전 2333년에 세워졌다는 기록이 확정된 사실이라고 생각하기 쉽지만, 《삼국유사》의 기록일 뿐 실제 건국 시기는 알 수 없다.',
  },
  '고조선의 사회': {
    conceptId: 'history.m2.prehistory.gojoseon-society',
    ...history('선사 시대'),
  },
  '부여와 고구려의 풍속': {
    conceptId: 'history.m2.three-kingdoms.buyeo-goguryeo',
    ...history('삼국 시대'),
  },
  '옥저와 동예와 삼한': {
    conceptId: 'history.m2.three-kingdoms.okjeo-dongye-samhan',
    ...history('삼국 시대'),
  },
  '삼국의 성립': {
    conceptId: 'history.m2.three-kingdoms.formation',
    ...history('삼국 시대'),
  },
  '백제의 성장': {
    conceptId: 'history.m2.three-kingdoms.baekje',
    ...history('삼국 시대'),
  },
  '고구려의 전성기': {
    conceptId: 'history.m2.three-kingdoms.goguryeo',
    ...history('삼국 시대'),
  },
  '신라의 성장': {
    conceptId: 'history.m2.three-kingdoms.silla',
    ...history('삼국 시대'),
  },
  '삼국의 문화와 불교': {
    conceptId: 'history.m2.three-kingdoms.culture-buddhism',
    ...history('삼국 시대'),
  },
  '수와 당의 침입': {
    conceptId: 'history.m2.three-kingdoms.sui-tang',
    ...history('삼국 시대'),
  },
  '신라의 삼국 통일': {
    conceptId: 'history.m2.three-kingdoms.unification',
    ...history('삼국 시대'),
  },
  '통일 신라의 발전': {
    conceptId: 'history.m2.unified-silla.development',
    ...history('남북국 시대'),
  },
  '통일 신라의 문화': {
    conceptId: 'history.m2.unified-silla.culture',
    ...history('남북국 시대'),
  },
  '발해의 건국': {
    conceptId: 'history.m2.unified-silla.balhae-founding',
    ...history('남북국 시대'),
  },
  '발해의 문화': {
    conceptId: 'history.m2.unified-silla.balhae-culture',
    ...history('남북국 시대'),
  },
  '신라 말의 혼란': {
    conceptId: 'history.m2.unified-silla.late-silla',
    ...history('남북국 시대'),
  },
  '후삼국의 통일': {
    conceptId: 'history.m2.unified-silla.later-three-kingdoms',
    ...history('남북국 시대'),
  },
  '고려의 건국과 통치': {
    conceptId: 'history.m2.goryeo.founding',
    ...history('고려'),
  },
  '고려의 중앙 제도': {
    conceptId: 'history.m2.goryeo.central',
    ...history('고려'),
  },
  '고려의 지방 제도': {
    conceptId: 'history.m2.goryeo.local',
    ...history('고려'),
  },
  '고려의 과거 제도': {
    conceptId: 'history.m2.goryeo.exam',
    ...history('고려'),
  },
  '고려의 대외 관계': {
    conceptId: 'history.m2.goryeo.foreign',
    ...history('고려'),
  },
  '거란의 침입': {
    conceptId: 'history.m2.goryeo.khitan',
    ...history('고려'),
  },
  '여진 정벌과 동북 9성': {
    conceptId: 'history.m2.goryeo.jurchen',
    ...history('고려'),
  },
  '고려 전기의 문화': {
    conceptId: 'history.m2.goryeo.early-culture',
    ...history('고려'),
  },
  '고려의 사회와 문벌 귀족': {
    conceptId: 'history.m2.goryeo.aristocracy',
    ...history('고려'),
  },
  '무신 정변': {
    conceptId: 'history.m2.goryeo.military-coup',
    ...history('고려'),
  },
  '몽골의 침입': {
    conceptId: 'history.m2.goryeo.mongol',
    ...history('고려'),
  },
  '삼별초의 항쟁': {
    conceptId: 'history.m2.goryeo.sambyeolcho',
    ...history('고려'),
  },
  '고려 후기의 정치': {
    conceptId: 'history.m2.goryeo.late-politics',
    ...history('고려'),
  },
  '공민왕의 개혁': {
    conceptId: 'history.m2.goryeo.gongmin-reform',
    ...history('고려'),
  },
  '고려 후기의 문화': {
    conceptId: 'history.m2.goryeo.late-culture',
    ...history('고려'),
  },
  '고려 말의 개혁': {
    conceptId: 'history.m2.goryeo.late-reform',
    ...history('고려'),
  },
  '조선의 건국': {
    conceptId: 'history.m2.joseon.founding',
    ...history('조선 전기'),
  },
  '조선의 통치 체제': {
    conceptId: 'history.m2.joseon.system',
    ...history('조선 전기'),
  },
  경국대전: {
    conceptId: 'history.m2.joseon.gyeongguk-daejeon',
    ...history('조선 전기'),
  },
  '조선의 중앙 정치 기구': {
    conceptId: 'history.m2.joseon.central',
    ...history('조선 전기'),
  },
  '조선의 지방과 군사 제도': {
    conceptId: 'history.m2.joseon.local-military',
    ...history('조선 전기'),
  },
  '세종의 통치': {
    conceptId: 'history.m2.joseon.sejong',
    ...history('조선 전기'),
  },
  '훈민정음의 창제': {
    conceptId: 'history.m2.joseon.hangul',
    ...history('조선 전기'),
  },
  '조선 전기의 경제': {
    conceptId: 'history.m2.joseon.economy',
    ...history('조선 전기'),
  },
  '조선 전기의 신분': {
    conceptId: 'history.m2.joseon.status',
    ...history('조선 전기'),
  },
  '사화와 사림': {
    conceptId: 'history.m2.joseon.literati',
    ...history('조선 전기'),
  },
  '붕당의 형성': {
    conceptId: 'history.m2.joseon.factions',
    ...history('조선 전기'),
  },
  '조선 전기의 과학과 기술': {
    conceptId: 'history.m2.joseon.science-tech',
    ...history('조선 전기'),
  },
  '조선 전기의 예술': {
    conceptId: 'history.m2.joseon.art',
    ...history('조선 전기'),
  },
};
