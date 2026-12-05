import { PostgrestError } from '@supabase/supabase-js';
import { EventItem, UserProfile } from '@/types';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const unsupportedProfileColumns = new Set<string>([
  'role',
  'posted_events',
  'posted_clubs',
  'unavailability_note',
  'unavailability_image',
  'accessibility_prefs',
]);
const unsupportedEventColumns = new Set<string>([
  'is_tentative',
  'tentative_note',
  'registration_fee',
  'categories',
  'poc_name',
  'poc_number',
  'item_type',
  'has_interview',
  'interview_details',
  'photography_coverage',
  'photobooth_collab',
  'photobooth_collab_note',
  'publish_at',
]);
let siteFeedbackTableUnavailable = false;

function extractMissingColumnName(error: { code?: string; message?: string } | null): string | null {
  if (!error || error.code !== 'PGRST204' || typeof error.message !== 'string') {
    return null;
  }
  const match = error.message.match(/Could not find the '([^']+)' column/);
  return match ? match[1] : null;
}

/**
 * Fetch user profile using maybeSingle() so first-time sign-ups do not generate HTTP 406 errors.
 */
export async function fetchProfileSafe(flameEmail: string): Promise<{
  profile: Partial<UserProfile> | null;
  error: PostgrestError | null;
}> {
  if (!isSupabaseConfigured()) {
    return { profile: null, error: null };
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('flame_email', flameEmail.toLowerCase().trim())
    .maybeSingle();

  if (error) {
    return { profile: null, error };
  }
  if (data && typeof data === 'object') {
    for (const key of Object.keys(data)) {
      unsupportedProfileColumns.delete(key);
    }
  }
  return { profile: (data as Partial<UserProfile>) || null, error: null };
}

/**
 * Upsert a UserProfile cleanly against Supabase, stripping any optional columns
 * (such as favourite_events or quiz_completed) if the live schema has not yet migrated them.
 */
export async function upsertProfileSafe(profile: UserProfile): Promise<{ error: PostgrestError | null }> {
  if (!isSupabaseConfigured()) {
    return { error: null };
  }

  const candidate: Record<string, unknown> = {
    flame_email: profile.flame_email.toLowerCase().trim(),
    name: profile.name,
    academic_year: profile.academic_year,
    category_preferences: profile.category_preferences,
    academic_timetable: profile.academic_timetable,
    saved_events: profile.saved_events,
    going_events: profile.going_events,
    favourite_events: profile.favourite_events ?? [],
    favourite_categories: profile.favourite_categories ?? [],
    unavailability_note: profile.unavailability_note,
    unavailability_image: profile.unavailability_image,
    accessibility_prefs: profile.accessibility_prefs,
    quiz_completed: Boolean(profile.quiz_completed),
    created_at: profile.created_at || new Date().toISOString(),
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(candidate)) {
      if (!unsupportedProfileColumns.has(k) && v !== undefined) {
        payload[k] = v;
      }
    }

    const { error } = await supabase
      .from('profiles')
      .upsert([payload], { onConflict: 'flame_email' });

    if (!error) return { error: null };

    const missingCol = extractMissingColumnName(error);
    if (missingCol && !unsupportedProfileColumns.has(missingCol)) {
      unsupportedProfileColumns.add(missingCol);
      continue;
    }

    return { error };
  }

  return { error: null };
}

