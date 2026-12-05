import {
  AcademicYear,
  AccessibilityPreferences,
  ClassScheduleItem,
  EventCategory,
  EventItem,
  EventStatus,
  UserProfile,
  VenueZone,
} from '@/types';
import { getUserRole } from '@/lib/permissions';

/**
 * Safely read from localStorage without throwing in restricted/incognito browsers.
 */
export function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely write to localStorage without throwing on QuotaExceededError or private mode.
 */
export function safeStorageSet(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely remove a key from localStorage.
 */
export function safeStorageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Safely read from sessionStorage (tab-scoped, cleared on browser exit).
 */
export function safeSessionGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely write to sessionStorage.
 */
export function safeSessionSet(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely remove a key from sessionStorage.
 */
export function safeSessionRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Safely parse JSON without ever throwing a SyntaxError.
 */
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/**
 * Sanitize external URLs (registration links, RSVP forms, links) to prevent
 * javascript: / data: / vbscript: XSS or open-redirect injection.
 */
export function getSafeExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const withProtocol =
      /^https?:\/\//i.test(trimmed) || !trimmed.includes(':')
        ? /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`
        : trimmed;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Sanitize phone numbers for tel: / wa.me links.
 */
export function getSafePhoneDigits(phone?: string | null, allowPlus = false): string {
  if (!phone || typeof phone !== 'string') return '';
  return phone.replace(allowPlus ? /[^0-9+]/g : /[^0-9]/g, '');
}

/**
 * Detect embedded in-app WebViews (Instagram, WhatsApp, Facebook, Gmail iOS/Android)
 * where Google OAuth blocks login with 403 disallowed_useragent.
 */
export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|Twitter|LinkedInApp/i.test(ua)) {
    return true;
  }
  // Android WebView marker
  if (/; wv\)/i.test(ua)) {
    return true;
  }
  // iOS WebView (e.g. Gmail / WhatsApp in-app browser) lacks Safari token in WebKit UA
  if (/(iPhone|iPod|iPad).*AppleWebKit/i.test(ua) && !/Safari/i.test(ua)) {
    return true;
  }
  return false;
}

const VALID_VENUE_ZONES: VenueZone[] = [
  'Academics',
  'Sports',
  'Eateries',
  'Flora & Fauna',
  'Shantiniketan/Recreational',
];

const VALID_STATUSES: EventStatus[] = [
  'Upcoming',
  'Scheduled',
  'Registration Closed',
  'Cancelled',
  'Tentative',
  'Completed',
];

function extractTag(req: string | undefined, tag: string): string | undefined {
  if (!req) return undefined;
  const regex = new RegExp(`\\[${tag}:\\s*([^\\]]+)\\]`);
  const match = req.match(regex);
  return match ? match[1].trim() : undefined;
}

/**
 * Strip embedded metadata tags from requirements_eligibility for clean UI display.
 */
export function stripEligibilityTags(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\[TENTATIVE\]/g, '')
    .replace(/\[FEE:\s*[^\]]+\]/g, '')
    .replace(/\[POC_NAME:\s*[^\]]+\]/g, '')
    .replace(/\[POC_NUMBER:\s*[^\]]+\]/g, '')
    .replace(/\[TYPE:\s*[^\]]+\]/g, '')
    .replace(/\[INTERVIEW:\s*[^\]]+\]/g, '')
    .replace(/\[HAS_INTERVIEW\]/g, '')
    .replace(/\[START_DATE:\s*[^\]]+\]/g, '')
    .replace(/\[END_DATE:\s*[^\]]+\]/g, '')
    .replace(/\[PUBLISH_AT:\s*[^\]]+\]/g, '')
    .replace(/\[PHOTO_COV:\s*[^\]]+\]/g, '')
    .replace(/\[PHOTOBOOTH_COLLAB\]/g, '')
    .replace(/\[PHOTOBOOTH_NOTE:\s*[^\]]+\]/g, '')
    .replace(/\[MAP_PIN:\s*[^\]]+\]/g, '')
    .replace(/\[NEAREST_LOC:\s*[^\]]+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize raw EventItem records (from Supabase or localStorage) so missing/null
 * fields never crash UI components during rendering, filtering, or sorting.
 */
export function normalizeEventItem(raw: unknown): EventItem | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) {
    return null;
  }

  const req = typeof obj.requirements_eligibility === 'string' ? obj.requirements_eligibility : '';
  const feeMatch = extractTag(req, 'FEE');
  const pocNameMatch = extractTag(req, 'POC_NAME');
  const pocNumberMatch = extractTag(req, 'POC_NUMBER');
  const typeMatch = extractTag(req, 'TYPE');
  const interviewMatch = extractTag(req, 'INTERVIEW');
  const startDateTag = extractTag(req, 'START_DATE');
  const endDateTag = extractTag(req, 'END_DATE');
  const publishAtTag = extractTag(req, 'PUBLISH_AT');
  const photoCovTag = extractTag(req, 'PHOTO_COV');
  const photoboothNoteTag = extractTag(req, 'PHOTOBOOTH_NOTE');
  const hasPhotoboothCollab = Boolean(
    obj.photobooth_collab ?? req.includes('[PHOTOBOOTH_COLLAB]')
  );
  const photographyCoverage: 'covering' | 'not_covering' | undefined =
    obj.photography_coverage === 'covering' || photoCovTag === 'covering'
      ? 'covering'
      : obj.photography_coverage === 'not_covering' || photoCovTag === 'not_covering'
        ? 'not_covering'
        : undefined;

  const rawCat = typeof obj.category === 'string' ? obj.category : 'Workshop';
  const parsedCats =
    Array.isArray(obj.categories) && obj.categories.length > 0
      ? obj.categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : rawCat
          .split(',')
          .map((c: string) => c.trim())
          .filter(Boolean);

  const itemType: 'event' | 'application' =
    obj.item_type === 'application' || typeMatch === 'application' ? 'application' : 'event';

  const hasInterview = Boolean(
    obj.has_interview ?? (Boolean(obj.interview_details) || Boolean(interviewMatch) || req.includes('[HAS_INTERVIEW]'))
  );

  const sUsers = Array.isArray(obj.saved_users)
    ? obj.saved_users.filter((u): u is string => typeof u === 'string')
    : [];
  const gUsers = Array.isArray(obj.going_users)
    ? obj.going_users.filter((u): u is string => typeof u === 'string')
    : [];
  const fUsers = Array.isArray(obj.favourite_users)
    ? obj.favourite_users.filter((u): u is string => typeof u === 'string')
    : [];

  const timeStartEnd =
    typeof obj.time_start_end === 'string' && obj.time_start_end.trim()
      ? obj.time_start_end
      : typeof obj.time_start === 'string' && typeof obj.time_end === 'string' && obj.time_start && obj.time_end
        ? `${obj.time_start} - ${obj.time_end}`
        : typeof obj.time_start === 'string' && obj.time_start
          ? obj.time_start
          : 'TBD';

  const venueZone: VenueZone = VALID_VENUE_ZONES.includes(obj.venue_zone as VenueZone)
    ? (obj.venue_zone as VenueZone)
    : 'Academics';

  const status: EventStatus = VALID_STATUSES.includes(obj.status as EventStatus)
    ? (obj.status as EventStatus)
    : 'Upcoming';

  const startDate =
    (typeof obj.startDate === 'string' && obj.startDate) ||
    (typeof obj.start_date === 'string' && obj.start_date) ||
    startDateTag ||
    (typeof obj.date === 'string' ? obj.date : '');

  const endDate =
    (typeof obj.endDate === 'string' && obj.endDate) ||
    (typeof obj.end_date === 'string' && obj.end_date) ||
    endDateTag ||
    undefined;

  return {
    ...(obj as Partial<EventItem>),
    id: obj.id.trim(),
    item_type: itemType,
    event_name: typeof obj.event_name === 'string' && obj.event_name.trim() ? obj.event_name : 'Untitled Campus Event',
    category: rawCat,
    categories: parsedCats.length > 0 ? parsedCats : [rawCat],
    date: typeof obj.date === 'string' && obj.date.trim() ? obj.date : startDate || '2026-12-01',
    startDate: startDate || undefined,
    endDate,
    time_start_end: timeStartEnd,
    time_start: typeof obj.time_start === 'string' ? obj.time_start : undefined,
    time_end: typeof obj.time_end === 'string' ? obj.time_end : undefined,
    venue_zone: venueZone,
    room_specific: typeof obj.room_specific === 'string' ? obj.room_specific : undefined,
    organizer: typeof obj.organizer === 'string' && obj.organizer.trim() ? obj.organizer : 'FLAME Community',
    poc_name: (typeof obj.poc_name === 'string' && obj.poc_name) || pocNameMatch || undefined,
    poc_number: (typeof obj.poc_number === 'string' && obj.poc_number) || pocNumberMatch || undefined,
    description: typeof obj.description === 'string' ? obj.description : '',
    registration_deadline: typeof obj.registration_deadline === 'string' ? obj.registration_deadline : undefined,
    registration_link: typeof obj.registration_link === 'string' ? obj.registration_link : undefined,
    requirements_eligibility: req || undefined,
    has_interview: hasInterview,
    interview_details: (typeof obj.interview_details === 'string' && obj.interview_details) || interviewMatch || undefined,
    event_image: typeof obj.event_image === 'string' ? obj.event_image : undefined,
    status,
    is_tentative: Boolean(
      obj.is_tentative ||
        status === 'Tentative' ||
        timeStartEnd.toLowerCase().includes('tentative') ||
        req.includes('[TENTATIVE]')
    ),
    registration_fee: (typeof obj.registration_fee === 'string' && obj.registration_fee) || feeMatch || undefined,
    photography_coverage: photographyCoverage,
    photobooth_collab: hasPhotoboothCollab,
    photobooth_collab_note:
      (typeof obj.photobooth_collab_note === 'string' && obj.photobooth_collab_note) ||
      photoboothNoteTag ||
      undefined,
    publish_at: (typeof obj.publish_at === 'string' && obj.publish_at) || publishAtTag || undefined,
    submitted_by: typeof obj.submitted_by === 'string' ? obj.submitted_by : undefined,
    ratings: Array.isArray(obj.ratings) ? obj.ratings : [],
    feedback: Array.isArray(obj.feedback) ? obj.feedback : [],
    saved_users: sUsers,
    going_users: gUsers,
    favourite_users: fUsers,
    saved_count: typeof obj.saved_count === 'number' ? obj.saved_count : sUsers.length,
    going_count: typeof obj.going_count === 'number' ? obj.going_count : gUsers.length,
    favourite_count: typeof obj.favourite_count === 'number' ? obj.favourite_count : fUsers.length,
  };
}

/**
 * Safely normalize a UserProfile record so null/missing columns never throw
 * when rendering UI or checking arrays.
 */
export function normalizeUserProfile(
  raw: unknown,
  confirmedEmail: string,
  fallbackName?: string
): UserProfile {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const cleanEmail = confirmedEmail.toLowerCase().trim();
  const isStudent = getUserRole(cleanEmail) === 'student';

  const safeStringArray = (val: unknown): string[] =>
    Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0) : [];

  const safeTimetable = (val: unknown): ClassScheduleItem[] =>
    Array.isArray(val)
      ? val.filter((c): c is ClassScheduleItem => {
          if (!c || typeof c !== 'object') return false;
          const item = c as Record<string, unknown>;
          return typeof item.courseName === 'string' && typeof item.day === 'string';
        })
      : [];

  const defaultDisplayName =
    (typeof obj.name === 'string' && obj.name.trim()) ||
    (fallbackName && fallbackName.trim()) ||
    cleanEmail.split('@')[0].replace(/\./g, ' ').toUpperCase() ||
    'FLAME Student';

  const saved = safeStringArray(obj.saved_events).filter(
    (id) => !id.startsWith('lifeatflame-')
  );
  const going = safeStringArray(obj.going_events).filter(
    (id) => !id.startsWith('lifeatflame-')
  );
  const favEvents = safeStringArray(obj.favourite_events);
  const catPrefs = safeStringArray(obj.category_preferences) as EventCategory[];
  const favCats = safeStringArray(obj.favourite_categories) as EventCategory[];
  const postedEvents = safeStringArray(obj.posted_events);
  const postedClubs = safeStringArray(obj.posted_clubs);

  const localQuizDone = safeStorageGet(`flame_fomo_quiz_completed_${cleanEmail}`) === 'true';
  const quizCompleted = !isStudent
    ? true
    : typeof obj.quiz_completed === 'boolean'
      ? obj.quiz_completed || localQuizDone
      : localQuizDone;

  const localExtras = safeJsonParse<{
    unavailability_note?: string;
    unavailability_image?: string;
    accessibility_prefs?: AccessibilityPreferences;
  }>(safeStorageGet(`flame_fomo_profile_extras_${cleanEmail}`), {});

  const unavailabilityNote =
    typeof obj.unavailability_note === 'string'
      ? obj.unavailability_note
      : localExtras.unavailability_note;
  const unavailabilityImage =
    typeof obj.unavailability_image === 'string'
      ? obj.unavailability_image
      : localExtras.unavailability_image;
  const accessibilityPrefs =
    (obj.accessibility_prefs && typeof obj.accessibility_prefs === 'object'
      ? (obj.accessibility_prefs as AccessibilityPreferences)
      : localExtras.accessibility_prefs) || undefined;

  return {
    flame_email: cleanEmail,
    name: defaultDisplayName,
    role: getUserRole(cleanEmail),
    academic_year: (typeof obj.academic_year === 'string' && obj.academic_year.trim()
      ? obj.academic_year
      : 'UG2') as AcademicYear,
    category_preferences: catPrefs,
    academic_timetable: safeTimetable(obj.academic_timetable),
    unavailability_note: unavailabilityNote,
    unavailability_image: unavailabilityImage,
    accessibility_prefs: accessibilityPrefs,
    saved_events: Array.from(new Set(saved)),
    going_events: Array.from(new Set(going)),
    favourite_events: Array.from(new Set(favEvents)),
    favourite_categories: favCats,
    posted_events: Array.from(new Set(postedEvents)),
    posted_clubs: Array.from(new Set(postedClubs)),
    quiz_completed: quizCompleted,
    created_at: typeof obj.created_at === 'string' ? obj.created_at : new Date().toISOString(),
  };
}

/**
 * Persist profile extras (unavailability paragraph, compressed image, accessibility settings)
 * scoped per FLAME account cleanly without exceeding browser storage quota.
 */
export function saveUserLocalExtras(
  flameEmail: string,
  extras: {
    unavailability_note?: string;
    unavailability_image?: string;
    accessibility_prefs?: AccessibilityPreferences;
  }
): void {
  const cleanEmail = (flameEmail || '').toLowerCase().trim();
  if (!cleanEmail) return;
  const key = `flame_fomo_profile_extras_${cleanEmail}`;
  const existing = safeJsonParse<Record<string, unknown>>(safeStorageGet(key), {});
  const next = {
    ...existing,
    ...(extras.unavailability_note !== undefined ? { unavailability_note: extras.unavailability_note } : {}),
    ...(extras.unavailability_image !== undefined ? { unavailability_image: extras.unavailability_image } : {}),
    ...(extras.accessibility_prefs !== undefined ? { accessibility_prefs: extras.accessibility_prefs } : {}),
  };
  if (safeStorageSet(key, JSON.stringify(next))) return;

  // Drop bulky base64 image ONLY if localStorage quota is tight
  const compact = { ...next, unavailability_image: undefined };
  safeStorageSet(key, JSON.stringify(compact));
}

/**
 * Persist events list safely to localStorage; if base64 uploaded posters exceed
 * browser storage quota (5MB), strip oversized data URIs ONLY in the cached copy
 * so auth initialization or app state never fails with QuotaExceededError.
 */
export function persistEventsCacheSafely(storageKey: string, events: EventItem[]): void {
  try {
    const serialized = JSON.stringify(events);
    if (safeStorageSet(storageKey, serialized)) return;

    const compact = events.map((ev) =>
      ev.event_image && ev.event_image.startsWith('data:') && ev.event_image.length > 20000
        ? { ...ev, event_image: undefined }
        : ev
    );
    safeStorageSet(storageKey, JSON.stringify(compact));
  } catch {
    // Never crash on localStorage serialization issues
  }
}

/**
 * Parse OAuth error parameters from URL query or hash fragment cleanly
 * and remove sensitive/stale auth error params from browser address bar.
 */
export function consumeOAuthErrorFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const hashRaw = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
    const hashParams = new URLSearchParams(hashRaw);

    const err = url.searchParams.get('error') || hashParams.get('error');
    const errCode = url.searchParams.get('error_code') || hashParams.get('error_code');
    const errDesc = url.searchParams.get('error_description') || hashParams.get('error_description');

    if (!err && !errCode && !errDesc) return null;

    // Clean URL params immediately so refreshes do not replay old errors
    url.searchParams.delete('error');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');
    if (hashParams.has('error') || hashParams.has('error_code') || hashParams.has('error_description')) {
      hashParams.delete('error');
      hashParams.delete('error_code');
      hashParams.delete('error_description');
      const remainingHash = hashParams.toString();
      url.hash = remainingHash ? `#${remainingHash}` : '';
    }
    window.history.replaceState(window.history.state, '', url.toString());

    const rawText = (errDesc || err || errCode || '').replace(/\+/g, ' ').trim();
    const lower = rawText.toLowerCase();

    if (lower.includes('access_denied')) {
      return 'Google sign-in was cancelled. Please select your @flame.edu.in Google account to continue.';
    }
    if (lower.includes('redirect') || lower.includes('callback')) {
      return 'Authentication redirect mismatch detected. Please contact the administrator to confirm Supabase Redirect URLs for flameforyou.vercel.app.';
    }
    if (lower.includes('server_error') || lower.includes('database')) {
      return 'Temporary sign-in server issue occurred while creating your student session. Please try signing in again.';
    }
    return rawText || 'Sign-in could not be completed. Please try again with your @flame.edu.in account.';
  } catch {
    return null;
  }
}
