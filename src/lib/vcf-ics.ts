/**
 * VCF(vCard)·ICS(iCalendar) 텍스트 파서.
 * 서버 전송 없이 브라우저에서 연락처와 일정을 읽기 위한 최소 구현이다.
 * 반복 일정(RRULE)은 전개하지 않고 원문을 보여 준다.
 */

import { rowsToCsv } from './csv-cell';

export interface Contact {
  name: string;
  phones: string[];
  emails: string[];
  org?: string;
  title?: string;
  address?: string;
  note?: string;
}

export interface DateInfo {
  text: string;
  sort: number;
  allDay: boolean;
}

export interface CalendarEvent {
  summary: string;
  start?: DateInfo;
  end?: DateInfo;
  location?: string;
  description?: string;
  rrule?: string;
  status?: string;
}

export interface ParsedFile {
  kind: 'vcf' | 'ics' | 'both' | 'unknown';
  contacts: Contact[];
  events: CalendarEvent[];
  warnings: string[];
}

interface Property {
  name: string;
  params: Map<string, string>;
  value: string;
}

const utf8 = new TextDecoder('utf-8');
const utf8Fatal = new TextDecoder('utf-8', { fatal: true });

/** UTF-8을 우선 시도하고, 실패하면 EUC-KR로 읽는다. */
export function decodeText(bytes: Uint8Array): string {
  try {
    return utf8Fatal.decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    try {
      return new TextDecoder('euc-kr').decode(bytes).replace(/^\uFEFF/, '');
    } catch {
      return utf8.decode(bytes).replace(/^\uFEFF/, '');
    }
  }
}

function unfold(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
    .reduce<string[]>((lines, line) => {
      const last = lines[lines.length - 1];
      // 줄 끝 «=»는 QUOTED-PRINTABLE 값에서만 이어짐 표시다. 사진(base64)·주소 끝의 «=»에
      // 적용하면 다음 줄의 전화번호가 앞줄에 붙어 사라진다.
      if (last?.endsWith('=') && /^[^:]*QUOTED-PRINTABLE[^:]*:/i.test(last)) {
        lines[lines.length - 1] = last.slice(0, -1) + line;
      } else {
        lines.push(line);
      }
      return lines;
    }, [])
    .join('\n');
}

/** 구분자로 나눈다. 앞에 «\\»가 붙은 구분자는 글자로 남긴다. */
function splitEscaped(value: string, separator: string): string[] {
  const parts = [''];
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index] ?? '';
    if (char === '\\' && index + 1 < value.length) {
      parts[parts.length - 1] += char + value[index + 1];
      index += 1;
    } else if (char === separator) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map(unescapeValue);
}

function unescapeValue(value: string): string {
  return value.replace(/\\([\\,;nN])/g, (_, char: string) => {
    if (char === 'n' || char === 'N') return '\n';
    return char;
  });
}

function parseProperty(line: string): Property | null {
  const colon = line.indexOf(':');
  if (colon <= 0) return null;
  const left = line.slice(0, colon);
  const raw = line.slice(colon + 1);
  const parts = left.split(';');
  const name = (parts.shift() ?? '').split('.').pop()?.toUpperCase() ?? '';
  if (!name) return null;
  const params = new Map<string, string>();
  for (const part of parts) {
    const [key, ...rest] = part.split('=');
    if (!key) continue;
    params.set(key.toUpperCase(), rest.join('=').replace(/^"|"$/g, ''));
  }
  let value = raw;
  if (params.get('ENCODING')?.toUpperCase() === 'QUOTED-PRINTABLE') {
    value = decodeQuotedPrintable(raw, params.get('CHARSET') ?? 'utf-8');
  }
  return { name, params, value };
}

function decodeQuotedPrintable(value: string, charset: string): string {
  const bytes: number[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === '=' && /^[0-9A-Fa-f]{2}$/.test(value.slice(index + 1, index + 3))) {
      bytes.push(Number.parseInt(value.slice(index + 1, index + 3), 16));
      index += 2;
    } else {
      const char = value[index] ?? '';
      for (const byte of new TextEncoder().encode(char)) bytes.push(byte);
    }
  }
  try {
    return new TextDecoder(charset).decode(new Uint8Array(bytes));
  } catch {
    return utf8.decode(new Uint8Array(bytes));
  }
}

