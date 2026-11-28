import type { ConceptMeta } from '../types';

/**
 * 초6 5과목 260주제 개념 메타데이터.
 *
 * - `conceptId`는 학년·과목을 넘어 같은 개념을 찾기 위한 안정적인 ID다.
 * - `unit`은 2022 개정 교육과정 6학년의 단원·영역 이름이다.
 * - 과학 52개는 2026-11 파일럿의 conceptId·unit·source·misconception을 그대로 유지했다.
 * - `misconception`은 아이가 실제로 갖기 쉬운 오해가 분명한 주제에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (
  unit: string,
  subject: string,
  grade: string,
): Omit<ConceptMeta, 'conceptId' | 'misconception'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} ${grade} · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const korean = (name: string) => meta(name, '국어', '6학년');
const science = (name: string) => meta(name, '과학', '6학년');
const society = (name: string) => meta(name, '사회', '6학년');
const math = (name: string) => meta(name, '수학', '6학년');
const life = (name: string) => meta(name, '생활', '6학년');
const world = (name: string) => meta(name, '세계', '6학년');

const vocab = korean('낱말과 어휘');
const grammar = korean('문법');
const debate = korean('토론');
const media = korean('매체');
const writing = korean('쓰기');
const literature = korean('문학');

const democracy = society('민주주의와 헌법');
const institutions = society('국가 기관');
const politics = society('정치와 선거');
const economy = society('경제생활');
const worldMap = society('세계의 여러 나라');
const intl = society('국제 사회와 국제기구');

const fractionDivision = math('분수와 소수의 나눗셈');
const decimalDivision = math('분수와 소수의 나눗셈');
const prism = math('각기둥과 각뿔');
const ratio = math('비와 비율');
const graph = math('여러 가지 그래프');
const cuboid = math('직육면체의 부피와 겉넓이');
const space = math('공간과 입체');
const proportion = math('비례식과 비례배분');
const circle = math('원의 둘레와 넓이');
const solid = math('원기둥 원뿔 구');

const allowance = life('용돈과 소비');
const healthy = life('건강한 생활');
const safety = life('안전한 생활');
const resource = life('자원과 환경');

const nature = world('세계의 자연');
const asia = world('아시아');
const europe = world('유럽');
const africa = world('아프리카');
const americas = world('아메리카와 오세아니아');
const heritage = world('세계 유산');
const globalVillage = world('지구촌');

const motion = science('물체의 운동');
const gas = science('여러 가지 기체');
const light = science('빛과 렌즈');
const electricity = science('전기의 이용');
const earth = science('지구와 달');
const energy = science('에너지 전환');

export const G6_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // ── 과학 ─────────────────────────────────────────────────────────────
  '운동과 정지': {
    conceptId: 'science.g6.motion.relative',
    ...motion,
    misconception: '운동과 정지는 절대적이지 않고 기준 물체에 따라 달라진다.',
  },
  속력: {
    conceptId: 'science.g6.motion.speed',
    ...motion,
    misconception: '속력은 이동 거리 자체가 아니라 단위 시간 동안 이동한 거리다.',
  },
  '등속 운동': {
    conceptId: 'science.g6.motion.uniform',
    ...motion,
  },
  '힘과 운동 상태': {
    conceptId: 'science.g6.motion.force',
    ...motion,
  },
  중력: {
    conceptId: 'science.g6.motion.gravity',
    ...motion,
  },
  '질량과 무게': {
    conceptId: 'science.g6.motion.mass-weight',
    ...motion,
    misconception: '질량은 장소에 따라 변하지 않지만 무게는 중력에 따라 달라진다.',
  },
  '여러 가지 힘': {
    conceptId: 'science.g6.motion.forces',
    ...motion,
    misconception: '자기력은 끌어당기기만 하는 것이 아니라 밀어내기도 한다.',
  },
  '마찰과 생활': {
    conceptId: 'science.g6.motion.friction',
    ...motion,
  },
  '기체의 성질': {
    conceptId: 'science.g6.gas.properties',
    ...gas,
  },
  '공기의 성분': {
    conceptId: 'science.g6.gas.air-composition',
    ...gas,
    misconception:
      '나머지 약 1퍼센트가 모두 이산화탄소라고 생각하기 쉽지만, 대부분은 아르곤이고 이산화탄소는 약 0.04퍼센트다.',
  },
  '산소의 성질': {
    conceptId: 'science.g6.gas.oxygen',
    ...gas,
  },
  '산소 만들기': {
    conceptId: 'science.g6.gas.oxygen-making',
    ...gas,
  },
  '이산화탄소의 성질': {
    conceptId: 'science.g6.gas.carbon-dioxide',
    ...gas,
  },
  '이산화탄소 확인': {
    conceptId: 'science.g6.gas.co2-test',
    ...gas,
  },
  '기체의 용해': {
    conceptId: 'science.g6.gas.solubility',
    ...gas,
    misconception: '기체는 온도가 높을수록 물에 더 잘 녹는다고 생각하기 쉽지만, 보통 반대다.',
  },
  '기체를 이용하는 생활': {
    conceptId: 'science.g6.gas.life',
    ...gas,
  },
  '빛의 직진': {
    conceptId: 'science.g6.light.straight',
    ...light,
  },
  '빛의 반사': {
    conceptId: 'science.g6.light.reflection',
    ...light,
    misconception: '거울이 좌우를 바꾼다고 생각하기 쉽지만, 평면거울은 앞뒤를 뒤집는다.',
  },
  '평면거울의 상': {
    conceptId: 'science.g6.light.plane-mirror',
    ...light,
    misconception: '거울 속 상이 거울 뒤에 실제로 있다고 생각하기 쉽지만, 허상이다.',
  },
  볼록렌즈: {
    conceptId: 'science.g6.light.convex-lens',
    ...light,
    misconception:
      '볼록렌즈는 멀리 있는 물체도 크게 보인다고 생각하기 쉽지만, 가까운 물체를 확대할 때다.',
  },
  오목렌즈: {
    conceptId: 'science.g6.light.concave-lens',
    ...light,
    misconception: '오목렌즈가 물체를 크게 보여 준다고 생각하기 쉽지만, 항상 작게 보여 준다.',
  },
  '렌즈로 상 만들기': {
    conceptId: 'science.g6.light.image',
    ...light,
    misconception: '초점보다 가까우면 아무 상도 생기지 않는다고 생각하기 쉽지만, 허상이 생긴다.',
  },
  '렌즈를 쓰는 도구': {
    conceptId: 'science.g6.light.tools',
    ...light,
  },
  '빛의 분산': {
    conceptId: 'science.g6.light.dispersion',
    ...light,
  },
  '전기 회로': {
    conceptId: 'science.g6.electricity.circuit',
    ...electricity,
  },
  '전지의 연결': {
    conceptId: 'science.g6.electricity.battery',
    ...electricity,
    misconception:
      '전지를 거꾸로 끼우면 아무것도 작동하지 않는다고 생각하기 쉽지만, 전동기는 반대로 돈다.',
  },
  '전구의 직렬연결': {
    conceptId: 'science.g6.electricity.series',
    ...electricity,
  },
  '전구의 병렬연결': {
    conceptId: 'science.g6.electricity.parallel',
    ...electricity,
  },
  '전구의 밝기': {
    conceptId: 'science.g6.electricity.brightness',
    ...electricity,
  },
  '전자석 만들기': {
    conceptId: 'science.g6.electricity.electromagnet',
    ...electricity,
  },
  '전자석의 세기': {
    conceptId: 'science.g6.electricity.em-strength',
    ...electricity,
  },
  '전자석을 이용한 장치': {
    conceptId: 'science.g6.electricity.em-devices',
    ...electricity,
  },
  '전기와 안전': {
    conceptId: 'science.g6.electricity.safety',
    ...electricity,
  },
  '지구의 자전': {
    conceptId: 'science.g6.earth.rotation',
    ...earth,
  },
  '낮과 밤': {
    conceptId: 'science.g6.earth.day-night',
    ...earth,
  },
  '태양의 겉보기 운동': {
    conceptId: 'science.g6.earth.sun-apparent',
    ...earth,
    misconception:
      '태양이 지구 둘레를 돈다고 생각하기 쉽지만, 지구가 자전하기 때문에 움직이는 것처럼 보인다.',
  },
  '지구의 공전': {
    conceptId: 'science.g6.earth.revolution',
    ...earth,
  },
  '계절이 생기는 까닭': {
    conceptId: 'science.g6.earth.seasons',
    ...earth,
    misconception:
      '계절은 지구와 태양의 거리 때문이라고 생각하기 쉽지만, 자전축이 기울어져 있기 때문이다.',
  },
  '계절별 별자리': {
    conceptId: 'science.g6.earth.constellations',
    ...earth,
  },
  '달의 모양 변화': {
    conceptId: 'science.g6.moon.phases',
    ...earth,
    misconception:
      '달의 모양이 지구 그림자 때문에 변한다고 생각하기 쉽지만, 달이 공전하며 햇빛을 받는 부분이 달라지기 때문이다.',
  },
  '달의 표면': {
    conceptId: 'science.g6.moon.surface',
    ...earth,
  },
  '달 탐사': {
    conceptId: 'science.g6.moon.exploration',
    ...earth,
  },
  '밀물과 썰물': {
    conceptId: 'science.g6.earth.tides',
    ...earth,
    misconception:
      '밀물과 썰물이 달의 인력만으로 생긴다고 생각하기 쉽지만, 태양의 인력도 함께 작용한다.',
  },
  에너지란: {
    conceptId: 'science.g6.energy.definition',
    ...energy,
    misconception: '에너지와 힘을 같은 것으로 생각하기 쉽지만, 에너지는 일을 할 수 있는 능력이다.',
  },
  '위치 에너지': {
    conceptId: 'science.g6.energy.potential',
    ...energy,
  },
  '운동 에너지': {
    conceptId: 'science.g6.energy.kinetic',
    ...energy,
  },
  '에너지 전환': {
    conceptId: 'science.g6.energy.transfer',
    ...energy,
    misconception: '에너지가 없어지는 것처럼 보여도 다른 형태로 바뀔 뿐 총량은 보존된다.',
  },
  '전기 에너지 만들기': {
    conceptId: 'science.g6.energy.generation',
    ...energy,
  },
  '에너지 효율': {
    conceptId: 'science.g6.energy.efficiency',
    ...energy,
  },
  '에너지 자원': {
    conceptId: 'science.g6.energy.resources',
    ...energy,
    misconception:
      '재생 에너지도 언제든 충분하다고 생각하기 쉽지만, 지역과 시간에 따라 생산량이 다르다.',
  },
  '에너지 절약': {
    conceptId: 'science.g6.energy.saving',
    ...energy,
  },
  '미래의 에너지': {
    conceptId: 'science.g6.energy.future',
    ...energy,
  },

  // ── 사회 ─────────────────────────────────────────────────────────────
  '민주주의의 뜻': {
    conceptId: 'society.g6.democracy.meaning',
    ...democracy,
  },
  '국민 주권': {
    conceptId: 'society.g6.democracy.popular-sovereignty',
    ...democracy,
  },
  헌법이란: {
    conceptId: 'society.g6.constitution.definition',
    ...democracy,
  },
  '헌법의 기본 원리': {
    conceptId: 'society.g6.constitution.principles',
    ...democracy,
  },
  '국민의 권리': {
    conceptId: 'society.g6.constitution.rights',
    ...democracy,
  },
  '국민의 의무': {
    conceptId: 'society.g6.constitution.duties',
    ...democracy,
  },
  '민주 시민의 자세': {
    conceptId: 'society.g6.democracy.citizen-attitude',
    ...democracy,
  },
  '삼권 분립': {
    conceptId: 'society.g6.institutions.separation',
    ...institutions,
    misconception:
      '삼권 분립은 세 기관이 서로 간섭하지 않고 따로 일한다는 뜻이 아니라, 서로 견제하고 균형을 맞춘다는 뜻이다.',
  },
  국회: {
    conceptId: 'society.g6.institutions.assembly',
    ...institutions,
  },
  정부: {
    conceptId: 'society.g6.institutions.government',
    ...institutions,
  },
  법원: {
    conceptId: 'society.g6.institutions.court',
    ...institutions,
  },
  '헌법 재판소': {
    conceptId: 'society.g6.institutions.constitutional-court',
    ...institutions,
  },
  '지방 자치': {
    conceptId: 'society.g6.institutions.local-autonomy',
    ...institutions,
  },
  '정치의 뜻': {
    conceptId: 'society.g6.politics.meaning',
    ...politics,
  },
  '선거의 원칙': {
    conceptId: 'society.g6.politics.election-principles',
    ...politics,
  },
  '대통령 선거': {
    conceptId: 'society.g6.politics.presidential-election',
    ...politics,
  },
  '국회의원 선거': {
    conceptId: 'society.g6.politics.assembly-election',
    ...politics,
  },
  '정당의 역할': {
    conceptId: 'society.g6.politics.party',
    ...politics,
  },
  여론: {
    conceptId: 'society.g6.politics.public-opinion',
    ...politics,
  },
  '시민 단체': {
    conceptId: 'society.g6.politics.civic-group',
    ...politics,
  },
  '정치 참여': {
    conceptId: 'society.g6.politics.participation',
    ...politics,
  },
  '지방 자치와 주민': {
    conceptId: 'society.g6.politics.local-residents',
    ...politics,
  },
  '경제 활동': {
    conceptId: 'society.g6.economy.activity',
    ...economy,
  },
  '희소성과 선택': {
    conceptId: 'society.g6.economy.scarcity',
    ...economy,
    misconception:
      '희소성은 자원이 아주 적다는 뜻이 아니라, 사람들이 원하는 양에 비해 부족하다는 뜻이다.',
  },
  '수요와 공급': {
    conceptId: 'society.g6.economy.demand-supply',
    ...economy,
  },
  '가격이 정해지는 원리': {
    conceptId: 'society.g6.economy.price',
    ...economy,
  },
  '여러 가지 시장': {
    conceptId: 'society.g6.economy.markets',
    ...economy,
  },
  '기업의 역할': {
    conceptId: 'society.g6.economy.firm',
    ...economy,
  },
  '소비자의 권리': {
    conceptId: 'society.g6.economy.consumer-rights',
    ...economy,
  },
  '소비자 보호': {
    conceptId: 'society.g6.economy.consumer-protection',
    ...economy,
  },
  '세금의 쓰임': {
    conceptId: 'society.g6.economy.tax',
    ...economy,
  },
  무역: {
    conceptId: 'society.g6.economy.trade',
    ...economy,
  },
  '세계 지도와 대륙': {
    conceptId: 'society.g6.world-map.continents',
    ...worldMap,
  },
  오대양: {
    conceptId: 'society.g6.world-map.oceans',
    ...worldMap,
  },
  '위도와 경도': {
    conceptId: 'society.g6.world-map.latitude',
    ...worldMap,
    misconception:
      '위도선이 가로로 그려져 있어 동서 위치를 나타낸다고 생각하기 쉽지만, 위도는 남북 위치를 나타낸다.',
  },
  '우리나라의 위치': {
    conceptId: 'society.g6.world-map.korea',
    ...worldMap,
  },
  '아시아의 여러 나라': {
    conceptId: 'society.g6.world-map.asia',
    ...worldMap,
  },
  '유럽의 여러 나라': {
    conceptId: 'society.g6.world-map.europe',
    ...worldMap,
  },
  '아프리카의 여러 나라': {
    conceptId: 'society.g6.world-map.africa',
    ...worldMap,
  },
  '아메리카의 여러 나라': {
    conceptId: 'society.g6.world-map.america',
    ...worldMap,
  },
  '오세아니아와 극지방': {
    conceptId: 'society.g6.world-map.oceania',
    ...worldMap,
  },
  '세계의 기후': {
    conceptId: 'society.g6.world-map.climate',
    ...worldMap,
  },
  '세계의 인구 분포': {
    conceptId: 'society.g6.world-map.population',
    ...worldMap,
  },
  '문화의 다양성': {
    conceptId: 'society.g6.world-map.culture',
    ...worldMap,
  },
  '국제 연합': {
    conceptId: 'society.g6.intl.un',
    ...intl,
  },
  '안전 보장 이사회': {
    conceptId: 'society.g6.intl.security-council',
    ...intl,
    misconception:
      '안전 보장 이사회는 모든 회원국이 똑같이 결정한다고 생각하기 쉽지만, 상임 이사국 5개국은 거부권을 갖는다.',
  },
  유네스코: {
    conceptId: 'society.g6.intl.unesco',
    ...intl,
  },
  유니세프: {
    conceptId: 'society.g6.intl.unicef',
    ...intl,
  },
  세계보건기구: {
    conceptId: 'society.g6.intl.who',
    ...intl,
  },
  세계무역기구: {
    conceptId: 'society.g6.intl.wto',
    ...intl,
  },
  '국제 적십자': {
    conceptId: 'society.g6.intl.red-cross',
    ...intl,
  },
  '국제 협력과 평화': {
    conceptId: 'society.g6.intl.peace',
    ...intl,
  },

  // ── 국어 ─────────────────────────────────────────────────────────────
  '낱말의 뜻': {
    conceptId: 'korean.g6.vocab.meaning',
    ...vocab,
  },
  다의어: {
    conceptId: 'korean.g6.vocab.polysemy',
    ...vocab,
    misconception:
      '다의어와 동음이의어를 같다고 생각하기 쉽지만, 다의어는 한 낱말에 뜻이 여럿이고 동음이의어는 뜻이 서로 관계없는 다른 낱말이다.',
  },
  동음이의어: {
    conceptId: 'korean.g6.vocab.homonym',
    ...vocab,
  },
  '유의어와 반의어': {
    conceptId: 'korean.g6.vocab.synonym-antonym',
    ...vocab,
  },
  '속담의 뜻': {
    conceptId: 'korean.g6.vocab.proverb',
    ...vocab,
  },
  '관용 표현': {
    conceptId: 'korean.g6.vocab.idiom',
    ...vocab,
  },
  '높임 표현': {
    conceptId: 'korean.g6.grammar.honorific',
    ...grammar,
    misconception:
      '높임 표현은 나이가 많은 사람에게만 쓰는 것이 아니라, 듣는 사람이나 문장의 주어를 높일 때도 쓴다.',
  },
  '시간 표현': {
    conceptId: 'korean.g6.grammar.tense',
    ...grammar,
  },
  '문장 성분': {
    conceptId: 'korean.g6.grammar.sentence-parts',
    ...grammar,
  },
  '홑문장과 겹문장': {
    conceptId: 'korean.g6.grammar.simple-compound',
    ...grammar,
    misconception:
      '겹문장은 문장이 길다는 뜻이 아니라, 주어와 서술어의 관계가 두 개 이상 들어 있는 문장이다.',
  },
  맞춤법: {
    conceptId: 'korean.g6.grammar.spelling',
    ...grammar,
  },
  띄어쓰기: {
    conceptId: 'korean.g6.grammar.spacing',
    ...grammar,
  },
  토론이란: {
    conceptId: 'korean.g6.debate.meaning',
    ...debate,
  },
  '토론의 절차': {
    conceptId: 'korean.g6.debate.procedure',
    ...debate,
  },
  '주장과 근거': {
    conceptId: 'korean.g6.debate.claim-evidence',
    ...debate,
  },
  '반론과 재반론': {
    conceptId: 'korean.g6.debate.rebuttal',
    ...debate,
  },
  '토론의 예절': {
    conceptId: 'korean.g6.debate.etiquette',
    ...debate,
  },
  '입론 쓰기': {
    conceptId: 'korean.g6.debate.opening',
    ...debate,
  },
  '반대 신문': {
    conceptId: 'korean.g6.debate.cross-exam',
    ...debate,
  },
  '토론 자료': {
    conceptId: 'korean.g6.debate.materials',
    ...debate,
  },
  '토론 주제 정하기': {
    conceptId: 'korean.g6.debate.topic',
    ...debate,
  },
  '합의와 대안': {
    conceptId: 'korean.g6.debate.consensus',
    ...debate,
  },
  매체란: {
    conceptId: 'korean.g6.media.meaning',
    ...media,
  },
  '매체 자료의 종류': {
    conceptId: 'korean.g6.media.types',
    ...media,
  },
  '매체 자료의 신뢰성': {
    conceptId: 'korean.g6.media.reliability',
    ...media,
  },
  '광고의 설득 전략': {
    conceptId: 'korean.g6.media.ad',
    ...media,
  },
  '뉴스의 구성': {
    conceptId: 'korean.g6.media.news',
    ...media,
  },
  '인터넷 매체와 가짜 뉴스': {
    conceptId: 'korean.g6.media.fake-news',
    ...media,
  },
  '그래프 읽기': {
    conceptId: 'korean.g6.media.graph',
    ...media,
  },
  '매체를 바르게 쓰기': {
    conceptId: 'korean.g6.media.etiquette',
    ...media,
  },
  '글쓰기의 과정': {
    conceptId: 'korean.g6.writing.process',
    ...writing,
  },
  '설명하는 글': {
    conceptId: 'korean.g6.writing.explanation',
    ...writing,
  },
  '주장하는 글': {
    conceptId: 'korean.g6.writing.argument',
    ...writing,
  },
  생활문: {
    conceptId: 'korean.g6.writing.daily',
    ...writing,
  },
  기행문: {
    conceptId: 'korean.g6.writing.travel',
    ...writing,
  },
  '독서 감상문': {
    conceptId: 'korean.g6.writing.book-review',
    ...writing,
  },
  '시 쓰기': {
    conceptId: 'korean.g6.writing.poem',
    ...writing,
  },
  요약하기: {
    conceptId: 'korean.g6.writing.summary',
    ...writing,
  },
  '고쳐 쓰기': {
    conceptId: 'korean.g6.writing.revision',
    ...writing,
  },
  '알리는 글': {
    conceptId: 'korean.g6.writing.notice',
    ...writing,
  },
  '시의 비유': {
    conceptId: 'korean.g6.literature.metaphor',
    ...literature,
  },
  '시의 심상': {
    conceptId: 'korean.g6.literature.imagery',
    ...literature,
  },
  '소설의 구성': {
    conceptId: 'korean.g6.literature.plot',
    ...literature,
  },
  '소설의 갈등': {
    conceptId: 'korean.g6.literature.conflict',
    ...literature,
  },
  '이야기의 시점': {
    conceptId: 'korean.g6.literature.point-of-view',
    ...literature,
  },
  '고전 소설': {
    conceptId: 'korean.g6.literature.classic',
    ...literature,
  },
  수필: {
    conceptId: 'korean.g6.literature.essay',
    ...literature,
  },
  희곡: {
    conceptId: 'korean.g6.literature.drama',
    ...literature,
  },
  '세계 동화': {
    conceptId: 'korean.g6.literature.folktale',
    ...literature,
  },
  '작품과 시대': {
    conceptId: 'korean.g6.literature.context',
    ...literature,
  },
  '문학과 삶': {
    conceptId: 'korean.g6.literature.life',
    ...literature,
  },
  '문학 감상 방법': {
    conceptId: 'korean.g6.literature.appreciation',
    ...literature,
  },

  // ── 수학(목) ─────────────────────────────────────────────────────────
  '분수의 나눗셈': {
    conceptId: 'math.g6.fraction-division.meaning',
    ...fractionDivision,
  },
  '분수 나누기 자연수': {
    conceptId: 'math.g6.fraction-division.by-whole',
    ...fractionDivision,
  },
  '자연수 나누기 분수': {
    conceptId: 'math.g6.fraction-division.whole-by-fraction',
    ...fractionDivision,
  },
  '분수 나누기 분수': {
    conceptId: 'math.g6.fraction-division.by-fraction',
    ...fractionDivision,
  },
  '분수 나눗셈의 활용': {
    conceptId: 'math.g6.fraction-division.application',
    ...fractionDivision,
  },
  '대분수의 나눗셈': {
    conceptId: 'math.g6.fraction-division.mixed',
    ...fractionDivision,
  },
  '소수 나누기 자연수': {
    conceptId: 'math.g6.decimal-division.by-whole',
    ...decimalDivision,
  },
  '소수 나누기 소수': {
    conceptId: 'math.g6.decimal-division.by-decimal',
    ...decimalDivision,
  },
  '몫의 소수점 위치': {
    conceptId: 'math.g6.decimal-division.point',
    ...decimalDivision,
  },
  '몫을 어림하기': {
    conceptId: 'math.g6.decimal-division.estimate',
    ...decimalDivision,
  },
  각기둥: {
    conceptId: 'math.g6.prism.definition',
    ...prism,
  },
  각뿔: {
    conceptId: 'math.g6.pyramid.definition',
    ...prism,
  },
  '각기둥의 전개도': {
    conceptId: 'math.g6.prism.net',
    ...prism,
  },
  '각기둥의 겉넓이': {
    conceptId: 'math.g6.prism.surface-area',
    ...prism,
  },
  '각기둥의 부피': {
    conceptId: 'math.g6.prism.volume',
    ...prism,
  },
  비: {
    conceptId: 'math.g6.ratio.definition',
    ...ratio,
  },
  비율: {
    conceptId: 'math.g6.ratio.value',
    ...ratio,
    misconception: '비율은 두 수의 차가 아니라, 한 수를 기준으로 다른 수를 나눈 값이다.',
  },
  백분율: {
    conceptId: 'math.g6.ratio.percent',
    ...ratio,
    misconception: '50퍼센트를 0.05나 50으로 생각하기 쉽지만, 소수로는 0.5다.',
  },
  '비율 그래프': {
    conceptId: 'math.g6.ratio.graph',
    ...ratio,
  },
  원그래프: {
    conceptId: 'math.g6.graph.pie',
    ...graph,
  },
  '그래프를 고르기': {
    conceptId: 'math.g6.graph.choice',
    ...graph,
  },
  '직육면체의 부피': {
    conceptId: 'math.g6.cuboid.volume',
    ...cuboid,
  },
  '직육면체의 겉넓이': {
    conceptId: 'math.g6.cuboid.surface-area',
    ...cuboid,
  },
  '부피의 단위': {
    conceptId: 'math.g6.cuboid.volume-unit',
    ...cuboid,
    misconception: '1리터를 100세제곱센티미터로 생각하기 쉽지만, 1리터는 1000세제곱센티미터다.',
  },
  '들이와 부피': {
    conceptId: 'math.g6.cuboid.capacity',
    ...cuboid,
  },
  쌓기나무: {
    conceptId: 'math.g6.space.blocks',
    ...space,
  },
  '쌓기나무의 세 방향 모양': {
    conceptId: 'math.g6.space.views',
    ...space,
  },
  비례식: {
    conceptId: 'math.g6.proportion.definition',
    ...proportion,
  },
  '비례식의 성질': {
    conceptId: 'math.g6.proportion.property',
    ...proportion,
  },
  비례배분: {
    conceptId: 'math.g6.proportion.partition',
    ...proportion,
  },
  축척: {
    conceptId: 'math.g6.proportion.scale',
    ...proportion,
    misconception:
      '축척 1대 200은 지도가 실제보다 200배 크다는 뜻이 아니라, 실제 거리가 지도보다 200배 크다는 뜻이다.',
  },
  '원주와 원주율': {
    conceptId: 'math.g6.circle.circumference',
    ...circle,
    misconception:
      '원주율은 원의 넓이를 구하는 값이 아니라, 원의 둘레를 지름으로 나눈 값으로 약 3.14다.',
  },
  '원의 넓이': {
    conceptId: 'math.g6.circle.area',
    ...circle,
  },
  '원기둥과 원뿔': {
    conceptId: 'math.g6.solid.cylinder-cone',
    ...solid,
  },
  구: {
    conceptId: 'math.g6.solid.sphere',
    ...solid,
  },
  '용돈 예산': {
    conceptId: 'life.g6.money.budget',
    ...allowance,
  },
  '할인과 정가': {
    conceptId: 'life.g6.money.discount',
    ...allowance,
  },
  '영수증과 부가세': {
    conceptId: 'life.g6.money.receipt',
    ...allowance,
  },
  '저축과 이자': {
    conceptId: 'life.g6.money.saving',
    ...allowance,
  },
  '카드와 현금': {
    conceptId: 'life.g6.money.card',
    ...allowance,
  },
  '요리와 계량': {
    conceptId: 'life.g6.health.cooking',
    ...healthy,
  },
  '수면과 건강': {
    conceptId: 'life.g6.health.sleep',
    ...healthy,
  },
  '하루 시간 계획': {
    conceptId: 'life.g6.health.time-plan',
    ...healthy,
  },
  '식품 표시 읽기': {
    conceptId: 'life.g6.health.food-label',
    ...healthy,
  },
  '인터넷 사용 습관': {
    conceptId: 'life.g6.health.internet',
    ...healthy,
  },
  '안전거리와 속력': {
    conceptId: 'life.g6.safety.distance',
    ...safety,
  },
  '자전거 안전': {
    conceptId: 'life.g6.safety.bicycle',
    ...safety,
  },
  '화재 대비': {
    conceptId: 'life.g6.safety.fire',
    ...safety,
  },
  '지진 대비': {
    conceptId: 'life.g6.safety.earthquake',
    ...safety,
  },
  '응급 처치': {
    conceptId: 'life.g6.safety.first-aid',
    ...safety,
  },
  '전기 요금과 대기 전력': {
    conceptId: 'life.g6.resource.electricity',
    ...resource,
  },
  '물 절약과 요금': {
    conceptId: 'life.g6.resource.water',
    ...resource,
  },

  // ── 세계 ─────────────────────────────────────────────────────────────
  '대륙과 대양': {
    conceptId: 'world.g6.nature.continents-oceans',
    ...nature,
  },
  '다섯 바다': {
    conceptId: 'world.g6.nature.five-oceans',
    ...nature,
  },
  '좌표로 위치 찾기': {
    conceptId: 'world.g6.nature.coordinates',
    ...nature,
  },
  '적도와 회귀선': {
    conceptId: 'world.g6.nature.equator',
    ...nature,
  },
  '세계의 기후대': {
    conceptId: 'world.g6.nature.climate-zones',
    ...nature,
    misconception:
      '적도 지방이 가장 더운 것은 태양과 가깝기 때문이라고 생각하기 쉽지만, 햇빛이 거의 수직으로 비치기 때문이다.',
  },
  '사막과 오아시스': {
    conceptId: 'world.g6.nature.desert',
    ...nature,
    misconception:
      '사막은 모래 언덕만 있는 곳이라고 생각하기 쉽지만, 자갈이나 바위로 된 사막도 많다.',
  },
  '열대 우림': {
    conceptId: 'world.g6.nature.rainforest',
    ...nature,
  },
  '한대 지역': {
    conceptId: 'world.g6.nature.polar-climate',
    ...nature,
  },
  '세계의 큰 산맥': {
    conceptId: 'world.g6.nature.mountains',
    ...nature,
  },
  '세계의 큰 강': {
    conceptId: 'world.g6.nature.rivers',
    ...nature,
  },
  섬나라: {
    conceptId: 'world.g6.nature.island-nations',
    ...nature,
  },
  남극: {
    conceptId: 'world.g6.nature.antarctica',
    ...nature,
  },
  북극: {
    conceptId: 'world.g6.nature.arctic',
    ...nature,
  },
  '중국의 문화': {
    conceptId: 'world.g6.asia.china',
    ...asia,
  },
  '일본의 문화': {
    conceptId: 'world.g6.asia.japan',
    ...asia,
  },
  '인도의 문화': {
    conceptId: 'world.g6.asia.india',
    ...asia,
  },
  동남아시아: {
    conceptId: 'world.g6.asia.southeast',
    ...asia,
  },
  '중동과 이슬람 문화': {
    conceptId: 'world.g6.asia.middle-east',
    ...asia,
  },
  '유럽의 지리': {
    conceptId: 'world.g6.europe.geography',
    ...europe,
  },
  프랑스: {
    conceptId: 'world.g6.europe.france',
    ...europe,
  },
  영국: {
    conceptId: 'world.g6.europe.uk',
    ...europe,
  },
  이탈리아: {
    conceptId: 'world.g6.europe.italy',
    ...europe,
  },
  독일: {
    conceptId: 'world.g6.europe.germany',
    ...europe,
  },
  '스페인과 포르투갈': {
    conceptId: 'world.g6.europe.iberia',
    ...europe,
  },
  북유럽: {
    conceptId: 'world.g6.europe.nordic',
    ...europe,
  },
  러시아: {
    conceptId: 'world.g6.europe.russia',
    ...europe,
  },
  이집트: {
    conceptId: 'world.g6.africa.egypt',
    ...africa,
  },
  '아프리카의 자연': {
    conceptId: 'world.g6.africa.nature',
    ...africa,
  },
  케냐: {
    conceptId: 'world.g6.africa.kenya',
    ...africa,
  },
  '남아프리카 공화국': {
    conceptId: 'world.g6.africa.south-africa',
    ...africa,
  },
  모로코: {
    conceptId: 'world.g6.africa.morocco',
    ...africa,
  },
  미국: {
    conceptId: 'world.g6.americas.usa',
    ...americas,
  },
  캐나다: {
    conceptId: 'world.g6.americas.canada',
    ...americas,
  },
  멕시코: {
    conceptId: 'world.g6.americas.mexico',
    ...americas,
  },
  브라질: {
    conceptId: 'world.g6.americas.brazil',
    ...americas,
  },
  페루: {
    conceptId: 'world.g6.americas.peru',
    ...americas,
  },
  아르헨티나: {
    conceptId: 'world.g6.americas.argentina',
    ...americas,
  },
  칠레: {
    conceptId: 'world.g6.americas.chile',
    ...americas,
  },
  오스트레일리아: {
    conceptId: 'world.g6.oceania.australia',
    ...americas,
  },
  뉴질랜드: {
    conceptId: 'world.g6.oceania.new-zealand',
    ...americas,
  },
  '세계 유산이란': {
    conceptId: 'world.g6.heritage.definition',
    ...heritage,
  },
  '우리나라의 세계 유산': {
    conceptId: 'world.g6.heritage.korea',
    ...heritage,
  },
  '중국의 세계 유산': {
    conceptId: 'world.g6.heritage.china',
    ...heritage,
  },
  '이집트의 세계 유산': {
    conceptId: 'world.g6.heritage.egypt',
    ...heritage,
  },
  '유럽의 세계 유산': {
    conceptId: 'world.g6.heritage.europe',
    ...heritage,
  },
  '아메리카의 세계 유산': {
    conceptId: 'world.g6.heritage.americas',
    ...heritage,
  },
  '자연 유산': {
    conceptId: 'world.g6.heritage.natural',
    ...heritage,
  },
  '무형 문화유산': {
    conceptId: 'world.g6.heritage.intangible',
    ...heritage,
    misconception:
      '무형 문화유산은 건물처럼 형태가 있는 유산이 아니라, 전통 공연·기술·풍습처럼 형태가 없는 유산이다.',
  },
  '기록 유산': {
    conceptId: 'world.g6.heritage.memory',
    ...heritage,
  },
  '세계 시민': {
    conceptId: 'world.g6.global.citizen',
    ...globalVillage,
  },
  '문화 차이를 존중하기': {
    conceptId: 'world.g6.global.respect',
    ...globalVillage,
  },
  '지구촌의 평화': {
    conceptId: 'world.g6.global.peace',
    ...globalVillage,
  },
};
