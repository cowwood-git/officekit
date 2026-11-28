/**
 * 달력 날짜 ↔ 공책 장 번호. 시작일이 속한 주의 월요일을 1주 월요일(0번 장)로 둔다.
 * 날짜는 'YYYY-MM-DD' 문자열로만 다루고 UTC 자정으로 계산해 시간대·서머타임 영향을 없앤다.
 */
const DAY_MS = 86_400_000;

export function parseDate(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`날짜 형식이 아님: ${value}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function addDays(value: string, days: number): string {
  return formatDate(parseDate(value) + days * DAY_MS);
}

/** 0=월 … 6=일 */
export function weekdayIndex(value: string): number {
  return (new Date(parseDate(value)).getUTCDay() + 6) % 7;
}

export function mondayOf(value: string): string {
  return addDays(value, -weekdayIndex(value));
}

/** 시작일 기준 그 날짜의 장 번호. 시작 주 월요일보다 앞이면 음수. */
export function pageIndexFor(start: string, date: string): number {
  return Math.round((parseDate(date) - parseDate(mondayOf(start))) / DAY_MS);
}

export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 달력 표: 그 달 1일이 속한 주 월요일부터 마지막 날이 속한 주 일요일까지. */
export function monthGrid(value: string): string[] {
  const first = `${value.slice(0, 7)}-01`;
  const start = mondayOf(first);
  const nextMonth = new Date(parseDate(first));
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const last = formatDate(nextMonth.getTime() - DAY_MS);
  const end = addDays(mondayOf(last), 6);
  const days: string[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}