function parseProperties(block: string): Property[] {
  return block
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^BEGIN:/i.test(line) && !/^END:/i.test(line))
    .map(parseProperty)
    .filter((property): property is Property => property !== null);
}

function first(properties: Property[], name: string): string | undefined {
  return properties.find((property) => property.name === name)?.value.trim();
}

function all(properties: Property[], name: string): string[] {
  return properties
    .filter((property) => property.name === name)
    .map((property) => property.value.trim())
    .filter(Boolean);
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function displayName(properties: Property[]): string {
  const full = first(properties, 'FN');
  if (full) return unescapeValue(full);
  const structured = first(properties, 'N');
  if (!structured) return '(이름 없음)';
  const parts = splitEscaped(structured, ';');
  const family = parts[0] ?? '';
  const given = parts[1] ?? '';
  if (!family && !given) return '(이름 없음)';
  const korean = /[\uAC00-\uD7A3]/.test(family + given);
  return korean ? `${family}${given}` : [given, family].filter(Boolean).join(' ');
}

export function parseVcf(text: string): Contact[] {
  const contacts: Contact[] = [];
  for (const block of unfold(text)
    .split(/BEGIN:VCARD/i)
    .slice(1)) {
    const content = block.split(/END:VCARD/i)[0] ?? '';
    const properties = parseProperties(content);
    if (properties.length === 0) continue;
    const company = first(properties, 'ORG');
    const address = first(properties, 'ADR');
    contacts.push({
      name: displayName(properties),
      phones: unique(all(properties, 'TEL').map(unescapeValue)),
      emails: unique(all(properties, 'EMAIL').map(unescapeValue)),
      org: company ? splitEscaped(company, ';').filter(Boolean).join(' · ') : undefined,
      title: first(properties, 'TITLE')
        ? unescapeValue(first(properties, 'TITLE') ?? '')
        : undefined,
      address: address
        ? splitEscaped(address, ';')
            .map((part) => part.trim())
            .filter(Boolean)
            .join(' ')
        : undefined,
      note: first(properties, 'NOTE') ? unescapeValue(first(properties, 'NOTE') ?? '') : undefined,
    });
  }
  return contacts;
}

function formatDate(date: Date, allDay: boolean): string {
  const formatted = new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    ...(allDay ? {} : { hour: '2-digit', minute: '2-digit' }),
  }).format(date);
  return formatted;
}

/** Outlook이 쓰는 이름 → 표준 시간대 이름. */
const WINDOWS_ZONES: Record<string, string> = {
  'Korea Standard Time': 'Asia/Seoul',
  'Tokyo Standard Time': 'Asia/Tokyo',
  'China Standard Time': 'Asia/Shanghai',
  'Singapore Standard Time': 'Asia/Singapore',
  'GMT Standard Time': 'Europe/London',
  'W. Europe Standard Time': 'Europe/Berlin',
  'Romance Standard Time': 'Europe/Paris',
  'Eastern Standard Time': 'America/New_York',
  'Central Standard Time': 'America/Chicago',
  'Pacific Standard Time': 'America/Los_Angeles',
  UTC: 'UTC',
};

/** 그 시간대의 시각을 실제 시점으로 바꾼다. 모르는 시간대면 null. */
function zonedTime(wall: number, zone: string): Date | null {
  try {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone: WINDOWS_ZONES[zone] ?? zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    const offset = (time: number) => {
      const part = Object.fromEntries(
        format.formatToParts(new Date(time)).map((entry) => [entry.type, Number(entry.value)]),
      ) as Record<string, number>;
      const shown = Date.UTC(
        part.year ?? 0,
        (part.month ?? 1) - 1,
        part.day ?? 1,
        part.hour ?? 0,
        part.minute ?? 0,
        part.second ?? 0,
      );
      return shown - time;
    };
    const guess = wall - offset(wall);
    return new Date(wall - offset(guess));
  } catch {
    return null;
  }
}

