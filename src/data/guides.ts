/**
 * 읽는 페이지(/guides/) 목록.
 *
 * 애드센스 '가치 낮은 콘텐츠' 대응(docs/adsense-content-plan.md 5단계): 도구·양식 화면이 아닌,
 * 검색 수요가 있고 우리 도구·양식으로 이어지는 주제를 글로 쓴다.
 * 본문은 src/pages/guides/<slug>.astro 에 있다(이 목록과 파일이 1:1인지 테스트가 확인한다).
 * 규칙: 법령 수치는 출처(법령 조문·정부 고시)를 sources에 남기고, 확인하지 못한 수치는 쓰지 않는다.
 */
export type GuideCategory = 'work' | 'file' | 'kids';

export interface GuideSource {
  label: string;
  href: string;
  /** 링크 뒤에 붙는 설명(이 출처에서 무엇을 확인했는지). */
  note?: string;
}

export interface Guide {
  slug: string;
  category: GuideCategory;
  title: string;
  description: string;
  lead: string;
  published: string;
  updated: string;
  /** 법·세금 내용이 있어 자문이 아니라는 안내를 붙인다. */
  legal?: boolean;
  /** legal 안내 문구를 글에 맞게 바꿀 때(없으면 공통 문구). */
  disclaimer?: string;
  /** 출처를 마지막으로 확인한 날(출처 목록 아래에 표시). */
  checked?: string;
  tools: readonly string[];
  forms: readonly string[];
  sources: readonly GuideSource[];
}

export const GUIDE_CATEGORIES: Readonly<Record<GuideCategory, string>> = {
  work: '인사·노무·세금',
  file: '파일 다루기',
  kids: '아이 학습',
};

const LAW = (name: string, article: string) =>
  `https://www.law.go.kr/법령/${encodeURIComponent(name)}/${encodeURIComponent(article)}`;

