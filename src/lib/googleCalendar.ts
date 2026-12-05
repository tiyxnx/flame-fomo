import { EventItem, ClassScheduleItem, VenueZone } from '@/types';
import { getLocalIsoDate, getOffsetLocalIsoDate } from '@/lib/dateUtils';
import { getSafeExternalUrl, stripEligibilityTags } from '@/lib/safety';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MAP: Record<string, string> = {
  Sunday: 'SU',
  Monday: 'MO',
  Tuesday: 'TU',
  Wednesday: 'WE',
  Thursday: 'TH',
  Friday: 'FR',
  Saturday: 'SA',
};

const DAY_NUMBERS: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function parseHourMinute(str: string): { hour: number; minute: number } {
  const clean = str.trim().toUpperCase();
  const isPM = clean.includes('PM');
  const isAM = clean.includes('AM');
  const numericPart = clean.replace(/[^\d:]/g, '');
  const parts = numericPart.split(':');
  const parsedH = parseInt(parts[0], 10);
  const parsedM = parseInt(parts[1], 10);
  let hour = !isNaN(parsedH) ? parsedH : 0;
  const minute = !isNaN(parsedM) ? parsedM : 0;

  if (isPM && hour < 12) hour += 12;
  if (isAM && hour === 12) hour = 0;

  return { hour: Math.max(0, Math.min(23, hour)), minute: Math.max(0, Math.min(59, minute)) };
}

function parseTimeBounds(timeRangeStr?: string): {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
} {
  let startHour = 10;
  let startMinute = 0;
  let endHour = 11;
  let endMinute = 0;

  if (timeRangeStr) {
    const parts = timeRangeStr.split(/[-–—]|\bto\b/i);
    if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) {
      const s = parseHourMinute(parts[0]);
      const e = parseHourMinute(parts[1]);
      startHour = s.hour;
      startMinute = s.minute;
      endHour = e.hour;
      endMinute = e.minute;
    } else if (parts[0]?.trim()) {
      const s = parseHourMinute(parts[0]);
      startHour = s.hour;
      startMinute = s.minute;
      endHour = (startHour + 1) % 24;
      endMinute = startMinute;
    }
  }

  return { startHour, startMinute, endHour, endMinute };
}

/**
 * Parses date ("YYYY-MM-DD"), optional end date ("YYYY-MM-DD"), and time range
 * into UTC Date objects assuming Indian Standard Time (IST = UTC+05:30).
 */
export function parseEventDateTimeRange(
  dateStr: string,
  timeRangeStr?: string,
  endDateStr?: string
): { start: Date; end: Date } {
  const [sy, sm, sd] = (dateStr || '').split('-').map(Number);
  const startY = sy || new Date().getFullYear();
  const startM = (sm || 1) - 1;
  const startD = sd || 1;

  const { startHour, startMinute, endHour, endMinute } = parseTimeBounds(timeRangeStr);

  const hasExplicitEnd = Boolean(endDateStr && endDateStr.trim() && endDateStr !== dateStr);
  const [ey, em, ed] = hasExplicitEnd
    ? endDateStr!.split('-').map(Number)
    : [startY, startM + 1, startD];
  const endY = ey || startY;
  const endM = (em || startM + 1) - 1;
  const endD = ed || startD;

  const startUtc = new Date(Date.UTC(startY, startM, startD, startHour, startMinute) - IST_OFFSET_MS);
  let endUtc = new Date(Date.UTC(endY, endM, endD, endHour, endMinute) - IST_OFFSET_MS);

  // Overnight event on same nominal date (e.g. 21:00 - 01:00)
  if (endUtc.getTime() <= startUtc.getTime()) {
    endUtc = new Date(endUtc.getTime() + 24 * 60 * 60 * 1000);
  }

  return { start: startUtc, end: endUtc };
}

/**
 * Format a Date object to Google Calendar UTC ISO string: YYYYMMDDTHHmmssZ
 */