export function parseIcsDate(value: string | undefined, zone?: string): DateInfo | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  const allDay = /^\d{8}$/.test(raw);
  const match = raw.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!match) return undefined;
  const [, year, month, day, hour, minute, second, zulu] = match;
  const numbers = [year, month, day, hour ?? '0', minute ?? '0', second ?? '0'].map(Number);
  const [y, m, d, h, min, s] = numbers as [number, number, number, number, number, number];
  const zoned = !zulu && !allDay && zone ? zonedTime(Date.UTC(y, m - 1, d, h, min, s), zone) : null;
  const date =
    zoned ?? (zulu ? new Date(Date.UTC(y, m - 1, d, h, min, s)) : new Date(y, m - 1, d, h, min, s));
  if (Number.isNaN(date.getTime())) return undefined;
  // 모르는 시간대는 바꾸지 않고, 어느 시간대 시각인지 함께 보여 준다.
  const suffix = zone && !zoned && !zulu && !allDay ? ` (${zone})` : '';
  return { text: formatDate(date, allDay) + suffix, sort: date.getTime(), allDay };
}

/** 종일 일정의 DTEND는 끝난 «다음 날»이다. 사람이 읽는 마지막 날로 바꾸고, 하루짜리면 비운다. */
function inclusiveEnd(start?: DateInfo, end?: DateInfo): DateInfo | undefined {
  if (!start?.allDay || !end?.allDay) return end;
  const date = new Date(end.sort);
  date.setDate(date.getDate() - 1);
  if (date.getTime() <= start.sort) return undefined;
  return { text: formatDate(date, true), sort: date.getTime(), allDay: true };
}

export function parseIcs(text: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const block of unfold(text)
    .split(/BEGIN:VEVENT/i)
    .slice(1)) {
    // 알림(VALARM)에도 DESCRIPTION이 있어 일정 설명과 섞이지 않게 뺀다.
    const content = (block.split(/END:VEVENT/i)[0] ?? '').replace(
      /BEGIN:VALARM[\s\S]*?END:VALARM/gi,
      '',
    );
    const properties = parseProperties(content);
    if (properties.length === 0) continue;
    const dateOf = (name: string) => {
      const property = properties.find((entry) => entry.name === name);
      return property ? parseIcsDate(property.value, property.params.get('TZID')) : undefined;
    };
    const start = dateOf('DTSTART');
    const end = inclusiveEnd(start, dateOf('DTEND'));
    events.push({
      summary: first(properties, 'SUMMARY')
        ? unescapeValue(first(properties, 'SUMMARY') ?? '')
        : '(제목 없음)',
      start,
      end,
      location: first(properties, 'LOCATION')
        ? unescapeValue(first(properties, 'LOCATION') ?? '')
        : undefined,
      description: first(properties, 'DESCRIPTION')
        ? unescapeValue(first(properties, 'DESCRIPTION') ?? '')
        : undefined,
      rrule: first(properties, 'RRULE'),
      status: first(properties, 'STATUS'),
    });
  }
  return events.sort(
    (a, b) =>
      (a.start?.sort ?? Number.POSITIVE_INFINITY) - (b.start?.sort ?? Number.POSITIVE_INFINITY),
  );
}

export function parseVcfIcs(text: string): ParsedFile {
  const hasVcard = /BEGIN:VCARD/i.test(text);
  const hasEvent = /BEGIN:VEVENT/i.test(text);
  const contacts = hasVcard ? parseVcf(text) : [];
  const events = hasEvent ? parseIcs(text) : [];
  const warnings: string[] = [];
  if (!hasVcard && !hasEvent) warnings.push('VCF(VCard) 또는 ICS(iCalendar) 파일이 아닙니다.');
  else if (contacts.length === 0 && events.length === 0)
    warnings.push('연락처나 일정을 찾지 못했습니다.');
  const kind = hasVcard && hasEvent ? 'both' : hasVcard ? 'vcf' : hasEvent ? 'ics' : 'unknown';
  return { kind, contacts, events, warnings };
}

function toCsv(rows: string[][]): string {
  return rowsToCsv(rows, { eol: '\r\n', quoteAll: true });
}

export function contactsToCsv(contacts: Contact[]): string {
  return toCsv([
    ['이름', '전화', '이메일', '회사', '직함', '주소', '메모'],
    ...contacts.map((contact) => [
      contact.name,
      contact.phones.join(' / '),
      contact.emails.join(' / '),
      contact.org ?? '',
      contact.title ?? '',
      contact.address ?? '',
      contact.note ?? '',
    ]),
  ]);
}

export function eventsToCsv(events: CalendarEvent[]): string {
  return toCsv([
    ['일정', '시작', '종료', '장소', '설명', '반복', '상태'],
    ...events.map((event) => [
      event.summary,
      event.start?.text ?? '',
      event.end?.text ?? '',
      event.location ?? '',
      event.description ?? '',
      event.rrule ?? '',
      event.status ?? '',
    ]),
  ]);
}

