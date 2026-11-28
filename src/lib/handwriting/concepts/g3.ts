import type { ConceptMeta } from '../types';

/**
 * 초등 3학년 5과목 260주제 개념 메타데이터.
 *
 * - `conceptId`는 학년·과목을 넘어 같은 개념을 찾기 위한 안정적인 ID다.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름이다.
 * - `source`는 단원 수준 출처다.
 * - `misconception`은 아이가 실제로 갖기 쉬운 오해가 분명한 주제에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} 3학년 · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const science = (u: string) => meta(u, '과학');
const society = (u: string) => meta(u, '사회');
const korean = (u: string) => meta(u, '국어');
const math = (u: string) => meta(u, '수학');
const life = (u: string) => meta(u, '생활');
const story = (u: string) => meta(u, '이야기');

const sciInquiry = science('과학 탐구');
const sciMatter = science('물질의 성질');
const sciAnimal = science('동물의 한살이');
const sciPlant = science('식물의 한살이');
const sciMagnet = science('자석의 이용');
const sciEarth = science('지구와 달');
const sciWater = science('물의 상태 변화');
const sciSound = science('소리의 성질');
const sciLight = science('빛의 성질');
const sciLife = science('과학과 우리 생활');

const socLocal = society('우리 고장의 모습');
const socMap = society('지도와 방향');
const socRegion = society('고장의 생활 모습');
const socHistory = society('고장의 역사와 인물');
const socPublic = society('고장의 공공 기관');
const socCommunity = society('함께 사는 고장');

const korSentence = korean('낱말과 문장');
const korHonorific = korean('높임 표현');
const korVocab = korean('낱말의 뜻과 쓰임');
const korSound = korean('소리와 표기');
const korSpelling = korean('맞춤법과 문장 부호');
const korWriting = korean('글의 종류');

const mathArithmetic = math('수와 연산');
const mathFraction = math('분수');
const mathMeasure = math('측정');
const mathShape = math('도형과 자료');

const lifeTime = life('시간과 생활');
const lifeEconomy = life('경제 생활');
const lifeHealth = life('건강한 생활');
const lifeSafety = life('안전한 생활');
const lifeEnvironment = life('환경을 지키는 생활');

const storyFounder = story('겨레를 세운 사람들');
const storyDefender = story('나라를 지킨 사람들');
const storyBenefactor = story('삶을 이롭게 한 사람들');
const storyFable = story('우화와 지혜');
const storyLegend = story('동서양의 옛이야기');
const storyTale = story('세계 동화');

export const G3_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // ── 과학 ──────────────────────────────────────────────────────────────
  '관찰이란 무엇일까요': { conceptId: 'science.g3.inquiry.observation', ...sciInquiry },
  '재어 보기': { conceptId: 'science.g3.inquiry.measuring', ...sciInquiry },
  분류하기: { conceptId: 'science.g3.inquiry.classifying', ...sciInquiry },
  '예상해 보기': { conceptId: 'science.g3.inquiry.predicting', ...sciInquiry },
  '측정 도구': { conceptId: 'science.g3.inquiry.tools', ...sciInquiry },
  '과학 실험과 안전': { conceptId: 'science.g3.inquiry.safety', ...sciInquiry },

  '고체의 성질': { conceptId: 'science.g3.matter.solid', ...sciMatter },
  '액체의 성질': { conceptId: 'science.g3.matter.liquid', ...sciMatter },
  '기체의 성질': { conceptId: 'science.g3.matter.gas', ...sciMatter },
  '물질의 세 가지 상태': {
    conceptId: 'science.g3.matter.states',
    ...sciMatter,
    misconception:
      '기체는 눈에 보이지 않으니 물질이 아니라고 생각하기 쉽지만, 공기도 무게와 부피가 있는 물질이다.',
  },
  '무게 재기': { conceptId: 'science.g3.matter.weight', ...sciMatter },
  '부피 재기': { conceptId: 'science.g3.matter.volume', ...sciMatter },

  '동물의 먹이': { conceptId: 'science.g3.animal.food', ...sciAnimal },
  '개구리의 한살이': { conceptId: 'science.g3.animal.frog', ...sciAnimal },
  '나비의 한살이': { conceptId: 'science.g3.animal.butterfly', ...sciAnimal },
  '알을 낳는 동물': { conceptId: 'science.g3.animal.egg-laying', ...sciAnimal },
  '새끼를 낳는 동물': { conceptId: 'science.g3.animal.live-birth', ...sciAnimal },
  '동물을 지키는 일': { conceptId: 'science.g3.animal.protection', ...sciAnimal },

  '씨앗 관찰': { conceptId: 'science.g3.plant.seed', ...sciPlant },
  '싹이 트는 조건': { conceptId: 'science.g3.plant.sprout-conditions', ...sciPlant },
  '강낭콩의 한살이': { conceptId: 'science.g3.plant.bean', ...sciPlant },
  '꽃과 열매': { conceptId: 'science.g3.plant.flower-fruit', ...sciPlant },
  '잎이 하는 일': { conceptId: 'science.g3.plant.leaf', ...sciPlant },
  '식물과 환경': { conceptId: 'science.g3.plant.environment', ...sciPlant },

  '자석의 성질': { conceptId: 'science.g3.magnet.properties', ...sciMagnet },
  '자석의 두 극': {
    conceptId: 'science.g3.magnet.poles',
    ...sciMagnet,
    misconception:
      '같은 극끼리 붙는다고 생각하기 쉽지만, 같은 극은 서로 밀어내고 다른 극이 끌어당긴다.',
  },
  '자석에 붙는 물질': {
    conceptId: 'science.g3.magnet.materials',
    ...sciMagnet,
    misconception:
      '자석은 모든 금속을 붙인다고 생각하기 쉽지만, 실제로 붙는 것은 철·니켈·코발트 같은 물질뿐이다.',
  },
  '자석을 이용하는 곳': { conceptId: 'science.g3.magnet.uses', ...sciMagnet },
  나침반: { conceptId: 'science.g3.magnet.compass', ...sciMagnet },

  '지구의 땅과 바다': { conceptId: 'science.g3.earth.land-sea', ...sciEarth },
  '지구의 공기': { conceptId: 'science.g3.earth.air', ...sciEarth },
  '지구의 모습': { conceptId: 'science.g3.earth.shape', ...sciEarth },
  '달의 모양 변화': { conceptId: 'science.g3.earth.moon-phases', ...sciEarth },
  '별과 밤하늘': { conceptId: 'science.g3.earth.stars', ...sciEarth },

  '물이 얼 때': {
    conceptId: 'science.g3.water.freezing',
    ...sciWater,
    misconception:
      '물이 얼면 무게가 늘어난다고 생각하기 쉽지만, 무게는 그대로이고 부피만 늘어난다.',
  },
  '얼음이 녹을 때': { conceptId: 'science.g3.water.melting', ...sciWater },
  '물이 증발할 때': { conceptId: 'science.g3.water.evaporation', ...sciWater },
  '김과 안개': {
    conceptId: 'science.g3.water.vapor',
    ...sciWater,
    misconception:
      '김이 수증기 그대로라고 생각하기 쉽지만, 김은 수증기가 식어 작은 물방울로 뭉친 것이다.',
  },
  '물의 순환': { conceptId: 'science.g3.water.cycle', ...sciWater },
  '물을 아껴 쓰기': { conceptId: 'science.g3.water.conservation', ...sciWater },

  '소리가 나는 까닭': { conceptId: 'science.g3.sound.production', ...sciSound },
  '소리의 전달': {
    conceptId: 'science.g3.sound.transmission',
    ...sciSound,
    misconception:
      '소리는 공기가 없어도 전달된다고 생각하기 쉽지만, 소리는 공기 같은 물질을 통해 전달된다.',
  },
  '소리의 크기': { conceptId: 'science.g3.sound.volume', ...sciSound },
  '소리의 높낮이': {
    conceptId: 'science.g3.sound.pitch',
    ...sciSound,
    misconception: '소리가 크면 높은 소리라고 생각하기 쉽지만, 크기와 높낮이는 서로 다른 성질이다.',
  },
  '소음을 줄이는 지혜': { conceptId: 'science.g3.sound.noise', ...sciSound },

  '빛과 물체': { conceptId: 'science.g3.light.objects', ...sciLight },
  그림자: {
    conceptId: 'science.g3.light.shadow',
    ...sciLight,
    misconception:
      '그림자는 물체에서 빛이 반사되어 생긴다고 생각하기 쉽지만, 물체가 빛을 막아서 생긴다.',
  },
  '빛의 반사': { conceptId: 'science.g3.light.reflection', ...sciLight },
  '거울의 쓰임': { conceptId: 'science.g3.light.mirror-uses', ...sciLight },
  '그림자를 이용하기': { conceptId: 'science.g3.light.shadow-uses', ...sciLight },

  '자원을 다시 쓰기': { conceptId: 'science.g3.life.recycling', ...sciLife },
  '과학이 바꾼 생활': { conceptId: 'science.g3.life.daily-life', ...sciLife },

  // ── 사회 ──────────────────────────────────────────────────────────────
  '내가 사는 고장': { conceptId: 'society.g3.local.home', ...socLocal },
  '고장의 자연': { conceptId: 'society.g3.local.nature', ...socLocal },
  '고장의 자연환경': { conceptId: 'society.g3.local.natural-environment', ...socLocal },
  '고장의 기후': { conceptId: 'society.g3.local.climate', ...socLocal },
  '고장 사람들의 생활': { conceptId: 'society.g3.local.life', ...socLocal },

  '지도란 무엇일까요': { conceptId: 'society.g3.map.intro', ...socMap },
  '지도의 기호': { conceptId: 'society.g3.map.symbols', ...socMap },
  '방위표와 방향': { conceptId: 'society.g3.map.direction', ...socMap },
  축척: {
    conceptId: 'society.g3.map.scale',
    ...socMap,
    misconception:
      '축척이 큰 지도가 더 넓은 지역을 보여 준다고 생각하기 쉽지만, 축척이 크면 좁은 지역을 자세히 보여 준다.',
  },
  등고선: {
    conceptId: 'society.g3.map.contour',
    ...socMap,
    misconception:
      '등고선은 물이 흐르는 길을 그린 것이라고 생각하기 쉽지만, 높이가 같은 지점을 이은 선이다.',
  },
  '우리 고장 지도 만들기': { conceptId: 'society.g3.map.making', ...socMap },

  '농사짓는 고장': { conceptId: 'society.g3.region.farming', ...socRegion },
  '바닷가 고장': { conceptId: 'society.g3.region.coastal', ...socRegion },
  '산간 고장': { conceptId: 'society.g3.region.mountain', ...socRegion },
  '도시 고장': { conceptId: 'society.g3.region.city', ...socRegion },
  '고장의 시장': { conceptId: 'society.g3.region.market', ...socRegion },
  '고장의 특산물': { conceptId: 'society.g3.region.specialty', ...socRegion },
  '고장의 축제': { conceptId: 'society.g3.region.festival', ...socRegion },
  '고장의 문화유산': { conceptId: 'society.g3.region.heritage', ...socRegion },

  '고장의 옛 이야기': { conceptId: 'society.g3.history.old-story', ...socHistory },
  '고장의 역사': { conceptId: 'society.g3.history.local', ...socHistory },
  '고장의 인물': { conceptId: 'society.g3.history.figure', ...socHistory },
  '옛날과 오늘날의 생활': { conceptId: 'society.g3.history.then-now', ...socHistory },
  '옛날의 집': { conceptId: 'society.g3.history.house', ...socHistory },
  '옛날의 교통': { conceptId: 'society.g3.history.transport', ...socHistory },
  '옛날의 학교': { conceptId: 'society.g3.history.school', ...socHistory },

  '고장의 공공 기관': { conceptId: 'society.g3.public.intro', ...socPublic },
  '시청과 군청': { conceptId: 'society.g3.public.city-hall', ...socPublic },
  '주민 센터': { conceptId: 'society.g3.public.community-center', ...socPublic },
  도서관: { conceptId: 'society.g3.public.library', ...socPublic },
  우체국: { conceptId: 'society.g3.public.post-office', ...socPublic },
  소방서: { conceptId: 'society.g3.public.fire-station', ...socPublic },
  경찰서: { conceptId: 'society.g3.public.police', ...socPublic },
  보건소: { conceptId: 'society.g3.public.health-center', ...socPublic },
  학교: { conceptId: 'society.g3.public.school', ...socPublic },
  공원: { conceptId: 'society.g3.public.park', ...socPublic },

  대중교통: { conceptId: 'society.g3.community.transit', ...socCommunity },
  '도로와 표지판': { conceptId: 'society.g3.community.road-signs', ...socCommunity },
  '안전한 길': { conceptId: 'society.g3.community.safe-road', ...socCommunity },
  '쓰레기와 환경': { conceptId: 'society.g3.community.waste', ...socCommunity },
  '물과 하수도': { conceptId: 'society.g3.community.water', ...socCommunity },
  '전기와 가스': { conceptId: 'society.g3.community.energy', ...socCommunity },
  '인터넷과 통신': { conceptId: 'society.g3.community.network', ...socCommunity },
  '이웃과 더불어 사는 삶': { conceptId: 'society.g3.community.neighbors', ...socCommunity },
  자원봉사: { conceptId: 'society.g3.community.volunteer', ...socCommunity },
  '주민의 의견': { conceptId: 'society.g3.community.opinion', ...socCommunity },
  '고장의 문제 해결': { conceptId: 'society.g3.community.problem-solving', ...socCommunity },
  '고장의 발전': { conceptId: 'society.g3.community.development', ...socCommunity },
  '고장의 자랑거리': { conceptId: 'society.g3.community.pride', ...socCommunity },
  '우리 고장 홍보하기': { conceptId: 'society.g3.community.promotion', ...socCommunity },
  '다른 고장과 비교': { conceptId: 'society.g3.community.compare', ...socCommunity },
  '고장을 사랑하는 마음': { conceptId: 'society.g3.community.love', ...socCommunity },

  // ── 국어 ──────────────────────────────────────────────────────────────
  '낱말이란 무엇일까요': { conceptId: 'korean.g3.sentence.word', ...korSentence },
  '문장이란 무엇일까요': { conceptId: 'korean.g3.sentence.definition', ...korSentence },
  '낱말과 문장의 차이': { conceptId: 'korean.g3.sentence.word-vs-sentence', ...korSentence },
  '문장의 짜임': { conceptId: 'korean.g3.sentence.structure', ...korSentence },
  '주어 찾기': { conceptId: 'korean.g3.sentence.subject', ...korSentence },
  '서술어 찾기': { conceptId: 'korean.g3.sentence.predicate', ...korSentence },
  '꾸며 주는 말': { conceptId: 'korean.g3.sentence.modifier', ...korSentence },
  '이어 주는 말': { conceptId: 'korean.g3.sentence.connective', ...korSentence },

  '높임 표현이란': { conceptId: 'korean.g3.honorific.intro', ...korHonorific },
  '주체를 높이는 말': { conceptId: 'korean.g3.honorific.subject', ...korHonorific },
  '객체를 높이는 말': {
    conceptId: 'korean.g3.honorific.object',
    ...korHonorific,
    misconception:
      '높임말은 듣는 사람에게만 쓰는 것이라고 생각하기 쉽지만, 문장 속 주체와 객체에 따라 높이는 말이 따로 있다.',
  },
  '듣는 사람을 높이는 말': { conceptId: 'korean.g3.honorific.listener', ...korHonorific },
  '높임말을 바르게 쓰기': { conceptId: 'korean.g3.honorific.usage', ...korHonorific },

  반의어: { conceptId: 'korean.g3.vocab.antonym', ...korVocab },
  '비슷한 말': { conceptId: 'korean.g3.vocab.synonym', ...korVocab },
  '소리가 같고 뜻이 다른 말': { conceptId: 'korean.g3.vocab.homophone', ...korVocab },
  '여러 뜻이 있는 낱말': { conceptId: 'korean.g3.vocab.polysemy', ...korVocab },
  고유어: { conceptId: 'korean.g3.vocab.native', ...korVocab },
  한자어: { conceptId: 'korean.g3.vocab.sino', ...korVocab },
  외래어: { conceptId: 'korean.g3.vocab.loan', ...korVocab },
  '정확한 낱말 고르기': { conceptId: 'korean.g3.vocab.precise', ...korVocab },
  '다양한 표현': { conceptId: 'korean.g3.vocab.variety', ...korVocab },
  속담: { conceptId: 'korean.g3.vocab.proverb', ...korVocab },
  '관용 표현': { conceptId: 'korean.g3.vocab.idiom', ...korVocab },
  사자성어: { conceptId: 'korean.g3.vocab.four-character-idiom', ...korVocab },
  '국어사전 찾기': { conceptId: 'korean.g3.vocab.dictionary', ...korVocab },
  '낱말을 모아 쓰기': { conceptId: 'korean.g3.vocab.collection', ...korVocab },

  '받침의 소리': { conceptId: 'korean.g3.sound.batchim', ...korSound },
  '된소리로 나는 말': { conceptId: 'korean.g3.sound.fortis', ...korSound },
  겹받침: { conceptId: 'korean.g3.sound.double-batchim', ...korSound },
  '자음과 모음': { conceptId: 'korean.g3.sound.jamo', ...korSound },
  음절: { conceptId: 'korean.g3.sound.syllable', ...korSound },

  '조사는 붙여 써요': { conceptId: 'korean.g3.spelling.particle-spacing', ...korSpelling },
  '띄어 쓰는 말': { conceptId: 'korean.g3.spelling.spacing', ...korSpelling },
  '되와 돼': {
    conceptId: 'korean.g3.spelling.doe-dwae',
    ...korSpelling,
    misconception:
      "'되'와 '돼'를 아무 데나 바꿔 써도 된다고 생각하기 쉽지만, '돼'는 '되어'로 풀어 말이 될 때만 쓴다.",
  },
  '안과 않': { conceptId: 'korean.g3.spelling.an-anta', ...korSpelling },
  사이시옷: { conceptId: 'korean.g3.spelling.saisiot', ...korSpelling },
  '로서와 로써': { conceptId: 'korean.g3.spelling.roseo-rosseo', ...korSpelling },
  '받침에 따라 달라지는 조사': { conceptId: 'korean.g3.spelling.particle-batchim', ...korSpelling },
  '에와 에서': { conceptId: 'korean.g3.spelling.e-eseo', ...korSpelling },
  '자주 틀리는 맞춤법': { conceptId: 'korean.g3.spelling.common-errors', ...korSpelling },
  마침표: { conceptId: 'korean.g3.spelling.period', ...korSpelling },
  '물음표와 느낌표': { conceptId: 'korean.g3.spelling.question-exclamation', ...korSpelling },
  쉼표: { conceptId: 'korean.g3.spelling.comma', ...korSpelling },
  따옴표: { conceptId: 'korean.g3.spelling.quotes', ...korSpelling },

  '이야기 글': { conceptId: 'korean.g3.writing.story', ...korWriting },
  '설명하는 글': { conceptId: 'korean.g3.writing.explanation', ...korWriting },
  '주장하는 글': { conceptId: 'korean.g3.writing.argument', ...korWriting },
  편지: { conceptId: 'korean.g3.writing.letter', ...korWriting },
  일기: { conceptId: 'korean.g3.writing.diary', ...korWriting },
  시: { conceptId: 'korean.g3.writing.poem', ...korWriting },
  안내문: { conceptId: 'korean.g3.writing.notice', ...korWriting },

  // ── 수학 ──────────────────────────────────────────────────────────────
  '세 자리 수의 덧셈': { conceptId: 'math.g3.arithmetic.three-digit-addition', ...mathArithmetic },
  '세 자리 수의 뺄셈': {
    conceptId: 'math.g3.arithmetic.three-digit-subtraction',
    ...mathArithmetic,
  },
  '받아올림이 있는 덧셈': { conceptId: 'math.g3.arithmetic.carry-addition', ...mathArithmetic },
  '받아내림이 있는 뺄셈': { conceptId: 'math.g3.arithmetic.borrow-subtraction', ...mathArithmetic },
  '곱셈의 뜻': { conceptId: 'math.g3.arithmetic.multiplication', ...mathArithmetic },
  곱셈구구: { conceptId: 'math.g3.arithmetic.times-table', ...mathArithmetic },
  '올림이 있는 곱셈': { conceptId: 'math.g3.arithmetic.carry-multiplication', ...mathArithmetic },
  '두 자리 수 곱셈': {
    conceptId: 'math.g3.arithmetic.two-digit-multiplication',
    ...mathArithmetic,
  },
  '곱셈의 어림': { conceptId: 'math.g3.arithmetic.estimation', ...mathArithmetic },
  '나눗셈의 뜻': { conceptId: 'math.g3.arithmetic.division', ...mathArithmetic },
  '곱셈과 나눗셈의 관계': { conceptId: 'math.g3.arithmetic.division-relation', ...mathArithmetic },
  '나머지가 있는 나눗셈': {
    conceptId: 'math.g3.arithmetic.remainder',
    ...mathArithmetic,
    misconception:
      '나머지는 나누는 수보다 커도 된다고 생각하기 쉽지만, 나머지는 나누는 수보다 항상 작다.',
  },
  '나눗셈의 검산': { conceptId: 'math.g3.arithmetic.division-check', ...mathArithmetic },
  '몫과 나머지 구하기': { conceptId: 'math.g3.arithmetic.quotient-remainder', ...mathArithmetic },

  '분수의 뜻': { conceptId: 'math.g3.fraction.intro', ...mathFraction },
  '분모와 분자': { conceptId: 'math.g3.fraction.numerator-denominator', ...mathFraction },
  단위분수: { conceptId: 'math.g3.fraction.unit', ...mathFraction },
  '분수만큼 나타내기': { conceptId: 'math.g3.fraction.quantity', ...mathFraction },
  '분수의 크기 비교': {
    conceptId: 'math.g3.fraction.compare',
    ...mathFraction,
    misconception:
      '분모가 큰 분수가 항상 크다고 생각하기 쉽지만, 전체를 더 많이 나눌수록 한 조각은 작아진다.',
  },

  밀리미터: { conceptId: 'math.g3.measure.millimeter', ...mathMeasure },
  킬로미터: { conceptId: 'math.g3.measure.kilometer', ...mathMeasure },
  '길이의 합과 차': { conceptId: 'math.g3.measure.length-sum', ...mathMeasure },
  초: { conceptId: 'math.g3.measure.second', ...mathMeasure },
  '시간의 합과 차': { conceptId: 'math.g3.measure.time-sum', ...mathMeasure },
  '하루의 시간': { conceptId: 'math.g3.measure.day', ...mathMeasure },
  리터: { conceptId: 'math.g3.measure.liter', ...mathMeasure },
  '들이의 합과 차': { conceptId: 'math.g3.measure.volume-sum', ...mathMeasure },
  '그램과 킬로그램': { conceptId: 'math.g3.measure.gram-kilogram', ...mathMeasure },
  '무게의 어림': { conceptId: 'math.g3.measure.weight-estimate', ...mathMeasure },

  '선분과 반직선': { conceptId: 'math.g3.geometry.segment-ray', ...mathShape },
  직각: { conceptId: 'math.g3.geometry.right-angle', ...mathShape },
  직각삼각형: { conceptId: 'math.g3.geometry.right-triangle', ...mathShape },
  '직사각형과 정사각형': { conceptId: 'math.g3.geometry.rectangle-square', ...mathShape },
  '원의 중심과 반지름': { conceptId: 'math.g3.geometry.circle', ...mathShape },
  '표와 그래프': { conceptId: 'math.g3.data.table-graph', ...mathShape },

  // ── 생활 ──────────────────────────────────────────────────────────────
  '시계 읽기': { conceptId: 'life.g3.time.clock', ...lifeTime },
  '달력과 날짜': { conceptId: 'life.g3.time.calendar', ...lifeTime },

  '용돈 관리': { conceptId: 'life.g3.economy.allowance', ...lifeEconomy },
  '물건 값 계산': { conceptId: 'life.g3.economy.price', ...lifeEconomy },
  '거스름돈 확인': { conceptId: 'life.g3.economy.change', ...lifeEconomy },
  '저축과 은행': { conceptId: 'life.g3.economy.saving', ...lifeEconomy },

  '손 씻기': { conceptId: 'life.g3.health.handwashing', ...lifeHealth },
  '알맞은 잠': { conceptId: 'life.g3.health.sleep', ...lifeHealth },
  '바른 자세': { conceptId: 'life.g3.health.posture', ...lifeHealth },
  '음식과 영양': { conceptId: 'life.g3.health.nutrition', ...lifeHealth },
  '물 마시기': { conceptId: 'life.g3.health.water', ...lifeHealth },

  '횡단보도 안전': { conceptId: 'life.g3.safety.crosswalk', ...lifeSafety },
  '자전거 안전': { conceptId: 'life.g3.safety.bicycle', ...lifeSafety },
  '안전한 놀이': { conceptId: 'life.g3.safety.play', ...lifeSafety },
  '화재 대피': { conceptId: 'life.g3.safety.fire', ...lifeSafety },

  분리배출: { conceptId: 'life.g3.environment.recycling', ...lifeEnvironment },
  '전기 아끼기': { conceptId: 'life.g3.environment.electricity', ...lifeEnvironment },

  // ── 이야기 ────────────────────────────────────────────────────────────
  '단군 이야기': { conceptId: 'story.g3.founder.dangun', ...storyFounder },
  '주몽 이야기': { conceptId: 'story.g3.founder.jumong', ...storyFounder },
  '박혁거세 이야기': { conceptId: 'story.g3.founder.bak-hyeokgeose', ...storyFounder },
  '김수로 이야기': { conceptId: 'story.g3.founder.kim-suro', ...storyFounder },
  왕건: { conceptId: 'story.g3.founder.wang-geon', ...storyFounder },

  광개토대왕: { conceptId: 'story.g3.defender.gwanggaeto', ...storyDefender },
  을지문덕: { conceptId: 'story.g3.defender.eulji-mundeok', ...storyDefender },
  김유신: { conceptId: 'story.g3.defender.kim-yusin', ...storyDefender },
  장보고: { conceptId: 'story.g3.defender.jang-bogo', ...storyDefender },
  서희: { conceptId: 'story.g3.defender.seo-hui', ...storyDefender },
  강감찬: { conceptId: 'story.g3.defender.gang-gamchan', ...storyDefender },
  최무선: { conceptId: 'story.g3.defender.choe-museon', ...storyDefender },
  이순신: { conceptId: 'story.g3.defender.yi-sunsin', ...storyDefender },
  유관순: { conceptId: 'story.g3.defender.yu-gwansun', ...storyDefender },
  안중근: { conceptId: 'story.g3.defender.an-junggeun', ...storyDefender },

  원효: { conceptId: 'story.g3.benefactor.wonhyo', ...storyBenefactor },
  문익점: { conceptId: 'story.g3.benefactor.mun-ikjeom', ...storyBenefactor },
  정도전: { conceptId: 'story.g3.benefactor.jeong-dojeon', ...storyBenefactor },
  세종대왕: { conceptId: 'story.g3.benefactor.sejong', ...storyBenefactor },
  장영실: { conceptId: 'story.g3.benefactor.jang-yeongsil', ...storyBenefactor },
  신사임당: { conceptId: 'story.g3.benefactor.sin-saimdang', ...storyBenefactor },
  허준: { conceptId: 'story.g3.benefactor.heo-jun', ...storyBenefactor },
  유성룡: { conceptId: 'story.g3.benefactor.yu-seongryong', ...storyBenefactor },
  김만덕: { conceptId: 'story.g3.benefactor.kim-mandeok', ...storyBenefactor },
  정약용: { conceptId: 'story.g3.benefactor.jeong-yakyong', ...storyBenefactor },
  박지원: { conceptId: 'story.g3.benefactor.pak-jiwon', ...storyBenefactor },
  김정호: { conceptId: 'story.g3.benefactor.kim-jeongho', ...storyBenefactor },
  전봉준: { conceptId: 'story.g3.benefactor.jeon-bongjun', ...storyBenefactor },
  방정환: { conceptId: 'story.g3.benefactor.bang-jeonghwan', ...storyBenefactor },
  주시경: { conceptId: 'story.g3.benefactor.ju-sigyeong', ...storyBenefactor },

  '이솝과 우화': { conceptId: 'story.g3.fable.aesop', ...storyFable },
  '개미와 베짱이': { conceptId: 'story.g3.fable.ant-grasshopper', ...storyFable },
  '여우와 포도': { conceptId: 'story.g3.fable.fox-grapes', ...storyFable },

  천일야화: { conceptId: 'story.g3.legend.arabian-nights', ...storyLegend },
  '알라딘의 램프': { conceptId: 'story.g3.legend.aladdin', ...storyLegend },
  '신밧드의 모험': { conceptId: 'story.g3.legend.sinbad', ...storyLegend },
  '그리스 신화': { conceptId: 'story.g3.legend.greek-myth', ...storyLegend },
  '트로이 목마': { conceptId: 'story.g3.legend.trojan-horse', ...storyLegend },
  '오디세우스의 모험': { conceptId: 'story.g3.legend.odysseus', ...storyLegend },
  '판도라의 상자': { conceptId: 'story.g3.legend.pandora', ...storyLegend },
  '북유럽 신화': { conceptId: 'story.g3.legend.norse-myth', ...storyLegend },
  '토르의 망치': { conceptId: 'story.g3.legend.thor-hammer', ...storyLegend },

  안데르센: { conceptId: 'story.g3.tale.andersen', ...storyTale },
  '미운 오리 새끼': { conceptId: 'story.g3.tale.ugly-duckling', ...storyTale },
  '벌거벗은 임금님': { conceptId: 'story.g3.tale.emperors-new-clothes', ...storyTale },
  '그림 형제': { conceptId: 'story.g3.tale.grimm', ...storyTale },
  '브레멘 음악대': { conceptId: 'story.g3.tale.bremen-musicians', ...storyTale },
  '백설 공주': { conceptId: 'story.g3.tale.snow-white', ...storyTale },
  '오즈의 마법사': { conceptId: 'story.g3.tale.wizard-of-oz', ...storyTale },
  '피터 팬': { conceptId: 'story.g3.tale.peter-pan', ...storyTale },
  '이상한 나라의 앨리스': { conceptId: 'story.g3.tale.alice', ...storyTale },
  '걸리버 여행기': { conceptId: 'story.g3.tale.gulliver', ...storyTale },
};