export function formatToGoogleUtcIso(date: Date): string {
  const safeDate = isNaN(date.getTime()) ? new Date() : date;
  return safeDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function getLocalCompactAndRfcRange(
  startDateStr: string,
  timeRangeStr?: string,
  endDateStr?: string
): {
  startCompact: string;
  endCompact: string;
  startRfc3339: string;
  endRfc3339: string;
} {
  const cleanStart = /^\d{4}-\d{2}-\d{2}$/.test(startDateStr || '')
    ? startDateStr
    : getLocalIsoDate();
  const { startHour, startMinute, endHour, endMinute } = parseTimeBounds(timeRangeStr);

  let cleanEnd =
    endDateStr && /^\d{4}-\d{2}-\d{2}$/.test(endDateStr) && endDateStr >= cleanStart
      ? endDateStr
      : cleanStart;

  if (cleanEnd === cleanStart && (endHour < startHour || (endHour === startHour && endMinute <= startMinute))) {
    const [y, m, d] = cleanStart.split('-').map(Number);
    cleanEnd = getOffsetLocalIsoDate(1, new Date(y, m - 1, d));
  }

  const sH = String(startHour).padStart(2, '0');
  const sM = String(startMinute).padStart(2, '0');
  const eH = String(endHour).padStart(2, '0');
  const eM = String(endMinute).padStart(2, '0');

  return {
    startCompact: `${cleanStart.replace(/-/g, '')}T${sH}${sM}00`,
    endCompact: `${cleanEnd.replace(/-/g, '')}T${eH}${eM}00`,
    startRfc3339: `${cleanStart}T${sH}:${sM}:00+05:30`,
    endRfc3339: `${cleanEnd}T${eH}:${eM}:00+05:30`,
  };
}

function getNextOccurrenceDateForWeekday(dayName: ClassScheduleItem['day']): string {
  const today = new Date();
  const targetDayNum = DAY_NUMBERS[dayName] ?? 1;
  const currentDayNum = today.getDay();
  const daysUntil = (targetDayNum - currentDayNum + 7) % 7;
  return getOffsetLocalIsoDate(daysUntil, today);
}

function buildCleanEventDetails(event: EventItem): string {
  const cleanEligibility = stripEligibilityTags(event.requirements_eligibility);
  const safeRegLink = getSafeExternalUrl(event.registration_link);
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://flameforyou.vercel.app';

  return [
    event.description || '',
    '',
    `Organizer: ${event.organizer || 'FLAME University'}`,
    safeRegLink ? `Registration / RSVP: ${safeRegLink}` : '',
    cleanEligibility ? `Eligibility: ${cleanEligibility}` : '',
    '',
    `Synced from FLAME For You (${originUrl})`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Generate a 1-click "Add to Google Calendar" URL for a campus event.
 */
export function getGoogleCalendarUrl(event: EventItem): string {
  const startDateStr = event.startDate || event.date;
  const endDateStr = event.endDate || event.end_date || startDateStr;
  const { start, end } = parseEventDateTimeRange(startDateStr, event.time_start_end, endDateStr);
  const dates = `${formatToGoogleUtcIso(start)}/${formatToGoogleUtcIso(end)}`;

  const title = encodeURIComponent(event.event_name);
  const venue = `${event.venue_zone}${event.room_specific ? ', ' + event.room_specific : ''}, FLAME University, Pune`;
  const location = encodeURIComponent(venue);
  const details = encodeURIComponent(buildCleanEventDetails(event));

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

/**
 * Generate a 1-click recurring weekly "Add to Google Calendar" URL for a class lecture.
 */
export function getClassGoogleCalendarUrl(cls: ClassScheduleItem): string {
  const nextDateStr = getNextOccurrenceDateForWeekday(cls.day);
  const { startCompact, endCompact } = getLocalCompactAndRfcRange(
    nextDateStr,
    `${cls.timeStart} - ${cls.timeEnd}`
  );
  const byDay = DAY_MAP[cls.day] || 'MO';
  const title = encodeURIComponent(`${cls.courseName} (Lecture)`);
  const location = encodeURIComponent(`${cls.room || cls.venueZone || 'Academics'}, FLAME University, Pune`);
  const details = encodeURIComponent(
    `Weekly Class Lecture · ${cls.day} ${cls.timeStart} - ${cls.timeEnd}\nAdded via FLAME For You`
  );
  const recur = encodeURIComponent(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startCompact}/${endCompact}&ctz=Asia/Kolkata&recur=${recur}&details=${details}&location=${location}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Generate standard RFC 5545 iCalendar (.ics) string for a list of events and/or classes
 */
export function generateIcsSchedule(events: EventItem[], classes: ClassScheduleItem[] = []): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FLAME For You//Campus Event Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:FLAME For You Campus Schedule',
    'X-WR-TIMEZONE:Asia/Kolkata',
  ];

  // Add Campus Events
  for (const event of events) {
    const startDateStr = event.startDate || event.date;
    const endDateStr = event.endDate || event.end_date || startDateStr;
    const { start, end } = parseEventDateTimeRange(startDateStr, event.time_start_end, endDateStr);
    const startIso = formatToGoogleUtcIso(start);
    const endIso = formatToGoogleUtcIso(end);
    const uid = `flame-for-you-${event.id}@flame.edu.in`;

    const summary = escapeIcsText(event.event_name);
    const location = escapeIcsText(
      `${event.venue_zone}${event.room_specific ? ' - ' + event.room_specific : ''}, FLAME University`
    );
    const description = escapeIcsText(buildCleanEventDetails(event));

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatToGoogleUtcIso(new Date())}`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      `SUMMARY:${summary}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  // Add Recurring Classes (Academic Timetable)
  for (const cls of classes) {
    const dateStr = getNextOccurrenceDateForWeekday(cls.day);
    const { start, end } = parseEventDateTimeRange(dateStr, `${cls.timeStart} - ${cls.timeEnd}`);
    const startIso = formatToGoogleUtcIso(start);
    const endIso = formatToGoogleUtcIso(end);
    const uid = `flame-class-${cls.id}@flame.edu.in`;
    const byDay = DAY_MAP[cls.day] || 'MO';

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatToGoogleUtcIso(new Date())}`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${escapeIcsText(`${cls.courseName} (Lecture)`)}`,
      `LOCATION:${escapeIcsText(`${cls.room || cls.venueZone || 'Academics'}, FLAME University`)}`,
      'DESCRIPTION:FLAME University Academic Timetable Lecture',
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Trigger client download of an .ics file
 */
export function downloadIcsFile(filename: string, icsContent: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.ics') ? filename : `${filename}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==============================================================================
// DIRECT GOOGLE CALENDAR API v3 SYNC (OAuth provider_token)
// ==============================================================================

const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

interface GoogleApiEventPayload {
  iCalUID: string;
  summary: string;
  description: string;
  location: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  recurrence?: string[];
}

export interface GoogleCalendarSyncOutcome {
  ok: boolean;
  status: number;
  tokenExpired?: boolean;
  apiDisabled?: boolean;
  insufficientScope?: boolean;
  errorMessage?: string;
}

export interface GoogleCalendarBatchResult {
  success: boolean;
  eventsSynced: number;
  classesSynced: number;
  failedCount: number;
  tokenExpired?: boolean;
  apiDisabled?: boolean;
  insufficientScope?: boolean;
  errorMessage?: string;
}

function classifyGoogleApiError(status: number, rawBody: string): {
  tokenExpired?: boolean;
  apiDisabled?: boolean;
  insufficientScope?: boolean;
  errorMessage: string;
} {
  let message = `Google Calendar error (${status})`;
  let reason = '';
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { message?: string; errors?: Array<{ reason?: string }> };
    };
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
    reason = parsed?.error?.errors?.[0]?.reason || '';
  } catch {
    // Keep generic message
  }

  const lower = `${message} ${reason}`.toLowerCase();
  if (status === 401 || lower.includes('invalid credentials') || lower.includes('unauthenticated')) {
    return {
      tokenExpired: true,
      errorMessage: 'Google Calendar authorization expired. Click Reconnect Google Calendar to refresh access.',
    };
  }
  if (
    lower.includes('accessnotconfigured') ||
    lower.includes('calendar-json.googleapis.com') ||
    lower.includes('has not been used in project') ||
    lower.includes('disabled')
  ) {
    return {
      apiDisabled: true,
      errorMessage: 'Google Calendar API is not enabled in the Google Cloud project yet. You can still sync instantly using the .ics export or 1-click Calendar links below.',
    };
  }
  if (
    status === 403 ||
    lower.includes('insufficientpermissions') ||
    lower.includes('insufficient') ||
    lower.includes('scope')
  ) {
    return {
      insufficientScope: true,
      errorMessage: 'Google Calendar write permission was not granted. Click Connect Google Calendar and allow calendar access.',
    };
  }
  return { errorMessage: message };
}

async function upsertGoogleCalendarItem(
  accessToken: string,
  payload: GoogleApiEventPayload
): Promise<GoogleCalendarSyncOutcome> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  try {
    // 1. Check if event already exists by deterministic iCalUID to avoid duplicates
    const listRes = await fetch(
      `${GOOGLE_CALENDAR_API_BASE}?iCalUID=${encodeURIComponent(payload.iCalUID)}&showDeleted=true`,
      { method: 'GET', headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!listRes.ok) {
      const errText = await listRes.text();
      return {
        ok: false,
        status: listRes.status,
        ...classifyGoogleApiError(listRes.status, errText),
      };
    }

    const listData = (await listRes.json()) as { items?: Array<{ id: string }> };
    const existing = Array.isArray(listData.items) && listData.items.length > 0 ? listData.items[0] : null;

    if (existing?.id) {
      const patchRes = await fetch(`${GOOGLE_CALENDAR_API_BASE}/${encodeURIComponent(existing.id)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          summary: payload.summary,
          description: payload.description,
          location: payload.location,
          start: payload.start,
          end: payload.end,
          status: 'confirmed',
          ...(payload.recurrence ? { recurrence: payload.recurrence } : {}),
        }),
      });

      if (!patchRes.ok) {
        const errText = await patchRes.text();
        return {
          ok: false,
          status: patchRes.status,
          ...classifyGoogleApiError(patchRes.status, errText),
        };
      }
      return { ok: true, status: patchRes.status };
    }

    // 2. Otherwise create with explicit iCalUID via events.import
    const importRes = await fetch(`${GOOGLE_CALENDAR_API_BASE}/import`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!importRes.ok) {
      const errText = await importRes.text();
      return {
        ok: false,
        status: importRes.status,
        ...classifyGoogleApiError(importRes.status, errText),
      };
    }

    return { ok: true, status: importRes.status };
  } catch (err: unknown) {
    return {
      ok: false,
      status: 0,
      errorMessage: err instanceof Error ? err.message : 'Network error reaching Google Calendar.',
    };
  }
}

export async function syncEventToGoogleCalendar(
  accessToken: string,
  event: EventItem
): Promise<GoogleCalendarSyncOutcome> {
  const startDateStr = event.startDate || event.date;
  const endDateStr = event.endDate || event.end_date || startDateStr;
  const { startRfc3339, endRfc3339 } = getLocalCompactAndRfcRange(
    startDateStr,
    event.time_start_end,
    endDateStr
  );

  return upsertGoogleCalendarItem(accessToken, {
    iCalUID: `flame-for-you-${event.id}@flame.edu.in`,
    summary: event.event_name,
    description: buildCleanEventDetails(event),
    location: `${event.venue_zone}${event.room_specific ? ', ' + event.room_specific : ''}, FLAME University, Pune`,
    start: { dateTime: startRfc3339, timeZone: 'Asia/Kolkata' },
    end: { dateTime: endRfc3339, timeZone: 'Asia/Kolkata' },
  });
}

export async function syncClassToGoogleCalendar(
  accessToken: string,
  cls: ClassScheduleItem
): Promise<GoogleCalendarSyncOutcome> {
  const nextDateStr = getNextOccurrenceDateForWeekday(cls.day);
  const { startRfc3339, endRfc3339 } = getLocalCompactAndRfcRange(
    nextDateStr,
    `${cls.timeStart} - ${cls.timeEnd}`
  );
  const byDay = DAY_MAP[cls.day] || 'MO';

  return upsertGoogleCalendarItem(accessToken, {
    iCalUID: `flame-class-${cls.id}@flame.edu.in`,
    summary: `${cls.courseName} (Lecture)`,
    description: `FLAME University Weekly Class (${cls.day} ${cls.timeStart} - ${cls.timeEnd})\nSynced via FLAME For You`,
    location: `${cls.room || cls.venueZone || 'Academics'}, FLAME University, Pune`,
    start: { dateTime: startRfc3339, timeZone: 'Asia/Kolkata' },
    end: { dateTime: endRfc3339, timeZone: 'Asia/Kolkata' },
    recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`],
  });
}

export async function removeEventFromGoogleCalendar(
  accessToken: string,
  eventId: string
): Promise<GoogleCalendarSyncOutcome> {
  const iCalUID = `flame-for-you-${eventId}@flame.edu.in`;
  try {
    const listRes = await fetch(
      `${GOOGLE_CALENDAR_API_BASE}?iCalUID=${encodeURIComponent(iCalUID)}`,
      { method: 'GET', headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!listRes.ok) {
      const errText = await listRes.text();
      return {
        ok: false,
        status: listRes.status,
        ...classifyGoogleApiError(listRes.status, errText),
      };
    }

    const listData = (await listRes.json()) as { items?: Array<{ id: string; status?: string }> };
    const existing = Array.isArray(listData.items) && listData.items.length > 0 ? listData.items[0] : null;
    if (!existing?.id || existing.status === 'cancelled') {
      return { ok: true, status: 200 };
    }

    const delRes = await fetch(`${GOOGLE_CALENDAR_API_BASE}/${encodeURIComponent(existing.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!delRes.ok && delRes.status !== 410 && delRes.status !== 404) {
      const errText = await delRes.text();
      return {
        ok: false,
        status: delRes.status,
        ...classifyGoogleApiError(delRes.status, errText),
      };
    }
    return { ok: true, status: delRes.status };
  } catch (err: unknown) {
    return {
      ok: false,
      status: 0,
      errorMessage: err instanceof Error ? err.message : 'Network error removing Google Calendar event.',
    };
  }
}

export async function syncScheduleToGoogleCalendar(
  accessToken: string,
  events: EventItem[],
  classes: ClassScheduleItem[] = []
): Promise<GoogleCalendarBatchResult> {
  let eventsSynced = 0;
  let classesSynced = 0;
  let failedCount = 0;

  for (const evt of events) {
    const res = await syncEventToGoogleCalendar(accessToken, evt);
    if (res.ok) {
      eventsSynced += 1;
    } else {
      failedCount += 1;
      if (res.tokenExpired || res.apiDisabled || res.insufficientScope) {
        return {
          success: false,
          eventsSynced,
          classesSynced,
          failedCount,
          tokenExpired: res.tokenExpired,
          apiDisabled: res.apiDisabled,
          insufficientScope: res.insufficientScope,
          errorMessage: res.errorMessage,
        };
      }
    }
  }

  for (const cls of classes) {
    const res = await syncClassToGoogleCalendar(accessToken, cls);
    if (res.ok) {
      classesSynced += 1;
    } else {
      failedCount += 1;
      if (res.tokenExpired || res.apiDisabled || res.insufficientScope) {
        return {
          success: false,
          eventsSynced,
          classesSynced,
          failedCount,
          tokenExpired: res.tokenExpired,
          apiDisabled: res.apiDisabled,
          insufficientScope: res.insufficientScope,
          errorMessage: res.errorMessage,
        };
      }
    }
  }

  return {
    success: failedCount === 0,
    eventsSynced,
    classesSynced,
    failedCount,
    errorMessage:
      failedCount > 0 ? `${failedCount} item(s) could not be synced to Google Calendar.` : undefined,
  };
}

// ==============================================================================
// PULL / IMPORT TIMETABLE FROM GOOGLE CALENDAR OR .ICS FILE (TO WEBSITE)
// ==============================================================================

const WEEKDAY_NAMES_IST: readonly ClassScheduleItem['day'][] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const BYDAY_TO_FULL: Record<string, ClassScheduleItem['day']> = {
  SU: 'Sunday',
  MO: 'Monday',
  TU: 'Tuesday',
  WE: 'Wednesday',
  TH: 'Thursday',
  FR: 'Friday',
  SA: 'Saturday',
};

const WEEKDAY_SORT_ORDER: Record<ClassScheduleItem['day'], number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};

export interface TimetableImportCandidate {
  item: ClassScheduleItem;
  sourceLabel: string;
  isRecurring: boolean;
  calendarName?: string;
  selectedByDefault: boolean;
}

export interface GoogleCalendarFetchResult {
  success: boolean;
  candidates: TimetableImportCandidate[];
  tokenExpired?: boolean;
  apiDisabled?: boolean;
  insufficientScope?: boolean;
  errorMessage?: string;
}

export function inferVenueZoneFromLocation(location?: string): VenueZone {
  const lower = (location || '').toLowerCase();
  if (
    lower.includes('arjuna') ||
    lower.includes('sport') ||
    lower.includes('court') ||
    lower.includes('pool') ||
    lower.includes('gym') ||
    lower.includes('turf') ||
    lower.includes('ground')
  ) {
    return 'Sports';
  }
  if (
    lower.includes('aahar') ||
    lower.includes('cafe') ||
    lower.includes('rasoi') ||
    lower.includes('tokai') ||
    lower.includes('dining')
  ) {
    return 'Eateries';
  }
  if (
    lower.includes('shantiniketan') ||
    lower.includes('amphi') ||
    lower.includes('auditorium') ||
    lower.includes('kund') ||
    lower.includes('plaza')
  ) {
    return 'Shantiniketan/Recreational';
  }
  if (lower.includes('garden') || lower.includes('butterfly') || lower.includes('nakshatra')) {
    return 'Flora & Fauna';
  }
  return 'Academics';
}

function isoToIstDayAndHm(isoStr: string): {
  day: ClassScheduleItem['day'];
  hhmm: string;
  dateLabel: string;
} | null {
  const ms = new Date(isoStr).getTime();
  if (isNaN(ms)) return null;
  const ist = new Date(ms + IST_OFFSET_MS);
  const day = WEEKDAY_NAMES_IST[ist.getUTCDay()];
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  const dateLabel = `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(
    ist.getUTCDate()
  ).padStart(2, '0')}`;
  return { day, hhmm: `${hh}:${mm}`, dateLabel };
}

function makeTimetableSignature(courseName: string, day: string, timeStart: string, timeEnd: string): string {
  return `${courseName.toLowerCase().trim()}|${day}|${timeStart}|${timeEnd}`;
}

export function mergeImportedTimetableClasses(
  existing: ClassScheduleItem[],
  imported: ClassScheduleItem[]
): ClassScheduleItem[] {
  const seen = new Set(
    existing.map((c) => makeTimetableSignature(c.courseName, c.day, c.timeStart, c.timeEnd))
  );
  const merged = [...existing];
  for (const item of imported) {
    const sig = makeTimetableSignature(item.courseName, item.day, item.timeStart, item.timeEnd);
    if (!seen.has(sig)) {
      seen.add(sig);
      merged.push(item);
    }
  }
  return merged;
}

/**
 * Fetch timed events & recurring lectures from the user's Google Calendar
 * so they can sync/import them directly into their FLAME For You timetable.
 */
export async function fetchGoogleCalendarTimetableCandidates(
  accessToken: string
): Promise<GoogleCalendarFetchResult> {
  try {
    const nowIst = new Date(Date.now() + IST_OFFSET_MS);
    const dow = nowIst.getUTCDay();
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    const mondayUtcMs =
      Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + diffToMon, 0, 0, 0) -
      IST_OFFSET_MS;
    const timeMin = new Date(mondayUtcMs).toISOString();
    const timeMax = new Date(mondayUtcMs + 14 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Discover secondary calendars if calendar.readonly was granted; otherwise use primary
    const calendars: Array<{ id: string; summary: string }> = [
      { id: 'primary', summary: 'Primary Calendar' },
    ];

    try {
      const calListRes = await fetch(
        'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (calListRes.ok) {
        const listJson = (await calListRes.json()) as {
          items?: Array<{ id?: string; summary?: string; primary?: boolean; selected?: boolean; hidden?: boolean }>;
        };
        const discovered = (listJson.items || []).filter(
          (c) =>
            c.id &&
            !c.hidden &&
            c.selected !== false &&
            !c.id.includes('#holiday@') &&
            !c.id.includes('#contacts@') &&
            !c.id.includes('#weeknum@')
        );
        if (discovered.length > 0) {
          calendars.length = 0;
          for (const c of discovered.slice(0, 6)) {
            calendars.push({
              id: c.id!,
              summary: c.summary || (c.primary ? 'Primary Calendar' : 'Calendar'),
            });
          }
        }
      }
    } catch {
      // Fallback cleanly to primary calendar
    }

    const dedupMap = new Map<string, TimetableImportCandidate>();
    let sawFirstAuthOrApiFailure: GoogleCalendarFetchResult | null = null;

    for (const cal of calendars) {
      const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        cal.id
      )}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(
        timeMax
      )}&singleEvents=true&orderBy=startTime&maxResults=250`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!res.ok) {
        const errBody = await res.text();
        const classified = classifyGoogleApiError(res.status, errBody);
        if (cal.id === 'primary' || classified.tokenExpired || classified.apiDisabled || classified.insufficientScope) {
          sawFirstAuthOrApiFailure = {
            success: false,
            candidates: [],
            tokenExpired: classified.tokenExpired,
            apiDisabled: classified.apiDisabled,
            insufficientScope: classified.insufficientScope,
            errorMessage: classified.errorMessage,
          };
          break;
        }
        continue;
      }

      const json = (await res.json()) as {
        items?: Array<{
          id?: string;
          iCalUID?: string;
          status?: string;
          summary?: string;
          location?: string;
          description?: string;
          recurringEventId?: string;
          start?: { dateTime?: string };
          end?: { dateTime?: string };
        }>;
      };

      for (const ev of json.items || []) {
        if (ev.status === 'cancelled') continue;
        if (!ev.start?.dateTime || !ev.end?.dateTime) continue;

        const uid = ev.iCalUID || '';
        const desc = ev.description || '';
        // Skip FLAME For You app-created campus events so they aren't misread as class lectures
        if (
          uid.startsWith('flame-for-you-') ||
          desc.includes('Synced via FLAME For You') ||
          desc.includes('Synced from FLAME For You')
        ) {
          continue;
        }

        const startIst = isoToIstDayAndHm(ev.start.dateTime);
        const endIst = isoToIstDayAndHm(ev.end.dateTime);
        if (!startIst || !endIst) continue;

        const rawTitle = (ev.summary || '').trim().replace(/\s*\(Lecture\)$/i, '');
        if (!rawTitle) continue;

        const sig = makeTimetableSignature(rawTitle, startIst.day, startIst.hhmm, endIst.hhmm);
        const existing = dedupMap.get(sig);
        const isRecurring = Boolean(ev.recurringEventId) || Boolean(existing);

        if (existing) {
          existing.isRecurring = true;
          existing.selectedByDefault = true;
          existing.sourceLabel = `Weekly recurring · ${cal.summary}`;
          continue;
        }

        const roomClean = (ev.location || '')
          .replace(/,?\s*FLAME University(?:,\s*Pune)?/gi, '')
          .trim();

        dedupMap.set(sig, {
          item: {
            id: `gcal-${(ev.recurringEventId || ev.id || Date.now().toString()).replace(/[^a-zA-Z0-9_-]/g, '')}-${startIst.day.slice(0, 3).toLowerCase()}`,
            courseName: rawTitle,
            day: startIst.day,
            timeStart: startIst.hhmm,
            timeEnd: endIst.hhmm,
            room: roomClean || 'Academics',
            venueZone: inferVenueZoneFromLocation(roomClean || rawTitle),
          },
          sourceLabel: isRecurring ? `Weekly recurring · ${cal.summary}` : `${startIst.dateLabel} · ${cal.summary}`,
          isRecurring,
          calendarName: cal.summary,
          selectedByDefault: isRecurring,
        });
      }
    }

    if (sawFirstAuthOrApiFailure) {
      return sawFirstAuthOrApiFailure;
    }

    const candidates = Array.from(dedupMap.values()).sort((a, b) => {
      const dayDiff = WEEKDAY_SORT_ORDER[a.item.day] - WEEKDAY_SORT_ORDER[b.item.day];
      if (dayDiff !== 0) return dayDiff;
      return a.item.timeStart.localeCompare(b.item.timeStart);
    });

    // If none were marked recurring (e.g., student entered individual lecture events this week), default-select all
    if (candidates.length > 0 && candidates.every((c) => !c.selectedByDefault)) {
      candidates.forEach((c) => {
        c.selectedByDefault = true;
      });
    }

    return { success: true, candidates };
  } catch (err: unknown) {
    return {
      success: false,
      candidates: [],
      errorMessage: err instanceof Error ? err.message : 'Unable to fetch events from Google Calendar.',
    };
  }
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDateTimeToIst(rawProp: string, rawVal: string): {
  day: ClassScheduleItem['day'];
  hhmm: string;
} | null {
  const cleanVal = rawVal.trim();
  const match = cleanVal.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const dayNum = parseInt(match[3], 10);
  const hour = parseInt(match[4], 10);
  const minute = parseInt(match[5], 10);
  const isUtc = match[7] === 'Z';

  if (isUtc) {
    const utcMs = Date.UTC(year, month - 1, dayNum, hour, minute, 0);
    const res = isoToIstDayAndHm(new Date(utcMs).toISOString());
    return res ? { day: res.day, hhmm: res.hhmm } : null;
  }

  // Respect local / TZID wall time (defaulting Asia/Kolkata)
  void rawProp;
  const localDate = new Date(Date.UTC(year, month - 1, dayNum));
  const day = WEEKDAY_NAMES_IST[localDate.getUTCDay()];
  const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return { day, hhmm };
}

/**
 * Parse a downloaded .ics (iCalendar / Google Calendar export) file into
 * reviewable ClassScheduleItem candidates for the student's website timetable.
 */
export function parseIcsToTimetableCandidates(icsContent: string): TimetableImportCandidate[] {
  const unfolded = (icsContent || '').replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const lines = unfolded.split('\n');

  const dedupMap = new Map<string, TimetableImportCandidate>();
  let inEvent = false;
  let current: {
    uid: string;
    summary: string;
    location: string;
    dtStartProp: string;
    dtStartVal: string;
    dtEndProp: string;
    dtEndVal: string;
    rrule: string;
  } | null = null;

  const flushEvent = () => {
    if (!current) return;
    if (current.uid.startsWith('flame-for-you-')) return;
    if (!current.summary || !current.dtStartVal) return;

    const startParsed = parseIcsDateTimeToIst(current.dtStartProp, current.dtStartVal);
    if (!startParsed) return;

    const endParsed = current.dtEndVal
      ? parseIcsDateTimeToIst(current.dtEndProp, current.dtEndVal)
      : null;

    const endHhmm =
      endParsed?.hhmm ||
      (() => {
        const [h, m] = startParsed.hhmm.split(':').map(Number);
        return `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      })();

    const cleanTitle = unescapeIcsText(current.summary).replace(/\s*\(Lecture\)$/i, '');
    const cleanRoom = unescapeIcsText(current.location).replace(/,?\s*FLAME University(?:,\s*Pune)?/gi, '').trim();

    let days: ClassScheduleItem['day'][] = [startParsed.day];
    let isRecurring = false;

    if (current.rrule.toUpperCase().includes('FREQ=WEEKLY')) {
      isRecurring = true;
      const byDayMatch = current.rrule.toUpperCase().match(/BYDAY=([A-Z,]+)/);
      if (byDayMatch) {
        const parsedDays = byDayMatch[1]
          .split(',')
          .map((code) => BYDAY_TO_FULL[code.trim().slice(-2)])
          .filter((d): d is ClassScheduleItem['day'] => Boolean(d));
        if (parsedDays.length > 0) {
          days = Array.from(new Set(parsedDays));
        }
      }
    }

    for (const day of days) {
      const sig = makeTimetableSignature(cleanTitle, day, startParsed.hhmm, endHhmm);
      if (dedupMap.has(sig)) continue;
      dedupMap.set(sig, {
        item: {
          id: `ics-${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${day.slice(0, 3).toLowerCase()}-${startParsed.hhmm.replace(':', '')}`,
          courseName: cleanTitle,
          day,
          timeStart: startParsed.hhmm,
          timeEnd: endHhmm,
          room: cleanRoom || 'Academics',
          venueZone: inferVenueZoneFromLocation(cleanRoom || cleanTitle),
        },
        sourceLabel: isRecurring ? 'Weekly (.ics)' : 'Imported (.ics)',
        isRecurring,
        selectedByDefault: true,
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {
        uid: '',
        summary: '',
        location: '',
        dtStartProp: '',
        dtStartVal: '',
        dtEndProp: '',
        dtEndVal: '',
        rrule: '',
      };
      continue;
    }

    if (line === 'END:VEVENT') {
      flushEvent();
      inEvent = false;
      current = null;
      continue;
    }

    if (!inEvent || !current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const propPart = line.slice(0, colonIdx).toUpperCase();
    const valPart = line.slice(colonIdx + 1);
    const propName = propPart.split(';')[0];

    if (propName === 'UID') current.uid = valPart.trim();
    else if (propName === 'SUMMARY') current.summary = valPart;
    else if (propName === 'LOCATION') current.location = valPart;
    else if (propName === 'RRULE') current.rrule = valPart;
    else if (propName === 'DTSTART') {
      current.dtStartProp = propPart;
      current.dtStartVal = valPart;
    } else if (propName === 'DTEND') {
      current.dtEndProp = propPart;
      current.dtEndVal = valPart;
    }
  }

  return Array.from(dedupMap.values()).sort((a, b) => {
    const dayDiff = WEEKDAY_SORT_ORDER[a.item.day] - WEEKDAY_SORT_ORDER[b.item.day];
    if (dayDiff !== 0) return dayDiff;
    return a.item.timeStart.localeCompare(b.item.timeStart);
  });
}