// ── 만들기(직렬화) ─────────────────────────────────────────────
// 읽기 파서와 같은 파일에 두어 vCard·ICS 규칙을 한곳에서 관리한다.

export interface VCardInput {
  name: string;
  org?: string;
  title?: string;
  phone?: string;
  email?: string;
  address?: string;
  note?: string;
}

export interface IcsEventInput {
  summary: string;
  /** YYYY-MM-DD */
  start: string;
  /** YYYY-MM-DD. 비우면 start와 같다. */
  end?: string;
  /** HH:MM. 종일 일정이면 비운다. */
  startTime?: string;
  /** HH:MM. 종일 일정이면 비운다. */
  endTime?: string;
  allDay: boolean;
  location?: string;
  description?: string;
  url?: string;
  /** 5·10·15·30·60분 전 알림. null/0이면 알림 없음. */
  reminderMinutes?: number | null;
}

const encoder = new TextEncoder();

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/** 75옥텟 규칙에 맞춰 줄을 접는다. 이어지는 줄은 공백으로 시작한다. */
function foldLine(line: string): string {
  if (!line) return '';
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 73 && current) {
      parts.push(current);
      current = ` ${char}`;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  parts.push(current);
  return parts.join('\r\n');
}

/** 연락처 한 명을 vCard 3.0 텍스트로 만든다. */
/** 3자 이름에서도 흔히 쓰이는 두 글자 성. 황보·선우·서문은 “황/보라”처럼 한 글자 성과 헷갈려 4자일 때만 본다. */
const DOUBLE_SURNAMES_SAFE = ['남궁', '제갈', '독고', '사공'];
const DOUBLE_SURNAMES = [...DOUBLE_SURNAMES_SAFE, '황보', '선우', '서문', '동방'];

/**
 * vCard N(성;이름) 값을 만든다. 한글 이름은 성을 앞에서 떼고(복성 포함),
 * 띄어 쓴 영문 이름은 마지막 단어를 성으로 본다. 나눌 수 없으면 이름 칸에 통째로 둔다.
 * 폰 연락처가 성 기준으로 정렬·표시할 때 쓴다(FN은 입력 그대로).
 */
