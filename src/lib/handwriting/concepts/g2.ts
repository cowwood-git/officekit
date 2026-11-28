import type { ConceptMeta } from '../types';

/**
 * 초등 2학년 개념 메타데이터.
 *
 * - `conceptId`는 학년·과목을 넘어 같은 개념을 찾기 위한 안정적인 ID다.
 * - `unit`은 2022 개정 교육과정의 단원·영역 이름이다.
 * - `misconception`은 오해가 분명한 주제에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string): Omit<ConceptMeta, 'conceptId' | 'misconception'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} 2학년 · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const korean = (unit: string) => meta(unit, '국어');
const integrated = (unit: string) => meta(unit, '통합');
const story = (unit: string) => meta(unit, '이야기');
const math = (unit: string) => meta(unit, '수학');
const life = (unit: string) => meta(unit, '생활');

const batchim = korean('받침');
const sound = korean('소리와 표기');
const spacing = korean('띄어쓰기');
const honorific = korean('높임말');
const imitative = korean('흉내 말');
const spelling = korean('맞춤법');

const spring = integrated('봄');
const summer = integrated('여름');
const village = integrated('우리 마을');
const autumn = integrated('가을');
const winter = integrated('겨울');
const country = integrated('우리나라');

const folktale = story('전래동화');
const myth = story('신화와 전설');
const wisdom = story('옛이야기의 지혜');
const aesop = story('이솝 우화');

const numbers = math('세 자리 수');
const addsub = math('덧셈과 뺄셈');
const multiply = math('곱셈구구');
const shapes = math('도형');
const measure = math('측정');
const data = math('규칙성과 자료');

const self = life('스스로 하는 생활');
const health = life('건강한 생활');
const safety = life('안전한 생활');
const manners = life('예절과 배려');
const environment = life('환경과 이웃');
const money = life('돈과 재어 보기');

export const G2_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  '받침이 하는 일': {
    conceptId: 'korean.g2.batchim.role',
    ...batchim,
  },
  '받침이 있는 낱말': {
    conceptId: 'korean.g2.batchim.with-final',
    ...batchim,
  },
  '받침이 없는 낱말': {
    conceptId: 'korean.g2.batchim.no-final',
    ...batchim,
  },
  '받침 소리의 규칙': {
    conceptId: 'korean.g2.batchim.final-sound',
    ...batchim,
    misconception:
      '받침은 적힌 글자 그대로 소리 나는 것이라고 생각하기 쉽지만, 뒤에 오는 소리에 따라 ㄴ·ㅁ·ㅇ으로 바뀌기도 한다.',
  },
  겹받침이란: {
    conceptId: 'korean.g2.batchim.double-final',
    ...batchim,
  },
  '겹받침 ㄺ': {
    conceptId: 'korean.g2.batchim.double-final-lg',
    ...batchim,
    misconception:
      '겹받침 ㄺ은 언제나 ㄹ과 ㄱ을 다 발음한다고 생각하기 쉽지만, 닭처럼 ㄱ 소리만 나는 낱말도 있다.',
  },
  '겹받침 ㄼ': {
    conceptId: 'korean.g2.batchim.double-final-lb',
    ...batchim,
  },
  '겹받침 ㄻ': {
    conceptId: 'korean.g2.batchim.double-final-lm',
    ...batchim,
  },
  '겹받침 ㄵ': {
    conceptId: 'korean.g2.batchim.double-final-nj',
    ...batchim,
  },
  '겹받침 ㄶ': {
    conceptId: 'korean.g2.batchim.double-final-nh',
    ...batchim,
  },
  '겹받침 ㅄ': {
    conceptId: 'korean.g2.batchim.double-final-bs',
    ...batchim,
  },
  '겹받침 ㄳ': {
    conceptId: 'korean.g2.batchim.double-final-gs',
    ...batchim,
  },
  '소리와 표기가 다른 말': {
    conceptId: 'korean.g2.sound.sound-vs-spelling',
    ...sound,
  },
  '낮과 낫과 낯': {
    conceptId: 'korean.g2.sound.nat-homophones',
    ...sound,
  },
  '꽃과 꼬치': {
    conceptId: 'korean.g2.sound.kkot',
    ...sound,
  },
  '된소리로 나는 말': {
    conceptId: 'korean.g2.sound.fortis',
    ...sound,
  },
  'ㄴ 소리가 더나는 말': {
    conceptId: 'korean.g2.sound.n-insertion',
    ...sound,
  },
  'ㅎ이 약해지는 말': {
    conceptId: 'korean.g2.sound.h-weakening',
    ...sound,
  },
  '거센소리로 나는 말': {
    conceptId: 'korean.g2.sound.aspirated',
    ...sound,
  },
  '예와 에': {
    conceptId: 'korean.g2.sound.ye-e',
    ...sound,
  },
  '외와 웨': {
    conceptId: 'korean.g2.sound.oe-we',
    ...sound,
  },
  '겹모음 ㅢ': {
    conceptId: 'korean.g2.sound.ui',
    ...sound,
  },
  '쌍시옷 받침': {
    conceptId: 'korean.g2.sound.ssang-siot',
    ...sound,
  },
  'ㄷ으로 나는 받침': {
    conceptId: 'korean.g2.sound.final-d',
    ...sound,
  },
  띄어쓰기란: {
    conceptId: 'korean.g2.spacing.what',
    ...spacing,
  },
  '조사는 붙여 써요': {
    conceptId: 'korean.g2.spacing.particle',
    ...spacing,
    misconception: '조사도 낱말이니 띄어 써야 한다고 생각하기 쉽지만, 조사는 앞말에 붙여 쓴다.',
  },
  '것과 수 띄어쓰기': {
    conceptId: 'korean.g2.spacing.thing-number',
    ...spacing,
  },
  '단위 띄어쓰기': {
    conceptId: 'korean.g2.spacing.unit',
    ...spacing,
  },
  '수를 나타내는 말': {
    conceptId: 'korean.g2.spacing.numeral',
    ...spacing,
  },
  '안과 못': {
    conceptId: 'korean.g2.spacing.an-mot',
    ...spacing,
  },
  '이름과 호칭': {
    conceptId: 'korean.g2.spacing.name-title',
    ...spacing,
  },
  '문장 부호와 띄어쓰기': {
    conceptId: 'korean.g2.spacing.punctuation',
    ...spacing,
  },
  높임말이란: {
    conceptId: 'korean.g2.honorific.what',
    ...honorific,
    misconception:
      '높임말은 나이가 많은 사람에게만 쓰는 말이라고 생각하기 쉽지만, 손님이나 선생님처럼 존중하는 마음을 나타내야 할 사람에게도 쓴다.',
  },
  '드리다와 주다': {
    conceptId: 'korean.g2.honorific.deurida-juda',
    ...honorific,
  },
  '드시다와 먹다': {
    conceptId: 'korean.g2.honorific.deusida-meokda',
    ...honorific,
  },
  '계시다와 있다': {
    conceptId: 'korean.g2.honorific.gyesida-itda',
    ...honorific,
  },
  말씀하시다: {
    conceptId: 'korean.g2.honorific.malsseum',
    ...honorific,
  },
  주무시다: {
    conceptId: 'korean.g2.honorific.jumusi',
    ...honorific,
  },
  '성함과 이름': {
    conceptId: 'korean.g2.honorific.seongham',
    ...honorific,
  },
  '시를 넣는 높임': {
    conceptId: 'korean.g2.honorific.si',
    ...honorific,
  },
  '흉내 말이란': {
    conceptId: 'korean.g2.imitative.what',
    ...imitative,
  },
  '소리를 흉내 내는 말': {
    conceptId: 'korean.g2.imitative.sound',
    ...imitative,
  },
  '모양을 흉내 내는 말': {
    conceptId: 'korean.g2.imitative.shape',
    ...imitative,
  },
  '흉내 말의 재미': {
    conceptId: 'korean.g2.imitative.fun',
    ...imitative,
  },
  '돼와 되': {
    conceptId: 'korean.g2.spelling.dwae-doe',
    ...spelling,
    misconception:
      "'되'와 '돼'는 소리가 비슷해 아무렇게나 써도 된다고 생각하기 쉽지만, '돼'는 '되어'의 준말이라 '되어'로 바꿔 보면 구별된다.",
  },
  '이에요와 예요': {
    conceptId: 'korean.g2.spelling.ieyo-yeyo',
    ...spelling,
  },
  '왠지와 웬지': {
    conceptId: 'korean.g2.spelling.waenji-wenji',
    ...spelling,
  },
  '며칠과 몇일': {
    conceptId: 'korean.g2.spelling.myeochil',
    ...spelling,
  },
  '오랜만과 오랫만': {
    conceptId: 'korean.g2.spelling.oraenman',
    ...spelling,
  },
  '같이와 같히': {
    conceptId: 'korean.g2.spelling.gachi',
    ...spelling,
  },
  '틀리다와 다르다': {
    conceptId: 'korean.g2.spelling.teullida-dareuda',
    ...spelling,
  },
  '바른 글씨 습관': {
    conceptId: 'korean.g2.spelling.handwriting',
    ...spelling,
  },
  '봄이 오는 길목': {
    conceptId: 'integrated.g2.spring.arrival',
    ...spring,
  },
  '봄날의 날씨': {
    conceptId: 'integrated.g2.spring.weather',
    ...spring,
  },
  '봄에 피는 꽃': {
    conceptId: 'integrated.g2.spring.flowers',
    ...spring,
  },
  '봄나물과 새싹': {
    conceptId: 'integrated.g2.spring.greens',
    ...spring,
  },
  '봄에 하는 일': {
    conceptId: 'integrated.g2.spring.work',
    ...spring,
  },
  '봄의 곤충과 새': {
    conceptId: 'integrated.g2.spring.insects-birds',
    ...spring,
  },
  '여름이 오면': {
    conceptId: 'integrated.g2.summer.arrival',
    ...summer,
  },
  '여름 날씨': {
    conceptId: 'integrated.g2.summer.weather',
    ...summer,
    misconception:
      '여름이 더운 까닭은 지구가 태양에 가장 가까워지기 때문이라고 생각하기 쉽지만, 자전축이 기울어 햇빛이 오래 비치기 때문이다.',
  },
  장마철: {
    conceptId: 'integrated.g2.summer.rainy-season',
    ...summer,
  },
  '여름 과일': {
    conceptId: 'integrated.g2.summer.fruit',
    ...summer,
  },
  '여름 채소': {
    conceptId: 'integrated.g2.summer.vegetables',
    ...summer,
  },
  '여름 곤충': {
    conceptId: 'integrated.g2.summer.insects',
    ...summer,
  },
  '여름 숲과 나무': {
    conceptId: 'integrated.g2.summer.forest',
    ...summer,
  },
  '태풍과 더위': {
    conceptId: 'integrated.g2.summer.typhoon-heat',
    ...summer,
  },
  '우리 마을이란': {
    conceptId: 'integrated.g2.village.what',
    ...village,
  },
  '마을의 여러 곳': {
    conceptId: 'integrated.g2.village.places',
    ...village,
  },
  '마을 사람들': {
    conceptId: 'integrated.g2.village.people',
    ...village,
  },
  '마을의 가게': {
    conceptId: 'integrated.g2.village.shops',
    ...village,
  },
  '마을의 공공 기관': {
    conceptId: 'integrated.g2.village.public-office',
    ...village,
  },
  '마을의 자연': {
    conceptId: 'integrated.g2.village.nature',
    ...village,
  },
  '마을 지도': {
    conceptId: 'integrated.g2.village.map',
    ...village,
  },
  '우리 마을 자랑거리': {
    conceptId: 'integrated.g2.village.pride',
    ...village,
  },
  '마을의 문제와 해결': {
    conceptId: 'integrated.g2.village.problems',
    ...village,
  },
  '이웃과 인사': {
    conceptId: 'integrated.g2.village.greeting',
    ...village,
  },
  '마을 행사': {
    conceptId: 'integrated.g2.village.events',
    ...village,
  },
  '여름 방학 계획': {
    conceptId: 'integrated.g2.summer.vacation',
    ...summer,
  },
  '가을이 오면': {
    conceptId: 'integrated.g2.autumn.arrival',
    ...autumn,
  },
  '가을 날씨': {
    conceptId: 'integrated.g2.autumn.weather',
    ...autumn,
  },
  '가을 열매': {
    conceptId: 'integrated.g2.autumn.fruits',
    ...autumn,
  },
  '단풍과 낙엽': {
    conceptId: 'integrated.g2.autumn.leaves',
    ...autumn,
  },
  '추수와 농부': {
    conceptId: 'integrated.g2.autumn.harvest',
    ...autumn,
  },
  '가을 곤충과 새': {
    conceptId: 'integrated.g2.autumn.insects-birds',
    ...autumn,
  },
  '겨울이 오면': {
    conceptId: 'integrated.g2.winter.arrival',
    ...winter,
  },
  '겨울 날씨': {
    conceptId: 'integrated.g2.winter.weather',
    ...winter,
  },
  '겨울나기 준비': {
    conceptId: 'integrated.g2.winter.preparation',
    ...winter,
  },
  '겨울철 동물': {
    conceptId: 'integrated.g2.winter.animals',
    ...winter,
  },
  '눈과 얼음': {
    conceptId: 'integrated.g2.winter.snow-ice',
    ...winter,
  },
  '겨울 방학': {
    conceptId: 'integrated.g2.winter.vacation',
    ...winter,
  },
  우리나라란: {
    conceptId: 'integrated.g2.country.what',
    ...country,
  },
  '우리나라 지도': {
    conceptId: 'integrated.g2.country.map',
    ...country,
    misconception:
      '지도는 언제나 위쪽이 북쪽이라고 생각하기 쉽지만, 지도마다 방위표를 확인해야 한다.',
  },
  '우리나라 산과 강': {
    conceptId: 'integrated.g2.country.mountains-rivers',
    ...country,
  },
  '우리나라 사계절': {
    conceptId: 'integrated.g2.country.seasons',
    ...country,
  },
  '우리나라 명절': {
    conceptId: 'integrated.g2.country.holidays',
    ...country,
  },
  '우리나라 음식': {
    conceptId: 'integrated.g2.country.food',
    ...country,
  },
  '우리나라 놀이': {
    conceptId: 'integrated.g2.country.games',
    ...country,
  },
  '우리나라 상징': {
    conceptId: 'integrated.g2.country.symbols',
    ...country,
  },
  '우리나라 말과 글': {
    conceptId: 'integrated.g2.country.language',
    ...country,
  },
  '우리나라 자랑거리': {
    conceptId: 'integrated.g2.country.pride',
    ...country,
  },
  '이웃과 함께하기': {
    conceptId: 'integrated.g2.village.neighbors',
    ...village,
  },
  '이웃 돕기': {
    conceptId: 'integrated.g2.village.helping',
    ...village,
  },
  '함께 쓰는 공간': {
    conceptId: 'integrated.g2.village.shared-space',
    ...village,
  },
  '함께하는 마음': {
    conceptId: 'integrated.g2.village.caring',
    ...village,
  },
  '해와 달이 된 오누이': {
    conceptId: 'story.g2.folktale.sun-moon',
    ...folktale,
  },
  '흥부와 놀부': {
    conceptId: 'story.g2.folktale.heungbu-nolbu',
    ...folktale,
  },
  콩쥐팥쥐: {
    conceptId: 'story.g2.folktale.kongjwi-patjwi',
    ...folktale,
  },
  '금도끼 은도끼': {
    conceptId: 'story.g2.folktale.golden-axe',
    ...folktale,
  },
  심청전: {
    conceptId: 'story.g2.folktale.simcheong',
    ...folktale,
  },
  장화홍련전: {
    conceptId: 'story.g2.folktale.janghwa-hongryeon',
    ...folktale,
  },
  '선녀와 나무꾼': {
    conceptId: 'story.g2.folktale.fairy-woodcutter',
    ...folktale,
  },
  '도깨비 감투': {
    conceptId: 'story.g2.folktale.dokkaebi-hat',
    ...folktale,
  },
  '호랑이와 곶감': {
    conceptId: 'story.g2.folktale.tiger-persimmon',
    ...folktale,
  },
  '토끼의 간': {
    conceptId: 'story.g2.folktale.rabbit-liver',
    ...folktale,
  },
  '우렁 각시': {
    conceptId: 'story.g2.folktale.snail-bride',
    ...folktale,
  },
  '은혜 갚은 까치': {
    conceptId: 'story.g2.folktale.magpie',
    ...folktale,
  },
  '의좋은 형제': {
    conceptId: 'story.g2.folktale.good-brothers',
    ...folktale,
  },
  '팥죽 할멈과 호랑이': {
    conceptId: 'story.g2.folktale.redbean-tiger',
    ...folktale,
  },
  '삼년 고개': {
    conceptId: 'story.g2.folktale.three-year-hill',
    ...folktale,
  },
  '청개구리 이야기': {
    conceptId: 'story.g2.folktale.frog',
    ...folktale,
  },
  '혹부리 영감': {
    conceptId: 'story.g2.folktale.lump-grandpa',
    ...folktale,
  },
  '견우와 직녀': {
    conceptId: 'story.g2.myth.gyeonu-jiknyeo',
    ...myth,
  },
  '단군 이야기': {
    conceptId: 'story.g2.myth.dangun',
    ...myth,
  },
  '주몽 이야기': {
    conceptId: 'story.g2.myth.jumong',
    ...myth,
  },
  '방귀쟁이 며느리': {
    conceptId: 'story.g2.wisdom.farting-bride',
    ...wisdom,
  },
  '봉이 김선달': {
    conceptId: 'story.g2.wisdom.bongi-kim',
    ...wisdom,
  },
  '거울을 처음 본 사람': {
    conceptId: 'story.g2.wisdom.first-mirror',
    ...wisdom,
  },
  '소금 장수와 맷돌': {
    conceptId: 'story.g2.wisdom.salt-millstone',
    ...wisdom,
  },
  '쥐의 혼인': {
    conceptId: 'story.g2.wisdom.mouse-marriage',
    ...wisdom,
  },
  '호랑이 형님': {
    conceptId: 'story.g2.wisdom.tiger-brother',
    ...wisdom,
  },
  '개미와 베짱이': {
    conceptId: 'story.g2.aesop.ant-grasshopper',
    ...aesop,
  },
  '토끼와 거북이': {
    conceptId: 'story.g2.aesop.hare-tortoise',
    ...aesop,
    misconception:
      '거북이가 토끼를 이긴 것을 실제 달리기 속도로 이해하기 쉽지만, 이 이야기는 꾸준함의 가치를 전하는 우화다.',
  },
  '양치기 소년': {
    conceptId: 'story.g2.aesop.boy-wolf',
    ...aesop,
  },
  '사자와 생쥐': {
    conceptId: 'story.g2.aesop.lion-mouse',
    ...aesop,
  },
  '여우와 두루미': {
    conceptId: 'story.g2.aesop.fox-crane',
    ...aesop,
  },
  '시골 쥐와 도시 쥐': {
    conceptId: 'story.g2.aesop.country-city-mouse',
    ...aesop,
  },
  '황금알을 낳는 거위': {
    conceptId: 'story.g2.aesop.golden-egg',
    ...aesop,
  },
  '북풍과 태양': {
    conceptId: 'story.g2.aesop.north-wind-sun',
    ...aesop,
  },
  '개와 그림자': {
    conceptId: 'story.g2.aesop.dog-shadow',
    ...aesop,
  },
  '여우와 포도': {
    conceptId: 'story.g2.aesop.fox-grapes',
    ...aesop,
  },
  '사슴의 뿔과 다리': {
    conceptId: 'story.g2.aesop.deer-antlers',
    ...aesop,
  },
  '고양이 목에 방울': {
    conceptId: 'story.g2.aesop.cat-bell',
    ...aesop,
  },
  '두 마리 염소': {
    conceptId: 'story.g2.aesop.two-goats',
    ...aesop,
  },
  '까마귀와 물병': {
    conceptId: 'story.g2.aesop.crow-pitcher',
    ...aesop,
  },
  '농부와 아들들': {
    conceptId: 'story.g2.aesop.farmer-sons',
    ...aesop,
  },
  '우물 안 개구리': {
    conceptId: 'story.g2.aesop.well-frog',
    ...aesop,
  },
  '여우와 까마귀': {
    conceptId: 'story.g2.aesop.fox-crow',
    ...aesop,
  },
  '늑대와 두루미': {
    conceptId: 'story.g2.aesop.wolf-crane',
    ...aesop,
  },
  '사자 가죽을 쓴 나귀': {
    conceptId: 'story.g2.aesop.donkey-lion-skin',
    ...aesop,
  },
  '우유통에 빠진 개구리': {
    conceptId: 'story.g2.aesop.frog-milk',
    ...aesop,
  },
  '당나귀와 소금 자루': {
    conceptId: 'story.g2.aesop.donkey-salt',
    ...aesop,
  },
  '우물에 빠진 여우': {
    conceptId: 'story.g2.aesop.fox-well',
    ...aesop,
  },
  '황소와 개구리': {
    conceptId: 'story.g2.aesop.bull-frog',
    ...aesop,
  },
  '박쥐의 지혜': {
    conceptId: 'story.g2.aesop.bat',
    ...aesop,
  },
  '사자와 모기': {
    conceptId: 'story.g2.aesop.lion-mosquito',
    ...aesop,
  },
  '참나무와 갈대': {
    conceptId: 'story.g2.aesop.oak-reed',
    ...aesop,
  },
  '스스로 하는 아침': {
    conceptId: 'life.g2.self.morning',
    ...self,
  },
  '혼자 옷 입기': {
    conceptId: 'life.g2.self.dressing',
    ...self,
  },
  '가방 스스로 싸기': {
    conceptId: 'life.g2.self.bag',
    ...self,
  },
  '숙제 먼저 하기': {
    conceptId: 'life.g2.self.homework',
    ...self,
  },
  '정리 정돈': {
    conceptId: 'life.g2.self.organizing',
    ...self,
  },
  '책상 정리': {
    conceptId: 'life.g2.self.desk',
    ...self,
  },
  '방 정리하기': {
    conceptId: 'life.g2.self.room',
    ...self,
  },
  '물건 아껴 쓰기': {
    conceptId: 'life.g2.self.saving-things',
    ...self,
  },
  '시간 약속 지키기': {
    conceptId: 'life.g2.self.time-promise',
    ...self,
  },
  '하루 계획 세우기': {
    conceptId: 'life.g2.self.daily-plan',
    ...self,
  },
  '손 씻는 습관': {
    conceptId: 'life.g2.health.handwashing-routine',
    ...health,
    misconception:
      '눈에 보이는 때가 없으면 손을 씻지 않아도 된다고 생각하기 쉽지만, 눈에 보이지 않는 세균이 있어 비누로 씻어야 한다.',
  },
  '이 닦기': {
    conceptId: 'life.g2.health.brushing-teeth',
    ...health,
  },
  '머리 감기': {
    conceptId: 'life.g2.health.hair-wash',
    ...health,
  },
  '깨끗한 옷': {
    conceptId: 'life.g2.health.clean-clothes',
    ...health,
  },
  '바른 자세로 앉기': {
    conceptId: 'life.g2.health.posture',
    ...health,
  },
  '바른 식사': {
    conceptId: 'life.g2.health.table-manners',
    ...health,
  },
  '골고루 먹기': {
    conceptId: 'life.g2.health.balanced-diet',
    ...health,
  },
  '물 마시기': {
    conceptId: 'life.g2.health.water',
    ...health,
  },
  '잠 잘 자기': {
    conceptId: 'life.g2.health.sleep',
    ...health,
  },
  운동하기: {
    conceptId: 'life.g2.health.exercise',
    ...health,
  },
  '횡단보도 안전': {
    conceptId: 'life.g2.safety.crosswalk',
    ...safety,
  },
  '자전거 안전': {
    conceptId: 'life.g2.safety.bicycle',
    ...safety,
  },
  '차 안 안전': {
    conceptId: 'life.g2.safety.car',
    ...safety,
  },
  '물놀이 안전': {
    conceptId: 'life.g2.safety.water-play',
    ...safety,
  },
  불조심: {
    conceptId: 'life.g2.safety.fire',
    ...safety,
  },
  '낯선 사람 조심': {
    conceptId: 'life.g2.safety.stranger',
    ...safety,
  },
  '인사 예절': {
    conceptId: 'life.g2.manners.greeting',
    ...manners,
  },
  '공손한 말': {
    conceptId: 'life.g2.manners.polite-speech',
    ...manners,
  },
  '물건을 두 손으로': {
    conceptId: 'life.g2.manners.both-hands',
    ...manners,
  },
  '식사 예절': {
    conceptId: 'life.g2.manners.dining',
    ...manners,
  },
  '전화 예절': {
    conceptId: 'life.g2.manners.phone',
    ...manners,
  },
  '친구 사이 예절': {
    conceptId: 'life.g2.manners.friends',
    ...manners,
  },
  양보하기: {
    conceptId: 'life.g2.manners.yielding',
    ...manners,
  },
  '고마움 표현': {
    conceptId: 'life.g2.manners.thanks',
    ...manners,
  },
  사과하기: {
    conceptId: 'life.g2.manners.apology',
    ...manners,
  },
  '약속 지키기': {
    conceptId: 'life.g2.manners.promise',
    ...manners,
  },
  '편지 예절': {
    conceptId: 'life.g2.manners.letter',
    ...manners,
  },
  '공공장소 예절': {
    conceptId: 'life.g2.manners.public-place',
    ...manners,
  },
  '도서관 예절': {
    conceptId: 'life.g2.manners.library',
    ...manners,
  },
  '대중교통 예절': {
    conceptId: 'life.g2.manners.transit',
    ...manners,
  },
  '환경 보호란': {
    conceptId: 'life.g2.environment.protection',
    ...environment,
  },
  분리배출: {
    conceptId: 'life.g2.environment.recycling',
    ...environment,
    misconception:
      '재활용품은 아무 봉투에나 담아 버려도 된다고 생각하기 쉽지만, 내용물을 비우고 헹군 뒤 종류별로 나누어 버려야 한다.',
  },
  '물 절약': {
    conceptId: 'life.g2.environment.water-saving',
    ...environment,
  },
  '전기 절약': {
    conceptId: 'life.g2.environment.electricity-saving',
    ...environment,
  },
  '종이 아껴 쓰기': {
    conceptId: 'life.g2.environment.paper-saving',
    ...environment,
  },
  '일회용품 줄이기': {
    conceptId: 'life.g2.environment.disposable',
    ...environment,
  },
  '텃밭 가꾸기': {
    conceptId: 'life.g2.environment.garden',
    ...environment,
  },
  '동물과 식물 돌보기': {
    conceptId: 'life.g2.environment.animals-plants',
    ...environment,
  },
  '겨울 안전': {
    conceptId: 'life.g2.safety.winter',
    ...safety,
  },
  '미세먼지와 마스크': {
    conceptId: 'life.g2.safety.fine-dust',
    ...safety,
  },
  '이웃과 나누기': {
    conceptId: 'life.g2.environment.sharing',
    ...environment,
  },
  '1년 돌아보기': {
    conceptId: 'life.g2.environment.year-review',
    ...environment,
  },
  '세 자리 수란': {
    conceptId: 'math.g2.numbers.what',
    ...numbers,
  },
  '동전 세기': {
    conceptId: 'life.g2.money.coins',
    ...money,
  },
  '백, 십, 일 자리': {
    conceptId: 'math.g2.numbers.place-value',
    ...numbers,
  },
  '세 자리 수 읽기': {
    conceptId: 'math.g2.numbers.read',
    ...numbers,
  },
  '지폐 세기': {
    conceptId: 'life.g2.money.bills',
    ...money,
  },
  '세 자리 수 쓰기': {
    conceptId: 'math.g2.numbers.write',
    ...numbers,
  },
  '수의 크기 비교': {
    conceptId: 'math.g2.numbers.compare',
    ...numbers,
  },
  거스름돈: {
    conceptId: 'life.g2.money.change',
    ...money,
  },
  '두 자리 수 덧셈': {
    conceptId: 'math.g2.addsub.two-digit-add',
    ...addsub,
  },
  '받아올림 덧셈': {
    conceptId: 'math.g2.addsub.carry',
    ...addsub,
  },
  '용돈 계획': {
    conceptId: 'life.g2.self.allowance',
    ...self,
  },
  '두 자리 수 뺄셈': {
    conceptId: 'math.g2.addsub.two-digit-subtract',
    ...addsub,
  },
  '받아내림 뺄셈': {
    conceptId: 'math.g2.addsub.borrow',
    ...addsub,
  },
  '약속 시간': {
    conceptId: 'life.g2.self.appointment',
    ...self,
  },
  '덧셈과 뺄셈 확인': {
    conceptId: 'math.g2.addsub.check',
    ...addsub,
  },
  삼각형: {
    conceptId: 'math.g2.shapes.triangle',
    ...shapes,
  },
  '하루 일과': {
    conceptId: 'life.g2.self.routine',
    ...self,
  },
  사각형: {
    conceptId: 'math.g2.shapes.quadrilateral',
    ...shapes,
  },
  원: {
    conceptId: 'math.g2.shapes.circle',
    ...shapes,
  },
  '달력과 생일': {
    conceptId: 'life.g2.self.birthday',
    ...self,
  },
  '도형으로 그림': {
    conceptId: 'math.g2.shapes.picture',
    ...shapes,
  },
  센티미터: {
    conceptId: 'math.g2.measure.centimeter',
    ...measure,
  },
  '키와 길이': {
    conceptId: 'life.g2.money.height-length',
    ...money,
  },
  '1미터': {
    conceptId: 'math.g2.measure.meter',
    ...measure,
    misconception: '1미터는 10센티미터의 10배라고 생각하기 쉽지만, 1미터는 1센티미터의 100배다.',
  },
  '자로 재기': {
    conceptId: 'math.g2.measure.ruler',
    ...measure,
  },
  '컵으로 들이 재기': {
    conceptId: 'life.g2.money.volume',
    ...money,
  },
  '길이 어림': {
    conceptId: 'math.g2.measure.estimate-length',
    ...measure,
  },
  분류하기: {
    conceptId: 'math.g2.data.classify',
    ...data,
  },
  '어림해서 세기': {
    conceptId: 'life.g2.money.estimate',
    ...money,
  },
  '분류 기준': {
    conceptId: 'math.g2.data.criterion',
    ...data,
  },
  곱셈이란: {
    conceptId: 'math.g2.multiply.what',
    ...multiply,
    misconception:
      '곱셈은 덧셈과 전혀 다른 계산이라고 생각하기 쉽지만, 같은 수를 여러 번 더한 것을 간단히 나타낸 것이다.',
  },
  '시장에서 물건 사기': {
    conceptId: 'life.g2.money.market',
    ...money,
  },
  '묶어 세기': {
    conceptId: 'math.g2.multiply.grouping',
    ...multiply,
  },
  '곱셈식 읽기': {
    conceptId: 'math.g2.multiply.expression',
    ...multiply,
  },
  '안전한 길 건너기': {
    conceptId: 'life.g2.safety.safe-crossing',
    ...safety,
  },
  '2단 곱셈구구': {
    conceptId: 'math.g2.multiply.table-2',
    ...multiply,
  },
  '5단 곱셈구구': {
    conceptId: 'math.g2.multiply.table-5',
    ...multiply,
  },
  '손 씻기': {
    conceptId: 'life.g2.health.handwashing',
    ...health,
  },
  '9단 곱셈구구': {
    conceptId: 'math.g2.multiply.table-9',
    ...multiply,
  },
  '곱셈구구 활용': {
    conceptId: 'math.g2.multiply.apply',
    ...multiply,
  },
  '바른 자세': {
    conceptId: 'life.g2.health.posture-basic',
    ...health,
  },
  '시각 읽기': {
    conceptId: 'math.g2.measure.clock',
    ...measure,
  },
  '한 시간': {
    conceptId: 'math.g2.measure.hour',
    ...measure,
    misconception:
      '시계의 긴바늘이 한 칸 움직인 시간이 1시간이라고 생각하기 쉽지만, 긴바늘 한 칸은 5분이고 한 바퀴가 1시간이다.',
  },
  '물 아껴 쓰기': {
    conceptId: 'life.g2.environment.water-saving-daily',
    ...environment,
  },
  '하루 24시간': {
    conceptId: 'math.g2.measure.day',
    ...measure,
  },
  '달력 보기': {
    conceptId: 'math.g2.measure.calendar',
    ...measure,
  },
  '전기 아껴 쓰기': {
    conceptId: 'life.g2.environment.electricity-saving-daily',
    ...environment,
  },
  '표 만들기': {
    conceptId: 'math.g2.data.table',
    ...data,
  },
  '그래프 읽기': {
    conceptId: 'math.g2.data.graph',
    ...data,
  },
  저축하기: {
    conceptId: 'life.g2.money.saving-money',
    ...money,
  },
  '수의 규칙': {
    conceptId: 'math.g2.data.number-pattern',
    ...data,
  },
  '모양의 규칙': {
    conceptId: 'math.g2.data.shape-pattern',
    ...data,
  },
};
