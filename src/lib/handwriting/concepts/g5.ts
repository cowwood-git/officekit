import type { ConceptMeta } from '../types';

/**
 * 초5 개념 메타데이터 — 2022 개정 교육과정.
 *
 * - 과학·사회·국어·수학(목요일)·생활(목요일)·역사 260주제.
 * - `unit`은 교육과정 단원·영역 이름, `source`는 단원 수준 출처다.
 * - `misconception`은 실제로 아이가 갖기 쉬운 오해만 골라 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} 5학년 · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const science = (unit: string) => meta(unit, '과학');
const society = (unit: string) => meta(unit, '사회');
const korean = (unit: string) => meta(unit, '국어');
const math = (unit: string) => meta(unit, '수학');
const life = (unit: string) => meta(unit, '생활');
const history = (unit: string) => meta(unit, '역사');

const heat = science('열과 물질의 변화');
const solar = science('태양계와 별');
const eco = science('생물과 환경');
const body = science('식물과 우리 몸');
const earth = science('지구와 날씨');
const energy = science('운동과 에너지');
const land = society('국토와 지리');
const env = society('자연환경과 재해');
const city = society('인구와 도시');
const law = society('인권과 법');
const economy = society('경제와 문화');
const world = society('세계와 시민');
const words = korean('낱말과 어휘');
const spelling = korean('맞춤법과 띄어쓰기');
const grammar = korean('문법');
const writing = korean('읽기와 쓰기');
const literature = korean('문학');
const mathNumbers = math('수와 연산');
const mathPattern = math('규칙성');
const mathShape = math('도형');
const mathMeasure = math('측정');
const mathData = math('자료와 가능성');
const lifeSafety = life('안전한 생활');
const lifeHealth = life('건강한 생활');
const lifeDigital = life('디지털 생활');
const lifeMoney = life('경제 생활');
const lifeHabit = life('생활 습관');
const prehistoric = history('선사 시대와 고조선');
const threeKingdoms = history('삼국과 가야');
const goryeo = history('고려');
const earlyJoseon = history('조선 전기');
const lateJoseon = history('조선 후기');
const modern = history('근현대');

export const G5_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // 과학
  온도: {
    conceptId: 'science.g5.heat.temperature',
    ...heat,
  },
  '열의 이동: 전도': {
    conceptId: 'science.g5.heat.conduction',
    ...heat,
    misconception:
      '철이 나무보다 차갑게 느껴지는 것은 철의 온도가 더 낮아서가 아니라, 철이 손의 열을 더 빨리 빼앗아 가기 때문이다.',
  },
  '열의 이동: 대류': {
    conceptId: 'science.g5.heat.convection',
    ...heat,
  },
  단열: {
    conceptId: 'science.g5.heat.insulation',
    ...heat,
  },
  태양계: {
    conceptId: 'science.g5.solar.system',
    ...solar,
  },
  태양: {
    conceptId: 'science.g5.solar.sun',
    ...solar,
  },
  '행성의 크기': {
    conceptId: 'science.g5.solar.planet-size',
    ...solar,
  },
  '별과 별자리': {
    conceptId: 'science.g5.solar.constellation',
    ...solar,
  },
  북극성: {
    conceptId: 'science.g5.solar.polaris',
    ...solar,
  },
  용해: {
    conceptId: 'science.g5.heat.dissolve',
    ...heat,
    misconception:
      '녹는다는 것은 물질이 사라지는 것이 아니라, 입자가 물 사이로 흩어져 눈에 보이지 않게 된 것이다.',
  },
  '녹는 양': {
    conceptId: 'science.g5.heat.solubility',
    ...heat,
  },
  '용액의 진하기': {
    conceptId: 'science.g5.heat.concentration',
    ...heat,
  },
  '곰팡이와 버섯': {
    conceptId: 'science.g5.eco.fungi',
    ...eco,
  },
  원생생물: {
    conceptId: 'science.g5.eco.protists',
    ...eco,
  },
  세균: {
    conceptId: 'science.g5.eco.bacteria',
    ...eco,
  },
  '발효와 분해': {
    conceptId: 'science.g5.eco.fermentation',
    ...eco,
  },
  생태계: {
    conceptId: 'science.g5.eco.ecosystem',
    ...eco,
  },
  '먹이 사슬': {
    conceptId: 'science.g5.eco.food-chain',
    ...eco,
  },
  '생태계 평형': {
    conceptId: 'science.g5.eco.balance',
    ...eco,
  },
  적응: {
    conceptId: 'science.g5.eco.adaptation',
    ...eco,
  },
  습도: {
    conceptId: 'science.g5.earth.humidity',
    ...earth,
  },
  이슬·안개·구름: {
    conceptId: 'science.g5.earth.dew-cloud',
    ...earth,
  },
  '비와 눈': {
    conceptId: 'science.g5.earth.precipitation',
    ...earth,
  },
  '기압과 바람': {
    conceptId: 'science.g5.earth.pressure-wind',
    ...earth,
  },
  '해풍과 육풍': {
    conceptId: 'science.g5.earth.sea-breeze',
    ...earth,
  },
  '계절별 날씨': {
    conceptId: 'science.g5.earth.season-weather',
    ...earth,
  },
  속력: {
    conceptId: 'science.g5.energy.speed',
    ...energy,
  },
  '속력과 교통안전': {
    conceptId: 'science.g5.energy.speed-safety',
    ...energy,
  },
  '뼈와 근육': {
    conceptId: 'science.g5.body.bones-muscles',
    ...body,
  },
  소화: {
    conceptId: 'science.g5.body.digestion',
    ...body,
  },
  호흡: {
    conceptId: 'science.g5.body.respiration',
    ...body,
  },
  '심장과 혈액': {
    conceptId: 'science.g5.body.circulation',
    ...body,
  },
  배설: {
    conceptId: 'science.g5.body.excretion',
    ...body,
  },
  '감각 기관': {
    conceptId: 'science.g5.body.senses',
    ...body,
  },
  '운동과 몸': {
    conceptId: 'science.g5.body.movement',
    ...body,
  },
  세포: {
    conceptId: 'science.g5.body.cells',
    ...body,
  },
  뿌리·줄기·잎: {
    conceptId: 'science.g5.body.plant-organs',
    ...body,
    misconception:
      '식물이 흙에서 양분을 모두 얻는다고 생각하기 쉽지만, 양분은 잎에서 광합성으로 만들고 뿌리는 물과 무기 양분을 흡수한다.',
  },
  '꽃과 열매': {
    conceptId: 'science.g5.body.flower-fruit',
    ...body,
  },
  '씨가 퍼지는 방법': {
    conceptId: 'science.g5.body.seed-dispersal',
    ...body,
  },
  '빛의 굴절': {
    conceptId: 'science.g5.energy.refraction',
    ...energy,
  },
  '볼록 렌즈': {
    conceptId: 'science.g5.energy.convex-lens',
    ...energy,
  },
  '에너지의 형태': {
    conceptId: 'science.g5.energy.forms',
    ...energy,
  },
  '에너지 전환': {
    conceptId: 'science.g5.energy.conversion',
    ...energy,
  },
  화석: {
    conceptId: 'science.g5.earth.fossil',
    ...earth,
  },
  지층: {
    conceptId: 'science.g5.earth.strata',
    ...earth,
  },
  '일식과 월식': {
    conceptId: 'science.g5.solar.eclipse',
    ...solar,
    misconception:
      '일식은 달이 지구 그림자에 들어가는 것이라고 생각하기 쉽지만, 달이 태양과 지구 사이에 들어가 햇빛을 가리는 것이다.',
  },
  '지구의 대기': {
    conceptId: 'science.g5.earth.atmosphere',
    ...earth,
  },
  '물의 순환': {
    conceptId: 'science.g5.earth.water-cycle',
    ...earth,
  },
  미세먼지: {
    conceptId: 'science.g5.earth.fine-dust',
    ...earth,
  },
  '재생 에너지': {
    conceptId: 'science.g5.energy.renewable',
    ...energy,
  },
  갈릴레이: {
    conceptId: 'science.g5.energy.galileo',
    ...energy,
  },
  '과학 탐구': {
    conceptId: 'science.g5.energy.inquiry',
    ...energy,
  },
  // 사회
  '우리나라의 위치': {
    conceptId: 'society.g5.land.position',
    ...land,
  },
  영토·영해·영공: {
    conceptId: 'society.g5.land.territory',
    ...land,
  },
  독도: {
    conceptId: 'society.g5.land.dokdo',
    ...land,
  },
  '행정 구역': {
    conceptId: 'society.g5.land.region',
    ...land,
  },
  '우리나라의 지형': {
    conceptId: 'society.g5.land.terrain',
    ...land,
  },
  산맥: {
    conceptId: 'society.g5.land.mountains',
    ...land,
  },
  '강과 평야': {
    conceptId: 'society.g5.land.rivers',
    ...land,
  },
  '바다와 해안': {
    conceptId: 'society.g5.land.coast',
    ...land,
  },
  '우리나라의 기후': {
    conceptId: 'society.g5.land.climate',
    ...land,
  },
  강수량: {
    conceptId: 'society.g5.land.rainfall',
    ...land,
  },
  자연재해: {
    conceptId: 'society.g5.env.disaster',
    ...env,
  },
  '인구 분포': {
    conceptId: 'society.g5.city.population',
    ...city,
  },
  '저출생과 고령화': {
    conceptId: 'society.g5.city.aging',
    ...city,
  },
  '도시의 발달': {
    conceptId: 'society.g5.city.urban',
    ...city,
  },
  '교통의 발달': {
    conceptId: 'society.g5.city.transport',
    ...city,
  },
  '통신의 발달': {
    conceptId: 'society.g5.city.communication',
    ...city,
  },
  '산업의 종류': {
    conceptId: 'society.g5.economy.industry',
    ...economy,
  },
  인권: {
    conceptId: 'society.g5.law.human-rights',
    ...law,
    misconception:
      '인권은 어른이나 특별한 사람에게만 있는 것이 아니라, 태어날 때부터 모든 사람에게 있는 권리다.',
  },
  '세계 인권 선언': {
    conceptId: 'society.g5.law.declaration',
    ...law,
  },
  '어린이의 권리': {
    conceptId: 'society.g5.law.children',
    ...law,
  },
  '인권을 지키는 기관': {
    conceptId: 'society.g5.law.institutions',
    ...law,
  },
  '법의 의미': {
    conceptId: 'society.g5.law.meaning',
    ...law,
  },
  헌법: {
    conceptId: 'society.g5.law.constitution',
    ...law,
    misconception:
      '헌법도 다른 법과 같은 수준이라고 생각하기 쉽지만, 모든 법의 바탕이 되는 가장 높은 법이다.',
  },
  기본권: {
    conceptId: 'society.g5.law.basic-rights',
    ...law,
  },
  '국민의 의무': {
    conceptId: 'society.g5.law.duties',
    ...law,
  },
  '법원과 재판': {
    conceptId: 'society.g5.law.court',
    ...law,
  },
  '생활 속의 법': {
    conceptId: 'society.g5.law.daily',
    ...law,
  },
  '남북 분단과 통일': {
    conceptId: 'society.g5.world.unification',
    ...world,
  },
  국가유산: {
    conceptId: 'society.g5.economy.heritage',
    ...economy,
  },
  갯벌: {
    conceptId: 'society.g5.env.tidal-flat',
    ...env,
  },
  '국립 공원': {
    conceptId: 'society.g5.env.national-park',
    ...env,
  },
  '위도와 경도': {
    conceptId: 'society.g5.land.latitude',
    ...land,
  },
  '지역 축제': {
    conceptId: 'society.g5.economy.festival',
    ...economy,
  },
  농업: {
    conceptId: 'society.g5.economy.agriculture',
    ...economy,
  },
  수산업: {
    conceptId: 'society.g5.economy.fishery',
    ...economy,
  },
  무역: {
    conceptId: 'society.g5.economy.trade',
    ...economy,
  },
  세금: {
    conceptId: 'society.g5.economy.tax',
    ...economy,
  },
  선거: {
    conceptId: 'society.g5.law.election',
    ...law,
  },
  '지방 자치': {
    conceptId: 'society.g5.law.local-government',
    ...law,
  },
  '다문화 사회': {
    conceptId: 'society.g5.city.multicultural',
    ...city,
  },
  '환경 오염': {
    conceptId: 'society.g5.env.pollution',
    ...env,
  },
  '에너지 자원': {
    conceptId: 'society.g5.env.energy',
    ...env,
  },
  '소비자의 권리': {
    conceptId: 'society.g5.economy.consumer',
    ...economy,
  },
  '저축과 은행': {
    conceptId: 'society.g5.economy.bank',
    ...economy,
  },
  '직업과 진로': {
    conceptId: 'society.g5.economy.job',
    ...economy,
  },
  '일하는 사람의 권리': {
    conceptId: 'society.g5.law.workers',
    ...law,
  },
  '미디어 바로 보기': {
    conceptId: 'society.g5.world.media',
    ...world,
  },
  '재난 대비': {
    conceptId: 'society.g5.env.prepare',
    ...env,
  },
  국제기구: {
    conceptId: 'society.g5.world.organizations',
    ...world,
  },
  '이웃 나라': {
    conceptId: 'society.g5.world.neighbors',
    ...world,
  },
  '지구촌 문제': {
    conceptId: 'society.g5.world.global-issues',
    ...world,
  },
  '세계 시민': {
    conceptId: 'society.g5.world.citizens',
    ...world,
  },
  // 국어
  '말에 관한 속담': {
    conceptId: 'korean.g5.words.proverb-speech',
    ...words,
  },
  '노력에 관한 속담': {
    conceptId: 'korean.g5.words.proverb-effort',
    ...words,
  },
  '협동에 관한 속담': {
    conceptId: 'korean.g5.words.proverb-cooperation',
    ...words,
  },
  '조심에 관한 속담': {
    conceptId: 'korean.g5.words.proverb-caution',
    ...words,
  },
  '동물이 나오는 속담': {
    conceptId: 'korean.g5.words.proverb-animal',
    ...words,
  },
  '노력의 사자성어': {
    conceptId: 'korean.g5.words.idiom-effort',
    ...words,
  },
  '우정의 사자성어': {
    conceptId: 'korean.g5.words.idiom-friendship',
    ...words,
  },
  '숫자가 든 사자성어': {
    conceptId: 'korean.g5.words.idiom-number',
    ...words,
  },
  '손과 발의 관용 표현': {
    conceptId: 'korean.g5.words.idiom-body',
    ...words,
  },
  '눈·귀·입의 관용 표현': {
    conceptId: 'korean.g5.words.idiom-face',
    ...words,
  },
  '되와 돼': {
    conceptId: 'korean.g5.spelling.doe',
    ...spelling,
    misconception:
      '‘되’와 ‘돼’는 소리가 같아 헷갈리지만, ‘돼’는 ‘되어’가 줄어든 말이라 ‘되어’를 넣어 말이 되면 ‘돼’를 쓴다.',
  },
  '안과 않': {
    conceptId: 'korean.g5.spelling.an',
    ...spelling,
  },
  '로서와 로써': {
    conceptId: 'korean.g5.spelling.roseo',
    ...spelling,
  },
  '가르치다와 가리키다': {
    conceptId: 'korean.g5.spelling.garuchida',
    ...spelling,
  },
  '다르다와 틀리다': {
    conceptId: 'korean.g5.spelling.different',
    ...spelling,
    misconception:
      '‘다르다’는 서로 같지 않다는 뜻이고 ‘틀리다’는 옳지 않다는 뜻이라, 둘을 바꿔 쓸 수 없다.',
  },
  '붙이다와 부치다': {
    conceptId: 'korean.g5.spelling.attach',
    ...spelling,
  },
  '반드시와 반듯이': {
    conceptId: 'korean.g5.spelling.bandeusi',
    ...spelling,
  },
  며칠·웬·왠지: {
    conceptId: 'korean.g5.spelling.myeochil',
    ...spelling,
  },
  낫다·낮다·낳다: {
    conceptId: 'korean.g5.spelling.cure',
    ...spelling,
  },
  '문장 부호': {
    conceptId: 'korean.g5.grammar.punctuation',
    ...grammar,
  },
  '따옴표와 낫표': {
    conceptId: 'korean.g5.grammar.quotes',
    ...grammar,
  },
  띄어쓰기: {
    conceptId: 'korean.g5.spelling.spacing',
    ...spelling,
  },
  '의존 명사 띄어 쓰기': {
    conceptId: 'korean.g5.spelling.dependent-noun',
    ...spelling,
  },
  높임말: {
    conceptId: 'korean.g5.grammar.honorific',
    ...grammar,
  },
  '아름다운 고유어': {
    conceptId: 'korean.g5.words.native',
    ...words,
  },
  '한자어와 외래어': {
    conceptId: 'korean.g5.words.sino-loanword',
    ...words,
  },
  '흉내 내는 말': {
    conceptId: 'korean.g5.words.onomatopoeia',
    ...words,
  },
  '반의어와 유의어': {
    conceptId: 'korean.g5.words.antonym-synonym',
    ...words,
  },
  '동음이의어와 다의어': {
    conceptId: 'korean.g5.words.homonym',
    ...words,
  },
  '시의 짜임': {
    conceptId: 'korean.g5.writing.poem-form',
    ...writing,
  },
  '비유하는 표현': {
    conceptId: 'korean.g5.writing.metaphor',
    ...writing,
  },
  '이야기의 요소': {
    conceptId: 'korean.g5.writing.story-elements',
    ...writing,
  },
  '설명하는 방법': {
    conceptId: 'korean.g5.writing.explanation',
    ...writing,
  },
  '주장하는 글': {
    conceptId: 'korean.g5.writing.argument',
    ...writing,
  },
  토론: {
    conceptId: 'korean.g5.writing.debate',
    ...writing,
  },
  기행문: {
    conceptId: 'korean.g5.writing.travel',
    ...writing,
  },
  '독서 감상문': {
    conceptId: 'korean.g5.writing.review',
    ...writing,
  },
  '편지 쓰기': {
    conceptId: 'korean.g5.writing.letter',
    ...writing,
  },
  '자음과 모음': {
    conceptId: 'korean.g5.grammar.consonant-vowel',
    ...grammar,
  },
  '한글의 과학성': {
    conceptId: 'korean.g5.grammar.hangul-science',
    ...grammar,
  },
  '표준어와 방언': {
    conceptId: 'korean.g5.grammar.dialect',
    ...grammar,
  },
  사이시옷: {
    conceptId: 'korean.g5.spelling.saisiot',
    ...spelling,
  },
  '겹말 줄이기': {
    conceptId: 'korean.g5.spelling.redundancy',
    ...spelling,
  },
  '율과 률': {
    conceptId: 'korean.g5.spelling.ryul',
    ...spelling,
  },
  '소리와 글자': {
    conceptId: 'korean.g5.grammar.sound-letter',
    ...grammar,
  },
  '문장의 짜임': {
    conceptId: 'korean.g5.grammar.sentence-structure',
    ...grammar,
  },
  '공손하게 말하기': {
    conceptId: 'korean.g5.grammar.polite',
    ...grammar,
  },
  '매체 읽기': {
    conceptId: 'korean.g5.writing.media',
    ...writing,
    misconception:
      '매체에 나온 정보는 모두 사실이라고 생각하기 쉽지만, 만든 사람의 의도나 상업적 목적이 담길 수 있다.',
  },
  '흥부와 놀부': {
    conceptId: 'korean.g5.literature.heungbu',
    ...literature,
  },
  '토끼와 자라': {
    conceptId: 'korean.g5.literature.tortoise',
    ...literature,
  },
  심청전: {
    conceptId: 'korean.g5.literature.simcheong',
    ...literature,
  },
  '한 해의 글쓰기': {
    conceptId: 'korean.g5.writing.year',
    ...writing,
  },
  // 수학(목요일)
  '혼합 계산의 순서': {
    conceptId: 'math.g5.numbers.order',
    ...mathNumbers,
    misconception:
      '덧셈과 곱셈이 섞인 식을 앞에서부터 차례로 계산하기 쉽지만, 곱셈과 나눗셈을 덧셈과 뺄셈보다 먼저 계산한다.',
  },
  '괄호가 있는 계산': {
    conceptId: 'math.g5.numbers.parentheses',
    ...mathNumbers,
  },
  약수: {
    conceptId: 'math.g5.numbers.divisor',
    ...mathNumbers,
  },
  배수: {
    conceptId: 'math.g5.numbers.multiple',
    ...mathNumbers,
  },
  최대공약수: {
    conceptId: 'math.g5.numbers.gcd',
    ...mathNumbers,
  },
  최소공배수: {
    conceptId: 'math.g5.numbers.lcm',
    ...mathNumbers,
  },
  '규칙과 대응': {
    conceptId: 'math.g5.pattern.rule',
    ...mathPattern,
  },
  '대응 관계를 식으로': {
    conceptId: 'math.g5.pattern.expression',
    ...mathPattern,
  },
  '크기가 같은 분수': {
    conceptId: 'math.g5.numbers.equivalent-fraction',
    ...mathNumbers,
  },
  약분: {
    conceptId: 'math.g5.numbers.reduce',
    ...mathNumbers,
  },
  통분: {
    conceptId: 'math.g5.numbers.common-denominator',
    ...mathNumbers,
  },
  '분수의 덧셈': {
    conceptId: 'math.g5.numbers.fraction-add',
    ...mathNumbers,
    misconception:
      '분모끼리도 더한다고 생각하기 쉽지만, 분모가 같으면 분모는 그대로 두고 분자만 더한다.',
  },
  '분수의 뺄셈': {
    conceptId: 'math.g5.numbers.fraction-sub',
    ...mathNumbers,
  },
  '다각형의 둘레': {
    conceptId: 'math.g5.measure.perimeter',
    ...mathMeasure,
  },
  '넓이의 단위': {
    conceptId: 'math.g5.measure.area-unit',
    ...mathMeasure,
    misconception:
      '1제곱미터는 100제곱센티미터라고 생각하기 쉽지만, 1미터가 100센티미터이므로 1제곱미터는 10000제곱센티미터다.',
  },
  '직사각형의 넓이': {
    conceptId: 'math.g5.measure.rectangle',
    ...mathMeasure,
  },
  '평행사변형의 넓이': {
    conceptId: 'math.g5.measure.parallelogram',
    ...mathMeasure,
  },
  '삼각형의 넓이': {
    conceptId: 'math.g5.measure.triangle',
    ...mathMeasure,
  },
  '마름모와 사다리꼴': {
    conceptId: 'math.g5.measure.rhombus-trapezoid',
    ...mathMeasure,
  },
  '이상과 이하': {
    conceptId: 'math.g5.measure.at-least',
    ...mathMeasure,
  },
  '초과와 미만': {
    conceptId: 'math.g5.measure.less-than',
    ...mathMeasure,
  },
  올림·버림·반올림: {
    conceptId: 'math.g5.measure.rounding',
    ...mathMeasure,
  },
  '분수와 자연수의 곱셈': {
    conceptId: 'math.g5.numbers.fraction-natural-mul',
    ...mathNumbers,
  },
  '분수끼리의 곱셈': {
    conceptId: 'math.g5.numbers.fraction-mul',
    ...mathNumbers,
  },
  합동: {
    conceptId: 'math.g5.shape.congruent',
    ...mathShape,
  },
  선대칭도형: {
    conceptId: 'math.g5.shape.line-symmetry',
    ...mathShape,
  },
  점대칭도형: {
    conceptId: 'math.g5.shape.point-symmetry',
    ...mathShape,
  },
  '소수의 곱셈': {
    conceptId: 'math.g5.numbers.decimal-mul',
    ...mathNumbers,
  },
  '곱의 소수점 위치': {
    conceptId: 'math.g5.numbers.decimal-point',
    ...mathNumbers,
  },
  직육면체: {
    conceptId: 'math.g5.shape.cuboid',
    ...mathShape,
  },
  정육면체: {
    conceptId: 'math.g5.shape.cube',
    ...mathShape,
  },
  '겨냥도와 전개도': {
    conceptId: 'math.g5.shape.net',
    ...mathShape,
  },
  평균: {
    conceptId: 'math.g5.data.average',
    ...mathData,
  },
  '일이 일어날 가능성': {
    conceptId: 'math.g5.data.probability',
    ...mathData,
  },
  '알맞은 그래프': {
    conceptId: 'math.g5.data.graph',
    ...mathData,
  },
  // 생활(목요일)
  '용돈 기입장': {
    conceptId: 'life.g5.money.ledger',
    ...lifeMoney,
  },
  '손 씻기와 기침 예절': {
    conceptId: 'life.g5.health.handwashing',
    ...lifeHealth,
  },
  교통안전: {
    conceptId: 'life.g5.safety.traffic',
    ...lifeSafety,
  },
  '불이 났을 때': {
    conceptId: 'life.g5.safety.fire',
    ...lifeSafety,
  },
  '지진이 났을 때': {
    conceptId: 'life.g5.safety.earthquake',
    ...lifeSafety,
  },
  '개인정보 지키기': {
    conceptId: 'life.g5.digital.privacy',
    ...lifeDigital,
  },
  '바른 자세': {
    conceptId: 'life.g5.health.posture',
    ...lifeHealth,
  },
  '잠과 건강': {
    conceptId: 'life.g5.health.sleep',
    ...lifeHealth,
  },
  '골고루 먹기': {
    conceptId: 'life.g5.health.diet',
    ...lifeHealth,
  },
  '감정 다스리기': {
    conceptId: 'life.g5.health.emotion',
    ...lifeHealth,
  },
  '저축과 이자': {
    conceptId: 'life.g5.money.interest',
    ...lifeMoney,
  },
  '디지털 예절': {
    conceptId: 'life.g5.digital.etiquette',
    ...lifeDigital,
  },
  분리배출: {
    conceptId: 'life.g5.habit.recycling',
    ...lifeHabit,
  },
  '응급 처치': {
    conceptId: 'life.g5.safety.first-aid',
    ...lifeSafety,
  },
  '물놀이 안전': {
    conceptId: 'life.g5.safety.water',
    ...lifeSafety,
  },
  '시간 관리': {
    conceptId: 'life.g5.habit.time',
    ...lifeHabit,
  },
  '현명한 소비': {
    conceptId: 'life.g5.money.spending',
    ...lifeMoney,
  },
  // 역사
  '구석기 시대': {
    conceptId: 'history.g5.prehistoric.paleolithic',
    ...prehistoric,
  },
  '신석기 시대': {
    conceptId: 'history.g5.prehistoric.neolithic',
    ...prehistoric,
  },
  '청동기 시대': {
    conceptId: 'history.g5.prehistoric.bronze',
    ...prehistoric,
    misconception:
      '청동기 시대에 청동을 누구나 썼다고 생각하기 쉽지만, 청동은 귀한 금속이라 지배자층이 주로 사용했다.',
  },
  고조선: {
    conceptId: 'history.g5.prehistoric.gojoseon',
    ...prehistoric,
  },
  '여러 나라의 성장': {
    conceptId: 'history.g5.prehistoric.early-states',
    ...prehistoric,
  },
  고구려: {
    conceptId: 'history.g5.three-kingdoms.goguryeo',
    ...threeKingdoms,
  },
  백제: {
    conceptId: 'history.g5.three-kingdoms.baekje',
    ...threeKingdoms,
  },
  신라: {
    conceptId: 'history.g5.three-kingdoms.silla',
    ...threeKingdoms,
  },
  가야: {
    conceptId: 'history.g5.three-kingdoms.gaya',
    ...threeKingdoms,
  },
  '살수 대첩과 안시성': {
    conceptId: 'history.g5.three-kingdoms.salsu',
    ...threeKingdoms,
  },
  '신라의 삼국 통일': {
    conceptId: 'history.g5.three-kingdoms.unification',
    ...threeKingdoms,
    misconception:
      '신라가 혼자 힘으로 삼국을 통일했다고 생각하기 쉽지만, 당의 도움을 받았고 그 뒤에는 당과도 전쟁을 치렀다.',
  },
  '통일 신라의 문화': {
    conceptId: 'history.g5.three-kingdoms.unified-silla-culture',
    ...threeKingdoms,
  },
  발해: {
    conceptId: 'history.g5.three-kingdoms.balhae',
    ...threeKingdoms,
  },
  '후삼국 시대': {
    conceptId: 'history.g5.three-kingdoms.later-three-kingdoms',
    ...threeKingdoms,
  },
  '고려의 건국': {
    conceptId: 'history.g5.goryeo.founding',
    ...goryeo,
  },
  '서희의 외교 담판': {
    conceptId: 'history.g5.goryeo.seohee',
    ...goryeo,
  },
  '강감찬과 귀주 대첩': {
    conceptId: 'history.g5.goryeo.gang-gamchan',
    ...goryeo,
  },
  고려청자: {
    conceptId: 'history.g5.goryeo.celadon',
    ...goryeo,
  },
  '몽골의 침입과 팔만대장경': {
    conceptId: 'history.g5.goryeo.mongol',
    ...goryeo,
  },
  '금속 활자와 직지': {
    conceptId: 'history.g5.goryeo.metal-type',
    ...goryeo,
  },
  '조선의 건국': {
    conceptId: 'history.g5.early-joseon.founding',
    ...earlyJoseon,
  },
  '세종 대왕과 훈민정음': {
    conceptId: 'history.g5.early-joseon.sejong',
    ...earlyJoseon,
  },
  '장영실과 과학 기구': {
    conceptId: 'history.g5.early-joseon.jang-yeongsil',
    ...earlyJoseon,
  },
  '조선의 신분 제도': {
    conceptId: 'history.g5.early-joseon.class-system',
    ...earlyJoseon,
  },
  '임진왜란과 이순신': {
    conceptId: 'history.g5.early-joseon.imjin-war',
    ...earlyJoseon,
  },
  '의병과 육지의 싸움': {
    conceptId: 'history.g5.early-joseon.righteous-army',
    ...earlyJoseon,
  },
  병자호란: {
    conceptId: 'history.g5.early-joseon.byeongja-war',
    ...earlyJoseon,
  },
  '영조와 정조': {
    conceptId: 'history.g5.late-joseon.yeongjo-jeongjo',
    ...lateJoseon,
  },
  '수원 화성': {
    conceptId: 'history.g5.late-joseon.hwaseong',
    ...lateJoseon,
  },
  실학: {
    conceptId: 'history.g5.late-joseon.silhak',
    ...lateJoseon,
  },
  '조선 후기 서민 문화': {
    conceptId: 'history.g5.late-joseon.commoner-culture',
    ...lateJoseon,
  },
  '흥선 대원군': {
    conceptId: 'history.g5.late-joseon.daewongun',
    ...lateJoseon,
  },
  '강화도 조약': {
    conceptId: 'history.g5.modern.ganghwa-treaty',
    ...modern,
  },
  '동학 농민 운동': {
    conceptId: 'history.g5.modern.donghak',
    ...modern,
  },
  '독립 협회': {
    conceptId: 'history.g5.modern.independence-club',
    ...modern,
  },
  '대한 제국': {
    conceptId: 'history.g5.modern.korean-empire',
    ...modern,
  },
  '나라를 빼앗기다': {
    conceptId: 'history.g5.modern.colonization',
    ...modern,
  },
  '안중근과 의사들': {
    conceptId: 'history.g5.modern.ahn-junggeun',
    ...modern,
  },
  '3·1 운동': {
    conceptId: 'history.g5.modern.march-first',
    ...modern,
  },
  '대한민국 임시 정부': {
    conceptId: 'history.g5.modern.provisional-government',
    ...modern,
  },
  '무장 독립 전쟁': {
    conceptId: 'history.g5.modern.armed-struggle',
    ...modern,
  },
  '우리말과 역사 지키기': {
    conceptId: 'history.g5.modern.language-defense',
    ...modern,
  },
  광복: {
    conceptId: 'history.g5.modern.liberation',
    ...modern,
    misconception:
      '광복을 우리 힘만으로 이룬 것이라고 생각하기 쉽지만, 제2차 세계 대전에서 일본이 패망한 것과 맞물려 이루어졌다.',
  },
  '대한민국 정부 수립': {
    conceptId: 'history.g5.modern.government-founding',
    ...modern,
  },
  '6·25 전쟁': {
    conceptId: 'history.g5.modern.korean-war',
    ...modern,
  },
  '4·19 혁명': {
    conceptId: 'history.g5.modern.april-revolution',
    ...modern,
  },
  '경제 성장': {
    conceptId: 'history.g5.modern.economic-growth',
    ...modern,
  },
  '5·18 민주화 운동': {
    conceptId: 'history.g5.modern.may-18',
    ...modern,
  },
  '6월 민주 항쟁': {
    conceptId: 'history.g5.modern.june-struggle',
    ...modern,
  },
  '세계 속의 대한민국': {
    conceptId: 'history.g5.modern.global-korea',
    ...modern,
  },
  '평화 통일': {
    conceptId: 'history.g5.modern.peaceful-unification',
    ...modern,
  },
  '문화유산과 역사': {
    conceptId: 'history.g5.modern.heritage',
    ...modern,
  },
};
