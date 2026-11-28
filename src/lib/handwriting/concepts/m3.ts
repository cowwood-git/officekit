import type { ConceptMeta } from '../types';

/**
 * 중3(중학교 3학년) 260주제 개념 메타데이터.
 *
 * - 과목은 과학·사회·국어·수학/생활(목요일)·역사 다섯 갈래다.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름을 따른다.
 * - `source`는 단원 수준 출처다.
 * - `misconception`은 실제로 흔한 오해가 분명한 15개에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string, grade: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} ${grade} · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const science = (unit: string) => meta(unit, '과학', '중학교 3학년');
const society = (unit: string) => meta(unit, '사회', '중학교 3학년');
const korean = (unit: string) => meta(unit, '국어', '중학교 3학년');
const math = (unit: string) => meta(unit, '수학', '중학교 3학년');
const life = (unit: string) => meta(unit, '생활', '중학교 3학년');
const history = (unit: string) => meta(unit, '역사', '중학교 3학년');

const reaction = science('화학 반응의 규칙성');
const motion = science('운동과 에너지');
const genetics = science('생식과 유전');
const stars = science('별과 우주');
const electric = science('전기 에너지');
const scienceSociety = science('과학과 사회');

const intlEconomy = society('국제 경제');
const intlSociety = society('국제 사회');
const socialChange = society('사회 변동');
const civic = society('민주 시민');
const unification = society('통일과 평화');

const phonology = korean('음운과 발음');
const sentence = korean('문장과 표현');
const spelling = korean('한글 맞춤법');
const literature = korean('문학');
const argument = korean('논증');
const media = korean('매체');
const writing = korean('쓰기');

const radicals = math('제곱근과 실수');
const factoring = math('다항식의 곱셈과 인수분해');
const quadratic = math('이차방정식');
const quadraticFunction = math('이차함수');
const trig = math('삼각비');
const circle = math('원의 성질');
const statistics = math('통계와 문제 해결');

const lifeEconomy = life('생활 속 경제');
const lifeMath = life('생활 속 수학');
const lifeHealth = life('건강한 생활');

const lateJoseon = history('조선 후기의 변화');
const opening = history('개항과 근대 개혁');
const resistance = history('국권 회복 운동');
const colonial = history('일제 강점기');
const liberation = history('광복과 분단');
const democracy = history('민주화와 경제 발전');
const modern = history('현대 사회와 시민');

export const M3_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // ── 과학 ──────────────────────────────────────────────
  '물리 변화와 화학 변화': {
    conceptId: 'science.m3.reaction.physical-chemical',
    ...reaction,
  },
  '화학 반응의 증거': {
    conceptId: 'science.m3.reaction.evidence',
    ...reaction,
  },
  '질량 보존 법칙': {
    conceptId: 'science.m3.reaction.mass-conservation',
    ...reaction,
    misconception:
      '기체가 발생하면 질량이 줄어든다고 생각하기 쉽지만, 기체가 빠져나가지 않으면 반응 전후 전체 질량은 같다.',
  },
  '일정 성분비 법칙': {
    conceptId: 'science.m3.reaction.definite-proportion',
    ...reaction,
  },
  '화학 반응식': {
    conceptId: 'science.m3.reaction.equation',
    ...reaction,
  },
  '화학 반응식의 계수': {
    conceptId: 'science.m3.reaction.coefficient',
    ...reaction,
  },
  '산화와 환원': {
    conceptId: 'science.m3.reaction.redox',
    ...reaction,
  },
  '산화 환원의 활용': {
    conceptId: 'science.m3.reaction.redox-uses',
    ...reaction,
  },
  '산과 염기의 성질': {
    conceptId: 'science.m3.reaction.acid-base',
    ...reaction,
  },
  지시약: {
    conceptId: 'science.m3.reaction.indicator',
    ...reaction,
  },
  '중화 반응': {
    conceptId: 'science.m3.reaction.neutralization',
    ...reaction,
  },
  '중화 반응의 활용': {
    conceptId: 'science.m3.reaction.neutralization-uses',
    ...reaction,
  },
  '생활 속 화학 반응': {
    conceptId: 'science.m3.reaction.daily-life',
    ...reaction,
  },
  '실험실 안전': {
    conceptId: 'science.m3.reaction.lab-safety',
    ...reaction,
  },
  속력: {
    conceptId: 'science.m3.motion.speed',
    ...motion,
  },
  '등속 운동': {
    conceptId: 'science.m3.motion.uniform',
    ...motion,
  },
  '자유 낙하 운동': {
    conceptId: 'science.m3.motion.free-fall',
    ...motion,
    misconception:
      '무거운 물체가 더 빨리 떨어진다고 생각하기 쉽지만, 공기 저항을 무시하면 질량과 관계없이 같은 가속도로 떨어진다.',
  },
  '운동 그래프': {
    conceptId: 'science.m3.motion.graph',
    ...motion,
  },
  일: {
    conceptId: 'science.m3.motion.work',
    ...motion,
  },
  '일의 원리': {
    conceptId: 'science.m3.motion.work-principle',
    ...motion,
    misconception:
      '지레나 도르래를 쓰면 한 일이 줄어든다고 생각하기 쉽지만, 힘은 줄어도 이동 거리가 늘어 한 일은 거의 같다.',
  },
  일률: {
    conceptId: 'science.m3.motion.power',
    ...motion,
  },
  '역학적 에너지': {
    conceptId: 'science.m3.motion.mechanical-energy',
    ...motion,
  },
  '에너지 전환': {
    conceptId: 'science.m3.motion.energy-transfer',
    ...motion,
  },
  '에너지 절약': {
    conceptId: 'science.m3.motion.energy-saving',
    ...motion,
  },
  '세포 분열': {
    conceptId: 'science.m3.genetics.cell-division',
    ...genetics,
  },
  '염색체와 유전 물질': {
    conceptId: 'science.m3.genetics.chromosome',
    ...genetics,
  },
  '감수 분열': {
    conceptId: 'science.m3.genetics.meiosis',
    ...genetics,
  },
  '생식의 방법': {
    conceptId: 'science.m3.genetics.reproduction',
    ...genetics,
  },
  '멘델의 실험': {
    conceptId: 'science.m3.genetics.mendel',
    ...genetics,
  },
  '분리의 법칙': {
    conceptId: 'science.m3.genetics.segregation',
    ...genetics,
  },
  '독립의 법칙': {
    conceptId: 'science.m3.genetics.independent-assortment',
    ...genetics,
  },
  '사람의 유전': {
    conceptId: 'science.m3.genetics.human',
    ...genetics,
  },
  '유전과 환경': {
    conceptId: 'science.m3.genetics.environment',
    ...genetics,
  },
  '생명 윤리': {
    conceptId: 'science.m3.genetics.bioethics',
    ...genetics,
  },
  '별까지의 거리': {
    conceptId: 'science.m3.stars.distance',
    ...stars,
  },
  '별의 밝기': {
    conceptId: 'science.m3.stars.brightness',
    ...stars,
  },
  '별의 색과 온도': {
    conceptId: 'science.m3.stars.color-temperature',
    ...stars,
    misconception: '붉은 별이 가장 뜨겁다고 생각하기 쉽지만, 표면 온도가 높을수록 푸른색을 띤다.',
  },
  '헤르츠스프룽-러셀도': {
    conceptId: 'science.m3.stars.hr-diagram',
    ...stars,
  },
  '별의 진화': {
    conceptId: 'science.m3.stars.evolution',
    ...stars,
  },
  '무거운 별의 마지막': {
    conceptId: 'science.m3.stars.supernova',
    ...stars,
  },
  은하: {
    conceptId: 'science.m3.stars.galaxy',
    ...stars,
  },
  '우주 팽창': {
    conceptId: 'science.m3.stars.expansion',
    ...stars,
  },
  '우주의 나이': {
    conceptId: 'science.m3.stars.age',
    ...stars,
  },
  '전류의 열작용': {
    conceptId: 'science.m3.electric.joule-heat',
    ...electric,
  },
  전력: {
    conceptId: 'science.m3.electric.power',
    ...electric,
  },
  전력량: {
    conceptId: 'science.m3.electric.energy',
    ...electric,
  },
  '전기 에너지의 전환': {
    conceptId: 'science.m3.electric.conversion',
    ...electric,
  },
  '전기 안전': {
    conceptId: 'science.m3.electric.safety',
    ...electric,
  },
  '발전과 송전': {
    conceptId: 'science.m3.electric.grid',
    ...electric,
  },
  '신재생 에너지': {
    conceptId: 'science.m3.electric.renewable',
    ...electric,
  },
  '과학과 기술': {
    conceptId: 'science.m3.science-society.technology',
    ...scienceSociety,
  },
  '과학으로 세상 읽기': {
    conceptId: 'science.m3.science-society.literacy',
    ...scienceSociety,
  },

  // ── 사회 ──────────────────────────────────────────────
  '국제 거래가 생기는 이유': {
    conceptId: 'society.m3.intl-economy.trade-reason',
    ...intlEconomy,
  },
  '무역의 이익': {
    conceptId: 'society.m3.intl-economy.trade-benefit',
    ...intlEconomy,
  },
  '수출과 수입': {
    conceptId: 'society.m3.intl-economy.exports-imports',
    ...intlEconomy,
  },
  '자유 무역과 보호 무역': {
    conceptId: 'society.m3.intl-economy.free-protection',
    ...intlEconomy,
  },
  '환율의 뜻': {
    conceptId: 'society.m3.intl-economy.exchange-rate',
    ...intlEconomy,
  },
  '환율 변동의 영향': {
    conceptId: 'society.m3.intl-economy.exchange-effect',
    ...intlEconomy,
    misconception:
      '환율이 오르면 수출이 불리해진다고 생각하기 쉽지만, 원화 가치가 떨어져 달러로 바꿀 때 유리해져 수출에 유리하다.',
  },
  '국제 수지': {
    conceptId: 'society.m3.intl-economy.balance',
    ...intlEconomy,
  },
  세계무역기구: {
    conceptId: 'society.m3.intl-economy.wto',
    ...intlEconomy,
  },
  '경제 통합': {
    conceptId: 'society.m3.intl-economy.integration',
    ...intlEconomy,
  },
  '다국적 기업': {
    conceptId: 'society.m3.intl-economy.multinational',
    ...intlEconomy,
  },
  '국제 경제와 우리 생활': {
    conceptId: 'society.m3.intl-economy.korea',
    ...intlEconomy,
  },
  '국제 사회의 특징': {
    conceptId: 'society.m3.intl-society.features',
    ...intlSociety,
  },
  '국제 연합': {
    conceptId: 'society.m3.intl-society.un',
    ...intlSociety,
  },
  '유엔 산하 기구': {
    conceptId: 'society.m3.intl-society.un-agencies',
    ...intlSociety,
  },
  '국제 사법 재판소': {
    conceptId: 'society.m3.intl-society.icj',
    ...intlSociety,
  },
  '국제 비정부 기구': {
    conceptId: 'society.m3.intl-society.ngo',
    ...intlSociety,
  },
  '인권의 보편성': {
    conceptId: 'society.m3.intl-society.human-rights',
    ...intlSociety,
  },
  '인권 침해와 보호': {
    conceptId: 'society.m3.intl-society.rights-protection',
    ...intlSociety,
  },
  난민: {
    conceptId: 'society.m3.intl-society.refugees',
    ...intlSociety,
  },
  '국제 분쟁의 원인': {
    conceptId: 'society.m3.intl-society.conflict',
    ...intlSociety,
  },
  '평화를 위한 노력': {
    conceptId: 'society.m3.intl-society.peace',
    ...intlSociety,
  },
  '지구촌 문제': {
    conceptId: 'society.m3.intl-society.global-issues',
    ...intlSociety,
  },
  '지속 가능한 발전': {
    conceptId: 'society.m3.intl-society.sustainable',
    ...intlSociety,
    misconception:
      '지속 가능한 발전은 환경을 지키는 일만 뜻한다고 생각하기 쉽지만, 경제 성장과 사회 통합도 함께 고려한다.',
  },
  '문화의 다양성': {
    conceptId: 'society.m3.intl-society.cultural-diversity',
    ...intlSociety,
  },
  '국제 사회와 한국': {
    conceptId: 'society.m3.intl-society.korea',
    ...intlSociety,
  },
  '세계 시민': {
    conceptId: 'society.m3.intl-society.global-citizen',
    ...intlSociety,
    misconception:
      '세계 시민은 국적을 포기하는 것이라고 생각하기 쉽지만, 자기 나라의 시민으로서 지구촌 문제에도 참여하는 사람이다.',
  },
  '사회 변동이란': {
    conceptId: 'society.m3.social-change.definition',
    ...socialChange,
  },
  '산업화와 도시화': {
    conceptId: 'society.m3.social-change.industrialization',
    ...socialChange,
  },
  '정보화 사회': {
    conceptId: 'society.m3.social-change.information',
    ...socialChange,
  },
  세계화: {
    conceptId: 'society.m3.social-change.globalization',
    ...socialChange,
  },
  '저출산과 고령화': {
    conceptId: 'society.m3.social-change.population',
    ...socialChange,
  },
  '다문화 사회': {
    conceptId: 'society.m3.social-change.multicultural',
    ...socialChange,
  },
  '사회 변동과 갈등': {
    conceptId: 'society.m3.social-change.conflict',
    ...socialChange,
  },
  '세대와 문화': {
    conceptId: 'society.m3.social-change.generation',
    ...socialChange,
  },
  '과학 기술과 사회': {
    conceptId: 'society.m3.social-change.technology',
    ...socialChange,
  },
  '대중 매체와 사회': {
    conceptId: 'society.m3.social-change.mass-media',
    ...socialChange,
  },
  '민주 시민의 자질': {
    conceptId: 'society.m3.civic.qualities',
    ...civic,
  },
  '시민의 권리와 의무': {
    conceptId: 'society.m3.civic.rights-duties',
    ...civic,
  },
  '정치 참여': {
    conceptId: 'society.m3.civic.participation',
    ...civic,
  },
  '선거와 투표': {
    conceptId: 'society.m3.civic.election',
    ...civic,
  },
  '여론과 공론장': {
    conceptId: 'society.m3.civic.public-opinion',
    ...civic,
  },
  '시민 단체': {
    conceptId: 'society.m3.civic.ngo',
    ...civic,
  },
  자원봉사: {
    conceptId: 'society.m3.civic.volunteering',
    ...civic,
  },
  '지방 자치': {
    conceptId: 'society.m3.civic.local-autonomy',
    ...civic,
  },
  '주민 참여': {
    conceptId: 'society.m3.civic.local-participation',
    ...civic,
  },
  '디지털 시민': {
    conceptId: 'society.m3.civic.digital',
    ...civic,
  },
  '분단의 시작': {
    conceptId: 'society.m3.unification.division',
    ...unification,
  },
  '남북 관계의 변화': {
    conceptId: 'society.m3.unification.relations',
    ...unification,
  },
  '북한 사회의 이해': {
    conceptId: 'society.m3.unification.north-korea',
    ...unification,
  },
  '통일의 필요성': {
    conceptId: 'society.m3.unification.need',
    ...unification,
  },
  '통일을 위한 노력': {
    conceptId: 'society.m3.unification.efforts',
    ...unification,
  },
  '평화 공존의 미래': {
    conceptId: 'society.m3.unification.peaceful-coexistence',
    ...unification,
  },

  // ── 국어 ──────────────────────────────────────────────
  '음운의 개념': {
    conceptId: 'korean.m3.phonology.phoneme',
    ...phonology,
    misconception:
      '음운은 글자와 같다고 생각하기 쉽지만, 음운은 뜻을 구별하는 소리이므로 표기와 다를 수 있다.',
  },
  '음운 변동과 교체': {
    conceptId: 'korean.m3.phonology.alternation',
    ...phonology,
  },
  탈락: {
    conceptId: 'korean.m3.phonology.deletion',
    ...phonology,
  },
  첨가: {
    conceptId: 'korean.m3.phonology.insertion',
    ...phonology,
  },
  축약: {
    conceptId: 'korean.m3.phonology.contraction',
    ...phonology,
  },
  '표준 발음법': {
    conceptId: 'korean.m3.phonology.standard-pronunciation',
    ...phonology,
  },
  '문장의 짜임': {
    conceptId: 'korean.m3.sentence.structure',
    ...sentence,
  },
  '이어진 문장': {
    conceptId: 'korean.m3.sentence.compound',
    ...sentence,
  },
  '안은 문장': {
    conceptId: 'korean.m3.sentence.embedded',
    ...sentence,
  },
  '높임 표현': {
    conceptId: 'korean.m3.sentence.honorific',
    ...sentence,
  },
  '시간 표현': {
    conceptId: 'korean.m3.sentence.tense',
    ...sentence,
  },
  '피동과 사동': {
    conceptId: 'korean.m3.sentence.passive-causative',
    ...sentence,
  },
  '부정 표현': {
    conceptId: 'korean.m3.sentence.negation',
    ...sentence,
  },
  '어휘의 양상': {
    conceptId: 'korean.m3.sentence.vocabulary',
    ...sentence,
  },
  '한글 맞춤법 원리': {
    conceptId: 'korean.m3.spelling.principles',
    ...spelling,
  },
  띄어쓰기: {
    conceptId: 'korean.m3.spelling.spacing',
    ...spelling,
  },
  '문학의 갈래': {
    conceptId: 'korean.m3.literature.genres',
    ...literature,
  },
  '시의 비유': {
    conceptId: 'korean.m3.literature.metaphor',
    ...literature,
  },
  '시의 운율': {
    conceptId: 'korean.m3.literature.rhythm',
    ...literature,
  },
  '시의 이미지': {
    conceptId: 'korean.m3.literature.imagery',
    ...literature,
  },
  '소설의 구성': {
    conceptId: 'korean.m3.literature.plot',
    ...literature,
  },
  갈등: {
    conceptId: 'korean.m3.literature.conflict',
    ...literature,
  },
  시점: {
    conceptId: 'korean.m3.literature.point-of-view',
    ...literature,
  },
  희곡: {
    conceptId: 'korean.m3.literature.drama',
    ...literature,
  },
  수필: {
    conceptId: 'korean.m3.literature.essay',
    ...literature,
  },
  '고전 시가': {
    conceptId: 'korean.m3.literature.classical-poetry',
    ...literature,
  },
  '고전 소설': {
    conceptId: 'korean.m3.literature.classical-novel',
    ...literature,
  },
  '문학과 사회': {
    conceptId: 'korean.m3.literature.society',
    ...literature,
  },
  '작품 감상 방법': {
    conceptId: 'korean.m3.literature.appreciation',
    ...literature,
  },
  논증이란: {
    conceptId: 'korean.m3.argument.definition',
    ...argument,
  },
  '주장과 근거': {
    conceptId: 'korean.m3.argument.claim-evidence',
    ...argument,
  },
  '연역적 논증': {
    conceptId: 'korean.m3.argument.deductive',
    ...argument,
    misconception:
      '연역 논증은 전제 없이도 결론을 보장한다고 생각하기 쉽지만, 전제가 참이고 형식이 타당해야 결론이 참이 된다.',
  },
  '귀납적 논증': {
    conceptId: 'korean.m3.argument.inductive',
    ...argument,
  },
  '유비 논증': {
    conceptId: 'korean.m3.argument.analogy',
    ...argument,
  },
  '논증의 타당성': {
    conceptId: 'korean.m3.argument.validity',
    ...argument,
  },
  '성급한 일반화': {
    conceptId: 'korean.m3.argument.hasty-generalization',
    ...argument,
  },
  '인신 공격': {
    conceptId: 'korean.m3.argument.ad-hominem',
    ...argument,
  },
  '순환 논증': {
    conceptId: 'korean.m3.argument.circular',
    ...argument,
  },
  '반론과 재반론': {
    conceptId: 'korean.m3.argument.rebuttal',
    ...argument,
  },
  '토론의 절차': {
    conceptId: 'korean.m3.argument.debate',
    ...argument,
  },
  '매체의 종류': {
    conceptId: 'korean.m3.media.types',
    ...media,
  },
  '매체 자료의 신뢰성': {
    conceptId: 'korean.m3.media.credibility',
    ...media,
  },
  '정보의 출처 확인': {
    conceptId: 'korean.m3.media.source-check',
    ...media,
  },
  '광고의 설득 전략': {
    conceptId: 'korean.m3.media.advertising',
    ...media,
  },
  '허위 정보': {
    conceptId: 'korean.m3.media.disinformation',
    ...media,
  },
  '뉴스의 공정성': {
    conceptId: 'korean.m3.media.fairness',
    ...media,
  },
  '미디어 리터러시': {
    conceptId: 'korean.m3.media.literacy',
    ...media,
  },
  '쓰기 과정': {
    conceptId: 'korean.m3.writing.process',
    ...writing,
  },
  '개요 작성': {
    conceptId: 'korean.m3.writing.outline',
    ...writing,
  },
  고쳐쓰기: {
    conceptId: 'korean.m3.writing.revision',
    ...writing,
  },
  '설명하는 글': {
    conceptId: 'korean.m3.writing.explanation',
    ...writing,
  },
  '설득하는 글': {
    conceptId: 'korean.m3.writing.persuasion',
    ...writing,
  },

  // ── 수학 ──────────────────────────────────────────────
  '제곱근의 뜻': {
    conceptId: 'math.m3.radicals.definition',
    ...radicals,
    misconception:
      '제곱근과 근호를 같은 것이라고 생각하기 쉽지만, 9의 제곱근은 3과 -3이고 √9는 3이다.',
  },
  '제곱근의 성질': {
    conceptId: 'math.m3.radicals.properties',
    ...radicals,
  },
  '무리수와 실수': {
    conceptId: 'math.m3.radicals.irrational',
    ...radicals,
  },
  '근호가 있는 식의 계산': {
    conceptId: 'math.m3.radicals.calculation',
    ...radicals,
  },
  '다항식의 곱셈': {
    conceptId: 'math.m3.factoring.multiplication',
    ...factoring,
  },
  '곱셈 공식의 활용': {
    conceptId: 'math.m3.factoring.formulas',
    ...factoring,
  },
  인수분해: {
    conceptId: 'math.m3.factoring.definition',
    ...factoring,
  },
  '인수분해 공식': {
    conceptId: 'math.m3.factoring.formula-application',
    ...factoring,
  },
  '인수분해의 활용': {
    conceptId: 'math.m3.factoring.uses',
    ...factoring,
  },
  '이차방정식의 뜻': {
    conceptId: 'math.m3.quadratic.definition',
    ...quadratic,
  },
  '인수분해를 이용한 풀이': {
    conceptId: 'math.m3.quadratic.factoring',
    ...quadratic,
  },
  '완전제곱식을 이용한 풀이': {
    conceptId: 'math.m3.quadratic.completing-square',
    ...quadratic,
  },
  '근의 공식': {
    conceptId: 'math.m3.quadratic.formula',
    ...quadratic,
  },
  '근의 개수': {
    conceptId: 'math.m3.quadratic.discriminant',
    ...quadratic,
    misconception: '판별식이 0이면 근이 없다고 생각하기 쉽지만, 중근 하나를 갖는다.',
  },
  '이차방정식의 활용': {
    conceptId: 'math.m3.quadratic.applications',
    ...quadratic,
  },
  '두 근의 합과 곱': {
    conceptId: 'math.m3.quadratic.roots-relation',
    ...quadratic,
  },
  '이차함수의 뜻': {
    conceptId: 'math.m3.quadratic-function.definition',
    ...quadraticFunction,
  },
  '이차함수 그래프의 성질': {
    conceptId: 'math.m3.quadratic-function.graph',
    ...quadraticFunction,
  },
  '그래프의 평행이동': {
    conceptId: 'math.m3.quadratic-function.translation',
    ...quadraticFunction,
  },
  '이차함수의 표준형': {
    conceptId: 'math.m3.quadratic-function.standard-form',
    ...quadraticFunction,
  },
  '최댓값과 최솟값': {
    conceptId: 'math.m3.quadratic-function.extremum',
    ...quadraticFunction,
  },
  '이차함수의 활용': {
    conceptId: 'math.m3.quadratic-function.applications',
    ...quadraticFunction,
  },
  '삼각비의 뜻': {
    conceptId: 'math.m3.trig.definition',
    ...trig,
  },
  '특수각의 삼각비': {
    conceptId: 'math.m3.trig.special-angles',
    ...trig,
  },
  '삼각비의 활용과 높이': {
    conceptId: 'math.m3.trig.height',
    ...trig,
  },
  '삼각비의 활용과 거리': {
    conceptId: 'math.m3.trig.distance',
    ...trig,
  },
  원주각: {
    conceptId: 'math.m3.circle.inscribed-angle',
    ...circle,
  },
  '원에 내접하는 사각형': {
    conceptId: 'math.m3.circle.cyclic-quadrilateral',
    ...circle,
  },
  '접선과 현': {
    conceptId: 'math.m3.circle.tangent-chord',
    ...circle,
  },
  대푯값: {
    conceptId: 'math.m3.statistics.representative',
    ...statistics,
  },
  산포도: {
    conceptId: 'math.m3.statistics.dispersion',
    ...statistics,
  },
  상관관계: {
    conceptId: 'math.m3.statistics.correlation',
    ...statistics,
    misconception:
      '상관관계가 있으면 한쪽이 다른 쪽의 원인이라고 생각하기 쉽지만, 상관은 인과 관계를 뜻하지 않는다.',
  },
  '자료의 해석': {
    conceptId: 'math.m3.statistics.interpretation',
    ...statistics,
  },
  '통계로 세상 읽기': {
    conceptId: 'math.m3.statistics.literacy',
    ...statistics,
  },
  '수학으로 문제 해결하기': {
    conceptId: 'math.m3.statistics.problem-solving',
    ...statistics,
  },

  // ── 생활(목요일) ───────────────────────────────────────
  '용돈 관리': {
    conceptId: 'life.m3.economy.allowance',
    ...lifeEconomy,
  },
  '신용 카드와 체크 카드': {
    conceptId: 'life.m3.economy.cards',
    ...lifeEconomy,
  },
  '이자와 예금': {
    conceptId: 'life.m3.economy.interest',
    ...lifeEconomy,
  },
  '할인과 정가': {
    conceptId: 'life.m3.economy.discount',
    ...lifeEconomy,
    misconception:
      '20퍼센트 할인을 두 번 하면 40퍼센트 할인이라고 생각하기 쉽지만, 0.8을 두 번 곱해 36퍼센트 할인이다.',
  },
  부가세: {
    conceptId: 'life.m3.economy.vat',
    ...lifeEconomy,
  },
  '전기 요금': {
    conceptId: 'life.m3.economy.electricity-bill',
    ...lifeEconomy,
  },
  교통카드: {
    conceptId: 'life.m3.economy.transit-card',
    ...lifeEconomy,
  },
  '지도 축척': {
    conceptId: 'life.m3.math.map-scale',
    ...lifeMath,
  },
  '요리와 비율': {
    conceptId: 'life.m3.math.recipe-ratio',
    ...lifeMath,
  },
  '영양 성분표': {
    conceptId: 'life.m3.math.nutrition-label',
    ...lifeMath,
  },
  '수면 시간': {
    conceptId: 'life.m3.health.sleep',
    ...lifeHealth,
  },
  '운동과 심박수': {
    conceptId: 'life.m3.health.heart-rate',
    ...lifeHealth,
  },
  '약 복용': {
    conceptId: 'life.m3.health.medication',
    ...lifeHealth,
  },
  '응급 처치': {
    conceptId: 'life.m3.health.first-aid',
    ...lifeHealth,
  },
  '화재 대피': {
    conceptId: 'life.m3.health.fire-evacuation',
    ...lifeHealth,
  },
  '지진 대피': {
    conceptId: 'life.m3.health.earthquake',
    ...lifeHealth,
  },
  '건강한 생활 습관': {
    conceptId: 'life.m3.health.healthy-habits',
    ...lifeHealth,
  },

  // ── 역사 ──────────────────────────────────────────────
  '조선 후기 사회의 변화': {
    conceptId: 'history.m3.late-joseon.social-change',
    ...lateJoseon,
  },
  '실학의 등장': {
    conceptId: 'history.m3.late-joseon.silhak',
    ...lateJoseon,
  },
  '실학자들의 생각': {
    conceptId: 'history.m3.late-joseon.silhak-scholars',
    ...lateJoseon,
  },
  '상공업의 발달': {
    conceptId: 'history.m3.late-joseon.commerce',
    ...lateJoseon,
  },
  '서민 문화의 발달': {
    conceptId: 'history.m3.late-joseon.popular-culture',
    ...lateJoseon,
  },
  '수취 체제의 개편': {
    conceptId: 'history.m3.late-joseon.taxation',
    ...lateJoseon,
  },
  '세도 정치': {
    conceptId: 'history.m3.late-joseon.power-politics',
    ...lateJoseon,
    misconception:
      '세도 정치는 왕이 직접 권력을 행사한 정치라고 생각하기 쉽지만, 소수 외척 가문이 권력을 독점한 정치다.',
  },
  '농민 봉기': {
    conceptId: 'history.m3.late-joseon.peasant-uprising',
    ...lateJoseon,
  },
  '서학과 동학': {
    conceptId: 'history.m3.late-joseon.new-religions',
    ...lateJoseon,
  },
  '19세기 국제 정세': {
    conceptId: 'history.m3.opening.world-order',
    ...opening,
  },
  '흥선대원군의 개혁': {
    conceptId: 'history.m3.opening.regent-reform',
    ...opening,
  },
  '강화도 조약': {
    conceptId: 'history.m3.opening.ganghwa',
    ...opening,
    misconception:
      '강화도 조약을 대등한 조약이라고 생각하기 쉽지만, 부산항 개항과 치외법권을 담은 불평등 조약이다.',
  },
  '개화 정책': {
    conceptId: 'history.m3.opening.enlightenment-policy',
    ...opening,
  },
  임오군란: {
    conceptId: 'history.m3.opening.imo',
    ...opening,
  },
  갑신정변: {
    conceptId: 'history.m3.opening.gapsin',
    ...opening,
  },
  '동학 농민 운동': {
    conceptId: 'history.m3.opening.donghak',
    ...opening,
  },
  갑오개혁: {
    conceptId: 'history.m3.opening.gabo',
    ...opening,
  },
  '을미사변과 아관파천': {
    conceptId: 'history.m3.opening.eulmi',
    ...opening,
  },
  독립협회: {
    conceptId: 'history.m3.opening.independence-club',
    ...opening,
  },
  대한제국: {
    conceptId: 'history.m3.opening.empire',
    ...opening,
  },
  '을사늑약과 국권 침탈': {
    conceptId: 'history.m3.opening.eulsa',
    ...opening,
  },
  '항일 의병': {
    conceptId: 'history.m3.resistance.righteous-army',
    ...resistance,
  },
  '애국 계몽 운동': {
    conceptId: 'history.m3.resistance.enlightenment',
    ...resistance,
  },
  '1910년대 무단 통치': {
    conceptId: 'history.m3.colonial.1910s',
    ...colonial,
  },
  '3·1 운동': {
    conceptId: 'history.m3.colonial.march-first',
    ...colonial,
  },
  '대한민국 임시 정부': {
    conceptId: 'history.m3.colonial.provisional-government',
    ...colonial,
  },
  '1920년대 문화 통치': {
    conceptId: 'history.m3.colonial.1920s',
    ...colonial,
  },
  '의열단과 한인애국단': {
    conceptId: 'history.m3.colonial.armed-acts',
    ...colonial,
  },
  '1930년대 민족 말살 통치': {
    conceptId: 'history.m3.colonial.1930s',
    ...colonial,
  },
  '실력 양성 운동': {
    conceptId: 'history.m3.colonial.capacity-building',
    ...colonial,
  },
  '무장 독립 투쟁': {
    conceptId: 'history.m3.colonial.armed-struggle',
    ...colonial,
  },
  광복: {
    conceptId: 'history.m3.liberation.1945',
    ...liberation,
  },
  '분단과 정부 수립': {
    conceptId: 'history.m3.liberation.division',
    ...liberation,
  },
  '6·25 전쟁': {
    conceptId: 'history.m3.liberation.korean-war',
    ...liberation,
  },
  '전쟁의 영향': {
    conceptId: 'history.m3.liberation.war-impact',
    ...liberation,
  },
  '4·19 혁명': {
    conceptId: 'history.m3.democracy.april-19',
    ...democracy,
  },
  '5·16 군사 정변': {
    conceptId: 'history.m3.democracy.may-16',
    ...democracy,
  },
  '경제 개발': {
    conceptId: 'history.m3.democracy.economic-development',
    ...democracy,
  },
  '유신 체제': {
    conceptId: 'history.m3.democracy.yushin',
    ...democracy,
  },
  '5·18 민주화 운동': {
    conceptId: 'history.m3.democracy.may-18',
    ...democracy,
  },
  '6월 민주 항쟁': {
    conceptId: 'history.m3.democracy.june-struggle',
    ...democracy,
  },
  '노동 운동과 시민 사회': {
    conceptId: 'history.m3.democracy.labor',
    ...democracy,
  },
  '외환 위기': {
    conceptId: 'history.m3.democracy.imf-crisis',
    ...democracy,
  },
  '남북 관계': {
    conceptId: 'history.m3.democracy.inter-korean',
    ...democracy,
  },
  '디지털 시대의 생활': {
    conceptId: 'history.m3.democracy.digital-life',
    ...democracy,
  },
  '인구 구조의 변화': {
    conceptId: 'history.m3.modern.population',
    ...modern,
  },
  '이주민과 더불어 사는 사회': {
    conceptId: 'history.m3.modern.migrants',
    ...modern,
  },
  '풀뿌리 민주주의': {
    conceptId: 'history.m3.modern.grassroots',
    ...modern,
  },
  '시민 운동의 성장': {
    conceptId: 'history.m3.modern.civil-movement',
    ...modern,
  },
  '집회와 시민 참여': {
    conceptId: 'history.m3.modern.assembly',
    ...modern,
  },
  '현대 사회의 과제': {
    conceptId: 'history.m3.modern.challenges',
    ...modern,
  },
  '역사를 보는 눈': {
    conceptId: 'history.m3.modern.historical-perspective',
    ...modern,
  },
};