export function splitPersonName(name: string): { family: string; given: string } {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (/^[가-힣]{2,4}$/.test(trimmed)) {
    const head = trimmed.slice(0, 2);
    const double =
      (trimmed.length === 4 && DOUBLE_SURNAMES.includes(head)) ||
      (trimmed.length === 3 && DOUBLE_SURNAMES_SAFE.includes(head));
    const cut = double ? 2 : 1;
    return { family: trimmed.slice(0, cut), given: trimmed.slice(cut) };
  }
  const words = trimmed.split(' ');
  if (
    words.length === 2 &&
    /^[가-힣]{1,2}$/.test(words[0] ?? '') &&
    /^[가-힣]{1,3}$/.test(words[1] ?? '')
  ) {
    return { family: words[0] ?? '', given: words[1] ?? '' };
  }
  if (words.length >= 2 && words.every((word) => /^[A-Za-z][A-Za-z.'-]*$/.test(word))) {
    return { family: words[words.length - 1] ?? '', given: words.slice(0, -1).join(' ') };
  }
  return { family: '', given: trimmed };
}

export function serializeVCard(contact: VCardInput): string {
  const name = contact.name.trim() || '연락처';
  const { family, given } = splitPersonName(name);
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeText(family)};${escapeText(given)};;;`,
    `FN:${escapeText(name)}`,
  ];
  if (contact.org?.trim()) lines.push(`ORG:${escapeText(contact.org.trim())}`);
  if (contact.title?.trim()) lines.push(`TITLE:${escapeText(contact.title.trim())}`);
  if (contact.phone?.trim()) lines.push(`TEL;TYPE=CELL:${escapeText(contact.phone.trim())}`);
  if (contact.email?.trim()) lines.push(`EMAIL;TYPE=INTERNET:${escapeText(contact.email.trim())}`);
  if (contact.address?.trim())
    lines.push(`ADR;TYPE=WORK:;;${escapeText(contact.address.trim())};;;;`);
  if (contact.note?.trim()) lines.push(`NOTE:${escapeText(contact.note.trim())}`);
  lines.push('END:VCARD');
  return lines.map(foldLine).join('\r\n');
}

export function serializeVCardFile(contacts: readonly VCardInput[]): string {
  if (contacts.length === 0) throw new Error('연락처를 하나 이상 입력하세요.');
  return `${contacts.map(serializeVCard).join('\r\n')}\r\n`;
}

export function vCardFileName(date = new Date()): string {
  return `연락처-${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}.vcf`;
}

function parseDate(value: string): [number, number, number] | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compactDate(value: string): string {
  const parts = parseDate(value);
  if (!parts) throw new Error('날짜 형식이 올바르지 않습니다.');
  return `${parts[0]}${pad2(parts[1])}${pad2(parts[2])}`;
}

function addDays(value: string, days: number): string {
  const parts = parseDate(value);
  if (!parts) throw new Error('날짜 형식이 올바르지 않습니다.');
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function compactTime(value: string | undefined, label: string): string {
  const match = value?.match(/^(\d{2}):(\d{2})$/);
  if (!match) throw new Error(`${label} 시간을 입력하세요.`);
  return `${match[1]}${match[2]}00`;
}

function formatStamp(date: Date): string {
  return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;
}

/** 'YYYYMMDDTHHMMSS'(기기 현지 시각)를 UTC 'YYYYMMDDTHHMMSSZ'로 바꾼다. */
function localToUtcStamp(local: string): string {
  const [, y, mo, d, h, mi, se] =
    local.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/) ?? [];
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(se));
  return formatStamp(date);
}

function makeUid(): string {
  const random = globalThis.crypto?.randomUUID?.();
  return random ? `${random}@otgit` : `${Date.now()}-${Math.random().toString(36).slice(2)}@otgit`;
}

/** 일정 하나를 VEVENT 텍스트로 만든다. */
export function serializeIcsEvent(
  event: IcsEventInput,
  options: { uid?: string; stamp?: Date } = {},
): string {
  const summary = event.summary.trim() || '일정';
  const startDate = compactDate(event.start);
  const endDateRaw = event.end?.trim() || event.start;
  const endDate = compactDate(endDateRaw);
  if (endDate < startDate) throw new Error('종료일이 시작일보다 빠릅니다.');

  const lines = [
    'BEGIN:VEVENT',
    `UID:${options.uid ?? makeUid()}`,
    `DTSTAMP:${formatStamp(options.stamp ?? new Date())}`,
  ];

  if (event.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${startDate}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(addDays(endDateRaw, 1))}`);
  } else {
    const startTime = compactTime(event.startTime, '시작');
    const endTime = compactTime(event.endTime, '종료');
    const start = `${startDate}T${startTime}`;
    const end = `${endDate}T${endTime}`;
    if (end <= start) throw new Error('종료 시간이 시작 시간보다 빠릅니다.');
    // 시각은 기기 현지 시간으로 받아 UTC(Z)로 저장한다. 시간대 없는 “floating” 시각은
    // 받는 사람의 시간대로 그대로 읽혀, 해외에서 열면 회의 시각이 어긋난다.
    lines.push(`DTSTART:${localToUtcStamp(start)}`);
    lines.push(`DTEND:${localToUtcStamp(end)}`);
  }

  lines.push(`SUMMARY:${escapeText(summary)}`);
  if (event.location?.trim()) lines.push(`LOCATION:${escapeText(event.location.trim())}`);
  if (event.description?.trim()) lines.push(`DESCRIPTION:${escapeText(event.description.trim())}`);
  if (event.url?.trim()) lines.push(`URL:${event.url.trim()}`);

  const reminder = event.reminderMinutes ?? 0;
  if (reminder > 0) {
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push('DESCRIPTION:일정 알림');
    lines.push(`TRIGGER:-PT${Math.round(reminder)}M`);
    lines.push('END:VALARM');
  }

  lines.push('END:VEVENT');
  return lines.map(foldLine).join('\r\n');
}

export function serializeIcsFile(events: readonly IcsEventInput[]): string {
  if (events.length === 0) throw new Error('일정을 하나 이상 입력하세요.');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//오피스킷//ICS Maker//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events.map((event) => serializeIcsEvent(event)),
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}

export function icsFileName(date = new Date()): string {
  return `일정-${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}.ics`;
}
