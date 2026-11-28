import type { ConceptMeta } from '../types';

/**
 * 초등 1학년 5과목 260주제 개념 메타데이터.
 *
 * - `unit`은 2022 개정 교육과정의 영역을 초1 수준의 생활 친화적인 이름으로 묶은 것이다.
 * - 목요일 파일은 수학(`math`)과 생활(`life`) 주제가 섞여 있어 과목별로 나누었다.
 * - `misconception`은 실제로 아이들이 갖기 쉬운 오해가 분명한 주제에만 적었다.
 */
const REVIEWED_AT = '2026-11-21';
const CURRICULUM_URL = 'https://www.ncic.go.kr/';

const meta = (unit: string, subject: string, grade: string): Omit<ConceptMeta, 'conceptId'> => ({
  unit,
  source: `2022 개정 교육과정 ${subject} ${grade} · ${unit}`,
  sourceUrl: CURRICULUM_URL,
  reviewedAt: REVIEWED_AT,
});

const korean = (unit: string) => meta(unit, '국어', '1학년');
const integrated = (unit: string) => meta(unit, '통합', '1학년');
const story = (unit: string) => meta(unit, '이야기', '1학년');
const math = (unit: string) => meta(unit, '수학', '1학년');
const life = (unit: string) => meta(unit, '생활', '1학년');

const hangul = korean('한글 낱자');
const batchim = korean('받침 있는 글자');
const word = korean('낱말 익히기');
const sentence = korean('문장과 조사');
const reading = korean('읽기');
const writing = korean('말하기와 쓰기');
const self = integrated('나와 가족');
const school = integrated('학교 생활');
const springSummer = integrated('봄과 여름');
const autumnWinter = integrated('가을과 겨울');
const town = integrated('우리 동네');
const community = integrated('함께 사는 세상');
const origin = story('하늘과 기원 이야기');
const storyFamily = story('효와 우애');
const virtue = story('착한 마음과 욕심');
const animal = story('동물의 지혜');
const fantasy = story('도깨비와 신비');
const hero = story('영웅과 옛이야기');
const number = math('수와 수 세기');
const calc = math('덧셈과 뺄셈');
const shape = math('비교와 모양');
const time = math('시간과 달력');
const data = math('규칙성과 자료');
const mathReview = math('수학 돌아보기');
const hygiene = life('깨끗한 몸');
const habit = life('건강한 습관');
const safety = life('안전한 생활');
const manner = life('예절과 약속');
const independence = life('스스로 하는 생활');
const thrift = life('아껴 쓰는 생활');

