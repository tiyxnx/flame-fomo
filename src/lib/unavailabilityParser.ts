import { ClassScheduleItem, VenueZone } from '@/types';
import { getLocalIsoDate, getLocalWeekdayName, getOffsetLocalIsoDate, parseLocalDate } from '@/lib/dateUtils';

export type WeekdayName = ClassScheduleItem['day'];

const ORDERED_WEEKDAYS: readonly WeekdayName[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const WEEKDAY_PATTERN_MAP: Array<{ regex: RegExp; day: WeekdayName }> = [
  { regex: /\b(?:mondays?|mon)\b/i, day: 'Monday' },
  { regex: /\b(?:tuesdays?|tues?)\b/i, day: 'Tuesday' },
  { regex: /\b(?:wednesdays?|weds?)\b/i, day: 'Wednesday' },
  { regex: /\b(?:thursdays?|thurs?|thu)\b/i, day: 'Thursday' },
  { regex: /\b(?:fridays?|fri)\b/i, day: 'Friday' },
  { regex: /\b(?:saturdays?|sat)\b/i, day: 'Saturday' },
  { regex: /\b(?:sundays?|sun)\b/i, day: 'Sunday' },
];

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

export interface UnavailabilityCandidate {
  item: ClassScheduleItem;
  sourceLabel: string;
  selectedByDefault: boolean;
}

export interface ParsedUnavailabilityResult {
  candidates: UnavailabilityCandidate[];
  warnings: string[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10));
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

function fromMinutes(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMins));
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${pad2(hh)}:${pad2(mm)}`;
}

function normalizeOcrAndWhitespace(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u2012\u2013\u2014\u2015]/g, '-')
    .replace(/[|•●▪◦]/g, '\n')
    // Normalize common OCR dot separator inside times like "10.30 AM" or "14.15 - 15.30"
    .replace(/\b(\d{1,2})\.(\d{2})(?=\s*(?:am|pm|a\.m\.|p\.m\.|-|to|until))/gi, '$1:$2')
    .replace(/\b(\d{1,2})\.(\d{2})\b/g, (full, h, m) => {
      const hn = parseInt(h, 10);
      const mn = parseInt(m, 10);
      return hn >= 0 && hn <= 23 && mn >= 0 && mn <= 59 ? `${h}:${m}` : full;
    })
    .replace(/\ba\.m\./gi, 'am')
    .replace(/\bp\.m\./gi, 'pm')
    .trim();
}

function formatTime24(hour: number, minute: number, meridiem?: string): string | null {
  if (isNaN(hour) || isNaN(minute) || minute < 0 || minute > 59) return null;
  const mer = meridiem?.toLowerCase();
  let h = hour;
  if (mer === 'pm') {
    if (h >= 1 && h <= 11) h += 12;
  } else if (mer === 'am') {
    if (h === 12) h = 0;
  }
  if (h < 0 || h > 23) return null;
  return `${pad2(h)}:${pad2(minute)}`;
}

function inferCampusZone(text: string): VenueZone {
  const lower = text.toLowerCase();
  if (/gym|swimming|arjuna|football|cricket|basketball|tennis|badminton|squash|padel|pickleball|sport|match|practice|training|track/i.test(lower)) {
    return 'Sports';
  }
  if (/aahar|rasoi|charlies|coffee|cafe|juice|hashtag|dining|lunch|dinner/i.test(lower)) {
    return 'Eateries';
  }
  if (/shantiniketan|auditorium|kalidas|amphitheatre|rehearsal|theatre|dance|music|studio|club/i.test(lower)) {
    return 'Shantiniketan/Recreational';
  }
  if (/garden|lake|lawn|valley/i.test(lower)) {
    return 'Flora & Fauna';
  }
  return 'Academics';
}

function extractLocationRoom(text: string): { room?: string; cleaned: string } {
  // Check explicit "in APJ 104" / "at ARB 201" / "room VKS001"
  const buildingMatch = text.match(
    /\b(?:in|at|@|room)?\s*\b((?:APJ|ARB|CHK|RNJ|BHS|TGR|VKS)\s*-?\s*\d{2,3}[A-Z]?)\b/i
  );
  if (buildingMatch) {
    const room = buildingMatch[1].replace(/\s+/g, '').toUpperCase();
    const cleaned = text.replace(buildingMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { room, cleaned };
  }

  const namedVenueMatch = text.match(
    /\b(?:in|at|@)\s+((?:Arjuna(?:\s+Sports\s+Complex)?|Vivekananda\s+Library|Library|Shantiniketan(?:\s+Auditorium)?|Kalidas(?:\s+Theatre|\s+Auditorium)?|Chandragupta|Ramanujan|Chanakya|Tagore|Aahar|Rasoi|FLAME\s+Plaza|Gym|Pool|Cricket\s+Ground|Football\s+(?:Field|Ground)|Design\s+Lab)(?:\s+[A-Za-z0-9#-]{1,12})?)/i
  );
  if (namedVenueMatch) {
    const room = namedVenueMatch[1].trim();
    const cleaned = text.replace(namedVenueMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { room, cleaned };
  }

  return { cleaned: text };
}

function extractSpecificDates(clause: string, refDate: Date): { dates: string[]; matchedSpans: string[] } {
  const dates: string[] = [];
  const matchedSpans: string[] = [];

  const pushUniqueDate = (iso: string, span: string) => {
    if (!dates.includes(iso)) dates.push(iso);
    matchedSpans.push(span);
  };

  // Relative keywords
  if (/\btoday\b/i.test(clause)) {
    pushUniqueDate(getLocalIsoDate(refDate), 'today');
  }
  if (/\btomorrow\b/i.test(clause)) {
    pushUniqueDate(getOffsetLocalIsoDate(1, refDate), 'tomorrow');
  }

  // ISO YYYY-MM-DD
  for (const m of clause.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)) {
    if (parseLocalDate(m[1])) {
      pushUniqueDate(m[1], m[0]);
    }
  }

  // "Dec 12", "December 12th", "Dec 12, 2026"
  for (const m of clause.matchAll(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(20\d{2}))?\b/gi
  )) {
    const monthIdx = MONTH_INDEX[m[1].toLowerCase()];
    const dayNum = parseInt(m[2], 10);
    const yearNum = m[3] ? parseInt(m[3], 10) : refDate.getFullYear();
    if (monthIdx !== undefined && dayNum >= 1 && dayNum <= 31) {
      let candidate = new Date(yearNum, monthIdx, dayNum);
      if (!m[3] && candidate.getTime() < new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 14).getTime()) {
        candidate = new Date(yearNum + 1, monthIdx, dayNum);
      }
      pushUniqueDate(getLocalIsoDate(candidate), m[0]);
    }
  }

  // "12 Dec", "12th December"
  for (const m of clause.matchAll(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s*,?\s*(20\d{2}))?\b/gi
  )) {
    const dayNum = parseInt(m[1], 10);
    const monthIdx = MONTH_INDEX[m[2].toLowerCase()];
    const yearNum = m[3] ? parseInt(m[3], 10) : refDate.getFullYear();
    if (monthIdx !== undefined && dayNum >= 1 && dayNum <= 31) {
      let candidate = new Date(yearNum, monthIdx, dayNum);
      if (!m[3] && candidate.getTime() < new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 14).getTime()) {
        candidate = new Date(yearNum + 1, monthIdx, dayNum);
      }
      pushUniqueDate(getLocalIsoDate(candidate), m[0]);
    }
  }

  // Numeric DD/MM or DD/MM/YYYY
  for (const m of clause.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/g)) {
    const first = parseInt(m[1], 10);
    const second = parseInt(m[2], 10);
    const yearNum = m[3] ? parseInt(m[3], 10) : refDate.getFullYear();
    // Indian university standard DD/MM unless second > 12
    const dayNum = second > 12 ? second : first;
    const monthNum = second > 12 ? first : second;
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      const candidate = new Date(yearNum, monthNum - 1, dayNum);
      pushUniqueDate(getLocalIsoDate(candidate), m[0]);
    }
  }

  return { dates, matchedSpans };
}

function expandWeekdayRange(startDay: WeekdayName, endDay: WeekdayName): WeekdayName[] {
  const startIdx = ORDERED_WEEKDAYS.indexOf(startDay);
  const endIdx = ORDERED_WEEKDAYS.indexOf(endDay);
  if (startIdx === -1 || endIdx === -1) return [];
  if (startIdx <= endIdx) {
    return ORDERED_WEEKDAYS.slice(startIdx, endIdx + 1);
  }
  return [...ORDERED_WEEKDAYS.slice(startIdx), ...ORDERED_WEEKDAYS.slice(0, endIdx + 1)];
}

function extractWeekdays(clause: string): { days: WeekdayName[]; matchedSpans: string[] } {
  const daySet = new Set<WeekdayName>();
  const matchedSpans: string[] = [];

  if (/\b(?:every\s*day|everyday|daily|all\s*week)\b/i.test(clause)) {
    ORDERED_WEEKDAYS.forEach((d) => daySet.add(d));
    matchedSpans.push('daily');
  }
  if (/\bweekdays?\b/i.test(clause)) {
    ORDERED_WEEKDAYS.slice(0, 5).forEach((d) => daySet.add(d));
    matchedSpans.push('weekdays');
  }
  if (/\bweekends?\b/i.test(clause)) {
    daySet.add('Saturday');
    daySet.add('Sunday');
    matchedSpans.push('weekend');
  }

  // Day ranges like "Mon-Fri", "Monday to Thursday"
  for (const m of clause.matchAll(
    /\b(mondays?|mon|tuesdays?|tues?|wednesdays?|weds?|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\s*(?:-|to|through|thru)\s*(mondays?|mon|tuesdays?|tues?|wednesdays?|weds?|thursdays?|thurs?|thu|fridays?|fri|saturdays?|sat|sundays?|sun)\b/gi
  )) {
    const startMatch = WEEKDAY_PATTERN_MAP.find((p) => p.regex.test(m[1]));
    const endMatch = WEEKDAY_PATTERN_MAP.find((p) => p.regex.test(m[2]));
    if (startMatch && endMatch) {
      expandWeekdayRange(startMatch.day, endMatch.day).forEach((d) => daySet.add(d));
      matchedSpans.push(m[0]);
    }
  }

  // Academic compact codes like MWF, TTh, MTWTF
  const compactCodes: Array<{ regex: RegExp; days: WeekdayName[] }> = [
    { regex: /\bMTWTF\b/i, days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
    { regex: /\bM\s*\/?\s*W\s*\/?\s*F\b/, days: ['Monday', 'Wednesday', 'Friday'] },
    { regex: /\bMWF\b/i, days: ['Monday', 'Wednesday', 'Friday'] },
    { regex: /\bTTh\b|\bTuTh\b|\bT\/Th\b|\bTu\/Th\b/i, days: ['Tuesday', 'Thursday'] },
    { regex: /\bMW\b/, days: ['Monday', 'Wednesday'] },
    { regex: /\bWF\b/, days: ['Wednesday', 'Friday'] },
  ];
  for (const c of compactCodes) {
    const m = clause.match(c.regex);
    if (m) {
      c.days.forEach((d) => daySet.add(d));
      matchedSpans.push(m[0]);
    }
  }

  // Explicit weekday words
  for (const entry of WEEKDAY_PATTERN_MAP) {
    const m = clause.match(entry.regex);
    if (m) {
      daySet.add(entry.day);
      matchedSpans.push(m[0]);
    }
  }

  const ordered = ORDERED_WEEKDAYS.filter((d) => daySet.has(d));
  return { days: ordered, matchedSpans };
}

interface ParsedTimeRange {
  timeStart: string;
  timeEnd: string;
  matchedSpan: string;
}

function extractTimeRanges(clause: string): ParsedTimeRange[] {
  const results: ParsedTimeRange[] = [];
  const consumedRanges: Array<[number, number]> = [];

  const overlapsConsumed = (start: number, end: number) =>
    consumedRanges.some(([cs, ce]) => start < ce && end > cs);

  // 1. Explicit time range: e.g. "10:30 AM - 11:45 AM", "2-4pm", "9am to 11", "14:00 - 15:30"
  const rangeRegex =
    /(?:\b(?:from|between)\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to|until|till|and)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi;

  for (const m of clause.matchAll(rangeRegex)) {
    const idx = m.index ?? 0;
    const endIdx = idx + m[0].length;
    if (overlapsConsumed(idx, endIdx)) continue;

    const sh = parseInt(m[1], 10);
    const sm = m[2] ? parseInt(m[2], 10) : 0;
    const sMer = m[3]?.toLowerCase();
    const eh = parseInt(m[4], 10);
    const em = m[5] ? parseInt(m[5], 10) : 0;
    const eMer = m[6]?.toLowerCase();

    // Avoid matching date expressions or room numbers like "APJ 101-102" when neither colon nor am/pm nor time preposition present
    const hasTimeSignal = Boolean(m[2] || m[5] || sMer || eMer || /^(?:from|between)\b/i.test(m[0]));
    if (!hasTimeSignal) {
      // Allow compact student phrasing like "2-4" or "10-12" ONLY if numbers look like clock hours and followed/preceded by day/time words
      if (sh > 23 || eh > 23) continue;
    }

    if (sh > 23 || eh > 23 || sm > 59 || em > 59) continue;

    let resolvedSMer = sMer;
    let resolvedEMer = eMer;

    // Share trailing meridiem intelligently: e.g. "2-4pm" -> start is pm; "9-12pm" -> 9am to 12pm; "10-1pm" -> 10am to 1pm
    if (!resolvedSMer && resolvedEMer) {
      if (resolvedEMer === 'pm') {
        if (eh === 12 && sh < 12) {
          resolvedSMer = 'am';
        } else if (sh <= eh && sh < 12) {
          resolvedSMer = 'pm';
        } else {
          resolvedSMer = 'am';
        }
      } else {
        resolvedSMer = 'am';
      }
    } else if (resolvedSMer && !resolvedEMer) {
      if (resolvedSMer === 'am' && eh < sh && eh < 12) {
        resolvedEMer = 'pm';
      } else {
        resolvedEMer = resolvedSMer;
      }
    } else if (!resolvedSMer && !resolvedEMer) {
      // Neither meridiem given: if 24-hour style (>= 13), keep as-is; otherwise infer FLAME campus day hours
      if (sh >= 1 && sh <= 6 && eh >= sh && eh <= 11) {
        resolvedSMer = 'pm';
        resolvedEMer = 'pm';
      } else if (sh >= 7 && sh <= 12 && eh >= 1 && eh < sh) {
        resolvedEMer = 'pm';
      }
    }

    const startStr = formatTime24(sh, sm, resolvedSMer);
    const endStr = formatTime24(eh, em, resolvedEMer);
    if (!startStr || !endStr) continue;

    // Ensure valid forward interval
    if (toMinutes(endStr) <= toMinutes(startStr)) {
      if (!eMer && eh >= 1 && eh <= 11) {
        const bumpEnd = formatTime24(eh + 12, em);
        if (bumpEnd && toMinutes(bumpEnd) > toMinutes(startStr)) {
          results.push({ timeStart: startStr, timeEnd: bumpEnd, matchedSpan: m[0] });
          consumedRanges.push([idx, endIdx]);
          continue;
        }
      }
      continue;
    }

    results.push({ timeStart: startStr, timeEnd: endStr, matchedSpan: m[0] });
    consumedRanges.push([idx, endIdx]);
  }

  // 2. 4-digit military range e.g. "1415-1530" or "0900 - 1030"
  if (results.length === 0) {
    for (const m of clause.matchAll(/\b(\d{2})(\d{2})\s*(?:-|to)\s*(\d{2})(\d{2})\b/g)) {
      const startStr = formatTime24(parseInt(m[1], 10), parseInt(m[2], 10));
      const endStr = formatTime24(parseInt(m[3], 10), parseInt(m[4], 10));
      if (startStr && endStr && toMinutes(endStr) > toMinutes(startStr)) {
        results.push({ timeStart: startStr, timeEnd: endStr, matchedSpan: m[0] });
      }
    }
  }

  // 3. Relative single clock phrases: "after 5pm", "until 11am", "before 10:30am", "at 4pm"
  if (results.length === 0) {
    const afterMatch = clause.match(/\b(?:after|from)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?:\s+onwards?)?\b/i);
    if (afterMatch) {
      const startStr = formatTime24(
        parseInt(afterMatch[1], 10),
        afterMatch[2] ? parseInt(afterMatch[2], 10) : 0,
        afterMatch[3]
      );
      if (startStr) {
        results.push({
          timeStart: startStr,
          timeEnd: toMinutes(startStr) < 22 * 60 ? '22:00' : '23:30',
          matchedSpan: afterMatch[0],
        });
      }
    } else {
      const untilMatch = clause.match(/\b(?:before|until|till|upto|up to)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
      if (untilMatch) {
        const endStr = formatTime24(
          parseInt(untilMatch[1], 10),
          untilMatch[2] ? parseInt(untilMatch[2], 10) : 0,
          untilMatch[3]
        );
        if (endStr) {
          results.push({
            timeStart: toMinutes(endStr) > 8 * 60 ? '08:00' : '06:00',
            timeEnd: endStr,
            matchedSpan: untilMatch[0],
          });
        }
      } else {
        const singleAtMatch = clause.match(/\b(?:at|@|around)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
        if (singleAtMatch) {
          const startStr = formatTime24(
            parseInt(singleAtMatch[1], 10),
            singleAtMatch[2] ? parseInt(singleAtMatch[2], 10) : 0,
            singleAtMatch[3]
          );
          if (startStr) {
            results.push({
              timeStart: startStr,
              timeEnd: fromMinutes(toMinutes(startStr) + 60),
              matchedSpan: singleAtMatch[0],
            });
          }
        }
      }
    }
  }

  // 4. Period keywords fallback ("morning", "afternoon", "evening", "all day")
  if (results.length === 0) {
    if (/\b(?:all\s*day|whole\s*day|full\s*day)\b/i.test(clause)) {
      results.push({ timeStart: '08:00', timeEnd: '22:00', matchedSpan: 'all day' });
    } else if (/\bmornings?\b/i.test(clause)) {
      results.push({ timeStart: '08:30', timeEnd: '12:00', matchedSpan: 'morning' });
    } else if (/\bafternoons?\b/i.test(clause)) {
      results.push({ timeStart: '12:30', timeEnd: '17:00', matchedSpan: 'afternoon' });
    } else if (/\bevenings?\b/i.test(clause)) {
      results.push({ timeStart: '17:30', timeEnd: '21:30', matchedSpan: 'evening' });
    } else if (/\bnights?\b/i.test(clause)) {
      results.push({ timeStart: '20:00', timeEnd: '23:00', matchedSpan: 'night' });
    }
  }

  return results;
}

function extractTitleAndReason(
  clause: string,
  spansToStrip: string[]
): { title: string; reason: string; room?: string } {
  const { room, cleaned: afterRoom } = extractLocationRoom(clause);
  let text = afterRoom;

  // Check explicit reason clause first (keeps rich context intact)
  const explicitReasonMatch = text.match(
    /(?:\(([^)]{2,80})\)|(?:because of|due to|reason\s*:|why\s*:|—|--)\s*([^,;\n.]{2,90}))/i
  );
  const explicitReason = (explicitReasonMatch?.[1] || explicitReasonMatch?.[2] || '').trim();

  // Strip matched dates, days, and time spans
  for (const span of spansToStrip) {
    if (!span) continue;
    const escaped = span.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(escaped, 'gi'), ' ');
  }

  // Strip common conversational boilerplate around busy slots
  text = text
    .replace(/\b(?:i am|i'm|im|we are|not available|unavailable|not free|busy|occupied|cant make it|can't make it|cannot attend|have a|i have|have|got|there is|there's|because of|due to|because|since|reason|why|every|each|on|at|from|to|between|until|till|during|and|or|in)\b/gi, ' ')
    .replace(/[()[\]:;\-–—/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const chosenTitle =
    explicitReason && (text.length < 3 || explicitReason.length >= text.length)
      ? explicitReason
      : text || explicitReason || 'Unavailable / Busy';

  const normalizedTitle =
    chosenTitle.charAt(0).toUpperCase() + chosenTitle.slice(1);

  return {
    title: normalizedTitle.slice(0, 72),
    reason: explicitReason || normalizedTitle.slice(0, 120),
    room,
  };
}

/**
 * Split a free-form paragraph into candidate schedule clauses while preserving
 * multi-day lists like "Mon & Wed" or "Mon, Wed, Fri" within the same clause.
 */
function splitParagraphIntoClauses(normalizedText: string): string[] {
  const rawLines = normalizedText
    .split(/\n+|;+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const clauses: string[] = [];

  for (const line of rawLines) {
    // Split on ", " ONLY when followed by a sentence starter, time, date, or day AFTER a time was already mentioned earlier
    const commaParts = line.split(/,(?=\s*(?:[A-Za-z]*\s*(?:mon|tue|wed|thu|fri|sat|sun|today|tomorrow|dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|\d{1,2}[:.]\d{2}|\d{1,2}\s*(?:am|pm)|i\s|every|on\s|and\s)))/i);

    let buffer = '';
    for (const part of commaParts) {
      const candidate = buffer ? `${buffer}, ${part}` : part;
      const partHasTime = extractTimeRanges(part).length > 0;
      const bufferHasTime = extractTimeRanges(buffer).length > 0;
      if (buffer && bufferHasTime && partHasTime) {
        clauses.push(buffer.trim());
        buffer = part.trim();
      } else if (buffer && !partHasTime && bufferHasTime && /\b(?:and|also|plus|&)\b/i.test(part.slice(0, 12))) {
        buffer = candidate;
      } else if (buffer && bufferHasTime && !partHasTime && extractWeekdays(part).days.length > 0) {
        clauses.push(buffer.trim());
        buffer = part.trim();
      } else {
        buffer = buffer ? candidate : part.trim();
      }
    }
    if (buffer.trim()) {
      // Also split "... 11:45 AM, and Psychology on Tue ..." when joined with " and " + day/date + time
      const andSplits = buffer
        .split(/\s+(?:and|also)\s+(?=(?:(?:i\s+have|on|every)\s+)?(?:mon|tue|wed|thu|fri|sat|sun|today|tomorrow|weekdays|weekend|\d{1,2}[:.]\d{2}|\d{1,2}\s*(?:am|pm)))/i)
        .map((s) => s.trim())
        .filter(Boolean);

      if (andSplits.length > 1) {
        let pendingPrefix = '';
        for (const piece of andSplits) {
          const merged = pendingPrefix ? `${pendingPrefix} ${piece}` : piece;
          if (extractTimeRanges(merged).length > 0) {
            clauses.push(merged.trim());
            pendingPrefix = '';
          } else {
            pendingPrefix = merged;
          }
        }
        if (pendingPrefix.trim()) {
          if (clauses.length > 0 && extractTimeRanges(pendingPrefix).length === 0) {
            clauses[clauses.length - 1] = `${clauses[clauses.length - 1]} ${pendingPrefix.trim()}`;
          } else {
            clauses.push(pendingPrefix.trim());
          }
        }
      } else {
        clauses.push(buffer.trim());
      }
    }
  }

  return clauses.filter((c) => c.length >= 3);
}

/**
 * Parse a free-form paragraph OR OCR text extracted from a timetable/schedule image
 * into reviewable unavailability/class slots.
 */
export function parseUnavailabilityText(
  rawText: string,
  options?: { source?: 'paragraph' | 'image'; referenceDate?: Date }
): ParsedUnavailabilityResult {
  const normalized = normalizeOcrAndWhitespace(rawText);
  if (!normalized) {
    return { candidates: [], warnings: ['Enter a description or upload a schedule image first.'] };
  }

  const refDate = options?.referenceDate || new Date();
  const sourceType = options?.source || 'paragraph';
  const clauses = splitParagraphIntoClauses(normalized);

  const candidates: UnavailabilityCandidate[] = [];
  const seenKeys = new Set<string>();
  let lastInheritedDays: WeekdayName[] = [];
  let lastInheritedDates: string[] = [];

  for (let clauseIdx = 0; clauseIdx < clauses.length; clauseIdx++) {
    const clause = clauses[clauseIdx];
    const timeRanges = extractTimeRanges(clause);
    const { dates, matchedSpans: dateSpans } = extractSpecificDates(clause, refDate);
    const { days, matchedSpans: daySpans } = extractWeekdays(clause);

    // Track days/dates seen for trailing chained time blocks (e.g. "Wednesday 2-4pm Lab and 5-6pm Gym")
    if (dates.length > 0) {
      lastInheritedDates = dates;
      lastInheritedDays = [];
    } else if (days.length > 0) {
      lastInheritedDays = days;
      lastInheritedDates = [];
    }

    if (timeRanges.length === 0) {
      continue;
    }

    const effectiveDates = dates.length > 0 ? dates : (days.length === 0 ? lastInheritedDates : []);
    const effectiveDays =
      days.length > 0
        ? days
        : effectiveDates.length === 0
          ? lastInheritedDays
          : [];

    for (let tIdx = 0; tIdx < timeRanges.length; tIdx++) {
      const tr = timeRanges[tIdx];
      const { title, reason, room } = extractTitleAndReason(clause, [
        ...dateSpans,
        ...daySpans,
        tr.matchedSpan,
      ]);

      const zone = inferCampusZone(`${title} ${reason} ${room || ''}`);

      if (effectiveDates.length > 0) {
        for (let dIdx = 0; dIdx < effectiveDates.length; dIdx++) {
          const isoDate = effectiveDates[dIdx];
          const dayName = getLocalWeekdayName(isoDate) || 'Monday';
          const dedupKey = `${title.toLowerCase()}|${dayName}|${isoDate}|${tr.timeStart}|${tr.timeEnd}`;
          if (seenKeys.has(dedupKey)) continue;
          seenKeys.add(dedupKey);

          candidates.push({
            item: {
              id: `unavail-${Date.now()}-${clauseIdx}-${tIdx}-${dIdx}`,
              courseName: title,
              reason,
              day: dayName,
              specificDate: isoDate,
              timeStart: tr.timeStart,
              timeEnd: tr.timeEnd,
              venueZone: zone,
              room: room || 'Busy / Unavailable',
              source: sourceType,
            },
            sourceLabel: sourceType === 'image' ? `Image OCR · ${isoDate}` : `Date · ${isoDate}`,
            selectedByDefault: true,
          });
        }
        continue;
      }

      const targetDays: WeekdayName[] =
        effectiveDays.length > 0 ? effectiveDays : [getLocalWeekdayName(getLocalIsoDate(refDate)) || 'Monday'];

      for (let dIdx = 0; dIdx < targetDays.length; dIdx++) {
        const dayName = targetDays[dIdx];
        const dedupKey = `${title.toLowerCase()}|${dayName}||${tr.timeStart}|${tr.timeEnd}`;
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);

        candidates.push({
          item: {
            id: `unavail-${Date.now()}-${clauseIdx}-${tIdx}-${dIdx}`,
            courseName: title,
            reason,
            day: dayName,
            timeStart: tr.timeStart,
            timeEnd: tr.timeEnd,
            venueZone: zone,
            room: room || 'Weekly Commitment',
            source: sourceType,
          },
          sourceLabel:
            effectiveDays.length > 0
              ? sourceType === 'image'
                ? 'Image OCR · Weekly'
                : 'Weekly'
              : 'Needs day check',
          selectedByDefault: true,
        });
      }
    }
  }

  const warnings: string[] = [];
  if (candidates.length === 0) {
    warnings.push(
      'Could not detect clear time ranges automatically (e.g. "Mon 10:30am-12pm Economics"). Review or add slots directly below.'
    );
  }

  return { candidates, warnings };
}

/**
 * Merge newly added/edited unavailability slots into an existing timetable list
 * cleanly without duplicating identical slots.
 */
export function mergeUnavailabilityIntoTimetable(
  existing: ClassScheduleItem[],
  incoming: ClassScheduleItem[],
  mode: 'merge' | 'replace' = 'merge'
): ClassScheduleItem[] {
  const base = mode === 'replace' ? [] : [...existing];
  const seen = new Set(
    base.map(
      (c) =>
        `${c.courseName.trim().toLowerCase()}|${c.day}|${c.specificDate || ''}|${c.timeStart}|${c.timeEnd}`
    )
  );

  for (const item of incoming) {
    const key = `${item.courseName.trim().toLowerCase()}|${item.day}|${item.specificDate || ''}|${item.timeStart}|${item.timeEnd}`;
    if (!seen.has(key)) {
      seen.add(key);
      base.push(item);
    }
  }
  return base;
}
