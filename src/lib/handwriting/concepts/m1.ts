import type { ConceptMeta } from '../types';

/**
 * 중학교 1학년 260주제 개념 메타데이터.
 *
 * - `conceptId`는 학년·과목을 넘어 같은 개념을 찾기 위한 안정적인 ID다.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름이다.
 * - `source`는 단원 수준 출처다.
 * - `misconception`은 실제로 아이가 갖기 쉬운 오해가 분명한 15개에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string, grade: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} ${grade} · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const science = (unit: string) => meta(unit, '과학', '중학교 1학년');
const society = (unit: string) => meta(unit, '사회', '중학교 1학년');
const korean = (unit: string) => meta(unit, '국어', '중학교 1학년');
const math = (unit: string) => meta(unit, '수학', '중학교 1학년');
const life = (unit: string) => meta(unit, '생활', '중학교 1학년');
const history = (unit: string) => meta(unit, '역사', '중학교 1학년');

const crust = science('지권의 변화');
const force = science('여러 가지 힘');
const diversity = science('생물의 다양성');
const matter = science('기체와 상태 변화');
const light = science('빛과 파동');
const wave = science('빛과 파동');
const heat = science('열과 우리 생활');
const inquiry = science('과학과 문명');

const location = society('세계의 위치와 지도');
const climate = society('기후와 지형');
const landform = society('기후와 지형');
const resource = society('자원과 인구');
const population = society('자원과 인구');
const culture = society('문화와 사회');
const politics = society('정치와 인권');
const rights = society('정치와 인권');
const economy = society('경제와 국제 사회');
const globalStudies = society('경제와 국제 사회');

const pos = korean('품사');
const phoneme = korean('음운과 어문 규범');
const norm = korean('음운과 어문 규범');
const vocab = korean('어휘와 관용 표현');
const poetry = korean('문학의 표현과 갈래');
const novel = korean('문학의 표현과 갈래');
const exposition = korean('글의 전개 방식');
const communication = korean('읽기·쓰기·말하기');

const factorization = math('소인수분해');
const integer = math('정수와 유리수');
const expression = math('문자와 식');
const equation = math('일차방정식');
const graph = math('좌표평면과 그래프');
const geometry = math('도형');
const statistics = math('통계');

const health = life('건강 관리');
const digital = life('디지털 생활');
const consumption = life('소비와 환경');
const environment = life('소비와 환경');
const career = life('진로와 학습');

const ancient = history('고대 문명의 발생');
const greece = history('그리스·로마와 고대 아시아');
const rome = history('그리스·로마와 고대 아시아');
const asia = history('그리스·로마와 고대 아시아');
const islam = history('중세 세계');
const asiaMedieval = history('중세 세계');
const europeMedieval = history('중세 세계');
const earlyModern = history('근세의 변화');
const revolution = history('시민 혁명과 산업 혁명');
const industry = history('시민 혁명과 산업 혁명');
const imperialism = history('제국주의와 현대 세계');
const worldWar = history('제국주의와 현대 세계');
const contemporary = history('제국주의와 현대 세계');

export const M1_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // ── 과학 ──────────────────────────────────────────────
  광물: { conceptId: 'science.m1.crust.mineral', ...crust },
  '광물의 특성': { conceptId: 'science.m1.crust.mineral-properties', ...crust },
  화성암: { conceptId: 'science.m1.crust.igneous', ...crust },
  퇴적암: { conceptId: 'science.m1.crust.sedimentary', ...crust },
  변성암: { conceptId: 'science.m1.crust.metamorphic', ...crust },
  '암석의 순환': { conceptId: 'science.m1.crust.rock-cycle', ...crust },
  풍화: { conceptId: 'science.m1.crust.weathering', ...crust },
  토양: { conceptId: 'science.m1.crust.soil', ...crust },
  '지구의 내부 구조': {
    conceptId: 'science.m1.crust.interior',
    ...crust,
    misconception:
      '지구 내부가 모두 뜨거운 액체라고 생각하기 쉽지만, 내핵은 높은 압력 때문에 고체다.',
  },
  '판 구조론': { conceptId: 'science.m1.crust.plate-tectonics', ...crust },
  지진: { conceptId: 'science.m1.crust.earthquake', ...crust },
  화산: { conceptId: 'science.m1.crust.volcano', ...crust },

  '힘과 그 표시': { conceptId: 'science.m1.force.representation', ...force },
  중력: { conceptId: 'science.m1.force.gravity', ...force },
  탄성력: { conceptId: 'science.m1.force.elastic', ...force },
  마찰력: { conceptId: 'science.m1.force.friction', ...force },
  부력: {
    conceptId: 'science.m1.force.buoyancy',
    ...force,
    misconception:
      '무거운 쇠는 무조건 가라앉는다고 생각하기 쉽지만, 배처럼 밀어낸 물의 무게가 쇠의 무게보다 크면 뜬다.',
  },

  '생물 다양성': { conceptId: 'science.m1.diversity.concept', ...diversity },
  변이: { conceptId: 'science.m1.diversity.variation', ...diversity },
  '생물의 분류': { conceptId: 'science.m1.diversity.classification', ...diversity },
  '다섯 개의 계': {
    conceptId: 'science.m1.diversity.kingdoms',
    ...diversity,
    misconception:
      '버섯은 식물이라고 생각하기 쉽지만, 광합성을 하지 않고 몸을 이루는 방식도 달라 균계로 분류한다.',
  },
  '생물 다양성 보전': { conceptId: 'science.m1.diversity.conservation', ...diversity },

  '입자의 운동': { conceptId: 'science.m1.matter.particle-motion', ...matter },
  확산: { conceptId: 'science.m1.matter.diffusion', ...matter },
  증발: {
    conceptId: 'science.m1.matter.evaporation',
    ...matter,
    misconception:
      '증발은 물이 끓을 때만 일어난다고 생각하기 쉽지만, 끓는점보다 낮아도 물 표면에서 계속 일어난다.',
  },
  '기체의 압력': { conceptId: 'science.m1.matter.pressure', ...matter },
  '보일 법칙': { conceptId: 'science.m1.matter.boyle', ...matter },
  '샤를 법칙': { conceptId: 'science.m1.matter.charles', ...matter },
  '물질의 세 가지 상태': { conceptId: 'science.m1.matter.states', ...matter },
  '상태 변화': { conceptId: 'science.m1.matter.change', ...matter },
  '상태 변화와 열': {
    conceptId: 'science.m1.matter.latent-heat',
    ...matter,
    misconception:
      '얼음이 다 녹을 때까지 온도가 계속 오른다고 생각하기 쉽지만, 상태가 바뀌는 동안에는 온도가 일정하다.',
  },
  '녹는점과 끓는점': { conceptId: 'science.m1.matter.melting-boiling', ...matter },

  '빛의 직진': { conceptId: 'science.m1.light.straight', ...light },
  '빛의 반사': { conceptId: 'science.m1.light.reflection', ...light },
  거울: { conceptId: 'science.m1.light.mirror', ...light },
  '빛의 굴절': { conceptId: 'science.m1.light.refraction', ...light },
  렌즈: { conceptId: 'science.m1.light.lens', ...light },
  '빛의 삼원색': {
    conceptId: 'science.m1.light.rgb',
    ...light,
    misconception:
      '빛의 삼원색을 모두 섞으면 검은색이 된다고 생각하기 쉽지만, 빛은 모두 섞을수록 밝아져 흰색이 된다.',
  },
  '물체의 색': { conceptId: 'science.m1.light.color', ...light },
  파동: { conceptId: 'science.m1.wave.concept', ...wave },
  '횡파와 종파': { conceptId: 'science.m1.wave.types', ...wave },
  '소리의 세 요소': { conceptId: 'science.m1.wave.sound-elements', ...wave },
  '진폭과 진동수': {
    conceptId: 'science.m1.wave.amplitude-frequency',
    ...wave,
    misconception:
      '소리가 크면 진동수가 높다고 생각하기 쉽지만, 큰 소리는 진폭이 크고 높은 소리는 진동수가 크다.',
  },

  전도: { conceptId: 'science.m1.heat.conduction', ...heat },
  대류: { conceptId: 'science.m1.heat.convection', ...heat },
  복사: { conceptId: 'science.m1.heat.radiation', ...heat },
  열평형: {
    conceptId: 'science.m1.heat.equilibrium',
    ...heat,
    misconception:
      '차가운 물체가 뜨거운 물체에 열을 준다고 생각하기 쉽지만, 열은 항상 온도가 높은 쪽에서 낮은 쪽으로 이동한다.',
  },
  비열: {
    conceptId: 'science.m1.heat.specific-heat',
    ...heat,
    misconception:
      '같은 양의 물과 모래에 같은 열을 가하면 온도가 똑같이 오른다고 생각하기 쉽지만, 비열이 작은 모래가 더 빨리 뜨거워진다.',
  },
  열팽창: { conceptId: 'science.m1.heat.expansion', ...heat },

  '과학적 탐구': { conceptId: 'science.m1.inquiry.method', ...inquiry },
  '과학과 기술': { conceptId: 'science.m1.inquiry.technology', ...inquiry },
  '과학과 윤리': { conceptId: 'science.m1.inquiry.ethics', ...inquiry },

  // ── 사회 ──────────────────────────────────────────────
  '위도와 경도': { conceptId: 'society.m1.location.latitude-longitude', ...location },
  '본초 자오선': { conceptId: 'society.m1.location.prime-meridian', ...location },
  시차: { conceptId: 'society.m1.location.time-difference', ...location },
  '날짜 변경선': { conceptId: 'society.m1.location.date-line', ...location },
  '지도 읽기': { conceptId: 'society.m1.location.map-reading', ...location },
  '지리 정보 시스템': { conceptId: 'society.m1.location.gis', ...location },

  '기후 요소': { conceptId: 'society.m1.climate.elements', ...climate },
  '열대 우림 기후': { conceptId: 'society.m1.climate.tropical-rainforest', ...climate },
  '사바나 기후': { conceptId: 'society.m1.climate.savanna', ...climate },
  '온대 기후': { conceptId: 'society.m1.climate.temperate', ...climate },
  '지중해성 기후': { conceptId: 'society.m1.climate.mediterranean', ...climate },
  '건조 기후': { conceptId: 'society.m1.climate.arid', ...climate },
  '한대 기후': { conceptId: 'society.m1.climate.polar', ...climate },
  '고산 기후': { conceptId: 'society.m1.climate.alpine', ...climate },
  계절풍: { conceptId: 'society.m1.climate.monsoon', ...climate },

  '산지 지형': { conceptId: 'society.m1.landform.mountain', ...landform },
  '해안 지형': { conceptId: 'society.m1.landform.coast', ...landform },
  '카르스트 지형': { conceptId: 'society.m1.landform.karst', ...landform },
  '빙하 지형': { conceptId: 'society.m1.landform.glacier', ...landform },
  '화산 지형': { conceptId: 'society.m1.landform.volcanic', ...landform },
  '지진과 지진 해일': { conceptId: 'society.m1.landform.tsunami', ...landform },
  '열대 저기압': { conceptId: 'society.m1.landform.tropical-cyclone', ...landform },
  '홍수와 가뭄': { conceptId: 'society.m1.landform.flood-drought', ...landform },

  '기후 변화': { conceptId: 'society.m1.resource.climate-change', ...resource },
  '화석 연료': { conceptId: 'society.m1.resource.fossil-fuel', ...resource },
  '신재생 에너지': { conceptId: 'society.m1.resource.renewable', ...resource },
  '자원의 편재성': { conceptId: 'society.m1.resource.uneven', ...resource },
  '세계의 인구 분포': { conceptId: 'society.m1.population.distribution', ...population },
  '인구 이동': { conceptId: 'society.m1.population.migration', ...population },
  '저출산과 고령화': { conceptId: 'society.m1.population.aging', ...population },
  도시화: { conceptId: 'society.m1.population.urbanization', ...population },
  '도시 문제': { conceptId: 'society.m1.population.urban-problems', ...population },

  사회화: { conceptId: 'society.m1.culture.socialization', ...culture },
  '지위와 역할': { conceptId: 'society.m1.culture.status-role', ...culture },
  '역할 갈등': { conceptId: 'society.m1.culture.role-conflict', ...culture },
  '문화의 특징': { conceptId: 'society.m1.culture.features', ...culture },
  '문화 상대주의': {
    conceptId: 'society.m1.culture.relativism',
    ...culture,
    misconception:
      '문화 상대주의는 모든 문화를 옳다고 인정하는 것이라고 생각하기 쉽지만, 다른 문화를 그 사회의 맥락에서 이해하려는 태도다.',
  },
  대중문화: { conceptId: 'society.m1.culture.popular', ...culture },

  '정치와 민주주의': { conceptId: 'society.m1.politics.democracy', ...politics },
  '민주 정치의 원리': { conceptId: 'society.m1.politics.principles', ...politics },
  '권력 분립': { conceptId: 'society.m1.politics.separation', ...politics },
  '선거의 원칙': { conceptId: 'society.m1.politics.election', ...politics },
  '지방 자치': { conceptId: 'society.m1.politics.local', ...politics },
  '정치 참여': { conceptId: 'society.m1.politics.participation', ...politics },
  인권: {
    conceptId: 'society.m1.rights.human',
    ...rights,
    misconception:
      '인권은 법이 정해 줄 때만 생긴다고 생각하기 쉽지만, 사람이면 누구나 태어날 때부터 가지는 권리다.',
  },
  '헌법과 기본권': { conceptId: 'society.m1.rights.constitution', ...rights },
  '법의 종류': { conceptId: 'society.m1.rights.law-types', ...rights },
  '근로자의 권리': { conceptId: 'society.m1.rights.labor', ...rights },

  '세계화와 다국적 기업': { conceptId: 'society.m1.global.mnc', ...globalStudies },
  '공정 무역': { conceptId: 'society.m1.global.fair-trade', ...globalStudies },
  희소성: { conceptId: 'society.m1.economy.scarcity', ...economy },
  기회비용: {
    conceptId: 'society.m1.economy.opportunity-cost',
    ...economy,
    misconception:
      '기회비용은 실제로 낸 돈만 뜻한다고 생각하기 쉽지만, 선택하지 않은 대안의 가치까지 포함한다.',
  },

  // ── 국어 ──────────────────────────────────────────────
  품사: { conceptId: 'korean.m1.pos.concept', ...pos },
  '명사와 대명사': { conceptId: 'korean.m1.pos.noun-pronoun', ...pos },
  수사: { conceptId: 'korean.m1.pos.numeral', ...pos },
  조사: { conceptId: 'korean.m1.pos.particle', ...pos },
  동사: { conceptId: 'korean.m1.pos.verb', ...pos },
  형용사: { conceptId: 'korean.m1.pos.adjective', ...pos },
  관형사: { conceptId: 'korean.m1.pos.determiner', ...pos },
  부사: { conceptId: 'korean.m1.pos.adverb', ...pos },
  감탄사: { conceptId: 'korean.m1.pos.interjection', ...pos },

  음운: { conceptId: 'korean.m1.phoneme.concept', ...phoneme },
  '자음 체계': { conceptId: 'korean.m1.phoneme.consonant', ...phoneme },
  '모음 체계': { conceptId: 'korean.m1.phoneme.vowel', ...phoneme },
  '음절의 끝소리 규칙': { conceptId: 'korean.m1.phoneme.final', ...phoneme },
  비음화: { conceptId: 'korean.m1.phoneme.nasalization', ...phoneme },
  구개음화: { conceptId: 'korean.m1.phoneme.palatalization', ...phoneme },
  '표준 발음': { conceptId: 'korean.m1.norm.standard-pronunciation', ...norm },
  '헷갈리는 말': { conceptId: 'korean.m1.norm.confusing-words', ...norm },
  '한글 맞춤법의 원리': { conceptId: 'korean.m1.norm.spelling', ...norm },

  '어휘의 체계': { conceptId: 'korean.m1.vocab.system', ...vocab },
  '지역 방언과 사회 방언': { conceptId: 'korean.m1.vocab.dialect', ...vocab },
  은어·유행어·전문어: { conceptId: 'korean.m1.vocab.slang', ...vocab },
  '고사성어(1)': { conceptId: 'korean.m1.vocab.idiom-1', ...vocab },
  '고사성어(2)': { conceptId: 'korean.m1.vocab.idiom-2', ...vocab },
  '관용 표현': { conceptId: 'korean.m1.vocab.idiomatic', ...vocab },
  속담: { conceptId: 'korean.m1.vocab.proverb', ...vocab },

  '직유와 은유': { conceptId: 'korean.m1.poetry.simile-metaphor', ...poetry },
  '의인법과 활유법': { conceptId: 'korean.m1.poetry.personification', ...poetry },
  상징: { conceptId: 'korean.m1.poetry.symbol', ...poetry },
  '반어와 역설': { conceptId: 'korean.m1.poetry.irony-paradox', ...poetry },
  운율: { conceptId: 'korean.m1.poetry.rhythm', ...poetry },
  심상: { conceptId: 'korean.m1.poetry.imagery', ...poetry },
  '화자와 어조': { conceptId: 'korean.m1.poetry.speaker-tone', ...poetry },
  시조: { conceptId: 'korean.m1.poetry.sijo', ...poetry },
  '소설의 구성 단계': { conceptId: 'korean.m1.novel.plot', ...novel },
  '1인칭 시점': {
    conceptId: 'korean.m1.novel.first-person',
    ...novel,
    misconception:
      '소설에서 ‘나’라고 말하는 화자가 작가 자신이라고 생각하기 쉽지만, 화자는 작가가 만들어 낸 존재다.',
  },
  '3인칭 시점': { conceptId: 'korean.m1.novel.third-person', ...novel },
  갈등: { conceptId: 'korean.m1.novel.conflict', ...novel },
  복선: { conceptId: 'korean.m1.novel.foreshadowing', ...novel },
  '인물 제시 방법': { conceptId: 'korean.m1.novel.characterization', ...novel },

  '정의와 예시': { conceptId: 'korean.m1.exposition.definition', ...exposition },
  '비교와 대조': { conceptId: 'korean.m1.exposition.compare', ...exposition },
  '분류와 분석': { conceptId: 'korean.m1.exposition.classify', ...exposition },
  인과: { conceptId: 'korean.m1.exposition.cause-effect', ...exposition },
  '주장과 근거': { conceptId: 'korean.m1.exposition.claim', ...exposition },
  '연역과 귀납': { conceptId: 'korean.m1.exposition.reasoning', ...exposition },
  '논리적 오류': { conceptId: 'korean.m1.exposition.fallacy', ...exposition },

  요약하기: { conceptId: 'korean.m1.communication.summary', ...communication },
  '매체 비판적으로 읽기': { conceptId: 'korean.m1.communication.media', ...communication },
  '토의와 토론': { conceptId: 'korean.m1.communication.discussion', ...communication },
  면담: { conceptId: 'korean.m1.communication.interview', ...communication },
  발표하기: { conceptId: 'korean.m1.communication.presentation', ...communication },
  고쳐쓰기: { conceptId: 'korean.m1.communication.revision', ...communication },

  // ── 수학(목) ──────────────────────────────────────────
  '소수와 합성수': { conceptId: 'math.m1.factorization.prime', ...factorization },
  거듭제곱: { conceptId: 'math.m1.factorization.power', ...factorization },
  소인수분해: { conceptId: 'math.m1.factorization.prime-factorization', ...factorization },
  '최대공약수와 최소공배수': { conceptId: 'math.m1.factorization.gcd-lcm', ...factorization },

  정수: { conceptId: 'math.m1.integer.integer', ...integer },
  유리수: { conceptId: 'math.m1.integer.rational', ...integer },
  절댓값: { conceptId: 'math.m1.integer.absolute', ...integer },
  '정수의 덧셈': { conceptId: 'math.m1.integer.addition', ...integer },
  '정수의 뺄셈': { conceptId: 'math.m1.integer.subtraction', ...integer },
  '정수의 곱셈': { conceptId: 'math.m1.integer.multiplication', ...integer },
  '정수의 나눗셈': { conceptId: 'math.m1.integer.division', ...integer },

  '문자를 쓴 식': { conceptId: 'math.m1.expression.variable', ...expression },
  '식의 값': { conceptId: 'math.m1.expression.value', ...expression },
  일차식: { conceptId: 'math.m1.expression.linear', ...expression },
  '일차식의 계산': { conceptId: 'math.m1.expression.calculation', ...expression },

  '등식과 방정식': { conceptId: 'math.m1.equation.equality', ...equation },
  '등식의 성질': { conceptId: 'math.m1.equation.properties', ...equation },
  이항: { conceptId: 'math.m1.equation.transposition', ...equation },
  '일차방정식의 풀이': { conceptId: 'math.m1.equation.solving', ...equation },
  '방정식의 활용': { conceptId: 'math.m1.equation.application', ...equation },

  좌표평면: { conceptId: 'math.m1.graph.plane', ...graph },
  사분면: { conceptId: 'math.m1.graph.quadrant', ...graph },
  그래프: { conceptId: 'math.m1.graph.graph', ...graph },
  정비례: { conceptId: 'math.m1.graph.direct', ...graph },
  반비례: { conceptId: 'math.m1.graph.inverse', ...graph },

  점·선·면: { conceptId: 'math.m1.geometry.point-line-plane', ...geometry },
  '각과 맞꼭지각': { conceptId: 'math.m1.geometry.angle', ...geometry },
  '평행선의 성질': { conceptId: 'math.m1.geometry.parallel', ...geometry },
  작도: { conceptId: 'math.m1.geometry.construction', ...geometry },
  '삼각형의 합동 조건': { conceptId: 'math.m1.geometry.congruence', ...geometry },
  '다각형의 내각': { conceptId: 'math.m1.geometry.interior', ...geometry },
  '다각형의 외각': { conceptId: 'math.m1.geometry.exterior', ...geometry },
  '원과 부채꼴': { conceptId: 'math.m1.geometry.circle-sector', ...geometry },
  '다면체와 회전체': { conceptId: 'math.m1.geometry.solid', ...geometry },

  '도수분포표와 히스토그램': { conceptId: 'math.m1.statistics.frequency', ...statistics },

  // ── 생활(목) ──────────────────────────────────────────
  '수면과 성장': { conceptId: 'life.m1.health.sleep', ...health },
  '스트레스 다루기': { conceptId: 'life.m1.health.stress', ...health },
  '균형 잡힌 식사': { conceptId: 'life.m1.health.diet', ...health },
  '카페인과 에너지 음료': { conceptId: 'life.m1.health.caffeine', ...health },
  '심폐 소생술': { conceptId: 'life.m1.health.cpr', ...health },

  '가짜 뉴스 가려내기': { conceptId: 'life.m1.digital.fake-news', ...digital },
  '사이버 폭력': { conceptId: 'life.m1.digital.cyberbullying', ...digital },
  '디지털 발자국': { conceptId: 'life.m1.digital.footprint', ...digital },
  '미디어 사용 균형': { conceptId: 'life.m1.digital.media-balance', ...digital },
  '개인정보와 비밀번호': { conceptId: 'life.m1.digital.privacy', ...digital },

  '예금과 적금': { conceptId: 'life.m1.consumption.savings', ...consumption },
  '신용 관리': { conceptId: 'life.m1.consumption.credit', ...consumption },
  '소비 계획': { conceptId: 'life.m1.consumption.planning', ...consumption },
  '환경과 탄소 발자국': { conceptId: 'life.m1.environment.carbon', ...environment },

  '진로 탐색': { conceptId: 'life.m1.career.exploration', ...career },
  '시간 관리와 우선순위': { conceptId: 'life.m1.career.time', ...career },
  '공부 습관': { conceptId: 'life.m1.career.study-habits', ...career },

  // ── 역사(세계사) ──────────────────────────────────────
  '문명의 발생': { conceptId: 'history.m1.ancient.origin', ...ancient },
  '메소포타미아 문명': { conceptId: 'history.m1.ancient.mesopotamia', ...ancient },
  '이집트 문명': { conceptId: 'history.m1.ancient.egypt', ...ancient },
  '인도와 중국의 문명': { conceptId: 'history.m1.ancient.india-china', ...ancient },
  '페르시아 제국': { conceptId: 'history.m1.ancient.persia', ...ancient },

  '그리스의 폴리스': { conceptId: 'history.m1.greece.polis', ...greece },
  '아테네 민주 정치': {
    conceptId: 'history.m1.greece.athens',
    ...greece,
    misconception:
      '아테네 민주 정치는 모든 사람이 참여했다고 생각하기 쉽지만, 여성과 노예, 외국인은 참정권이 없었다.',
  },
  헬레니즘: { conceptId: 'history.m1.greece.hellenism', ...greece },
  '로마 공화정': { conceptId: 'history.m1.rome.republic', ...rome },
  '로마 제국': { conceptId: 'history.m1.rome.empire', ...rome },
  크리스트교: { conceptId: 'history.m1.rome.christianity', ...rome },
  '진과 한': { conceptId: 'history.m1.asia.qin-han', ...asia },
  '불교의 성립': { conceptId: 'history.m1.asia.buddhism', ...asia },
  '굽타 왕조': { conceptId: 'history.m1.asia.gupta', ...asia },

  이슬람교: { conceptId: 'history.m1.islam.religion', ...islam },
  '이슬람 제국': { conceptId: 'history.m1.islam.empire', ...islam },
  '수와 당': { conceptId: 'history.m1.asia.sui-tang', ...asiaMedieval },
  송나라: { conceptId: 'history.m1.asia.song', ...asiaMedieval },
  '몽골 제국': { conceptId: 'history.m1.asia.mongol', ...asiaMedieval },
  '프랑크 왕국': { conceptId: 'history.m1.europe.franks', ...europeMedieval },
  '비잔티움 제국': { conceptId: 'history.m1.europe.byzantium', ...europeMedieval },
  '봉건 제도와 장원': { conceptId: 'history.m1.europe.feudalism', ...europeMedieval },
  '십자군 전쟁': { conceptId: 'history.m1.europe.crusades', ...europeMedieval },

  르네상스: { conceptId: 'history.m1.earlymodern.renaissance', ...earlyModern },
  '신항로 개척': {
    conceptId: 'history.m1.earlymodern.age-of-exploration',
    ...earlyModern,
    misconception:
      '콜럼버스가 인도에 도착했다고 생각하기 쉽지만, 그는 인도로 가려다 아메리카에 닿았고 인도 항로는 바스쿠 다 가마가 열었다.',
  },
  '종교 개혁': { conceptId: 'history.m1.earlymodern.reformation', ...earlyModern },
  '명과 청': { conceptId: 'history.m1.earlymodern.ming-qing', ...earlyModern },
  '일본의 에도 막부': { conceptId: 'history.m1.earlymodern.edo', ...earlyModern },
  '오스만 제국': { conceptId: 'history.m1.earlymodern.ottoman', ...earlyModern },
  '무굴 제국': { conceptId: 'history.m1.earlymodern.mughal', ...earlyModern },
  '절대 왕정': { conceptId: 'history.m1.earlymodern.absolutism', ...earlyModern },

  '과학 혁명': { conceptId: 'history.m1.revolution.scientific', ...revolution },
  계몽사상: { conceptId: 'history.m1.revolution.enlightenment', ...revolution },
  '영국 혁명': { conceptId: 'history.m1.revolution.england', ...revolution },
  '미국 혁명': { conceptId: 'history.m1.revolution.america', ...revolution },
  '프랑스 혁명': { conceptId: 'history.m1.revolution.france', ...revolution },
  나폴레옹: { conceptId: 'history.m1.revolution.napoleon', ...revolution },
  '산업 혁명': { conceptId: 'history.m1.industry.industrial', ...industry },
  '독일과 이탈리아 통일': { conceptId: 'history.m1.industry.unification', ...industry },

  제국주의: { conceptId: 'history.m1.imperialism.concept', ...imperialism },
  '아편 전쟁': { conceptId: 'history.m1.imperialism.opium-war', ...imperialism },
  '메이지 유신': { conceptId: 'history.m1.imperialism.meiji', ...imperialism },
  '제1차 세계 대전': { conceptId: 'history.m1.worldwar.ww1', ...worldWar },
  '러시아 혁명': { conceptId: 'history.m1.worldwar.russian-revolution', ...worldWar },
  대공황: { conceptId: 'history.m1.worldwar.depression', ...worldWar },
  '제2차 세계 대전': { conceptId: 'history.m1.worldwar.ww2', ...worldWar },
  '국제 연합': { conceptId: 'history.m1.contemporary.un', ...contemporary },
  냉전: { conceptId: 'history.m1.contemporary.cold-war', ...contemporary },
  '식민지의 독립': { conceptId: 'history.m1.contemporary.decolonization', ...contemporary },
  '냉전의 끝': { conceptId: 'history.m1.contemporary.end-of-cold-war', ...contemporary },
  세계화: { conceptId: 'history.m1.contemporary.globalization', ...contemporary },
  '오늘날 인류의 과제': { conceptId: 'history.m1.contemporary.challenges', ...contemporary },
};