export const G1_CONCEPTS: Readonly<Record<string, ConceptMeta>> = {
  // 국어 · 한글 낱자
  '자음과 모음': {
    conceptId: 'korean.g1.hangul.jamo',
    ...hangul,
    misconception:
      '자음은 목에서만 나는 소리라고 생각하기 쉽지만, 자음은 입술과 혀, 이로 공기의 흐름을 막거나 좁혀 내는 소리다.',
  },
  '모음 열 개': {
    conceptId: 'korean.g1.hangul.vowels',
    ...hangul,
    misconception:
      'ㅐ와 ㅔ도 처음부터 따로 있는 기본 모음이라고 생각하기 쉽지만, 기본 모음은 ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ 열 개다.',
  },
  '자음 열네 개': { conceptId: 'korean.g1.hangul.consonants', ...hangul },
  '글자 만드는 법': { conceptId: 'korean.g1.hangul.make-letter', ...hangul },
  '소리와 글자': { conceptId: 'korean.g1.hangul.sound-letter', ...hangul },
  '낱말의 첫소리': { conceptId: 'korean.g1.hangul.first-sound', ...hangul },

  // 국어 · 받침 있는 글자
  '받침이 없는 글자': {
    conceptId: 'korean.g1.batchim.open-syllable',
    ...batchim,
  },
  '받침이 있는 글자': {
    conceptId: 'korean.g1.batchim.closed-syllable',
    ...batchim,
  },
  '받침 ㅇ': {
    conceptId: 'korean.g1.batchim.ieung',
    ...batchim,
    misconception:
      '받침 ㅇ을 “응”이라고 따로 읽는다고 생각하기 쉽지만, “강”처럼 앞 모음을 코로 울려 내는 소리다.',
  },
  '받침 ㄴ': { conceptId: 'korean.g1.batchim.n', ...batchim },
  '받침 ㄹ': { conceptId: 'korean.g1.batchim.r', ...batchim },
  '받침 ㄱ': { conceptId: 'korean.g1.batchim.g', ...batchim },
  '받침 ㅁ': { conceptId: 'korean.g1.batchim.m', ...batchim },
  '받침 ㅂ': { conceptId: 'korean.g1.batchim.b', ...batchim },
  '받침 ㄷ': { conceptId: 'korean.g1.batchim.d', ...batchim },
  겹받침: {
    conceptId: 'korean.g1.batchim.double',
    ...batchim,
    misconception:
      '겹받침은 두 자음을 모두 읽는다고 생각하기 쉽지만, “닭”은 [닥]처럼 한 자음만 소리 난다.',
  },
  '받침 낱말 쓰기': { conceptId: 'korean.g1.batchim.write', ...batchim },

  // 국어 · 낱말 익히기
  '낱말 찾기': { conceptId: 'korean.g1.word.find', ...word },
  흉내말: { conceptId: 'korean.g1.word.sound-word', ...word },
  반대말: { conceptId: 'korean.g1.word.opposite', ...word },
  끝말잇기: { conceptId: 'korean.g1.word.last-letter', ...word },
  '낱말 분류': { conceptId: 'korean.g1.word.classify', ...word },
  '글자 수 세기': { conceptId: 'korean.g1.word.count-letters', ...word },

  // 국어 · 문장과 조사
  '문장 만들기': { conceptId: 'korean.g1.sentence.make', ...sentence },
  '마침표 찍기': { conceptId: 'korean.g1.sentence.period', ...sentence },
  '물음표 쓰기': { conceptId: 'korean.g1.sentence.question', ...sentence },
  '쉼표와 읽기': { conceptId: 'korean.g1.sentence.comma', ...sentence },
  띄어쓰기: {
    conceptId: 'korean.g1.sentence.spacing',
    ...sentence,
    misconception:
      '띄어쓰기는 글자 수를 똑같이 맞추려고 하는 것이라고 생각하기 쉽지만, 낱말과 낱말 사이를 나누는 것이다.',
  },
  '문장 고치기': { conceptId: 'korean.g1.sentence.fix', ...sentence },
  '조사 은는': {
    conceptId: 'korean.g1.sentence.particle-eunneun',
    ...sentence,
    misconception:
      '받침과 상관없이 “은”을 쓰면 된다고 생각하기 쉽지만, 받침이 있으면 “은”, 없으면 “는”을 쓴다.',
  },
  '조사 이가': { conceptId: 'korean.g1.sentence.particle-iga', ...sentence },
  '조사 을를': {
    conceptId: 'korean.g1.sentence.particle-eulreul',
    ...sentence,
  },
  '조사 와과': { conceptId: 'korean.g1.sentence.particle-wagwa', ...sentence },

  // 국어 · 읽기
  '소리 내어 읽기': { conceptId: 'korean.g1.reading.aloud', ...reading },
  '또박또박 읽기': { conceptId: 'korean.g1.reading.clearly', ...reading },
  '큰 소리로 읽기': { conceptId: 'korean.g1.reading.loud', ...reading },
  '역할 나누어 읽기': { conceptId: 'korean.g1.reading.role', ...reading },
  '알림장 읽기': { conceptId: 'korean.g1.reading.notice', ...reading },
  '책 제목 읽기': { conceptId: 'korean.g1.reading.book-title', ...reading },

  // 국어 · 말하기와 쓰기
  '그림 보고 말하기': { conceptId: 'korean.g1.writing.picture', ...writing },
  '이야기 듣고 말하기': { conceptId: 'korean.g1.writing.listen', ...writing },
  '내 생각 말하기': { conceptId: 'korean.g1.writing.opinion', ...writing },
  높임말: {
    conceptId: 'korean.g1.writing.honorific',
    ...writing,
    misconception:
      '높임말은 나에게도 쓰는 말이라고 생각하기 쉽지만, 윗사람이나 다른 사람을 높일 때 쓰는 말이다.',
  },
  인사말: { conceptId: 'korean.g1.writing.greeting', ...writing },
  '감사 말': { conceptId: 'korean.g1.writing.thanks', ...writing },
  '부탁 말': { conceptId: 'korean.g1.writing.request', ...writing },
  '이름 쓰기': { conceptId: 'korean.g1.writing.name', ...writing },
  '칸에 맞춰 쓰기': { conceptId: 'korean.g1.writing.grid', ...writing },
  '글씨 바르게 쓰기': {
    conceptId: 'korean.g1.writing.handwriting',
    ...writing,
  },
  '일기 쓰기': { conceptId: 'korean.g1.writing.diary', ...writing },
  '편지 쓰기': { conceptId: 'korean.g1.writing.letter', ...writing },
  '1년 동안 배운 것': { conceptId: 'korean.g1.writing.review', ...writing },

  // 통합 · 나와 가족
  '나의 이름': { conceptId: 'integrated.g1.self.name', ...self },
  '나의 몸': { conceptId: 'integrated.g1.self.body', ...self },
  '나의 기분': { conceptId: 'integrated.g1.self.feeling', ...self },
  '우리 가족': { conceptId: 'integrated.g1.self.family', ...self },
  '우리 집': { conceptId: 'integrated.g1.self.home', ...self },

  // 통합 · 학교 생활
  '학교에 가요': { conceptId: 'integrated.g1.school.go', ...school },
  '우리 반': { conceptId: 'integrated.g1.school.class', ...school },
  선생님: { conceptId: 'integrated.g1.school.teacher', ...school },
  친구: { conceptId: 'integrated.g1.school.friend', ...school },
  교실: { conceptId: 'integrated.g1.school.classroom', ...school },
  '운동장과 도서관': {
    conceptId: 'integrated.g1.school.playground',
    ...school,
  },
  '학교 규칙': { conceptId: 'integrated.g1.school.rules', ...school },

  // 통합 · 봄과 여름
  '봄이 왔어요': {
    conceptId: 'integrated.g1.spring-summer.spring',
    ...springSummer,
  },
  봄꽃: { conceptId: 'integrated.g1.spring-summer.flowers', ...springSummer },
  새싹: { conceptId: 'integrated.g1.spring-summer.sprout', ...springSummer },
  '나비와 벌': {
    conceptId: 'integrated.g1.spring-summer.insects',
    ...springSummer,
    misconception:
      '나비와 벌은 꿀을 먹으러 꽃에 오기만 한다고 생각하기 쉽지만, 꽃가루를 옮겨 꽃이 열매를 맺도록 돕는다.',
  },
  '봄 날씨': {
    conceptId: 'integrated.g1.spring-summer.spring-weather',
    ...springSummer,
    misconception:
      '봄이 따뜻해지는 것은 지구가 태양에 가까워지기 때문이라고 생각하기 쉽지만, 햇빛이 비스듬하지 않고 오래 비치기 때문이다.',
  },
  '식물 기르기': {
    conceptId: 'integrated.g1.spring-summer.growing',
    ...springSummer,
  },
  '씨앗 심기': {
    conceptId: 'integrated.g1.spring-summer.seed',
    ...springSummer,
  },
  '물 주기': {
    conceptId: 'integrated.g1.spring-summer.watering',
    ...springSummer,
  },
  개미: { conceptId: 'integrated.g1.spring-summer.ant', ...springSummer },
  달팽이: { conceptId: 'integrated.g1.spring-summer.snail', ...springSummer },
  '여름이 왔어요': {
    conceptId: 'integrated.g1.spring-summer.summer',
    ...springSummer,
  },
  '여름 날씨': {
    conceptId: 'integrated.g1.spring-summer.summer-weather',
    ...springSummer,
  },
  '여름 과일': {
    conceptId: 'integrated.g1.spring-summer.fruit',
    ...springSummer,
  },
  '시원하게 지내기': {
    conceptId: 'integrated.g1.spring-summer.cool',
    ...springSummer,
  },
  '여름 방학': {
    conceptId: 'integrated.g1.spring-summer.summer-break',
    ...springSummer,
  },

  // 통합 · 가을과 겨울
  '가을이 왔어요': {
    conceptId: 'integrated.g1.autumn-winter.autumn',
    ...autumnWinter,
  },
  '가을 잎': {
    conceptId: 'integrated.g1.autumn-winter.autumn-leaves',
    ...autumnWinter,
  },
  '가을 열매': {
    conceptId: 'integrated.g1.autumn-winter.autumn-fruit',
    ...autumnWinter,
  },
  추수: { conceptId: 'integrated.g1.autumn-winter.harvest', ...autumnWinter },
  '겨울이 왔어요': {
    conceptId: 'integrated.g1.autumn-winter.winter',
    ...autumnWinter,
  },
  눈: {
    conceptId: 'integrated.g1.autumn-winter.snow',
    ...autumnWinter,
    misconception:
      '눈은 비가 그대로 얼어서 내리는 것이라고 생각하기 쉽지만, 물방울이 아니라 수증기가 얼어 만든 결정이다.',
  },
  겨울옷: {
    conceptId: 'integrated.g1.autumn-winter.winter-clothes',
    ...autumnWinter,
  },
  겨울잠: {
    conceptId: 'integrated.g1.autumn-winter.hibernation',
    ...autumnWinter,
  },
  '겨울 나무': {
    conceptId: 'integrated.g1.autumn-winter.winter-tree',
    ...autumnWinter,
  },
  '겨울 방학': {
    conceptId: 'integrated.g1.autumn-winter.winter-break',
    ...autumnWinter,
  },

  // 통합 · 우리 동네
  '우리 동네': { conceptId: 'integrated.g1.town.ours', ...town },
  '동네 사람들': { conceptId: 'integrated.g1.town.people', ...town },
  시장: { conceptId: 'integrated.g1.town.market', ...town },
  마트: { conceptId: 'integrated.g1.town.mart', ...town },
  도서관: { conceptId: 'integrated.g1.town.library', ...town },
  공원: { conceptId: 'integrated.g1.town.park', ...town },
  버스: { conceptId: 'integrated.g1.town.bus', ...town },

  // 통합 · 함께 사는 세상
  '우리나라 상징': {
    conceptId: 'integrated.g1.community.symbols',
    ...community,
  },
  '이웃과 함께': {
    conceptId: 'integrated.g1.community.neighbors',
    ...community,
  },
  '함께 쓰는 물건': {
    conceptId: 'integrated.g1.community.shared',
    ...community,
  },
  '동물 돌보기': {
    conceptId: 'integrated.g1.community.animal-care',
    ...community,
  },
  '식물 돌보기': {
    conceptId: 'integrated.g1.community.plant-care',
    ...community,
  },
  '지구와 환경': {
    conceptId: 'integrated.g1.community.environment',
    ...community,
  },
  '계절과 생활': { conceptId: 'integrated.g1.community.seasons', ...community },
  '한 해를 돌아보며': {
    conceptId: 'integrated.g1.community.year-review',
    ...community,
  },

  // 이야기 · 하늘과 기원 이야기
  '해와 달이 된 오누이': { conceptId: 'story.g1.origin.sun-moon', ...origin },
  '오누이가 하늘로': { conceptId: 'story.g1.origin.siblings', ...origin },
  '단군 이야기': { conceptId: 'story.g1.origin.dangun', ...origin },
  '견우와 직녀': { conceptId: 'story.g1.origin.gyeonwoo', ...origin },
  오늘이: { conceptId: 'story.g1.origin.oneuli', ...origin },
  '연오랑과 세오녀': { conceptId: 'story.g1.origin.yeonorang', ...origin },
  '열두 띠 동물': { conceptId: 'story.g1.origin.zodiac', ...origin },

  // 이야기 · 효와 우애
  '심청의 공양미': {
    conceptId: 'story.g1.family.simcheong-rice',
    ...storyFamily,
  },
  '인당수의 심청': {
    conceptId: 'story.g1.family.simcheong-sea',
    ...storyFamily,
  },
  '다시 만난 심청': {
    conceptId: 'story.g1.family.simcheong-reunion',
    ...storyFamily,
  },
  '의좋은 형제': { conceptId: 'story.g1.family.brothers', ...storyFamily },
  바리데기: { conceptId: 'story.g1.family.baridegi', ...storyFamily },
  할미꽃: { conceptId: 'story.g1.family.halmi', ...storyFamily },

  // 이야기 · 착한 마음과 욕심
  '흥부와 제비': { conceptId: 'story.g1.virtue.heungbu', ...virtue },
  '흥부의 박': { conceptId: 'story.g1.virtue.heungbu-gourd', ...virtue },
  '놀부의 박': { conceptId: 'story.g1.virtue.nolbu-gourd', ...virtue },
  '콩쥐와 팥쥐': { conceptId: 'story.g1.virtue.kongjwi', ...virtue },
  '콩쥐를 도운 동물': {
    conceptId: 'story.g1.virtue.kongjwi-animals',
    ...virtue,
  },
  '금도끼 은도끼': { conceptId: 'story.g1.virtue.axe', ...virtue },
  '삼년 고개': { conceptId: 'story.g1.virtue.three-year', ...virtue },
  '소가 된 게으름뱅이': { conceptId: 'story.g1.virtue.lazy-man', ...virtue },
  '혹부리 영감': { conceptId: 'story.g1.virtue.lump', ...virtue },
  '거울 이야기': { conceptId: 'story.g1.virtue.mirror', ...virtue },

  // 이야기 · 동물의 지혜
  '호랑이와 곶감': { conceptId: 'story.g1.animal.persimmon', ...animal },
  '팥죽 할멈': { conceptId: 'story.g1.animal.porridge', ...animal },
  '토끼와 자라': { conceptId: 'story.g1.animal.turtle-rabbit', ...animal },
  '토끼의 꾀': { conceptId: 'story.g1.animal.rabbit-trick', ...animal },
  '멸치의 꿈': { conceptId: 'story.g1.animal.anchovy', ...animal },
  '개와 고양이': { conceptId: 'story.g1.animal.dog-cat', ...animal },
  '쥐의 혼인': { conceptId: 'story.g1.animal.mouse-wedding', ...animal },
  '은혜 갚은 까치': { conceptId: 'story.g1.animal.magpie', ...animal },
  '호랑이 형님': { conceptId: 'story.g1.animal.tiger-brother', ...animal },
  '원숭이 엉덩이': { conceptId: 'story.g1.animal.monkey', ...animal },
  '은혜 갚은 학': { conceptId: 'story.g1.animal.crane', ...animal },
  '은혜 모르는 호랑이': {
    conceptId: 'story.g1.animal.ungrateful-tiger',
    ...animal,
  },
  '호랑이와 여우': { conceptId: 'story.g1.animal.tiger-fox', ...animal },
  '은혜 갚은 호랑이': {
    conceptId: 'story.g1.animal.grateful-tiger',
    ...animal,
  },

  // 이야기 · 도깨비와 신비
  우렁각시: { conceptId: 'story.g1.fantasy.wooreong', ...fantasy },
  '도깨비 감투': { conceptId: 'story.g1.fantasy.hat', ...fantasy },
  '방귀쟁이 며느리': { conceptId: 'story.g1.fantasy.fart', ...fantasy },
  반쪽이: { conceptId: 'story.g1.fantasy.half', ...fantasy },
  '나무꾼과 선녀': { conceptId: 'story.g1.fantasy.woodcutter', ...fantasy },
  '구렁덩덩 신선비': { conceptId: 'story.g1.fantasy.serpent', ...fantasy },
  '여우 누이': { conceptId: 'story.g1.fantasy.fox-sister', ...fantasy },
  '도깨비 방망이': { conceptId: 'story.g1.fantasy.club', ...fantasy },
  '두꺼비 신랑': { conceptId: 'story.g1.fantasy.toad', ...fantasy },

  // 이야기 · 영웅과 옛이야기
  옹고집전: { conceptId: 'story.g1.hero.onggojip', ...hero },
  장끼전: { conceptId: 'story.g1.hero.pheasant', ...hero },
  '주몽 이야기': { conceptId: 'story.g1.hero.jumong', ...hero },
  '아기 장수 우투리': { conceptId: 'story.g1.hero.uturi', ...hero },
  홍길동전: { conceptId: 'story.g1.hero.honggildong', ...hero },
  박씨전: { conceptId: 'story.g1.hero.park', ...hero },

  // 수학 · 수와 수 세기
  '수 세기': { conceptId: 'math.g1.number.count', ...number },
  '수의 순서': { conceptId: 'math.g1.number.order', ...number },
  '수 쓰기': { conceptId: 'math.g1.number.write', ...number },
  몇째: { conceptId: 'math.g1.number.ordinal', ...number },
  '많고 적음': { conceptId: 'math.g1.number.compare-amount', ...number },
  '수 카드 놀이': { conceptId: 'math.g1.number.card', ...number },
  '집 안의 수': { conceptId: 'math.g1.number.home', ...number },
  '100까지 수 세기': { conceptId: 'math.g1.number.to-100', ...number },
  '수의 크기 비교': { conceptId: 'math.g1.number.compare', ...number },

  // 수학 · 덧셈과 뺄셈
  '모으기와 가르기': { conceptId: 'math.g1.calc.part-whole', ...calc },
  '덧셈의 뜻': { conceptId: 'math.g1.calc.addition', ...calc },
  '뺄셈의 뜻': { conceptId: 'math.g1.calc.subtraction', ...calc },
  '0의 뜻': {
    conceptId: 'math.g1.calc.zero',
    ...calc,
    misconception:
      '0은 아무것도 아니라서 세지 않아도 된다고 생각하기 쉽지만, “없음”을 나타내는 수다.',
  },
  '덧셈식과 뺄셈식': { conceptId: 'math.g1.calc.expression', ...calc },
  '9까지 덧셈': { conceptId: 'math.g1.calc.add-9', ...calc },
  '9까지 뺄셈': { conceptId: 'math.g1.calc.sub-9', ...calc },
  '십 만들기': { conceptId: 'math.g1.calc.make-ten', ...calc },
  '10과 몇': { conceptId: 'math.g1.calc.ten-and', ...calc },
  '받아올림 덧셈': {
    conceptId: 'math.g1.calc.carry',
    ...calc,
    misconception:
      '받아올림은 그냥 1을 더하는 것이라고 생각하기 쉽지만, 일의 자리 10개를 십의 자리 1개로 바꾸는 것이다.',
  },
  '받아내림 뺄셈': { conceptId: 'math.g1.calc.borrow', ...calc },
  '덧셈과 뺄셈의 관계': { conceptId: 'math.g1.calc.inverse', ...calc },

  // 수학 · 비교와 모양
  '길이 비교': { conceptId: 'math.g1.shape.length', ...shape },
  '무게 비교': { conceptId: 'math.g1.shape.weight', ...shape },
  '넓이 비교': { conceptId: 'math.g1.shape.area', ...shape },
  '여러 가지 모양': { conceptId: 'math.g1.shape.shapes', ...shape },
  '모양 세기': { conceptId: 'math.g1.shape.count', ...shape },

  // 수학 · 시간과 달력
  '시계 보기': {
    conceptId: 'math.g1.time.clock',
    ...time,
    misconception:
      '긴바늘이 12에 있으면 12시라고 생각하기 쉽지만, 짧은바늘이 가리키는 수가 시각이고 긴바늘은 분을 가리킨다.',
  },
  '시계 읽기': { conceptId: 'math.g1.time.read-clock', ...time },
  '달력 보기': { conceptId: 'math.g1.time.calendar', ...time },

  // 수학 · 규칙성과 자료
  '규칙 찾기': { conceptId: 'math.g1.data.pattern', ...data },
  '수 규칙 찾기': { conceptId: 'math.g1.data.number-pattern', ...data },
  '표와 그래프': { conceptId: 'math.g1.data.graph', ...data },
  '자료 세기': { conceptId: 'math.g1.data.count', ...data },

  // 수학 · 수학 돌아보기
  '1학기 수 돌아보기': { conceptId: 'math.g1.review.first', ...mathReview },
  '1년 수학 돌아보기': { conceptId: 'math.g1.review.year', ...mathReview },

  // 생활 · 깨끗한 몸
  '손 씻기': { conceptId: 'life.g1.hygiene.wash-hands', ...hygiene },
  '이 닦기': { conceptId: 'life.g1.hygiene.brush-teeth', ...hygiene },
  '손 씻는 순서': { conceptId: 'life.g1.hygiene.hand-order', ...hygiene },
  '이 닦는 순서': { conceptId: 'life.g1.hygiene.teeth-order', ...hygiene },
  '화장실 예절': { conceptId: 'life.g1.hygiene.toilet', ...hygiene },
  '손톱과 머리': { conceptId: 'life.g1.hygiene.nails-hair', ...hygiene },
  목욕하기: { conceptId: 'life.g1.hygiene.bath', ...hygiene },

  // 생활 · 건강한 습관
  '물 마시기': { conceptId: 'life.g1.habit.drink-water', ...habit },
  '바른 자세': { conceptId: 'life.g1.habit.posture', ...habit },
  '잠을 충분히': { conceptId: 'life.g1.habit.sleep-enough', ...habit },
  '계절 옷': { conceptId: 'life.g1.habit.season-clothes', ...habit },
  '건강 돌아보기': { conceptId: 'life.g1.habit.health-review', ...habit },
  '여름 햇빛': { conceptId: 'life.g1.habit.sunlight', ...habit },
  '잠자리 습관': { conceptId: 'life.g1.habit.sleep-habit', ...habit },
  '아침 준비': { conceptId: 'life.g1.habit.morning', ...habit },
  '바른 앉기': { conceptId: 'life.g1.habit.sitting', ...habit },
  '물 마시는 습관': { conceptId: 'life.g1.habit.water-habit', ...habit },
  '골고루 먹기': { conceptId: 'life.g1.habit.balanced-meal', ...habit },
  '간식 고르기': { conceptId: 'life.g1.habit.snack', ...habit },
  '편식 고치기': { conceptId: 'life.g1.habit.picky', ...habit },
  '다쳤을 때': { conceptId: 'life.g1.habit.injury', ...habit },
  병원에서: { conceptId: 'life.g1.habit.hospital', ...habit },
  '약 먹기': { conceptId: 'life.g1.habit.medicine', ...habit },

  // 생활 · 안전한 생활
  '교통 안전': { conceptId: 'life.g1.safety.traffic', ...safety },
  불조심: { conceptId: 'life.g1.safety.fire', ...safety },
  '길을 잃었을 때': { conceptId: 'life.g1.safety.lost-place', ...safety },
  '전기 안전': { conceptId: 'life.g1.safety.electricity', ...safety },
  '놀이터 안전': { conceptId: 'life.g1.safety.playground', ...safety },
  '계단과 복도': { conceptId: 'life.g1.safety.stairs', ...safety },
  '횡단보도 건너기': { conceptId: 'life.g1.safety.crosswalk', ...safety },
  '자전거 탈 때': { conceptId: 'life.g1.safety.bicycle', ...safety },
  '물놀이 안전': { conceptId: 'life.g1.safety.water-play', ...safety },
  '불이 났을 때': { conceptId: 'life.g1.safety.fire-escape', ...safety },
  '지진 대피': { conceptId: 'life.g1.safety.earthquake', ...safety },
  '길을 잃으면': { conceptId: 'life.g1.safety.lost', ...safety },
  '낯선 사람': { conceptId: 'life.g1.safety.stranger', ...safety },
  '미끄럼 조심': { conceptId: 'life.g1.safety.slip', ...safety },

  // 생활 · 예절과 약속
  '인사 잘하기': { conceptId: 'life.g1.manner.greeting', ...manner },
  '친구와 사이좋게': { conceptId: 'life.g1.manner.friends', ...manner },
  '약속 지키기': { conceptId: 'life.g1.manner.keep-promise', ...manner },
  '먼저 인사해요': { conceptId: 'life.g1.manner.greeting-first', ...manner },
  '교실에서 지킬 것': { conceptId: 'life.g1.manner.classroom', ...manner },
  '급식실 예절': { conceptId: 'life.g1.manner.lunchroom', ...manner },
  '친구와 손잡기': { conceptId: 'life.g1.manner.holding-hands', ...manner },
  '고운 말 쓰기': { conceptId: 'life.g1.manner.kind-words', ...manner },
  '화해하는 법': { conceptId: 'life.g1.manner.make-up', ...manner },
  '약속을 지켜요': { conceptId: 'life.g1.manner.promise', ...manner },
  '어른께 예절': { conceptId: 'life.g1.manner.elders', ...manner },
  '전화 예절': { conceptId: 'life.g1.manner.phone', ...manner },
  '식사 예절': { conceptId: 'life.g1.manner.table', ...manner },
  '이웃 예절': { conceptId: 'life.g1.manner.neighbors', ...manner },
  '동물 예절': { conceptId: 'life.g1.manner.animals', ...manner },

  // 생활 · 스스로 하는 생활
  '정리 정돈': { conceptId: 'life.g1.independence.tidy-up', ...independence },
  '달력과 약속': {
    conceptId: 'life.g1.independence.calendar',
    ...independence,
  },
  '내 물건 챙기기': {
    conceptId: 'life.g1.independence.belongings',
    ...independence,
  },
  '정리하는 습관': {
    conceptId: 'life.g1.independence.tidy-habit',
    ...independence,
  },
  '시간 관리': { conceptId: 'life.g1.independence.time', ...independence },
  '마음 다스리기': { conceptId: 'life.g1.independence.mind', ...independence },
  '속상할 때': { conceptId: 'life.g1.independence.upset', ...independence },
  '도움을 청해요': {
    conceptId: 'life.g1.independence.ask-help',
    ...independence,
  },
  '한 해 돌아보기': {
    conceptId: 'life.g1.independence.year-review',
    ...independence,
  },

  // 생활 · 아껴 쓰는 생활
  '동전 세기': { conceptId: 'life.g1.thrift.coins', ...thrift },
  '전기를 아껴요': { conceptId: 'life.g1.thrift.electricity', ...thrift },
  저금하기: { conceptId: 'life.g1.thrift.saving', ...thrift },
  '용돈 쓰기': { conceptId: 'life.g1.thrift.allowance', ...thrift },
  '물건 아껴 쓰기': { conceptId: 'life.g1.thrift.reuse', ...thrift },
  '물 절약': { conceptId: 'life.g1.thrift.water', ...thrift },
  분리수거: {
    conceptId: 'life.g1.thrift.recycle',
    ...thrift,
    misconception:
      '분리수거는 쓰레기를 여러 통에 나눠 버리는 것이라고 생각하기 쉽지만, 다시 자원으로 쓰려고 재질별로 나누는 것이다.',
  },
  '종이 아끼기': { conceptId: 'life.g1.thrift.paper', ...thrift },
};