function buildEligibilityTags(eventData: Partial<EventItem>): string | undefined {
  if (
    eventData.requirements_eligibility === undefined &&
    eventData.registration_fee === undefined &&
    eventData.poc_name === undefined &&
    eventData.poc_number === undefined &&
    eventData.item_type === undefined &&
    eventData.has_interview === undefined &&
    eventData.interview_details === undefined &&
    eventData.startDate === undefined &&
    eventData.endDate === undefined &&
    eventData.photography_coverage === undefined &&
    eventData.photobooth_collab === undefined &&
    eventData.photobooth_collab_note === undefined &&
    eventData.publish_at === undefined
  ) {
    return undefined;
  }

  let base = (eventData.requirements_eligibility || '').trim();

  const replaceTag = (regex: RegExp, replacement: string) => {
    base = `${base.replace(regex, '').trim()} ${replacement}`.trim();
  };

  if (eventData.registration_fee !== undefined) {
    replaceTag(/\[FEE:\s*[^\]]+\]/g, eventData.registration_fee ? `[FEE: ${eventData.registration_fee}]` : '');
  }
  if (eventData.poc_name !== undefined) {
    replaceTag(/\[POC_NAME:\s*[^\]]+\]/g, eventData.poc_name ? `[POC_NAME: ${eventData.poc_name}]` : '');
  }
  if (eventData.poc_number !== undefined) {
    replaceTag(/\[POC_NUMBER:\s*[^\]]+\]/g, eventData.poc_number ? `[POC_NUMBER: ${eventData.poc_number}]` : '');
  }
  if (eventData.item_type !== undefined) {
    replaceTag(/\[TYPE:\s*[^\]]+\]/g, `[TYPE: ${eventData.item_type}]`);
  }
  if (eventData.has_interview !== undefined) {
    replaceTag(/\[HAS_INTERVIEW\]/g, eventData.has_interview ? '[HAS_INTERVIEW]' : '');
  }
  if (eventData.interview_details !== undefined) {
    replaceTag(/\[INTERVIEW:\s*[^\]]+\]/g, eventData.interview_details ? `[INTERVIEW: ${eventData.interview_details}]` : '');
  }
  if (eventData.startDate !== undefined) {
    replaceTag(/\[START_DATE:\s*[^\]]+\]/g, eventData.startDate ? `[START_DATE: ${eventData.startDate}]` : '');
  }
  if (eventData.endDate !== undefined) {
    replaceTag(/\[END_DATE:\s*[^\]]+\]/g, eventData.endDate ? `[END_DATE: ${eventData.endDate}]` : '');
  }
  if (eventData.photography_coverage !== undefined) {
    replaceTag(
      /\[PHOTO_COV:\s*[^\]]+\]/g,
      eventData.photography_coverage ? `[PHOTO_COV: ${eventData.photography_coverage}]` : ''
    );
  }
  if (eventData.photobooth_collab !== undefined) {
    replaceTag(/\[PHOTOBOOTH_COLLAB\]/g, eventData.photobooth_collab ? '[PHOTOBOOTH_COLLAB]' : '');
  }
  if (eventData.photobooth_collab_note !== undefined) {
    replaceTag(
      /\[PHOTOBOOTH_NOTE:\s*[^\]]+\]/g,
      eventData.photobooth_collab_note ? `[PHOTOBOOTH_NOTE: ${eventData.photobooth_collab_note}]` : ''
    );
  }
  if (eventData.publish_at !== undefined) {
    replaceTag(/\[PUBLISH_AT:\s*[^\]]+\]/g, eventData.publish_at ? `[PUBLISH_AT: ${eventData.publish_at}]` : '');
  }

  return base || undefined;
}

/**
 * Safely insert or update an event row in Supabase, learning and skipping any
 * optional columns not yet added to the live database without failing HTTP requests.
 */
export async function syncEventSafe(
  mode: 'insert' | 'update',
  eventId: string,
  eventData: Partial<EventItem>,
  fullEventFallback?: Partial<EventItem>
): Promise<{ error: PostgrestError | null }> {
  if (!isSupabaseConfigured()) {
    return { error: null };
  }

  const candidate: Record<string, unknown> = { ...eventData };
  const mergedEligibility = buildEligibilityTags(eventData);
  if (mergedEligibility !== undefined) {
    candidate.requirements_eligibility = mergedEligibility;
  }
  if (eventData.categories && eventData.categories.length > 0) {
    candidate.category = eventData.categories.join(', ');
  }

  for (let attempt = 0; attempt < 12; attempt++) {
    const cleanPayload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(candidate)) {
      if (!unsupportedEventColumns.has(k) && v !== undefined) {
        cleanPayload[k] = v;
      }
    }

    if (Object.keys(cleanPayload).length === 0) {
      return { error: null };
    }

    const res =
      mode === 'insert'
        ? await supabase.from('events').insert([cleanPayload])
        : await supabase.from('events').update(cleanPayload).eq('id', eventId).select('id');

    if (!res.error) {
      if (
        mode === 'update' &&
        Array.isArray(res.data) &&
        res.data.length === 0 &&
        fullEventFallback
      ) {
        return syncEventSafe('insert', eventId, {
          ...fullEventFallback,
          ...eventData,
          id: eventId,
        });
      }
      return { error: null };
    }

    if (mode === 'insert' && res.error.code === '23505') {
      return { error: null };
    }

    const missingCol = extractMissingColumnName(res.error);
    if (missingCol && !unsupportedEventColumns.has(missingCol)) {
      unsupportedEventColumns.add(missingCol);
      continue;
    }

    return { error: res.error };
  }

  return { error: null };
}

/**
 * Safely insert site feedback into Supabase if the site_feedback table exists.
 */
export async function insertSiteFeedbackSafe(entry: {
  id: string;
  user_email?: string;
  category: string;
  rating: number;
  message: string;
  created_at: string;
}): Promise<void> {
  if (!isSupabaseConfigured() || siteFeedbackTableUnavailable) {
    return;
  }

  const { error } = await supabase.from('site_feedback').insert([entry]);
  if (error?.code === 'PGRST205') {
    siteFeedbackTableUnavailable = true;
  }
}
