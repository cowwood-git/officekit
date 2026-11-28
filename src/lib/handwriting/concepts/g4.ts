import type { ConceptMeta } from '../types';

/**
 * 초등 4학년 개념 메타데이터.
 *
 * - 과학·사회·국어·수학(목)·이야기 5과목 260주제.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름을 따랐다.
 * - 목요일 파일은 수학 주제와 생활 주제가 섞여 있어 내용에 따라 나누었다.
 * - `misconception`은 2026-11-21 검수에서 확실한 오해만 골랐다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (subject: string, unit: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} 4학년 · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const sci = (unit: string) => meta('과학', unit);
const soc = (unit: string) => meta('사회', unit);
const kor = (unit: string) => meta('국어', unit);
const mathUnit = (unit: string) => meta('수학', unit);
const lifeUnit = (unit: string) => meta('생활', unit);
const storyUnit = (unit: string) => meta('이야기', unit);

const inquiry = sci('탐구 방법');
const plant = sci('식물의 생활');
const weight = sci('물체의 무게');
const light = sci('그림자와 거울');
const waterState = sci('물의 상태 변화');
const earth = sci('화산과 지진');
const waterCycle = sci('물의 여행');

const urban = soc('도시와 촌락');
const economy = soc('경제 활동');
const transport = soc('교통과 통신');
const heritage = soc('지역의 문화유산');

const sentence = kor('문장');
const honorific = kor('높임 표현');
const vocabulary = kor('어휘');
const structure = kor('글의 짜임');
const summary = kor('요약하기');

const number = mathUnit('수와 연산');
const operation = mathUnit('수와 연산');
const fraction = mathUnit('수와 연산');
const decimal = mathUnit('수와 연산');
const transform = mathUnit('도형');
const triangle = mathUnit('도형');
const quad = mathUnit('도형');
const polygon = mathUnit('도형');
const angle = mathUnit('측정');
const measure = mathUnit('측정');
const graph = mathUnit('규칙성과 자료');
const pattern = mathUnit('규칙성과 자료');

const health = lifeUnit('건강한 생활');
const safety = lifeUnit('안전한 생활');
const money = lifeUnit('생활 속 경제');
const saving = lifeUnit('살림과 절약');

const ancient = storyUnit('고대 국가의 인물');
const oldKorea = storyUnit('고려와 조선의 인물');
const modern = storyUnit('근대와 현대의 인물');
const world = storyUnit('세계 위인');
const myth = storyUnit('신화와 전설');

export const G4_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // ── 과학 ──────────────────────────────────────────────
  '관찰과 추리': {
    conceptId: 'science.g4.inquiry.observation-inference',
    ...inquiry,
  },
  '탐구 문제 세우기': {
    conceptId: 'science.g4.inquiry.question',
    ...inquiry,
  },
  '실험을 설계할 때': {
    conceptId: 'science.g4.inquiry.experiment-design',
    ...inquiry,
  },
  '기록과 정리': {
    conceptId: 'science.g4.inquiry.record',
    ...inquiry,
  },
  '잎의 생김새': {
    conceptId: 'science.g4.plant.leaf-shape',
    ...plant,
  },
  '잎의 차례': {
    conceptId: 'science.g4.plant.leaf-arrangement',
    ...plant,
  },
  '뿌리가 하는 일': {
    conceptId: 'science.g4.plant.root',
    ...plant,
  },
  '줄기가 하는 일': {
    conceptId: 'science.g4.plant.stem',
    ...plant,
  },
  '꽃과 열매의 역할': {
    conceptId: 'science.g4.plant.flower-fruit',
    ...plant,
  },
  '씨앗이 퍼지는 방법': {
    conceptId: 'science.g4.plant.seed-dispersal',
    ...plant,
  },
  '사막에 사는 식물': {
    conceptId: 'science.g4.plant.desert',
    ...plant,
  },
  '물속에 사는 식물': {
    conceptId: 'science.g4.plant.aquatic',
    ...plant,
  },
  '추운 곳에 사는 식물': {
    conceptId: 'science.g4.plant.cold',
    ...plant,
  },
  '식물과 우리 생활': {
    conceptId: 'science.g4.plant.life',
    ...plant,
  },
  '식물을 돌보는 일': {
    conceptId: 'science.g4.plant.care',
    ...plant,
  },
  '무게와 질량': {
    conceptId: 'science.g4.weight.mass',
    ...weight,
    misconception:
      '무게와 질량을 같은 것이라고 생각하기 쉽지만, 질량은 어디서나 같고 무게는 중력에 따라 달라진다.',
  },
  '무게의 단위': {
    conceptId: 'science.g4.weight.unit',
    ...weight,
  },
  '양팔저울로 재기': {
    conceptId: 'science.g4.weight.balance',
    ...weight,
  },
  '윗접시저울로 재기': {
    conceptId: 'science.g4.weight.top-pan',
    ...weight,
  },
  전자저울: {
    conceptId: 'science.g4.weight.digital',
    ...weight,
  },
  '무게 비교하기': {
    conceptId: 'science.g4.weight.compare',
    ...weight,
  },
  '무게와 부피': {
    conceptId: 'science.g4.weight.volume',
    ...weight,
  },
  '무게를 어림하기': {
    conceptId: 'science.g4.weight.estimate',
    ...weight,
  },
  '무게 재기와 안전': {
    conceptId: 'science.g4.weight.safety',
    ...weight,
  },
  '생활 속 무게': {
    conceptId: 'science.g4.weight.daily',
    ...weight,
  },
  '저울의 발달': {
    conceptId: 'science.g4.weight.history',
    ...weight,
  },
  '빛의 직진': {
    conceptId: 'science.g4.light.straight',
    ...light,
  },
  '그림자가 생기는 까닭': {
    conceptId: 'science.g4.light.shadow-cause',
    ...light,
  },
  '그림자의 크기': {
    conceptId: 'science.g4.light.shadow-size',
    ...light,
    misconception:
      '물체가 전등에 가까울수록 그림자가 작아진다고 생각하기 쉽지만, 가까울수록 그림자는 커진다.',
  },
  '그림자의 방향': {
    conceptId: 'science.g4.light.shadow-direction',
    ...light,
  },
  '거울과 반사': {
    conceptId: 'science.g4.light.reflection',
    ...light,
  },
  볼록거울: {
    conceptId: 'science.g4.light.convex-mirror',
    ...light,
  },
  오목거울: {
    conceptId: 'science.g4.light.concave-mirror',
    ...light,
  },
  '거울에 비친 상': {
    conceptId: 'science.g4.light.image',
    ...light,
  },
  '거울의 쓰임': {
    conceptId: 'science.g4.light.uses',
    ...light,
  },
  '그림자와 거울 놀이': {
    conceptId: 'science.g4.light.play',
    ...light,
  },
  '햇빛과 그늘': {
    conceptId: 'science.g4.light.sunlight-shade',
    ...light,
  },
  '물의 세 가지 상태': {
    conceptId: 'science.g4.waterstate.three-states',
    ...waterState,
  },
  '얼음이 녹을 때': {
    conceptId: 'science.g4.waterstate.melting',
    ...waterState,
  },
  '물이 얼 때': {
    conceptId: 'science.g4.waterstate.freezing',
    ...waterState,
  },
  '물이 증발할 때': {
    conceptId: 'science.g4.waterstate.evaporation',
    ...waterState,
    misconception:
      '물이 증발하면 없어진다고 생각하기 쉽지만, 눈에 보이지 않는 수증기로 바뀌어 공기 중에 있다.',
  },
  '물이 끓고 응결할 때': {
    conceptId: 'science.g4.waterstate.boiling-condensation',
    ...waterState,
  },
  '물의 상태 변화와 생활': {
    conceptId: 'science.g4.waterstate.daily',
    ...waterState,
  },
  화산이란: {
    conceptId: 'science.g4.earth.volcano',
    ...earth,
    misconception:
      '마그마와 용암을 같은 것이라고 생각하기 쉽지만, 마그마는 땅속에 있는 것이고 용암은 지표로 흘러나온 것이다.',
  },
  '화산 분출물': {
    conceptId: 'science.g4.earth.eruption-products',
    ...earth,
  },
  '화산 지형': {
    conceptId: 'science.g4.earth.volcano-landform',
    ...earth,
  },
  지진이란: {
    conceptId: 'science.g4.earth.earthquake',
    ...earth,
  },
  '지진을 대비하는 일': {
    conceptId: 'science.g4.earth.quake-safety',
    ...earth,
  },
  '물의 순환': {
    conceptId: 'science.g4.watercycle.circulation',
    ...waterCycle,
  },
  '증산과 숲': {
    conceptId: 'science.g4.watercycle.transpiration',
    ...waterCycle,
  },
  지하수: {
    conceptId: 'science.g4.watercycle.groundwater',
    ...waterCycle,
  },
  '물을 아껴 쓰는 생활': {
    conceptId: 'science.g4.watercycle.conservation',
    ...waterCycle,
  },

  // ── 사회 ──────────────────────────────────────────────
  '도시의 모습': {
    conceptId: 'society.g4.urban.look',
    ...urban,
  },
  '촌락의 모습': {
    conceptId: 'society.g4.rural.look',
    ...urban,
  },
  '도시와 촌락의 차이': {
    conceptId: 'society.g4.urban.rural-difference',
    ...urban,
  },
  '도시가 생기는 까닭': {
    conceptId: 'society.g4.urban.origin',
    ...urban,
  },
  '촌락의 일': {
    conceptId: 'society.g4.rural.work',
    ...urban,
  },
  '도시의 일': {
    conceptId: 'society.g4.urban.work',
    ...urban,
  },
  '도시의 문제': {
    conceptId: 'society.g4.urban.problem',
    ...urban,
  },
  '촌락의 문제': {
    conceptId: 'society.g4.rural.problem',
    ...urban,
  },
  '도시와 촌락의 교류': {
    conceptId: 'society.g4.urban.exchange',
    ...urban,
  },
  '살기 좋은 도시': {
    conceptId: 'society.g4.urban.livable',
    ...urban,
  },
  '살기 좋은 촌락': {
    conceptId: 'society.g4.rural.livable',
    ...urban,
  },
  '우리 지역 살펴보기': {
    conceptId: 'society.g4.urban.local',
    ...urban,
  },
  '도시와 촌락의 미래': {
    conceptId: 'society.g4.urban.future',
    ...urban,
  },
  '도시와 촌락 정리': {
    conceptId: 'society.g4.urban.summary',
    ...urban,
  },
  '경제 활동이란': {
    conceptId: 'society.g4.economy.definition',
    ...economy,
    misconception:
      '생산은 물건을 만드는 일만 뜻한다고 생각하기 쉽지만, 서비스를 제공하는 일도 생산이다.',
  },
  생산: {
    conceptId: 'society.g4.economy.production',
    ...economy,
  },
  소비: {
    conceptId: 'society.g4.economy.consumption',
    ...economy,
  },
  분배: {
    conceptId: 'society.g4.economy.distribution',
    ...economy,
  },
  '생산과 소비의 관계': {
    conceptId: 'society.g4.economy.cycle',
    ...economy,
  },
  '시장의 역할': {
    conceptId: 'society.g4.economy.market',
    ...economy,
  },
  '돈의 역할': {
    conceptId: 'society.g4.economy.money',
    ...economy,
  },
  '용돈 관리': {
    conceptId: 'society.g4.economy.allowance',
    ...economy,
  },
  '현명한 소비': {
    conceptId: 'society.g4.economy.smart-consumption',
    ...economy,
  },
  '합리적 선택': {
    conceptId: 'society.g4.economy.choice',
    ...economy,
  },
  '물건을 만드는 사람들': {
    conceptId: 'society.g4.economy.makers',
    ...economy,
  },
  '서비스 산업': {
    conceptId: 'society.g4.economy.service',
    ...economy,
  },
  '직업의 변화': {
    conceptId: 'society.g4.economy.jobs',
    ...economy,
  },
  '지역 경제': {
    conceptId: 'society.g4.economy.local',
    ...economy,
  },
  무역: {
    conceptId: 'society.g4.economy.trade',
    ...economy,
  },
  '수입과 수출': {
    conceptId: 'society.g4.economy.import-export',
    ...economy,
  },
  '공정한 거래': {
    conceptId: 'society.g4.economy.fair-trade',
    ...economy,
  },
  '경제 활동과 환경': {
    conceptId: 'society.g4.economy.environment',
    ...economy,
  },
  '교통의 발달': {
    conceptId: 'society.g4.transport.development',
    ...transport,
  },
  '옛날의 교통': {
    conceptId: 'society.g4.transport.old',
    ...transport,
  },
  '오늘날의 교통': {
    conceptId: 'society.g4.transport.modern',
    ...transport,
  },
  '교통수단의 종류': {
    conceptId: 'society.g4.transport.types',
    ...transport,
  },
  교통안전: {
    conceptId: 'society.g4.transport.safety',
    ...transport,
  },
  '통신의 발달': {
    conceptId: 'society.g4.transport.communication',
    ...transport,
  },
  '옛날의 통신': {
    conceptId: 'society.g4.transport.old-communication',
    ...transport,
  },
  '오늘날의 통신': {
    conceptId: 'society.g4.transport.modern-communication',
    ...transport,
  },
  '통신과 예절': {
    conceptId: 'society.g4.transport.etiquette',
    ...transport,
  },
  '교통과 통신이 바꾼 생활': {
    conceptId: 'society.g4.transport.change',
    ...transport,
  },
  문화유산이란: {
    conceptId: 'society.g4.heritage.definition',
    ...heritage,
    misconception:
      '문화유산은 오래된 건물이나 물건만 뜻한다고 생각하기 쉽지만, 춤·노래·음식처럼 무형 문화유산도 있다.',
  },
  '유형 문화유산': {
    conceptId: 'society.g4.heritage.tangible',
    ...heritage,
  },
  '무형 문화유산': {
    conceptId: 'society.g4.heritage.intangible',
    ...heritage,
  },
  '서울의 문화유산': {
    conceptId: 'society.g4.heritage.seoul',
    ...heritage,
  },
  '경주의 문화유산': {
    conceptId: 'society.g4.heritage.gyeongju',
    ...heritage,
  },
  '수원 화성': {
    conceptId: 'society.g4.heritage.suwon',
    ...heritage,
  },
  '지방의 문화유산': {
    conceptId: 'society.g4.heritage.local',
    ...heritage,
  },
  '문화유산을 지키는 일': {
    conceptId: 'society.g4.heritage.preserve',
    ...heritage,
  },
  '문화유산과 관광': {
    conceptId: 'society.g4.heritage.tourism',
    ...heritage,
  },
  '우리가 지킬 문화유산': {
    conceptId: 'society.g4.heritage.our-task',
    ...heritage,
  },

  // ── 국어 ──────────────────────────────────────────────
  문장이란: {
    conceptId: 'korean.g4.sentence.definition',
    ...sentence,
  },
  주어: {
    conceptId: 'korean.g4.sentence.subject',
    ...sentence,
  },
  서술어: {
    conceptId: 'korean.g4.sentence.predicate',
    ...sentence,
  },
  목적어: {
    conceptId: 'korean.g4.sentence.object',
    ...sentence,
  },
  부사어: {
    conceptId: 'korean.g4.sentence.adverb',
    ...sentence,
  },
  '문장 성분의 짜임': {
    conceptId: 'korean.g4.sentence.structure',
    ...sentence,
  },
  '주어와 서술어의 호응': {
    conceptId: 'korean.g4.sentence.agreement',
    ...sentence,
  },
  '문장 성분 찾기': {
    conceptId: 'korean.g4.sentence.find',
    ...sentence,
  },
  '문장 늘리기': {
    conceptId: 'korean.g4.sentence.expand',
    ...sentence,
  },
  '문장 다듬기': {
    conceptId: 'korean.g4.sentence.refine',
    ...sentence,
  },
  '문장의 종류': {
    conceptId: 'korean.g4.sentence.types',
    ...sentence,
  },
  '바른 문장 쓰기': {
    conceptId: 'korean.g4.sentence.correct',
    ...sentence,
  },
  '높임 표현이란': {
    conceptId: 'korean.g4.honorific.definition',
    ...honorific,
  },
  '주체 높임': {
    conceptId: 'korean.g4.honorific.subject',
    ...honorific,
  },
  '객체 높임': {
    conceptId: 'korean.g4.honorific.object',
    ...honorific,
  },
  '상대 높임': {
    conceptId: 'korean.g4.honorific.listener',
    ...honorific,
  },
  '높임말의 여러 모양': {
    conceptId: 'korean.g4.honorific.forms',
    ...honorific,
  },
  '높임말을 바르게 쓰기': {
    conceptId: 'korean.g4.honorific.correct',
    ...honorific,
  },
  '높임말과 예절': {
    conceptId: 'korean.g4.honorific.etiquette',
    ...honorific,
  },
  '전화 예절': {
    conceptId: 'korean.g4.honorific.phone',
    ...honorific,
  },
  '편지와 높임말': {
    conceptId: 'korean.g4.honorific.letter',
    ...honorific,
  },
  '높임말 점검': {
    conceptId: 'korean.g4.honorific.check',
    ...honorific,
  },
  '낱말의 뜻': {
    conceptId: 'korean.g4.vocabulary.meaning',
    ...vocabulary,
  },
  유의어: {
    conceptId: 'korean.g4.vocabulary.synonym',
    ...vocabulary,
  },
  반의어: {
    conceptId: 'korean.g4.vocabulary.antonym',
    ...vocabulary,
  },
  동형어: {
    conceptId: 'korean.g4.vocabulary.homograph',
    ...vocabulary,
    misconception:
      '소리가 같은 낱말은 모두 다의어라고 생각하기 쉽지만, 뜻이 서로 관련이 없으면 동형어다.',
  },
  다의어: {
    conceptId: 'korean.g4.vocabulary.polysemy',
    ...vocabulary,
  },
  '속담의 뜻': {
    conceptId: 'korean.g4.vocabulary.proverb',
    ...vocabulary,
  },
  '관용 표현': {
    conceptId: 'korean.g4.vocabulary.idiom',
    ...vocabulary,
  },
  '한자어 익히기': {
    conceptId: 'korean.g4.vocabulary.sino',
    ...vocabulary,
  },
  '좋은 어휘 고르기': {
    conceptId: 'korean.g4.vocabulary.choice',
    ...vocabulary,
  },
  '어휘 늘리기': {
    conceptId: 'korean.g4.vocabulary.expand',
    ...vocabulary,
  },
  '글의 짜임': {
    conceptId: 'korean.g4.structure.definition',
    ...structure,
  },
  '처음 부분의 역할': {
    conceptId: 'korean.g4.structure.intro',
    ...structure,
  },
  '가운데 부분의 역할': {
    conceptId: 'korean.g4.structure.body',
    ...structure,
  },
  '끝 부분의 역할': {
    conceptId: 'korean.g4.structure.conclusion',
    ...structure,
  },
  문단이란: {
    conceptId: 'korean.g4.structure.paragraph',
    ...structure,
  },
  '중심 문장과 뒷받침 문장': {
    conceptId: 'korean.g4.structure.topic-sentence',
    ...structure,
    misconception:
      '문단의 첫 문장이 늘 중심 문장이라고 생각하기 쉽지만, 가운데나 끝에 올 수도 있다.',
  },
  '문단의 짜임': {
    conceptId: 'korean.g4.structure.paragraph-structure',
    ...structure,
  },
  '이어 주는 말': {
    conceptId: 'korean.g4.structure.connective',
    ...structure,
  },
  '글의 순서': {
    conceptId: 'korean.g4.structure.order',
    ...structure,
  },
  '설명하는 글': {
    conceptId: 'korean.g4.structure.explanation',
    ...structure,
  },
  '주장하는 글': {
    conceptId: 'korean.g4.structure.argument',
    ...structure,
  },
  '글의 구조 점검': {
    conceptId: 'korean.g4.structure.check',
    ...structure,
  },
  요약이란: {
    conceptId: 'korean.g4.summary.definition',
    ...summary,
    misconception:
      '요약은 글을 무조건 짧게 줄이는 것이라고 생각하기 쉽지만, 중요한 내용을 골라 자기 말로 다시 쓰는 것이다.',
  },
  '요약하는 방법': {
    conceptId: 'korean.g4.summary.method',
    ...summary,
  },
  '중요한 내용 찾기': {
    conceptId: 'korean.g4.summary.main-idea',
    ...summary,
  },
  '요약문 쓰기': {
    conceptId: 'korean.g4.summary.write',
    ...summary,
  },
  '이야기 요약': {
    conceptId: 'korean.g4.summary.story',
    ...summary,
  },
  '설명하는 글 요약': {
    conceptId: 'korean.g4.summary.explanation',
    ...summary,
  },
  '요약과 생각': {
    conceptId: 'korean.g4.summary.thought',
    ...summary,
  },
  '요약 습관': {
    conceptId: 'korean.g4.summary.habit',
    ...summary,
  },

  // ── 수학(목) ──────────────────────────────────────────
  '큰 수의 자릿값': {
    conceptId: 'math.g4.number.place-value',
    ...number,
  },
  '만과 억': {
    conceptId: 'math.g4.number.man-eok',
    ...number,
  },
  '큰 수 읽고 쓰기': {
    conceptId: 'math.g4.number.read-write',
    ...number,
  },
  '큰 수 비교': {
    conceptId: 'math.g4.number.compare',
    ...number,
  },
  '큰 수 어림': {
    conceptId: 'math.g4.number.estimate',
    ...number,
  },
  '세 자리 곱하기 두 자리': {
    conceptId: 'math.g4.operation.multiplication',
    ...operation,
  },
  '곱셈의 어림': {
    conceptId: 'math.g4.operation.multiplication-estimate',
    ...operation,
  },
  '나눗셈의 몫과 나머지': {
    conceptId: 'math.g4.operation.quotient-remainder',
    ...operation,
  },
  '나눗셈 세로셈': {
    conceptId: 'math.g4.operation.long-division',
    ...operation,
  },
  '분수의 덧셈': {
    conceptId: 'math.g4.fraction.addition',
    ...fraction,
    misconception:
      '분모끼리도 더해야 한다고 생각하기 쉽지만, 분모가 같으면 분자만 더하고 분모는 그대로 둔다.',
  },
  '분수의 뺄셈': {
    conceptId: 'math.g4.fraction.subtraction',
    ...fraction,
  },
  '대분수의 계산': {
    conceptId: 'math.g4.fraction.mixed',
    ...fraction,
  },
  '소수의 덧셈': {
    conceptId: 'math.g4.decimal.addition',
    ...decimal,
    misconception:
      '소수점을 무시하고 자연수처럼 더해도 된다고 생각하기 쉽지만, 소수점 자리를 맞추어 계산해야 한다.',
  },
  '소수의 뺄셈': {
    conceptId: 'math.g4.decimal.subtraction',
    ...decimal,
  },
  '소수 계산 활용': {
    conceptId: 'math.g4.decimal.application',
    ...decimal,
  },
  '평면도형 밀기': {
    conceptId: 'math.g4.transform.translation',
    ...transform,
  },
  '평면도형 뒤집기': {
    conceptId: 'math.g4.transform.reflection',
    ...transform,
  },
  '삼각형의 종류': {
    conceptId: 'math.g4.triangle.types',
    ...triangle,
  },
  이등변삼각형: {
    conceptId: 'math.g4.triangle.isosceles',
    ...triangle,
  },
  '삼각형 세 각의 합': {
    conceptId: 'math.g4.triangle.angle-sum',
    ...triangle,
    misconception:
      '삼각형이 커지면 세 각의 합도 커진다고 생각하기 쉽지만, 어떤 삼각형이든 180도다.',
  },
  '사각형의 성질': {
    conceptId: 'math.g4.quad.properties',
    ...quad,
  },
  평행사변형: {
    conceptId: 'math.g4.quad.parallelogram',
    ...quad,
  },
  사다리꼴: {
    conceptId: 'math.g4.quad.trapezoid',
    ...quad,
  },
  마름모: {
    conceptId: 'math.g4.quad.rhombus',
    ...quad,
  },
  다각형: {
    conceptId: 'math.g4.polygon.definition',
    ...polygon,
  },
  정다각형: {
    conceptId: 'math.g4.polygon.regular',
    ...polygon,
  },
  대각선: {
    conceptId: 'math.g4.polygon.diagonal',
    ...polygon,
  },
  '각도와 각의 크기': {
    conceptId: 'math.g4.angle.definition',
    ...angle,
    misconception:
      '각의 크기는 변의 길이가 길수록 커진다고 생각하기 쉽지만, 두 변이 벌어진 정도로만 정해진다.',
  },
  '각도기로 재기': {
    conceptId: 'math.g4.angle.protractor',
    ...angle,
  },
  '각의 종류': {
    conceptId: 'math.g4.angle.types',
    ...angle,
  },
  '각 그리기': {
    conceptId: 'math.g4.angle.draw',
    ...angle,
  },
  '달력과 윤년': {
    conceptId: 'math.g4.measure.calendar',
    ...measure,
  },
  '시계와 24시간': {
    conceptId: 'math.g4.measure.time',
    ...measure,
  },
  '길이 어림': {
    conceptId: 'math.g4.measure.length',
    ...measure,
  },
  '들이와 무게': {
    conceptId: 'math.g4.measure.capacity',
    ...measure,
  },
  막대그래프: {
    conceptId: 'math.g4.graph.bar',
    ...graph,
  },
  '규칙 찾기': {
    conceptId: 'math.g4.pattern.find',
    ...pattern,
  },
  꺾은선그래프: {
    conceptId: 'math.g4.graph.line',
    ...graph,
  },
  '꺾은선그래프 읽기': {
    conceptId: 'math.g4.graph.line-read',
    ...graph,
  },

  // ── 생활(목) ──────────────────────────────────────────
  '건강한 수면': {
    conceptId: 'life.g4.health.sleep',
    ...health,
  },
  '손 씻기': {
    conceptId: 'life.g4.health.handwashing',
    ...health,
  },
  '여름철 식중독': {
    conceptId: 'life.g4.health.food-poisoning',
    ...health,
  },
  '가을 운동': {
    conceptId: 'life.g4.health.autumn-exercise',
    ...health,
  },
  '안전한 자전거 타기': {
    conceptId: 'life.g4.safety.bicycle',
    ...safety,
  },
  '화재 대피': {
    conceptId: 'life.g4.safety.fire',
    ...safety,
  },
  '겨울 미끄럼 안전': {
    conceptId: 'life.g4.safety.ice',
    ...safety,
  },
  '돈 계산': {
    conceptId: 'life.g4.money.change',
    ...money,
  },
  '교통카드와 잔액': {
    conceptId: 'life.g4.money.transit-card',
    ...money,
  },
  '영수증 확인': {
    conceptId: 'life.g4.money.receipt',
    ...money,
  },
  '어림하며 사기': {
    conceptId: 'life.g4.saving.shopping',
    ...saving,
  },
  '한 해 살림 계획': {
    conceptId: 'life.g4.saving.year-plan',
    ...saving,
  },
  '물과 전기 아끼기': {
    conceptId: 'life.g4.saving.utilities',
    ...saving,
  },

  // ── 이야기 ────────────────────────────────────────────
  광개토대왕: {
    conceptId: 'story.g4.ancient.gwanggaeto',
    ...ancient,
  },
  을지문덕: {
    conceptId: 'story.g4.ancient.eulji',
    ...ancient,
  },
  김유신: {
    conceptId: 'story.g4.ancient.kim-yusin',
    ...ancient,
  },
  문무왕: {
    conceptId: 'story.g4.ancient.munmu',
    ...ancient,
  },
  대조영: {
    conceptId: 'story.g4.ancient.daejoyeong',
    ...ancient,
  },
  세종대왕: {
    conceptId: 'story.g4.goryeo-joseon.sejong',
    ...oldKorea,
    misconception:
      '한글을 세종대왕이 혼자 만들었다고 생각하기 쉽지만, 집현전 학자들과 함께 연구하고 다듬었다.',
  },
  장영실: {
    conceptId: 'story.g4.goryeo-joseon.jang-yeongsil',
    ...oldKorea,
  },
  최무선: {
    conceptId: 'story.g4.goryeo-joseon.choe-museon',
    ...oldKorea,
  },
  신사임당: {
    conceptId: 'story.g4.goryeo-joseon.sin-saimdang',
    ...oldKorea,
  },
  허준: {
    conceptId: 'story.g4.goryeo-joseon.heo-jun',
    ...oldKorea,
  },
  이순신: {
    conceptId: 'story.g4.goryeo-joseon.yi-sunsin',
    ...oldKorea,
  },
  권율: {
    conceptId: 'story.g4.goryeo-joseon.gwon-yul',
    ...oldKorea,
  },
  류성룡: {
    conceptId: 'story.g4.goryeo-joseon.ryu-seongryong',
    ...oldKorea,
  },
  정약용: {
    conceptId: 'story.g4.goryeo-joseon.jeong-yakyong',
    ...oldKorea,
  },
  김정호: {
    conceptId: 'story.g4.goryeo-joseon.kim-jeongho',
    ...oldKorea,
  },
  정조: {
    conceptId: 'story.g4.goryeo-joseon.jeongjo',
    ...oldKorea,
  },
  강감찬: {
    conceptId: 'story.g4.goryeo-joseon.gang-gamchan',
    ...oldKorea,
  },
  서희: {
    conceptId: 'story.g4.goryeo-joseon.seo-hui',
    ...oldKorea,
  },
  유관순: {
    conceptId: 'story.g4.modern.yu-gwansun',
    ...modern,
  },
  안중근: {
    conceptId: 'story.g4.modern.an-junggeun',
    ...modern,
  },
  김구: {
    conceptId: 'story.g4.modern.kim-gu',
    ...modern,
  },
  방정환: {
    conceptId: 'story.g4.modern.bang-jeonghwan',
    ...modern,
  },
  '레오나르도 다빈치': {
    conceptId: 'story.g4.world.da-vinci',
    ...world,
  },
  미켈란젤로: {
    conceptId: 'story.g4.world.michelangelo',
    ...world,
  },
  갈릴레이: {
    conceptId: 'story.g4.world.galileo',
    ...world,
  },
  뉴턴: {
    conceptId: 'story.g4.world.newton',
    ...world,
  },
  '마리 퀴리': {
    conceptId: 'story.g4.world.curie',
    ...world,
  },
  에디슨: {
    conceptId: 'story.g4.world.edison',
    ...world,
  },
  플레밍: {
    conceptId: 'story.g4.world.fleming',
    ...world,
  },
  나이팅게일: {
    conceptId: 'story.g4.world.nightingale',
    ...world,
  },
  '헬렌 켈러': {
    conceptId: 'story.g4.world.keller',
    ...world,
  },
  간디: {
    conceptId: 'story.g4.world.gandhi',
    ...world,
  },
  링컨: {
    conceptId: 'story.g4.world.lincoln',
    ...world,
  },
  '마틴 루터 킹': {
    conceptId: 'story.g4.world.king',
    ...world,
  },
  모차르트: {
    conceptId: 'story.g4.world.mozart',
    ...world,
  },
  베토벤: {
    conceptId: 'story.g4.world.beethoven',
    ...world,
  },
  콜럼버스: {
    conceptId: 'story.g4.world.columbus',
    ...world,
  },
  마젤란: {
    conceptId: 'story.g4.world.magellan',
    ...world,
  },
  아문센: {
    conceptId: 'story.g4.world.amundsen',
    ...world,
  },
  슈바이처: {
    conceptId: 'story.g4.world.schweitzer',
    ...world,
  },
  '단군 이야기': {
    conceptId: 'story.g4.myth.dangun',
    ...myth,
  },
  '주몽 이야기': {
    conceptId: 'story.g4.myth.jumong',
    ...myth,
  },
  '박혁거세 이야기': {
    conceptId: 'story.g4.myth.hyeokgeose',
    ...myth,
  },
  '연오랑과 세오녀': {
    conceptId: 'story.g4.myth.yeonorang',
    ...myth,
  },
  '견우와 직녀': {
    conceptId: 'story.g4.myth.gyeonwoo',
    ...myth,
  },
  '제우스와 올림포스': {
    conceptId: 'story.g4.myth.zeus',
    ...myth,
  },
  헤라클레스: {
    conceptId: 'story.g4.myth.heracles',
    ...myth,
  },
  이카로스: {
    conceptId: 'story.g4.myth.icarus',
    ...myth,
  },
  '판도라의 상자': {
    conceptId: 'story.g4.myth.pandora',
    ...myth,
  },
  '북유럽 신화의 토르': {
    conceptId: 'story.g4.myth.thor',
    ...myth,
  },
  '이집트 신화의 라': {
    conceptId: 'story.g4.myth.ra',
    ...myth,
  },
  '신화가 알려 주는 것': {
    conceptId: 'story.g4.myth.meaning',
    ...myth,
    misconception:
      '신화는 그냥 지어낸 이야기라고 생각하기 쉽지만, 옛사람들이 자연과 삶을 이해하려고 만든 소중한 기록이다.',
  },
};