export const GUIDES: readonly Guide[] = [
  {
    slug: 'employment-contract-checklist',
    category: 'work',
    title: '근로계약서에 꼭 들어가야 하는 항목 (2026·2027년 기준)',
    description:
      '근로기준법 제17조가 정한 근로계약서 필수 기재 사항과 서면 교부 의무, 단시간·기간제 근로자에게 더 필요한 항목, 자주 빠뜨리는 칸을 예시로 정리했습니다.',
    lead: '근로계약서는 양식보다 “무엇이 빠지면 안 되는가”가 중요합니다. 법이 서면으로 주라고 정한 항목부터 확인하세요.',
    published: '2026-11-29',
    updated: '2026-12-22',
    legal: true,
    tools: ['prorated-pay', 'annual-leave', 'date-calc', 'calculator'],
    forms: ['employment-contract', 'payslip', 'wage-ledger'],
    sources: [
      { label: '근로기준법 제17조(근로조건의 명시)', href: LAW('근로기준법', '제17조') },
      { label: '근로기준법 제42조(계약 서류의 보존)', href: LAW('근로기준법', '제42조') },
      {
        label: '기간제 및 단시간근로자 보호 등에 관한 법률 제17조',
        href: LAW('기간제및단시간근로자보호등에관한법률', '제17조'),
      },
      {
        label: '고용노동부 고시 제2025-47호(2026년 적용 최저임금)',
        href: 'https://www.moel.go.kr/',
      },
      {
        label: '고용노동부 2027년 적용 최저임금 고시(2026-08-05, 시간급 10,700원)',
        href: 'https://www.korea.kr/news/policyNewsView.do?newsId=148969730',
      },
    ],
  },
  {
    slug: 'severance-pay-calculation',
    category: 'work',
    title: '퇴직금 계산 방법 — 평균임금부터 지급 기한까지',
    description:
      '퇴직금을 받을 수 있는 조건, 평균임금 계산 순서, 상여금을 넣는 방법, 지급 기한을 실제 숫자 예시로 따라가며 계산해 봅니다.',
    lead: '퇴직금은 “1년에 한 달치”로 흔히 말하지만, 실제로는 마지막 3개월 임금으로 구한 평균임금이 기준입니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    legal: true,
    tools: ['severance-calc', 'annual-leave', 'date-calc'],
    forms: ['resignation', 'payslip', 'employment-certificate'],
    sources: [
      {
        label: '근로자퇴직급여 보장법 제4조·제8조·제9조',
        href: LAW('근로자퇴직급여보장법', '제8조'),
      },
      { label: '근로기준법 제2조(평균임금의 정의)', href: LAW('근로기준법', '제2조') },
    ],
  },
  {
    slug: 'weekly-holiday-pay',
    category: 'work',
    title: '주휴수당 계산법 — 주 15시간 기준과 2026·2027년 금액 예시',
    description:
      '주휴수당을 받는 조건(주 15시간 이상, 소정근로일 개근), 단시간 근로자 계산식, 2026·2027년 최저임금으로 계산한 금액 표를 정리했습니다.',
    lead: '주휴수당은 일하지 않은 휴일에 주는 하루치 임금입니다. 조건 두 가지와 계산식 하나만 알면 됩니다.',
    published: '2026-11-29',
    updated: '2026-12-22',
    legal: true,
    tools: [
      'weekly-holiday-calc',
      'minimum-wage-calc',
      'overtime-pay',
      'calculator',
      'percent-calc',
    ],
    forms: ['employment-contract', 'payslip', 'attendance-summary'],
    sources: [
      { label: '근로기준법 제55조(휴일)', href: LAW('근로기준법', '제55조') },
      { label: '근로기준법 제18조(단시간근로자의 근로조건)', href: LAW('근로기준법', '제18조') },
      { label: '근로기준법 시행령 제30조', href: LAW('근로기준법시행령', '제30조') },
      {
        label: '고용노동부 고시 제2025-47호(2026년 적용 최저임금)',
        href: 'https://www.moel.go.kr/',
      },
      {
        label: '고용노동부 2027년 적용 최저임금 고시(2026-08-05, 시간급 10,700원)',
        href: 'https://www.korea.kr/news/policyNewsView.do?newsId=148969730',
      },
    ],
  },
  {
    slug: 'quote-statement-tax-invoice',
    category: 'work',
    title: '견적서·거래명세서·세금계산서, 무엇이 어떻게 다른가',
    description:
      '거래 전에 쓰는 견적서, 물건을 넘길 때 쓰는 거래명세서, 세금 신고 증빙인 세금계산서의 차이를 거래 흐름 순서로 비교하고 언제 무엇을 보내는지 정리했습니다.',
    lead: '세 문서는 모양이 비슷해 헷갈리지만 쓰는 시점과 법적 성격이 다릅니다. 세금 증빙이 되는 것은 세금계산서뿐입니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    legal: true,
    tools: ['quote-generator', 'calculator'],
    forms: ['quote', 'transaction-statement', 'tax-invoice', 'purchase-order'],
    sources: [
      { label: '부가가치세법 제32조(세금계산서 등)', href: LAW('부가가치세법', '제32조') },
      { label: '부가가치세법 제34조(세금계산서 발급시기)', href: LAW('부가가치세법', '제34조') },
      { label: '국세청 홈택스 — 전자세금계산서', href: 'https://www.hometax.go.kr/' },
    ],
  },
  {
    slug: 'simple-receipt-limit',
    category: 'work',
    title: '간이영수증은 얼마까지 증빙이 되나 — 3만 원 기준 정리',
    description:
      '간이영수증이 비용 증빙으로 인정되는 범위(건당 3만 원), 넘으면 붙는 2% 가산세, 적격증빙의 종류, 출장·회식 영수증을 정리할 때 자주 하는 실수를 예시로 설명합니다.',
    lead: '간이영수증은 쓸모 있는 증빙이지만 한도가 있습니다. 3만 원을 넘는 거래는 카드 전표나 현금영수증을 받아 두세요.',
    published: '2026-11-29',
    updated: '2026-11-29',
    legal: true,
    tools: ['calculator'],
    forms: ['receipt', 'expense-report', 'travel-expense', 'corporate-card-report'],
    sources: [
      { label: '법인세법 제116조(지출증명서류의 수취 및 보관)', href: LAW('법인세법', '제116조') },
      {
        label: '법인세법 제75조의5(증명서류 수취 불성실 가산세)',
        href: LAW('법인세법', '제75조의5'),
      },
      {
        label: '소득세법 제160조의2(경비 등의 지출증명 수취 및 보관)',
        href: LAW('소득세법', '제160조의2'),
      },
      {
        label: '소득세법 제81조의6(증명서류 수취 불성실 가산세)',
        href: LAW('소득세법', '제81조의6'),
      },
      { label: '법인세법 제25조(기업업무추진비의 손금불산입)', href: LAW('법인세법', '제25조') },
    ],
  },
  {
    slug: 'salary-take-home-table-2027',
    category: 'work',
    title: '2027년 연봉 실수령액 표 — 2,400만~1억 원 월급에서 빠지는 돈',
    description:
      '2027년 4대보험 요율과 근로소득 간이세액표로 계산한 연봉 2,400만~1억 원 구간별 월 실수령액 표, 1인 가구와 4인 가구(8~20세 자녀 2명) 비교, 공제 항목별 금액, 실수령액이 회사 명세서와 다른 이유를 정리합니다.',
    lead: '연봉을 12로 나눈 월급에서 4대보험료와 소득세·지방소득세가 빠집니다. 연봉 3,000만 원이면 월 약 224만 원, 5,000만 원이면 약 356만 원을 받습니다.',
    published: '2026-12-22',
    updated: '2027-01-02',
    legal: true,
    checked: '2027-01-02',
    tools: ['net-pay', 'severance-calc', 'annual-leave'],
    forms: ['payslip'],
    sources: [
      {
        label: '소득세법 시행령 제189조·별표2(근로소득 간이세액표)',
        href: LAW('소득세법시행령', '제189조'),
        note: '별표2 개정 2026. 2. 27.',
      },
      { label: '국민연금법 제88조(연금보험료의 부과·징수 등)', href: LAW('국민연금법', '제88조') },
      {
        label: '고용산재보험료징수법 시행령 제12조(고용보험료율)',
        href: LAW('고용보험및산업재해보상보험의보험료징수등에관한법률시행령', '제12조'),
        note: '실업급여 1천분의 20(2027. 1. 1. 시행)',
      },
      {
        label: '소득세법 제12조(비과세소득)',
        href: LAW('소득세법', '제12조'),
        note: '제3호러목 식사대 월 20만 원 이하',
      },
    ],
  },
  {
    slug: 'withholding-receipt-how-to-read',
    category: 'work',
    title: '근로소득 원천징수영수증 읽는 법 — 총급여부터 환급액까지',
    description:
      '연말정산 결과지인 근로소득 원천징수영수증을 총급여·근로소득공제·과세표준·산출세액·결정세액·차감징수세액 순서로 읽는 법과, 근로소득공제·세율 표, 총급여 4,200만 원 계산 예시, 자주 하는 오해를 정리합니다.',
    lead: '원천징수영수증은 위에서부터 빼 나가는 한 장짜리 계산서입니다. 맨 아래 차감징수세액이 마이너스면 돌려받고, 내 세금 부담은 결정세액을 보면 됩니다.',
    published: '2026-12-22',
    updated: '2026-12-22',
    legal: true,
    checked: '2026-12-22',
    tools: ['net-pay', 'calculator', 'percent-calc'],
    forms: ['payslip'],
    sources: [
      {
        label: '국세청 — 근로소득(근로소득공제)',
        href: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6435&cntntsId=7871',
      },
      {
        label: '국세청 — 종합소득세 과세표준과 세율',
        href: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6437&cntntsId=7873',
      },
      {
        label: '국세청 — 근로소득세액공제',
        href: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7875',
      },
      { label: '소득세법 제47조(근로소득공제)', href: LAW('소득세법', '제47조') },
      { label: '소득세법 제55조(세율)', href: LAW('소득세법', '제55조') },
      { label: '소득세법 제59조(근로소득세액공제)', href: LAW('소득세법', '제59조') },
      {
        label: '소득세법 제137조(근로소득세액의 연말정산)',
        href: LAW('소득세법', '제137조'),
        note: '추가 납부세액 10만 원 초과 시 2~4월 분납',
      },
      {
        label: '소득세법 제143조(근로소득 원천징수영수증의 발급)',
        href: LAW('소득세법', '제143조'),
        note: '다음 연도 2월 말일까지',
      },
      {
        label: '소득세법 제164조(지급명세서의 제출)',
        href: LAW('소득세법', '제164조'),
        note: '근로소득은 다음 연도 3월 10일까지',
      },
    ],
  },
  {
    slug: 'social-insurance-rates-2027',
    category: 'work',
    title: '2027년 4대보험 요율 — 1월 급여부터 바뀌는 공제액',
    description:
      '2027년 국민연금(10.0%)·건강보험(7.19% 동결)·장기요양(0.9994%)·고용보험(2.0%) 요율과 근로자 부담분, 고용·산재보험의 월 보수 기준 부과 변경, 월 300만 원 근로자 공제액 예시를 정리합니다.',
    lead: '1월 급여부터 국민연금·장기요양·고용보험료가 오릅니다. 고용·산재보험은 매달 실제 보수로 계산하는 방식으로 바뀝니다.',
    published: '2026-12-22',
    updated: '2027-01-02',
    legal: true,
    checked: '2027-01-02',
    tools: ['net-pay', 'calculator', 'percent-calc'],
    forms: ['payslip'],
    sources: [
      {
        label: '보건복지부 연금개혁 Q&A',
        href: 'https://www.mohw.go.kr/menu.es?mid=a10714060000',
        note: "('26) 9.5% → ('27) 10.0% → … → ('33) 13.0%",
      },
      { label: '국민연금법 제88조(연금보험료의 부과·징수 등)', href: LAW('국민연금법', '제88조') },
      {
        label: '제15차 건강보험정책심의위원회 결과 브리핑(2026-09-08)',
        href: 'https://www.korea.kr/news/policyNewsView.do?newsId=156780681',
        note: '2027년 건강보험료율 7.19% 유지',
      },
      {
        label: '정책브리핑 — 2027년 장기요양보험료율 0.9994%로 인상(2026-10-30 장기요양위원회)',
        href: 'https://m.korea.kr/news/policyNewsView.do?newsId=148974757',
        note: '건강보험료 대비 13.90%',
      },
      {
        label: '노인장기요양보험법 시행령 제4조(장기요양보험료율)',
        href: LAW('노인장기요양보험법 시행령', '제4조'),
        note: '100만분의 9,994, 2027-01-01 시행',
      },
      {
        label: '고용노동부 고용보험 제도개편 방안',
        href: 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19866',
        note: "'27년 실업급여 보험료율 근로자·사업주 각 0.1%p 인상(2.0%)",
      },
      {
        label: '고용산재보험료징수법 시행령 제12조(고용보험료율)',
        href: LAW('고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률 시행령', '제12조'),
        note: '실업급여 1천분의 20, 2027-01-01 시행(대통령령 제37053호)',
      },
      {
        label: '고용산재보험료징수법 제16조의3·제16조의4(월별보험료의 산정)',
        href: LAW('고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률', '제16조의3'),
        note: '2027-01-01 시행, 월 보수 기준',
      },
      {
        label: '국민건강보험법 시행령 제44조(보험료율)',
        href: LAW('국민건강보험법 시행령', '제44조'),
      },
    ],
  },
  {
    slug: 'vat-final-return-january',
    category: 'work',
    title: '부가가치세 2기 확정신고 — 2027년 1월 25일까지 할 일',
    description:
      '2026년 2기 부가가치세 확정신고 기한(2027년 1월 25일), 개인·법인·간이과세자별 신고 기간, 납부세액 계산 예시, 공제 안 되는 매입세액, 신용카드 매출 세액공제 1.3%, 늦으면 붙는 가산세를 정리합니다.',
    lead: '1월 25일은 부가가치세 확정신고 마감입니다. 6개월(간이과세자는 1년) 치 매출과 매입을 정리해 신고하고, 10월에 낸 예정고지 세액은 빼고 냅니다.',
    published: '2026-12-22',
    updated: '2027-01-02',
    legal: true,
    checked: '2027-01-02',
    tools: ['percent-calc', 'calculator', 'date-calc'],
    forms: ['tax-invoice', 'sales-daily'],
    sources: [
      {
        label: '부가가치세법 제49조(확정신고와 납부)',
        href: LAW('부가가치세법', '제49조'),
        note: '과세기간이 끝난 뒤 25일 이내',
      },
      {
        label: '부가가치세법 제48조(예정신고와 납부)',
        href: LAW('부가가치세법', '제48조'),
        note: '개인사업자 예정고지(직전 납부세액의 50%, 50만 원 미만은 고지하지 않음)',
      },
      {
        label: '부가가치세법 시행령 제90조(예정신고와 납부)',
        href: LAW('부가가치세법 시행령', '제90조'),
        note: '예정고지 대상 법인(직전 과세기간 공급가액 1억 5천만 원 미만)',
      },
      { label: '부가가치세법 제37조(납부세액 등의 계산)', href: LAW('부가가치세법', '제37조') },
      {
        label: '부가가치세법 제39조(공제하지 아니하는 매입세액)',
        href: LAW('부가가치세법', '제39조'),
      },
      {
        label: '부가가치세법 제46조(신용카드 등의 사용에 따른 세액공제 등)',
        href: LAW('부가가치세법', '제46조'),
        note: '2027년 12월 31일까지 1.3%, 연 1천만 원 한도',
      },
      {
        label: '부가가치세법 제67조·제69조(간이과세자의 신고와 납부, 납부의무 면제)',
        href: LAW('부가가치세법', '제69조'),
        note: '공급대가 4,800만 원 미만 납부의무 면제',
      },
      {
        label: '부가가치세법 시행령 제109조(간이과세의 적용 범위)',
        href: LAW('부가가치세법 시행령', '제109조'),
        note: '1억 400만 원',
      },
      {
        label: '국세기본법 제47조의2~제47조의4(무신고·과소신고·납부지연 가산세)',
        href: LAW('국세기본법', '제47조의2'),
      },
      {
        label: '국세기본법 시행령 제27조의4(납부지연가산세 이자율)',
        href: LAW('국세기본법 시행령', '제27조의4'),
        note: '1일 10만분의 22',
      },
      {
        label: '국세기본법 제48조(가산세 감면 등)',
        href: LAW('국세기본법', '제48조'),
        note: '기한 후 신고 시 무신고 가산세 감면(1주일 이내 75%, 2027. 1. 1. 시행)',
      },
    ],
  },
  {
    slug: 'year-end-tax-settlement-2026',
    category: 'work',
    title: '2026년 귀속 연말정산 — 1월 15일 간소화 개통 전에 챙길 것',
    description:
      '2026년 귀속 연말정산의 날짜별 할 일, 2026년부터 달라진 월세·교육비·신용카드·보육수당 혜택, 간소화에 안 뜨는 자료 챙기는 법을 국세청 안내로 정리했습니다.',
    lead: '연말정산은 1월에 서류를 내는 일로만 보이지만, 공제 대상 지출과 요건은 대부분 12월 31일을 기준으로 갈립니다. 간소화 서비스가 열리는 1월 15일 전에 챙길 것부터 날짜 순으로 정리했습니다.',
    published: '2026-12-21',
    updated: '2026-12-21',
    legal: true,
    disclaimer:
      '이 글은 2026-12-21 기준 국세청 안내를 정리한 일반 안내이며, 개별 사안에 대한 세무 자문이 아닙니다. 공제 요건은 개인 사정에 따라 달라질 수 있으니 국세청 상담센터(국번 없이 126)나 세무사에게 확인하세요. 연말정산 상담은 126 → 1 → 5(간소화 서비스), 세법 상담은 126 → 2 → 3입니다. 다만 2027년 1월 상담 집중 기간에는 단축번호가 바뀔 수 있습니다.',
    checked: '2026-12-21',
    tools: ['date-calc'],
    forms: ['payslip'],
    sources: [
      {
        label:
          '국세청 보도참고자료 「연말정산 꼼꼼하게 챙겨서 혜택으로 돌려받으세요」 (2026-12-16)',
        href: 'https://nts.go.kr/comm/nttFileDownload.do?fileKey=ce0344d3cb634f0eddb7a05cff652894',
        note: '간소화 개통일, 일괄제공 일정, 달라지는 혜택, 자주 실수하는 사례',
      },
      {
        label: '국세청 「2026년 귀속 근로자를 위한 연말정산 안내」',
        href: 'https://nts.go.kr/comm/nttFileDownload.do?fileKey=82e64c44b16dc190b1b013be62e93791',
        note: '2월 급여 정산, 환급·추가납부, 경정청구',
      },
      {
        label: '국세청 연말정산 종합안내',
        href: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7874&mi=2303',
        note: '교육비 세액공제 한도·공제율',
      },
      {
        label: '국세청 자주묻는Q&A — 연말정산 간소화',
        // 초안의 주소에 붙어 있던 세션 값(;jsessionid=…)은 뺐다 — 없어도 같은 페이지가 열린다
        href: 'https://call.nts.go.kr/call/qna/selectHomeQnaInfo.do?mi=12984&ctgId=CTG11611',
        note: '조회되지 않는 자료, 교복·의료비 대처',
      },
    ],
  },
  {
    slug: 'merge-split-pdf-methods',
    category: 'file',
    title: 'PDF 합치기·나누기, 방법별 장단점 비교',
    description:
      '윈도우·맥 기본 기능, 유료 PDF 프로그램, 업로드형 온라인 사이트, 브라우저 처리 도구로 PDF를 합치고 나누는 방법을 보안·비용·편의 기준으로 비교했습니다.',
    lead: 'PDF를 합치는 방법은 여러 가지지만, 서류에 개인정보가 들어 있다면 “파일이 어디로 가는가”부터 따져야 합니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    tools: ['pdf-merge', 'pdf-split', 'pdf-organize', 'pdf-compress'],
    forms: [],
    sources: [{ label: '오피스킷 작동 원리 — 파일이 서버로 가지 않는 이유', href: '/method/' }],
  },
  {
    slug: 'open-hwp-without-hangul',
    category: 'file',
    title: '한글 프로그램 없이 HWP 파일 여는 법',
    description:
      '한글(한컴오피스)이 설치되지 않은 PC·맥·휴대폰에서 HWP·HWPX 파일을 열고, 인쇄하고, PDF로 바꾸는 방법을 상황별로 정리했습니다.',
    lead: '공문이나 지원서 양식이 HWP로 오면 당황하게 됩니다. 보기만 할지, 고쳐야 할지에 따라 방법이 달라집니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    tools: ['hwpx-viewer', 'hwpx-to-pdf', 'pdf-merge'],
    forms: [],
    sources: [{ label: '한컴오피스 뷰어 내려받기(한글과컴퓨터)', href: 'https://www.hancom.com/' }],
  },
  {
    slug: 'heic-to-jpg',
    category: 'file',
    title: '아이폰 HEIC 사진, JPG로 바꾸는 세 가지 방법',
    description:
      '아이폰 사진이 HEIC로 저장되는 이유, 관공서·쇼핑몰에 올릴 때 JPG로 바꾸는 방법, 앞으로 찍는 사진을 JPG로 저장하는 설정을 정리했습니다.',
    lead: '업로드 화면에서 아이폰 사진이 안 올라간다면 대부분 HEIC 형식 때문입니다. 이미 찍은 사진과 앞으로 찍을 사진은 해결 방법이 다릅니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    tools: ['heic-to-jpg', 'image-compress', 'jpg-to-pdf', 'doc-scanner'],
    forms: [],
    sources: [],
  },
  {
    slug: 'reduce-pdf-size-for-email',
    category: 'file',
    title: '메일 첨부 한도에 걸린 PDF, 용량 줄이는 순서',
    description:
      'PDF 용량이 커지는 이유와, 메일 첨부 한도에 맞춰 줄이는 순서(압축 → 사진 정리 → 나누기)를 예시 용량과 함께 설명합니다.',
    lead: 'PDF가 큰 이유는 거의 언제나 사진입니다. 무엇이 용량을 차지하는지 알면 줄이는 순서가 정해집니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    tools: ['pdf-compress', 'pdf-split', 'image-compress', 'pdf-grayscale'],
    forms: [],
    sources: [
      {
        label: 'Gmail 고객센터 — 첨부파일 크기 제한',
        href: 'https://support.google.com/mail/answer/6584',
      },
    ],
  },
  {
    slug: 'dictation-notebook-tips',
    category: 'kids',
    title: '초등 받아쓰기·글씨 연습 공책, 이렇게 쓰면 좋아요',
    description:
      '받아쓰기 노트와 8칸·10칸 국어 공책을 고르는 기준, 집에서 받아쓰기 연습을 하는 순서, 글씨 연습을 오래 이어 가는 요령을 정리했습니다.',
    lead: '받아쓰기 연습은 많이 쓰는 것보다 “틀린 낱말을 다시 쓰는 순서”가 중요합니다. 공책은 그 순서를 돕는 도구입니다.',
    published: '2026-11-29',
    updated: '2026-11-29',
    tools: [],
    forms: ['dictation-notebook', 'korean-notebook-8', 'korean-notebook-10', 'vocabulary-notebook'],
    sources: [],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

/** 도구·양식 페이지에서 이 글로 잇는다. */
export function guidesForTool(slug: string): Guide[] {
  return GUIDES.filter((guide) => guide.tools.includes(slug));
}

export function guidesForForm(slug: string): Guide[] {
  return GUIDES.filter((guide) => guide.forms.includes(slug));
}
