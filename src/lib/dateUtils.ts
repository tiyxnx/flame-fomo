import { EventItem, EventStatus } from '@/types';

const DAY_NAMES: readonly ('Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Format a Date object as YYYY-MM-DD using the user's local calendar date
 * (never shifts backward to UTC yesterday after midnight IST).
 */
export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Compute YYYY-MM-DD offset by N local calendar days from a reference Date.
 */
export function getOffsetLocalIsoDate(offsetDays: number, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offsetDays);
  return getLocalIsoDate(d);
}

/**
 * Parse YYYY-MM-DD at local midnight safely across timezones.
 */
export function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.trim().split('-');
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  const d = new Date(year, month - 1, day);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Get weekday name ('Monday', 'Tuesday', etc.) from YYYY-MM-DD in local time.
 */
export function getLocalWeekdayName(
  dateStr?: string
): 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | null {
  const d = parseLocalDate(dateStr);
  return d ? DAY_NAMES[d.getDay()] : null;
}

/**
 * Determine whether a post is live/published at the given timestamp.
 * Scheduled events remain hidden from students until publish_at is reached.
 */
export function isEventPublished(
  event?: Pick<EventItem, 'publish_at' | 'status'> | null,
  nowMs: number = Date.now()
): boolean {
  if (!event) return false;
  if (event.publish_at) {
    const publishMs = new Date(event.publish_at).getTime();
    if (!isNaN(publishMs)) {
      return nowMs >= publishMs;
    }
  }
  return event.status !== 'Scheduled';
}

/**
 * Compute the effective visible status of an event (automatically promotes
 * 'Scheduled' to 'Upcoming' once publish_at has arrived).
 */
export function getEffectiveEventStatus(
  event: Pick<EventItem, 'status' | 'publish_at'>,
  nowMs: number = Date.now()
): EventStatus {
  if (!isEventPublished(event, nowMs)) {
    return 'Scheduled';
  }
  if (event.status === 'Scheduled') {
    return 'Upcoming';
  }
  return event.status;
}

/**
 * Returns formatted date range for an event.
 * If startDate and endDate differ, displays as a date range (e.g. "2026-10-30 – 2026-11-01").
 * If they are the same or only one is provided, displays the single date.
 */
export function formatEventDateRange(
  event?: Partial<EventItem> | null,
  options?: { pretty?: boolean }
): string {
  if (!event) return '';

  const start = event.startDate || event.start_date || event.date || '';
  const end = event.endDate || event.end_date || start;

  if (!start) return '';
  if (!end || start === end) {
    if (options?.pretty) {
      return formatSingleDatePretty(start);
    }
    return start;
  }

  if (options?.pretty) {
    return formatDateRangePretty(start, end);
  }

  return `${start} – ${end}`;
}

/**
 * Checks whether an event spans across multiple distinct calendar days.
 */
export function isMultiDayEvent(event?: Partial<EventItem> | null): boolean {
  if (!event) return false;
  const start = event.startDate || event.start_date || event.date;
  const end = event.endDate || event.end_date;
  return Boolean(start && end && start !== end);
}

/**
 * Pretty formatting for a single date: "Oct 28, 2026"
 */
export function formatSingleDatePretty(dateStr: string): string {
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

/**
 * Pretty formatting for a date range: "Oct 30 – Nov 1, 2026"
 */
export function formatDateRangePretty(startDateStr: string, endDateStr: string): string {
  try {
    const startParts = startDateStr.split('-');
    const endParts = endDateStr.split('-');

    if (startParts.length === 3 && endParts.length === 3) {
      const startYear = parseInt(startParts[0], 10);
      const startMonth = parseInt(startParts[1], 10) - 1;
      const startDay = parseInt(startParts[2], 10);

      const endYear = parseInt(endParts[0], 10);
      const endMonth = parseInt(endParts[1], 10) - 1;
      const endDay = parseInt(endParts[2], 10);

      const d1 = new Date(startYear, startMonth, startDay);
      const d2 = new Date(endYear, endMonth, endDay);

      const m1 = d1.toLocaleDateString('en-US', { month: 'short' });
      const m2 = d2.toLocaleDateString('en-US', { month: 'short' });

      if (startYear === endYear) {
        if (startMonth === endMonth) {
          return `${m1} ${startDay} – ${endDay}, ${startYear}`;
        }
        return `${m1} ${startDay} – ${m2} ${endDay}, ${startYear}`;
      }
      return `${m1} ${startDay}, ${startYear} – ${m2} ${endDay}, ${endYear}`;
    }
    return `${startDateStr} – ${endDateStr}`;
  } catch {
    return `${startDateStr} – ${endDateStr}`;
  }
}
