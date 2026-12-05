import { ClassScheduleItem, EventItem, UserProfile } from '@/types';
import { getLocalWeekdayName } from '@/lib/dateUtils';

export interface ScheduleConflictResult {
  hasClash: boolean;
  conflictTitle: string;
  conflictTime: string;
}

export interface RecommendedEventMatch {
  event: EventItem;
  score: number;
  reasons: string[];
  fitsSchedule: boolean;
  scheduleConflict: ScheduleConflictResult | null;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'this', 'that', 'your', 'our',
  'will', 'have', 'join', 'flame', 'university', 'campus', 'event', 'events',
  'club', 'committee', 'session', 'hosted', 'community', 'all', 'open', 'more',
  'date', 'time', 'venue', 'onwards', 'today', 'tomorrow', 'student', 'students',
]);

export function getEventCategories(evt: EventItem): string[] {
  if (Array.isArray(evt.categories) && evt.categories.length > 0) {
    return evt.categories.map((c) => c.trim()).filter(Boolean);
  }
  if (evt.category) {
    return evt.category
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeTimeTo24h(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  if (isNaN(hour) || isNaN(minute)) return null;

  const lower = trimmed.toLowerCase();
  if (lower.includes('pm') && hour < 12) hour += 12;
  if (lower.includes('am') && hour === 12) hour = 0;

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function getEventTimeWindow(event: EventItem): { start: string | null; end: string | null } {
  const parts = (event.time_start_end || '').split('-');
  const start = normalizeTimeTo24h(event.time_start || parts[0]);
  const end = normalizeTimeTo24h(event.time_end || parts[1]);
  return { start, end };
}

/**
 * Checks whether an event overlaps any class or unavailability slot in the student's saved timetable.
 */
export function getEventScheduleConflict(
  event: EventItem,
  timetable: ClassScheduleItem[] | undefined
): ScheduleConflictResult | null {
  if (!timetable || timetable.length === 0 || !event.date) return null;

  const eventStartDate = event.startDate || event.start_date || event.date;
  const eventEndDate = event.endDate || event.end_date || eventStartDate;
  const eventDay = getLocalWeekdayName(event.date);
  if (!eventDay) return null;

  const { start: evtStart, end: evtEnd } = getEventTimeWindow(event);
  if (!evtStart || !evtEnd) return null;

  for (const cls of timetable) {
    if (cls.specificDate) {
      if (cls.specificDate < eventStartDate || cls.specificDate > eventEndDate) {
        continue;
      }
    } else if (cls.day !== eventDay) {
      continue;
    }
    const clsStart = normalizeTimeTo24h(cls.timeStart) || cls.timeStart;
    const clsEnd = normalizeTimeTo24h(cls.timeEnd) || cls.timeEnd;

    if (
      (evtStart >= clsStart && evtStart < clsEnd) ||
      (evtEnd > clsStart && evtEnd <= clsEnd) ||
      (evtStart <= clsStart && evtEnd >= clsEnd)
    ) {
      const label =
        cls.reason && cls.reason.toLowerCase() !== cls.courseName.toLowerCase()
          ? `${cls.courseName} (${cls.reason})`
          : cls.courseName;
      return {
        hasClash: true,
        conflictTitle: label,
        conflictTime: cls.specificDate
          ? `${cls.specificDate} (${cls.day}) ${cls.timeStart} - ${cls.timeEnd}`
          : `${cls.day} ${cls.timeStart} - ${cls.timeEnd}`,
      };
    }
  }

  return null;
}

export function matchesUserPreferences(
  event: EventItem,
  preferences: string[] = [],
  favouriteCategories: string[] = []
): string[] {
  const combined = Array.from(new Set([...preferences, ...favouriteCategories]));
  if (combined.length === 0) return [];
  const cats = getEventCategories(event);
  return cats.filter((c) => combined.some((pref) => pref.toLowerCase() === c.toLowerCase()));
}

function extractKeywords(event: EventItem): Set<string> {
  const text = `${event.event_name || ''} ${event.description || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ');

  const words = text.split(/\s+/).filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  return new Set(words);
}

/**
 * Computes content similarity between a candidate event and an anchor event
 * without relying on club loyalty / organizer bias.
 */
export function computeContentSimilarity(
  candidate: EventItem,
  anchor: EventItem
): { score: number; sharedCategories: string[]; sharedKeywords: string[] } {
  if (candidate.id === anchor.id) {
    return { score: 0, sharedCategories: [], sharedKeywords: [] };
  }

  let score = 0;
  const candCats = getEventCategories(candidate);
  const anchorCats = getEventCategories(anchor);
  const sharedCategories = candCats.filter((c) =>
    anchorCats.some((a) => a.toLowerCase() === c.toLowerCase())
  );
  score += sharedCategories.length * 4;

  const candWords = extractKeywords(candidate);
  const anchorWords = extractKeywords(anchor);
  const sharedKeywords: string[] = [];
  candWords.forEach((word) => {
    if (anchorWords.has(word)) {
      sharedKeywords.push(word);
    }
  });
  score += Math.min(sharedKeywords.length, 4) * 2;

  if (candidate.venue_zone && anchor.venue_zone && candidate.venue_zone === anchor.venue_zone) {
    score += 1.5;
  }

  if (
    candidate.item_type &&
    anchor.item_type &&
    candidate.item_type === anchor.item_type &&
    score > 0
  ) {
    score += 0.5;
  }

  return { score, sharedCategories, sharedKeywords };
}

/**
 * Suggest upcoming active events similar to one specific event (for EventDetailModal).
 */
export function getSimilarEventsForEvent(
  sourceEvent: EventItem,
  candidates: EventItem[],
  timetable?: ClassScheduleItem[],
  limit = 3
): RecommendedEventMatch[] {
  const results: RecommendedEventMatch[] = [];

  for (const cand of candidates) {
    if (cand.id === sourceEvent.id) continue;
    if (cand.item_type === 'application') continue;
    if (cand.status === 'Cancelled' || cand.status === 'Completed') continue;

    const sim = computeContentSimilarity(cand, sourceEvent);
    if (sim.score <= 0) continue;

    const conflict = getEventScheduleConflict(cand, timetable);
    const fitsSchedule = !conflict;
    const totalScore = sim.score + (timetable && timetable.length > 0 ? (fitsSchedule ? 1.5 : -2) : 0);

    const reasons: string[] = [];
    if (sim.sharedCategories.length > 0) {
      reasons.push(sim.sharedCategories[0]);
    }
    if (cand.venue_zone === sourceEvent.venue_zone && cand.venue_zone) {
      reasons.push(cand.venue_zone);
    }
    if (timetable && timetable.length > 0 && fitsSchedule) {
      reasons.push('Fits your schedule');
    }

    results.push({
      event: cand,
      score: totalScore,
      reasons,
      fitsSchedule,
      scheduleConflict: conflict,
    });
  }

  return results
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.event.date.localeCompare(b.event.date);
    })
    .slice(0, limit);
}

/**
 * Score & rank active upcoming events for a student using:
 * 1) Quiz preferences & favourite categories
 * 2) Content similarity to events they've saved / committed to / favourited
 * 3) Student academic timetable compatibility (boosts free slots, penalizes clashes)
 * Note: Intentionally omits club/organizer affinity bias per product specification.
 */
export function scoreEventForStudent(
  candidate: EventItem,
  allEvents: EventItem[],
  user: UserProfile | null,
  anchorIds: string[]
): RecommendedEventMatch {
  let score = 0;
  const reasons: string[] = [];

  const matchedPrefs = matchesUserPreferences(
    candidate,
    user?.category_preferences || [],
    user?.favourite_categories || []
  );
  if (matchedPrefs.length > 0) {
    score += matchedPrefs.length * 5;
    reasons.push(`Matches ${matchedPrefs[0]}`);
  }

  const anchorSet = new Set(anchorIds);
  const anchorEvents = allEvents.filter((e) => anchorSet.has(e.id));

  let bestSimScore = 0;
  let bestAnchorName = '';
  for (const anchor of anchorEvents) {
    if (anchor.id === candidate.id) continue;
    const sim = computeContentSimilarity(candidate, anchor);
    if (sim.score > bestSimScore) {
      bestSimScore = sim.score;
      bestAnchorName = anchor.event_name;
    }
  }

  if (bestSimScore >= 4 && bestAnchorName) {
    score += bestSimScore;
    const shortName = bestAnchorName.length > 26 ? `${bestAnchorName.slice(0, 24)}…` : bestAnchorName;
    reasons.push(`Similar to ${shortName}`);
  }

  const timetable = user?.academic_timetable || [];
  const conflict = getEventScheduleConflict(candidate, timetable);
  const fitsSchedule = !conflict;

  if (timetable.length > 0) {
    if (fitsSchedule) {
      score += 3;
      reasons.push('Fits your schedule');
    } else {
      score -= 4;
    }
  }

  return {
    event: candidate,
    score,
    reasons,
    fitsSchedule,
    scheduleConflict: conflict,
  };
}
