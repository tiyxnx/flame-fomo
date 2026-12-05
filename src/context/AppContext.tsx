'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import type { Session } from '@supabase/supabase-js';
import { 
  UserProfile, 
  EventItem, 
  EventCategory, 
  NotificationItem, 
  EventFeedbackItem,
  SiteFeedbackSubmission,
  ClassScheduleItem
} from '@/types';
import { 
  INITIAL_SEED_EVENTS, 
  checkEventPostRateLimit,
  checkEventReviewEligibility,
  EventPostRateLimitResult,
  isAdminModerator
} from '@/lib/constants';
import { 
  UserRole,
  getUserRole,
  isUserAdmin,
  isUserClubOrganizer,
  canUserCreateEvents,
  canUserEditEvent,
  canUserDeleteEvent,
  canUserViewEventFeedback,
  getClubNameForEmail,
  getOrganizerDefaultName,
} from '@/lib/permissions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  consumeOAuthErrorFromUrl,
  normalizeEventItem,
  normalizeUserProfile,
  persistEventsCacheSafely,
  safeJsonParse,
  safeSessionGet,
  safeSessionRemove,
  safeSessionSet,
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
} from '@/lib/safety';
import {
  fetchProfileSafe,
  insertSiteFeedbackSafe,
  syncEventSafe,
  upsertProfileSafe,
} from '@/lib/supabaseSync';
import { isEventPublished } from '@/lib/dateUtils';
import { getEventScheduleConflict } from '@/lib/recommendations';
import { useClientClock } from '@/lib/useClientClock';
import {
  GoogleCalendarBatchResult,
  GoogleCalendarFetchResult,
  TimetableImportCandidate,
  fetchGoogleCalendarTimetableCandidates,
  removeEventFromGoogleCalendar,
  syncEventToGoogleCalendar,
  syncScheduleToGoogleCalendar,
} from '@/lib/googleCalendar';

function createUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}`;
}

function getCreatedEventsStorageKey(email?: string): string | null {
  const clean = (email || '').toLowerCase().trim();
  return clean ? `flame_fomo_created_events_${clean}` : null;
}

function getClubPostsStorageKey(email?: string): string | null {
  const clean = (email || '').toLowerCase().trim();
  return clean ? `flame_fomo_posted_clubs_${clean}` : null;
}

function getGcalTokenSessionKey(email?: string): string | null {
  const clean = (email || '').toLowerCase().trim();
  return clean ? `flame_fomo_gcal_token_${clean}` : null;
}

interface ClashInfo {
  event: EventItem;
  conflictTitle: string;
  conflictTime: string;
}

interface AppContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;

  // RBAC Role & Permission flags
  userRole: UserRole;
  isAdmin: boolean;
  isClubOrganizer: boolean;
  canCreateEvents: boolean;
  canEditEvent: (event: EventItem) => boolean;
  canDeleteEvent: (event: EventItem) => boolean;
  canViewEventFeedback: (event: EventItem) => boolean;
  clubName?: string;
  defaultOrganizerName?: string;
  events: EventItem[];
  savedEventIds: string[];
  goingEventIds: string[];
  favouriteEventIds: string[];
  favouriteCategories: EventCategory[];
  notifications: NotificationItem[];
  unreadNotificationsCount: number;

  // Active view tab
  currentTab: 'home' | 'explore' | 'applications' | 'my-plan' | 'campus-map' | 'profile';
  setCurrentTab: (tab: 'home' | 'explore' | 'applications' | 'my-plan' | 'campus-map' | 'profile') => void;

  // Modals
  isAuthModalOpen: boolean;
  authModalReason: string;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;

  isOnboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;

  isCreateEventOpen: boolean;
  createEventInitialType: 'event' | 'application';
  eventToEdit: EventItem | null;
  openCreateEvent: (initialType?: 'event' | 'application' | unknown) => void;
  openEditEvent: (event: EventItem) => void;
  closeCreateEvent: () => void;

  selectedEventForDetail: EventItem | null;
  openEventDetail: (event: EventItem) => void;
  closeEventDetail: () => void;

  clashInfo: ClashInfo | null;
  resolveClash: (proceed: boolean) => void;

  externalRegEvent: EventItem | null;
  closeExternalRegModal: () => void;

  // Event Feedback Modal
  isEventFeedbackModalOpen: boolean;
  selectedEventForFeedback: EventItem | null;
  openEventFeedback: (event: EventItem) => void;
  closeEventFeedback: () => void;
  submitEventFeedback: (eventId: string, feedbackData: { score: number; comment?: string; tag?: string }) => { success: boolean; error?: string };
  deleteEventFeedback: (eventId: string, feedbackId: string) => boolean;

  // Site Feedback Widget & Modal
  isSiteFeedbackOpen: boolean;
  openSiteFeedback: () => void;
  closeSiteFeedback: () => void;
  submitSiteFeedback: (submission: Omit<SiteFeedbackSubmission, 'id' | 'created_at'>) => Promise<boolean>;

  // User Actions
  loginAsGuest: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithFlameEmail: (email: string, name?: string) => { success: boolean; error?: string };
  sendVerificationCode: (email: string) => Promise<{ success: boolean; developerBypass?: boolean; error?: string }>;
  verifyOtpCode: (email: string, code: string, name?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updated: Partial<UserProfile>) => void;

  // Google Calendar Direct Sync (Push & Pull)
  isGoogleCalendarConnected: boolean;
  isSyncingCalendar: boolean;
  isImportingCalendar: boolean;
  calendarSyncStatus: string | null;
  pendingCalendarImportCandidates: TimetableImportCandidate[] | null;
  clearCalendarSyncStatus: () => void;
  clearPendingCalendarImportCandidates: () => void;
  connectGoogleCalendar: (options?: {
    action?: 'sync' | 'import';
    returnTab?: 'home' | 'my-plan' | 'profile';
  }) => Promise<void>;
  disconnectGoogleCalendar: () => void;
  syncAllToGoogleCalendar: (overrideClasses?: ClassScheduleItem[]) => Promise<GoogleCalendarBatchResult>;
  fetchTimetableFromGoogleCalendar: () => Promise<GoogleCalendarFetchResult>;

  // Event Actions
  toggleSaveEvent: (eventId: string) => void;
  toggleGoingEvent: (eventId: string, force?: boolean) => void;
  toggleFavouriteEvent: (eventId: string) => void;
  toggleFavouriteCategory: (category: EventCategory) => void;
  createEvent: (eventData: Omit<EventItem, 'id' | 'created_at'>) => { success: boolean; error?: string };
  checkUserPostLimit: (email?: string) => EventPostRateLimitResult;
  updateEvent: (eventId: string, eventData: Partial<EventItem>) => void;
  publishScheduledEvent: (eventId: string) => void;
  deleteEvent: (eventId: string) => void;
  markNotificationsAsRead: () => void;
  myCreatedEventIds: string[];
  postedClubs: string[];
  isUserAuthor: (event: EventItem) => boolean;
  isEventVisibleToCurrentUser: (event: EventItem) => boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_USER_KEY = 'flame_fomo_user_profile';
const LOCAL_STORAGE_EVENTS_KEY = 'flame_fomo_events';

const INITIAL_NORMALIZED_SEEDS: EventItem[] = INITIAL_SEED_EVENTS.map((s) => normalizeEventItem(s)).filter(
  (e): e is EventItem => Boolean(e)
);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { nowMs: clientClockNowMs, isReady: isClockReady } = useClientClock();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>(INITIAL_NORMALIZED_SEEDS);
  const [currentTab, setCurrentTab] = useState<'home' | 'explore' | 'applications' | 'my-plan' | 'campus-map' | 'profile'>('home');

  // Modals state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string>('');
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [createEventInitialType, setCreateEventInitialType] = useState<'event' | 'application'>('event');
  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null);
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<EventItem | null>(null);
  const [clashInfo, setClashInfo] = useState<ClashInfo | null>(null);
  const [externalRegEvent, setExternalRegEvent] = useState<EventItem | null>(null);
  const [isEventFeedbackModalOpen, setIsEventFeedbackModalOpen] = useState(false);
  const [selectedEventForFeedback, setSelectedEventForFeedback] = useState<EventItem | null>(null);
  const [isSiteFeedbackOpen, setIsSiteFeedbackOpen] = useState(false);

  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [myCreatedEventIds, setMyCreatedEventIds] = useState<string[]>([]);
  const [googleCalendarToken, setGoogleCalendarToken] = useState<string | null>(null);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState<boolean>(false);
  const [isImportingCalendar, setIsImportingCalendar] = useState<boolean>(false);
  const [calendarSyncStatus, setCalendarSyncStatus] = useState<string | null>(null);
  const [pendingCalendarImportCandidates, setPendingCalendarImportCandidates] = useState<
    TimetableImportCandidate[] | null
  >(null);
  const inFlightSessionRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const eventsRef = useRef<EventItem[]>(INITIAL_NORMALIZED_SEEDS);

  const clearAuthError = () => setAuthError(null);
  const clearCalendarSyncStatus = () => setCalendarSyncStatus(null);
  const clearPendingCalendarImportCandidates = () => setPendingCalendarImportCandidates(null);

  // Load state on client mount with deduplicated Supabase auth verification
  useEffect(() => {
    let isMounted = true;
    let authUnsubscribe: (() => void) | null = null;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    const dummyIds = [
      'evt-1', 'evt-2', 'evt-3', 'evt-4', 'evt-5', 'evt-6', 'evt-7', 'evt-8', 'evt-9',
      'lifeatflame-app-flame-dance-club',
      'lifeatflame-app-flame-astronomy-club',
      'lifeatflame-app-flame-mun-club',
      'lifeatflame-app-flame-on-board',
      'lifeatflame-app-flame-entrepreneurship-lab',
      'lifeatflame-app-flame-travel-club',
      'lifeatflame-app-dotslash-flame',
      'lifeatflame-app-the-front-row-film-club',
      'lifeatflame-app-flame-cooking-collective',
      'lifeatflame-app-markit-flame-marketing-club',
      'lifeatflame-app-flame-yearbook-committee',
      'lifeatflame-app-animal-welfare-committee',
      'lifeatflame-app-anime-arcadia-flame-anime-club',
      'lifeatflame-app-flame-business-consulting',
      'evt-app-markit-core-2026',
      'evt-app-first-cut-auditions-2026',
    ];

    const mergeAndNormalizeEvents = (rawList: unknown[]): EventItem[] => {
      const normalized = rawList
        .map((item) => normalizeEventItem(item))
        .filter((e): e is EventItem => Boolean(e))
        .filter((e) => !e.id.startsWith('lifeatflame-') && !dummyIds.includes(e.id))
        .map((e) => (e.id === 'evt-bunkasai-artist-gallery-r2' ? { ...e, item_type: 'event' as const } : e));

      const existingIds = new Set(normalized.map((e) => e.id));
      const missingSeeds = INITIAL_SEED_EVENTS.map((s) => normalizeEventItem(s))
        .filter((e): e is EventItem => Boolean(e))
        .filter((e) => !existingIds.has(e.id) && !e.id.startsWith('lifeatflame-') && !dummyIds.includes(e.id));

      return [...normalized, ...missingSeeds];
    };

    const loadEventsFromSupabase = async (): Promise<EventItem[] | null> => {
      if (!isSupabaseConfigured()) return null;
      try {
        const { data } = await supabase
          .from('events')
          .select('*')
          .order('created_at', { ascending: false });

        if (!isMounted || !Array.isArray(data) || data.length === 0) return null;

        const mergedEvents = mergeAndNormalizeEvents(data);
        eventsRef.current = mergedEvents;
        setEvents(mergedEvents);
        persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, mergedEvents);
        return mergedEvents;
      } catch (err) {
        console.warn('Supabase events sync warning:', err);
        return null;
      }
    };

    // 1. Hydrate cached events asynchronously & clean legacy non-scoped keys
    Promise.resolve().then(() => {
      if (!isMounted) return;
      const storedEventsRaw = safeStorageGet(LOCAL_STORAGE_EVENTS_KEY);
      const parsedStoredEvents = safeJsonParse<unknown[] | null>(storedEventsRaw, null);
      if (Array.isArray(parsedStoredEvents) && parsedStoredEvents.length > 0) {
        const merged = mergeAndNormalizeEvents(parsedStoredEvents);
        eventsRef.current = merged;
        setEvents(merged);
        persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, merged);
      } else {
        persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, INITIAL_NORMALIZED_SEEDS);
      }
      safeStorageRemove('flame_fomo_last_sync_lifeatflame');

      // 2. Capture any OAuth redirect error from URL before session checks run
      const urlOAuthError = consumeOAuthErrorFromUrl();
      if (urlOAuthError) {
        setAuthError(urlOAuthError);
      }
    });

    // 3. Deduplicated session verification & profile synchronization
    const syncAuthenticatedSession = async (session: Session): Promise<void> => {
      const rawEmail = session?.user?.email;
      if (!rawEmail || typeof rawEmail !== 'string') return;

      const confirmedEmail = rawEmail.toLowerCase().trim();
      const sessionKey = `${confirmedEmail}:${session.access_token || 'session'}`;

      if (inFlightSessionRef.current?.key === sessionKey) {
        return inFlightSessionRef.current.promise;
      }

      const work = (async () => {
        try {
          const isFlameEmail = confirmedEmail.endsWith('@flame.edu.in');
          const isAdmin = isAdminModerator(confirmedEmail);

          if (!isFlameEmail && !isAdmin) {
            safeStorageRemove('flame_pending_oauth_signin');
            safeStorageRemove(LOCAL_STORAGE_USER_KEY);
            if (isMounted) {
              setUser(null);
              setIsOnboardingOpen(false);
              setIsAuthModalOpen(false);
              setAuthError(
                `Access restricted: "${confirmedEmail}" is not a FLAME University account. Please sign in with your @flame.edu.in Google account.`
              );
            }
            try {
              await supabase.auth.signOut({ scope: 'local' });
            } catch {}
            return;
          }

          // Verify JWT directly with Supabase Auth server when token is present;
          // tolerate temporary offline/network glitches without breaking active sessions.
          if (session.access_token) {
            try {
              const { data: userRes, error: verifyErr } = await supabase.auth.getUser(session.access_token);
              if (verifyErr) {
                const msg = (verifyErr.message || '').toLowerCase();
                const isNetworkErr =
                  msg.includes('fetch') ||
                  msg.includes('network') ||
                  msg.includes('timeout') ||
                  verifyErr.name === 'AuthRetryableFetchError';
                if (!isNetworkErr) {
                  safeStorageRemove(LOCAL_STORAGE_USER_KEY);
                  if (isMounted) {
                    setUser(null);
                    setIsOnboardingOpen(false);
                    setAuthError('Your login session expired or is no longer valid. Please sign in again.');
                  }
                  try {
                    await supabase.auth.signOut({ scope: 'local' });
                  } catch {}
                  return;
                }
              } else if (userRes?.user?.email && userRes.user.email.toLowerCase().trim() !== confirmedEmail) {
                safeStorageRemove(LOCAL_STORAGE_USER_KEY);
                try {
                  await supabase.auth.signOut({ scope: 'local' });
                } catch {}
                return;
              }
            } catch {
              // Network exception while validating JWT: continue with session cleanly
            }
          }

          if (!isMounted) return;
          setAuthError(null);
          safeStorageRemove('flame_pending_oauth_signin');

          const role = getUserRole(confirmedEmail);
          const isStudent = role === 'student';

          // Strict cross-user isolation: only use cached profile if email matches exact authenticated account
          const cachedRaw = safeJsonParse<Record<string, unknown> | null>(safeStorageGet(LOCAL_STORAGE_USER_KEY), null);
          const cachedSameUser =
            cachedRaw &&
            typeof cachedRaw.flame_email === 'string' &&
            cachedRaw.flame_email.toLowerCase().trim() === confirmedEmail
              ? cachedRaw
              : null;

          // Load per-account created event IDs & posted clubs history
          const createdKey = getCreatedEventsStorageKey(confirmedEmail);
          const clubsKey = getClubPostsStorageKey(confirmedEmail);
          const storedAccountCreated = createdKey
            ? safeJsonParse<string[]>(safeStorageGet(createdKey), [])
            : [];
          const storedAccountClubs = clubsKey
            ? safeJsonParse<string[]>(safeStorageGet(clubsKey), [])
            : [];
          if (isMounted) {
            setMyCreatedEventIds(Array.isArray(storedAccountCreated) ? storedAccountCreated : []);
          }

          const { profile: existingProfile } = await fetchProfileSafe(confirmedEmail);
          if (!isMounted) return;

          const fallbackName =
            typeof session.user.user_metadata?.full_name === 'string'
              ? session.user.user_metadata.full_name
              : typeof session.user.user_metadata?.name === 'string'
                ? session.user.user_metadata.name
                : undefined;

          let finalProfile: UserProfile;
          if (existingProfile) {
            const existingQuizDone = Boolean(
              existingProfile.quiz_completed ?? cachedSameUser?.quiz_completed
            );
            finalProfile = normalizeUserProfile(
              {
                ...existingProfile,
                ...(isStudent && !existingQuizDone
                  ? {
                      category_preferences: [],
                      academic_timetable: [],
                      favourite_categories: [],
                    }
                  : {}),
                posted_events: Array.from(
                  new Set([
                    ...(Array.isArray(existingProfile.posted_events) ? existingProfile.posted_events : []),
                    ...(Array.isArray(storedAccountCreated) ? storedAccountCreated : []),
                  ])
                ),
                posted_clubs: Array.from(
                  new Set([
                    ...(Array.isArray(existingProfile.posted_clubs) ? existingProfile.posted_clubs : []),
                    ...(Array.isArray(storedAccountClubs) ? storedAccountClubs : []),
                  ])
                ),
                favourite_events: existingProfile.favourite_events ?? cachedSameUser?.favourite_events ?? [],
                quiz_completed:
                  existingProfile.quiz_completed ?? cachedSameUser?.quiz_completed,
              },
              confirmedEmail,
              fallbackName
            );
            if (!isStudent) {
              finalProfile.quiz_completed = true;
            }
            // If quiz was completed locally on unmigrated schema or needs DB sync, upsert safely
            if (finalProfile.quiz_completed && existingProfile.quiz_completed !== true) {
              upsertProfileSafe(finalProfile);
            }
          } else {
            finalProfile = normalizeUserProfile(cachedSameUser || {}, confirmedEmail, fallbackName);
            if (!isStudent) {
              finalProfile.quiz_completed = true;
            }
            const { error: upsertErr } = await upsertProfileSafe(finalProfile);
            if (upsertErr) {
              console.warn('Profile sync warning (continuing with verified session):', upsertErr.message || upsertErr);
            }
          }

          if (!isMounted) return;
          if (finalProfile.quiz_completed) {
            safeStorageSet(`flame_fomo_quiz_completed_${confirmedEmail}`, 'true');
          }

          setUser(finalProfile);
          safeStorageSet(LOCAL_STORAGE_USER_KEY, JSON.stringify(finalProfile));
          setIsAuthModalOpen(false);
          setIsOnboardingOpen(isStudent && !finalProfile.quiz_completed);

          // Ensure events load cleanly once session JWT is active
          const loadedEvents = (await loadEventsFromSupabase()) || eventsRef.current;

          // Handle Google Calendar incremental OAuth token & post-connect action (push or pull timetable)
          const gcalKey = getGcalTokenSessionKey(confirmedEmail);
          const pendingGcalRaw =
            safeSessionGet('flame_pending_gcal_connect') ||
            safeStorageGet('flame_pending_gcal_connect');
          const pendingReturnTab =
            safeSessionGet('flame_pending_gcal_tab') ||
            safeStorageGet('flame_pending_gcal_tab');

          if (pendingGcalRaw === 'true' || pendingGcalRaw === 'sync' || pendingGcalRaw === 'import') {
            const action = pendingGcalRaw === 'import' ? 'import' : 'sync';
            safeSessionRemove('flame_pending_gcal_connect');
            safeStorageRemove('flame_pending_gcal_connect');
            safeSessionRemove('flame_pending_gcal_tab');
            safeStorageRemove('flame_pending_gcal_tab');

            if (pendingReturnTab === 'profile') {
              setCurrentTab('profile');
            } else if (pendingReturnTab === 'my-plan' || action === 'sync') {
              setCurrentTab('my-plan');
            }

            if (session.provider_token) {
              if (gcalKey) safeSessionSet(gcalKey, session.provider_token);
              if (isMounted) setGoogleCalendarToken(session.provider_token);

              if (action === 'import') {
                if (isMounted) setIsImportingCalendar(true);
                const fetchRes = await fetchGoogleCalendarTimetableCandidates(session.provider_token);
                if (isMounted) {
                  setIsImportingCalendar(false);
                  if (fetchRes.tokenExpired || fetchRes.insufficientScope || fetchRes.apiDisabled) {
                    if (gcalKey) safeSessionRemove(gcalKey);
                    setGoogleCalendarToken(null);
                    setCalendarSyncStatus(fetchRes.errorMessage || 'Could not authorize Google Calendar.');
                  } else if (fetchRes.success) {
                    setPendingCalendarImportCandidates(fetchRes.candidates);
                    if (fetchRes.candidates.length === 0) {
                      setCalendarSyncStatus(
                        'Connected Google Calendar, but no timed events were found for this/next week. You can also import a .ics calendar export.'
                      );
                    }
                  } else {
                    setCalendarSyncStatus(fetchRes.errorMessage || 'Failed to read events from Google Calendar.');
                  }
                }
              } else {
                const goingIds = finalProfile.going_events || [];
                const goingEventsList = loadedEvents.filter((e) => goingIds.includes(e.id));
                const classesList = finalProfile.academic_timetable || [];

                if (isMounted) setIsSyncingCalendar(true);
                const syncRes = await syncScheduleToGoogleCalendar(
                  session.provider_token,
                  goingEventsList,
                  classesList
                );
                if (isMounted) {
                  setIsSyncingCalendar(false);
                  if (syncRes.tokenExpired || syncRes.insufficientScope || syncRes.apiDisabled) {
                    if (gcalKey) safeSessionRemove(gcalKey);
                    setGoogleCalendarToken(null);
                    setCalendarSyncStatus(syncRes.errorMessage || 'Could not authorize Google Calendar.');
                  } else if (syncRes.success) {
                    setCalendarSyncStatus(
                      `Connected & synced ${syncRes.eventsSynced} event(s) and ${syncRes.classesSynced} weekly class(es) to your Google Calendar.`
                    );
                  } else {
                    setCalendarSyncStatus(
                      `Synced ${syncRes.eventsSynced} event(s) and ${syncRes.classesSynced} class(es), with ${syncRes.failedCount} skipped.`
                    );
                  }
                }
              }
            } else if (isMounted) {
              setCalendarSyncStatus(
                'Google sign-in completed, but no Google Calendar access token was returned. Please grant calendar access when prompted or import via .ics file.'
              );
            }
          } else {
            const existingGcalToken = gcalKey ? safeSessionGet(gcalKey) : null;
            if (existingGcalToken) {
              const refreshed = session.provider_token || existingGcalToken;
              if (gcalKey && session.provider_token) safeSessionSet(gcalKey, session.provider_token);
              if (isMounted) setGoogleCalendarToken(refreshed);
            }
          }
        } catch (err) {
          console.error('Error syncing confirmed student session:', err);
        }
      })().finally(() => {
        if (inFlightSessionRef.current?.key === sessionKey) {
          inFlightSessionRef.current = null;
        }
      });

      inFlightSessionRef.current = { key: sessionKey, promise: work };
      return work;
    };

    if (isSupabaseConfigured()) {
      // Safety timeout so campus slow networks never lock UI in infinite spinner
      safetyTimer = setTimeout(() => {
        if (isMounted) setIsAuthLoading(false);
      }, 6000);

      loadEventsFromSupabase();

      const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!isMounted) return;
        if (event === 'SIGNED_OUT') {
          safeStorageRemove(LOCAL_STORAGE_USER_KEY);
          safeStorageRemove('flame_pending_oauth_signin');
          safeSessionRemove('flame_pending_gcal_connect');
          safeStorageRemove('flame_pending_gcal_connect');
          setUser(null);
          setGoogleCalendarToken(null);
          setCalendarSyncStatus(null);
          setIsOnboardingOpen(false);
          setIsAuthLoading(false);
          return;
        }

        if (session) {
          await syncAuthenticatedSession(session);
          if (isMounted) setIsAuthLoading(false);
        } else if (event === 'INITIAL_SESSION') {
          safeStorageRemove(LOCAL_STORAGE_USER_KEY);
          setUser(null);
          setIsAuthLoading(false);
        }
      });

      if (authListener?.subscription) {
        authUnsubscribe = () => authListener.subscription.unsubscribe();
      }

      supabase.auth
        .getSession()
        .then(async ({ data: { session }, error }) => {
          if (!isMounted) return;
          if (error) {
            setAuthError((prev) => prev || error.message || 'Authentication error. Please sign in again.');
            safeStorageRemove(LOCAL_STORAGE_USER_KEY);
            setUser(null);
            return;
          }
          if (session) {
            await syncAuthenticatedSession(session);
          } else {
            // Never trust unverified localStorage session when Supabase session is absent
            safeStorageRemove(LOCAL_STORAGE_USER_KEY);
            setUser(null);
          }
        })
        .catch((err) => {
          console.error('Supabase session verification failed:', err);
        })
        .finally(() => {
          if (isMounted) {
            if (safetyTimer) clearTimeout(safetyTimer);
            setIsAuthLoading(false);
          }
        });
    } else {
      // Local/demo fallback when Supabase env vars are absent
      Promise.resolve().then(() => {
        if (!isMounted) return;
        const storedUser = safeJsonParse<Record<string, unknown> | null>(safeStorageGet(LOCAL_STORAGE_USER_KEY), null);
        if (storedUser && typeof storedUser.flame_email === 'string') {
          const normalized = normalizeUserProfile(storedUser, storedUser.flame_email);
          setUser(normalized);
          const createdKey = getCreatedEventsStorageKey(normalized.flame_email);
          const storedCreated = createdKey
            ? safeJsonParse<string[]>(safeStorageGet(createdKey), [])
            : [];
          setMyCreatedEventIds(Array.isArray(storedCreated) ? storedCreated : []);
          if (getUserRole(normalized.flame_email) === 'student' && !normalized.quiz_completed) {
            setIsOnboardingOpen(true);
          }
        }
        setIsAuthLoading(false);
      });
    }

    return () => {
      isMounted = false;
      if (safetyTimer) clearTimeout(safetyTimer);
      if (authUnsubscribe) authUnsubscribe();
    };
  }, []);

  // Derive deadline awareness alerts cleanly (ignoring unpublished future scheduled posts)
  const notifications = useMemo<NotificationItem[]>(() => {
    if (!events || events.length === 0) return [];
    const effectiveNow = isClockReady ? clientClockNowMs : 0;
    return events
      .filter((ev) => ev.registration_deadline && (effectiveNow === 0 || isEventPublished(ev, effectiveNow)))
      .map((ev) => ({
        id: `notif-${ev.id}`,
        title: ev.item_type === 'application' ? 'Application Deadline Approaching!' : 'Registration Closing Soon!',
        message: `${ev.event_name} deadline: ${ev.registration_deadline}`,
        eventId: ev.id,
        deadline: ev.registration_deadline || '',
        type: 'urgent_deadline' as const,
        read: readNotifIds.includes(`notif-${ev.id}`),
        timestamp: 'Upcoming',
      }));
  }, [events, readNotifIds, clientClockNowMs, isClockReady]);

  // Save events to local storage on change
  const saveEventsToStorage = (updated: EventItem[]) => {
    eventsRef.current = updated;
    setEvents(updated);
    persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, updated);
  };

  // Save user profile to local storage on change
  const saveUserToStorage = (updatedUser: UserProfile | null) => {
    setUser(updatedUser);
    if (updatedUser) {
      safeStorageSet(LOCAL_STORAGE_USER_KEY, JSON.stringify(updatedUser));
    } else {
      safeStorageRemove(LOCAL_STORAGE_USER_KEY);
    }
  };

  const openAuthModal = (reason = 'Sign in with your FLAME email to save this event and build your plan.') => {
    setAuthModalReason(reason);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalReason('');
  };

  const openOnboarding = () => setIsOnboardingOpen(true);
  const closeOnboarding = () => setIsOnboardingOpen(false);

  const openCreateEvent = (initialType?: 'event' | 'application' | unknown) => {
    const cleanType: 'event' | 'application' = initialType === 'application' ? 'application' : 'event';
    if (!user) {
      openAuthModal(cleanType === 'application' ? 'Sign in with an authorized Club or Admin email to post applications.' : 'Sign in with an authorized Club or Admin email to post events.');
      return;
    }
    if (!canUserCreateEvents(user.flame_email)) {
      alert('Access restricted: Only verified FLAME Clubs, Committees, and Administrators have permission to post events or applications. Student accounts have personal viewing access.');
      return;
    }
    setCreateEventInitialType(cleanType);
    setEventToEdit(null);
    setIsCreateEventOpen(true);
  };

  const openEditEvent = (evt: EventItem) => {
    if (!canUserEditEvent(user?.flame_email, evt, myCreatedEventIds.includes(evt.id))) {
      alert('Access restricted: You do not have permission to edit this event.');
      return;
    }
    setEventToEdit(evt);
    setIsCreateEventOpen(true);
  };

  const closeCreateEvent = () => {
    setIsCreateEventOpen(false);
    setEventToEdit(null);
  };

  const openEventDetail = (event: EventItem) => setSelectedEventForDetail(event);
  const closeEventDetail = () => setSelectedEventForDetail(null);

  const closeExternalRegModal = () => setExternalRegEvent(null);

  const openEventFeedback = (event: EventItem) => {
    setSelectedEventForFeedback(event);
    setIsEventFeedbackModalOpen(true);
  };

  const closeEventFeedback = () => {
    setIsEventFeedbackModalOpen(false);
    setSelectedEventForFeedback(null);
  };

  const submitEventFeedback = (
    eventId: string,
    feedbackData: { score: number; comment?: string; tag?: string }
  ): { success: boolean; error?: string } => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return { success: false, error: 'Event not found.' };

    // Enforce: Only verified attendees who clicked "I'm Going" can review, within 2 days (48h) post-completion
    const eligibility = checkEventReviewEligibility(targetEvent, user);
    if (!eligibility.canReview) {
      return { success: false, error: eligibility.reason };
    }

    // Always store as anonymous to guarantee privacy!
    const authorName = 'Anonymous student';
    const emailKey = (user?.flame_email || 'anonymous@flame.edu.in').toLowerCase().trim();

    const currentRatings = targetEvent.ratings || [];
    const updatedRatings = [
      ...currentRatings.filter((r) => r.email?.toLowerCase().trim() !== emailKey),
      { email: emailKey, score: feedbackData.score },
    ];

    const currentFeedback = targetEvent.feedback || [];
    const newEntry: EventFeedbackItem = {
      id: createUniqueId('efb'),
      email: emailKey,           // Preserved internally for moderator inspection
      author_email: emailKey,    // Only accessible to authorized admin moderator
      name: authorName,          // Public label remains strictly "Anonymous student"
      score: feedbackData.score,
      comment: feedbackData.comment,
      tag: feedbackData.tag,
      createdAt: new Date().toISOString(),
    };
    const updatedFeedback = [
      newEntry,
      ...currentFeedback.filter(
        (fb) => (fb.author_email || fb.email || '').toLowerCase().trim() !== emailKey
      ),
    ];

    updateEvent(eventId, {
      ratings: updatedRatings,
      feedback: updatedFeedback,
    });

    return { success: true };
  };

  const deleteEventFeedback = (eventId: string, feedbackId: string): boolean => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return false;

    const removedItem = (targetEvent.feedback || []).find((fb) => fb.id === feedbackId);
    const updatedFeedback = (targetEvent.feedback || []).filter((fb) => fb.id !== feedbackId);
    const removedEmail = (removedItem?.author_email || removedItem?.email || '').toLowerCase().trim();
    const updatedRatings = removedEmail
      ? (targetEvent.ratings || []).filter((r) => r.email?.toLowerCase().trim() !== removedEmail)
      : targetEvent.ratings;

    updateEvent(eventId, {
      feedback: updatedFeedback,
      ...(updatedRatings ? { ratings: updatedRatings } : {}),
    });
    return true;
  };

  const openSiteFeedback = () => setIsSiteFeedbackOpen(true);
  const closeSiteFeedback = () => setIsSiteFeedbackOpen(false);

  const submitSiteFeedback = async (
    submission: Omit<SiteFeedbackSubmission, 'id' | 'created_at'>
  ): Promise<boolean> => {
    const newEntry: SiteFeedbackSubmission = {
      ...submission,
      id: createUniqueId('sfb'),
      created_at: new Date().toISOString(),
    };

    const existingList = safeJsonParse<SiteFeedbackSubmission[]>(
      safeStorageGet('flame_fomo_site_feedback'),
      []
    );
    const list = Array.isArray(existingList) ? [newEntry, ...existingList] : [newEntry];
    safeStorageSet('flame_fomo_site_feedback', JSON.stringify(list.slice(0, 50)));

    await insertSiteFeedbackSafe({
      id: newEntry.id,
      user_email: newEntry.user_email || user?.flame_email || 'anonymous@flame.edu.in',
      category: newEntry.category,
      rating: newEntry.rating,
      message: newEntry.message,
      created_at: newEntry.created_at,
    });

    return true;
  };

  const loginAsGuest = () => {
    saveUserToStorage(null);
    closeAuthModal();
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    safeStorageSet('flame_pending_oauth_signin', 'true');

    if (!isSupabaseConfigured()) {
      safeStorageRemove('flame_pending_oauth_signin');
      throw new Error('Authentication service is currently unavailable. Please try again shortly.');
    }

    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            hd: 'flame.edu.in',
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        safeStorageRemove('flame_pending_oauth_signin');
        console.error('Google OAuth error:', error.message);
        throw error;
      }
    } catch (e: unknown) {
      safeStorageRemove('flame_pending_oauth_signin');
      console.error('Error initiating Google OAuth:', e);
      throw e;
    }
  };

  const loginWithFlameEmail = (email: string, name = 'FLAME Scholar') => {
    if (isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Direct email sign-in without Google verification is disabled. Please use FLAME Google Sign-In.',
      };
    }
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.endsWith('@flame.edu.in')) {
      return {
        success: false,
        error: 'Only official @flame.edu.in email addresses are permitted.',
      };
    }

    const role = getUserRole(trimmed);
    const isStudent = role === 'student';
    const newUser = normalizeUserProfile({ quiz_completed: !isStudent }, trimmed, name);

    saveUserToStorage(newUser);
    closeAuthModal();
    setIsOnboardingOpen(isStudent);
    return { success: true };
  };

  const sendVerificationCode = async (
    email: string
  ): Promise<{ success: boolean; developerBypass?: boolean; error?: string }> => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.endsWith('@flame.edu.in')) {
      return {
        success: false,
        error: 'Only official @flame.edu.in email addresses are permitted.',
      };
    }

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email: trimmed,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/` : undefined,
          },
        });
        if (error) {
          return {
            success: false,
            error: error.message || 'Unable to send verification email right now. Please sign in with FLAME Google.',
          };
        }
        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : undefined;
        return {
          success: false,
          error: message || 'Unable to send verification email right now. Please sign in with FLAME Google.',
        };
      }
    }

    return { success: false, error: 'Authentication service is not configured.' };
  };

  const verifyOtpCode = async (
    email: string,
    code: string,
    name = 'FLAME Scholar'
  ): Promise<{ success: boolean; error?: string }> => {
    const trimmed = email.trim().toLowerCase();
    const token = code.trim();

    if (!trimmed.endsWith('@flame.edu.in') && !isAdminModerator(trimmed)) {
      return { success: false, error: 'Only official @flame.edu.in email addresses are permitted.' };
    }

    if (!token || token.length < 6) {
      return { success: false, error: 'Please enter the 6-digit verification code sent to your email.' };
    }

    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Authentication service is not configured.' };
    }

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: trimmed,
        token,
        type: 'email',
      });

      if (error) {
        return { success: false, error: error.message || 'Invalid or expired code. Please try signing in with FLAME Google.' };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      return { success: false, error: message || 'Verification failed. Please try again.' };
    }

    const role = getUserRole(trimmed);
    const isStudent = role === 'student';

    const { profile: existingProfile } = await fetchProfileSafe(trimmed);
    if (existingProfile) {
      const profileObj = normalizeUserProfile(
        {
          ...existingProfile,
          ...(isStudent && !existingProfile.quiz_completed
            ? {
                category_preferences: [],
                academic_timetable: [],
                favourite_categories: [],
              }
            : {}),
        },
        trimmed,
        name
      );
      if (!isStudent) {
        profileObj.quiz_completed = true;
      }
      saveUserToStorage(profileObj);
      closeAuthModal();
      setIsOnboardingOpen(isStudent && !profileObj.quiz_completed);
      return { success: true };
    }

    const newUser = normalizeUserProfile({ quiz_completed: !isStudent }, trimmed, name);
    saveUserToStorage(newUser);
    upsertProfileSafe(newUser);
    closeAuthModal();
    setIsOnboardingOpen(isStudent && !newUser.quiz_completed);
    return { success: true };
  };

  const logout = async () => {
    const gcalKey = getGcalTokenSessionKey(user?.flame_email);
    if (gcalKey) safeSessionRemove(gcalKey);
    safeSessionRemove('flame_pending_gcal_connect');
    safeStorageRemove('flame_pending_gcal_connect');
    safeSessionRemove('flame_pending_gcal_tab');
    safeStorageRemove('flame_pending_gcal_tab');
    safeStorageRemove('flame_pending_oauth_signin');
    saveUserToStorage(null);
    setGoogleCalendarToken(null);
    setPendingCalendarImportCandidates(null);
    setCalendarSyncStatus(null);
    setMyCreatedEventIds([]);
    setIsOnboardingOpen(false);
    setSelectedEventForDetail(null);
    setSelectedEventForFeedback(null);
    setIsEventFeedbackModalOpen(false);
    setAuthError(null);
    setCurrentTab('home');
    if (isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch (err) {
        console.warn('Supabase signOut warning:', err);
      }
    }
  };

  const connectGoogleCalendar = async (options?: {
    action?: 'sync' | 'import';
    returnTab?: 'home' | 'my-plan' | 'profile';
  }) => {
    const action = options?.action || 'sync';
    const returnTab = options?.returnTab || (action === 'sync' ? 'my-plan' : currentTab === 'profile' ? 'profile' : 'my-plan');

    if (!isSupabaseConfigured()) {
      setCalendarSyncStatus('Direct Google Calendar OAuth requires Supabase Auth configuration. You can still import a .ics file from Google Calendar right below!');
      return;
    }

    safeSessionSet('flame_pending_gcal_connect', action);
    safeStorageSet('flame_pending_gcal_connect', action);
    safeSessionSet('flame_pending_gcal_tab', returnTab);
    safeStorageSet('flame_pending_gcal_tab', returnTab);
    setCalendarSyncStatus(null);

    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          scopes: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly',
          queryParams: {
            hd: 'flame.edu.in',
            prompt: 'consent',
            access_type: 'offline',
          },
        },
      });
      if (error) {
        safeSessionRemove('flame_pending_gcal_connect');
        safeStorageRemove('flame_pending_gcal_connect');
        safeSessionRemove('flame_pending_gcal_tab');
        safeStorageRemove('flame_pending_gcal_tab');
        setCalendarSyncStatus(error.message || 'Could not connect Google Calendar.');
      }
    } catch (err: unknown) {
      safeSessionRemove('flame_pending_gcal_connect');
      safeStorageRemove('flame_pending_gcal_connect');
      safeSessionRemove('flame_pending_gcal_tab');
      safeStorageRemove('flame_pending_gcal_tab');
      setCalendarSyncStatus(err instanceof Error ? err.message : 'Could not initiate Google Calendar connection.');
    }
  };

  const disconnectGoogleCalendar = () => {
    const gcalKey = getGcalTokenSessionKey(user?.flame_email);
    if (gcalKey) safeSessionRemove(gcalKey);
    safeSessionRemove('flame_pending_gcal_connect');
    safeStorageRemove('flame_pending_gcal_connect');
    safeSessionRemove('flame_pending_gcal_tab');
    safeStorageRemove('flame_pending_gcal_tab');
    setGoogleCalendarToken(null);
    setPendingCalendarImportCandidates(null);
    setCalendarSyncStatus('Disconnected direct Google Calendar sync.');
  };

  const fetchTimetableFromGoogleCalendar = async (): Promise<GoogleCalendarFetchResult> => {
    if (!user) {
      return {
        success: false,
        candidates: [],
        errorMessage: 'Sign in with your FLAME account first.',
      };
    }

    if (!googleCalendarToken) {
      await connectGoogleCalendar({
        action: 'import',
        returnTab: currentTab === 'profile' ? 'profile' : currentTab === 'my-plan' ? 'my-plan' : 'home',
      });
      return { success: true, candidates: [] };
    }

    setIsImportingCalendar(true);
    setCalendarSyncStatus(null);
    const res = await fetchGoogleCalendarTimetableCandidates(googleCalendarToken);
    setIsImportingCalendar(false);

    if (res.tokenExpired || res.insufficientScope || res.apiDisabled) {
      const gcalKey = getGcalTokenSessionKey(user.flame_email);
      if (gcalKey) safeSessionRemove(gcalKey);
      setGoogleCalendarToken(null);
    }

    if (res.success) {
      setPendingCalendarImportCandidates(res.candidates);
      if (res.candidates.length === 0) {
        setCalendarSyncStatus('No timed classes or upcoming events found in Google Calendar for this/next week. Try importing a .ics export below.');
      }
    } else if (res.errorMessage) {
      setCalendarSyncStatus(res.errorMessage);
    }
    return res;
  };

  const syncAllToGoogleCalendar = async (
    overrideClasses?: ClassScheduleItem[]
  ): Promise<GoogleCalendarBatchResult> => {
    if (!user) {
      return {
        success: false,
        eventsSynced: 0,
        classesSynced: 0,
        failedCount: 0,
        errorMessage: 'Sign in with your FLAME account first.',
      };
    }

    if (!googleCalendarToken) {
      await connectGoogleCalendar();
      return {
        success: true,
        eventsSynced: 0,
        classesSynced: 0,
        failedCount: 0,
      };
    }

    setIsSyncingCalendar(true);
    const goingEventsList = events.filter((e) => (user.going_events || []).includes(e.id));
    const classesList = overrideClasses ?? user.academic_timetable ?? [];
    const res = await syncScheduleToGoogleCalendar(googleCalendarToken, goingEventsList, classesList);
    setIsSyncingCalendar(false);

    if (res.tokenExpired || res.insufficientScope || res.apiDisabled) {
      const gcalKey = getGcalTokenSessionKey(user.flame_email);
      if (gcalKey) safeSessionRemove(gcalKey);
      setGoogleCalendarToken(null);
    }

    if (res.errorMessage) {
      setCalendarSyncStatus(res.errorMessage);
    } else {
      setCalendarSyncStatus(
        `Synced ${res.eventsSynced} event(s) and ${res.classesSynced} weekly class(es) directly to your Google Calendar.`
      );
    }
    return res;
  };

  const updateProfile = (updated: Partial<UserProfile>) => {
    if (!user) return;
    const nextUser = normalizeUserProfile({ ...user, ...updated }, user.flame_email, user.name);
    if (nextUser.quiz_completed) {
      safeStorageSet(`flame_fomo_quiz_completed_${nextUser.flame_email}`, 'true');
    }
    saveUserToStorage(nextUser);
    upsertProfileSafe(nextUser);
  };

  const toggleSaveEvent = (eventId: string) => {
    if (!user) {
      openAuthModal('Sign in with your FLAME email to save this event and build your plan.');
      return;
    }

    const currentSaved = user.saved_events || [];
    const isAlreadySaved = currentSaved.includes(eventId);
    const updatedSaved = isAlreadySaved
      ? currentSaved.filter((id) => id !== eventId)
      : [...currentSaved, eventId];

    updateProfile({ saved_events: updatedSaved });

    const userEmail = user.flame_email.toLowerCase();
    setEvents((prev) => {
      const next = prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentUsers = Array.isArray(ev.saved_users) ? ev.saved_users : [];
        const nextUsers = isAlreadySaved
          ? currentUsers.filter((u) => u.toLowerCase() !== userEmail)
          : currentUsers.some((u) => u.toLowerCase() === userEmail) ? currentUsers : [...currentUsers, userEmail];
          const nextCount = nextUsers.length;
          syncEventSafe('update', eventId, { saved_users: nextUsers, saved_count: nextCount }, ev);
          return { ...ev, saved_users: nextUsers, saved_count: nextCount };
      });
      persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, next);
      return next;
    });
  };

  // Clash check helper
  const checkForScheduleClash = (event: EventItem): { hasClash: boolean; conflictTitle: string; conflictTime: string } => {
    if (!user || !event.date) return { hasClash: false, conflictTitle: '', conflictTime: '' };

    // 1. Check clash against academic timetable classes via shared recommendation helper
    const timetableClash = getEventScheduleConflict(event, user.academic_timetable);
    if (timetableClash) {
      return timetableClash;
    }

    // 2. Check clash against other going events on the same date
    const rawRange = event.time_start_end || '';
    const eventStart = event.time_start || rawRange.split('-')[0]?.trim();
    const eventEnd = event.time_end || rawRange.split('-')[1]?.trim();

    for (const goingId of user.going_events || []) {
      if (goingId === event.id) continue;
      const otherEvt = events.find((e) => e.id === goingId);
      if (otherEvt && otherEvt.date === event.date) {
        const otherRange = otherEvt.time_start_end || '';
        const otherStart = otherEvt.time_start || otherRange.split('-')[0]?.trim();
        const otherEnd = otherEvt.time_end || otherRange.split('-')[1]?.trim();
        if (
          otherStart &&
          otherEnd &&
          eventStart &&
          eventEnd &&
          ((eventStart >= otherStart && eventStart < otherEnd) ||
            (eventEnd > otherStart && eventEnd <= otherEnd) ||
            (eventStart <= otherStart && eventEnd >= otherEnd))
        ) {
          return {
            hasClash: true,
            conflictTitle: otherEvt.event_name,
            conflictTime: `${otherEvt.date} ${otherEvt.time_start_end}`,
          };
        }
      }
    }

    return { hasClash: false, conflictTitle: '', conflictTime: '' };
  };

  const toggleGoingEvent = (eventId: string, force = false) => {
    if (!user) {
      openAuthModal('Sign in with your FLAME email to save this event and build your plan.');
      return;
    }

    const currentGoing = user.going_events || [];
    const isAlreadyGoing = currentGoing.includes(eventId);
    const userEmail = user.flame_email.toLowerCase();

    if (isAlreadyGoing) {
      // Remove
      updateProfile({ going_events: currentGoing.filter((id) => id !== eventId) });
      if (googleCalendarToken) {
        removeEventFromGoogleCalendar(googleCalendarToken, eventId).then((res) => {
          if (res.tokenExpired || res.insufficientScope) {
            const gcalKey = getGcalTokenSessionKey(userEmail);
            if (gcalKey) safeSessionRemove(gcalKey);
            setGoogleCalendarToken(null);
          }
        });
      }
      setEvents((prev) => {
        const next = prev.map((ev) => {
          if (ev.id !== eventId) return ev;
          const currentUsers = Array.isArray(ev.going_users) ? ev.going_users : [];
          const nextUsers = currentUsers.filter((u) => u.toLowerCase() !== userEmail);
          const nextCount = nextUsers.length;
          syncEventSafe('update', eventId, { going_users: nextUsers, going_count: nextCount }, ev);
          return { ...ev, going_users: nextUsers, going_count: nextCount };
        });
        persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, next);
        return next;
      });
      return;
    }

    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return;

    // Clash detection check if not forcing
    if (!force) {
      const clash = checkForScheduleClash(targetEvent);
      if (clash.hasClash) {
        setClashInfo({
          event: targetEvent,
          conflictTitle: clash.conflictTitle,
          conflictTime: clash.conflictTime,
        });
        return;
      }
    }

    // Add to going
    const nextGoing = [...currentGoing, eventId];
    updateProfile({ going_events: nextGoing });
    if (googleCalendarToken) {
      syncEventToGoogleCalendar(googleCalendarToken, targetEvent).then((res) => {
        if (res.tokenExpired || res.insufficientScope) {
          const gcalKey = getGcalTokenSessionKey(userEmail);
          if (gcalKey) safeSessionRemove(gcalKey);
          setGoogleCalendarToken(null);
        }
      });
    }
    setEvents((prev) => {
      const next = prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentUsers = Array.isArray(ev.going_users) ? ev.going_users : [];
        const nextUsers = currentUsers.some((u) => u.toLowerCase() === userEmail) ? currentUsers : [...currentUsers, userEmail];
        const nextCount = nextUsers.length;
        syncEventSafe('update', eventId, { going_users: nextUsers, going_count: nextCount }, ev);
        return { ...ev, going_users: nextUsers, going_count: nextCount };
      });
      persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, next);
      return next;
    });

    // Crucial UX constraint:
    // If registration_link exists, prompt user with external link to complete their actual registration!
    if (targetEvent.registration_link) {
      setExternalRegEvent(targetEvent);
    }
  };

  const resolveClash = (proceed: boolean) => {
    if (proceed && clashInfo) {
      toggleGoingEvent(clashInfo.event.id, true);
    }
    setClashInfo(null);
  };

  const toggleFavouriteEvent = (eventId: string) => {
    if (!user) {
      openAuthModal('Sign in with your FLAME email to favourite events and keep them on your discovery board.');
      return;
    }

    const currentFavs = user.favourite_events || [];
    const isAlreadyFav = currentFavs.includes(eventId);
    const updatedFavs = isAlreadyFav
      ? currentFavs.filter((id) => id !== eventId)
      : [...currentFavs, eventId];

    updateProfile({ favourite_events: updatedFavs });

    const userEmail = user.flame_email.toLowerCase();
    setEvents((prev) => {
      const next = prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentUsers = Array.isArray(ev.favourite_users) ? ev.favourite_users : [];
        const nextUsers = isAlreadyFav
          ? currentUsers.filter((u) => u.toLowerCase() !== userEmail)
          : currentUsers.some((u) => u.toLowerCase() === userEmail) ? currentUsers : [...currentUsers, userEmail];
        const nextCount = nextUsers.length;
        syncEventSafe('update', eventId, { favourite_users: nextUsers, favourite_count: nextCount }, ev);
        return { ...ev, favourite_users: nextUsers, favourite_count: nextCount };
      });
      persistEventsCacheSafely(LOCAL_STORAGE_EVENTS_KEY, next);
      return next;
    });
  };

  const toggleFavouriteCategory = (category: EventCategory) => {
    if (!user) {
      openAuthModal('Sign in with your FLAME email to save favourite categories.');
      return;
    }

    const currentFavs = user.favourite_categories || [];
    const isFav = currentFavs.includes(category);
    const updatedFavs = isFav
      ? currentFavs.filter((c) => c !== category)
      : [...currentFavs, category];

    updateProfile({ favourite_categories: updatedFavs });
  };

  const checkUserPostLimit = (email?: string): EventPostRateLimitResult => {
    const targetEmail = email || user?.flame_email;
    return checkEventPostRateLimit(targetEmail, events);
  };

  const createEvent = (
    eventData: Omit<EventItem, 'id' | 'created_at'>
  ): { success: boolean; error?: string } => {
    const userEmail = user?.flame_email || 'guest@flame.edu.in';
    
    // RBAC: Only Admin and Clubs can add events
    if (!canUserCreateEvents(userEmail)) {
      return { 
        success: false, 
        error: 'Access restricted: Only verified FLAME Clubs, Committees, and Administrators can post events or applications. Student accounts have personal viewing access.' 
      };
    }

    // Check rate limit: All emails except admin/gmail are limited to 2 events per hour
    const rateLimit = checkEventPostRateLimit(userEmail, events);
    if (!rateLimit.allowed) {
      return { success: false, error: rateLimit.reason };
    }

    const nowMs = Date.now();
    const newId = createUniqueId('evt');
    const normalizedNewEvent = normalizeEventItem({
      ...eventData,
      id: newId,
      created_at: new Date(nowMs).toISOString(),
      submitted_by: userEmail,
    }) || {
      ...eventData,
      id: newId,
      created_at: new Date(nowMs).toISOString(),
      submitted_by: userEmail,
    };

    const updated = [normalizedNewEvent, ...events];
    saveEventsToStorage(updated);

    const normalized = userEmail.toLowerCase().trim();
    const createdKey = getCreatedEventsStorageKey(normalized);
    const existingIds = createdKey
      ? safeJsonParse<string[]>(safeStorageGet(createdKey), [])
      : [];
    const nextIds = Array.from(new Set([...(Array.isArray(existingIds) ? existingIds : []), newId]));
    if (createdKey) {
      safeStorageSet(createdKey, JSON.stringify(nextIds));
    }
    setMyCreatedEventIds(nextIds);

    // Save club name + event ID for this club/organizer account
    const clubsKey = getClubPostsStorageKey(normalized);
    const organizerTrimmed = normalizedNewEvent.organizer.trim();
    const nextClubs = Array.from(
      new Set([
        ...(user?.posted_clubs || []),
        ...(organizerTrimmed ? [organizerTrimmed] : []),
      ])
    );
    if (clubsKey) {
      safeStorageSet(clubsKey, JSON.stringify(nextClubs));
    }
    if (user) {
      updateProfile({
        posted_events: Array.from(new Set([...(user.posted_events || []), newId])),
        posted_clubs: nextClubs,
      });
    }

    // Save timestamp to local audit history for instant enforcement
    const history = safeJsonParse<number[]>(
      safeStorageGet(`flame_fomo_post_history_${normalized}`),
      []
    );
    const nextHistory = Array.isArray(history) ? [...history, nowMs] : [nowMs];
    safeStorageSet(`flame_fomo_post_history_${normalized}`, JSON.stringify(nextHistory));

    syncEventSafe('insert', newId, normalizedNewEvent).then(({ error }) => {
      if (error) console.error('Supabase createEvent error:', error);
    });

    return { success: true };
  };

  const updateEvent = (eventId: string, eventData: Partial<EventItem>) => {
    const targetEvent = events.find((e) => e.id === eventId);
    const updated = events.map((e) => (e.id === eventId ? { ...e, ...eventData } : e));
    saveEventsToStorage(updated);

    if (selectedEventForDetail?.id === eventId) {
      setSelectedEventForDetail((prev) => (prev ? { ...prev, ...eventData } : null));
    }
    if (selectedEventForFeedback?.id === eventId) {
      setSelectedEventForFeedback((prev) => (prev ? { ...prev, ...eventData } : null));
    }

    syncEventSafe('update', eventId, eventData, targetEvent).then(({ error }) => {
      if (error) console.error('Supabase updateEvent error:', error);
    });
  };

  const publishScheduledEvent = (eventId: string) => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (!targetEvent) return;
    if (!canUserEditEvent(user?.flame_email, targetEvent, myCreatedEventIds.includes(eventId))) {
      return;
    }
    const cleanedReq = (targetEvent.requirements_eligibility || '')
      .replace(/\[PUBLISH_AT:\s*[^\]]+\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    updateEvent(eventId, {
      status: 'Upcoming',
      publish_at: undefined,
      requirements_eligibility: cleanedReq || undefined,
    });
  };

  const deleteEvent = (eventId: string) => {
    const targetEvent = events.find((e) => e.id === eventId);
    if (targetEvent && !canUserDeleteEvent(user?.flame_email, targetEvent, myCreatedEventIds.includes(eventId))) {
      alert('Access restricted: You do not have permission to delete this event.');
      return;
    }
    const updated = events.filter((e) => e.id !== eventId);
    saveEventsToStorage(updated);
    if (selectedEventForDetail?.id === eventId) {
      setSelectedEventForDetail(null);
    }
    if (user) {
      updateProfile({
        saved_events: (user.saved_events || []).filter((id) => id !== eventId),
        going_events: (user.going_events || []).filter((id) => id !== eventId),
        posted_events: (user.posted_events || []).filter((id) => id !== eventId),
      });
    }

    const createdKey = getCreatedEventsStorageKey(user?.flame_email);
    const existingIds = createdKey
      ? safeJsonParse<string[]>(safeStorageGet(createdKey), [])
      : [];
    const nextIds = Array.isArray(existingIds) ? existingIds.filter((id) => id !== eventId) : [];
    if (createdKey) {
      safeStorageSet(createdKey, JSON.stringify(nextIds));
    }
    setMyCreatedEventIds(nextIds);

    if (isSupabaseConfigured()) {
      supabase.from('events').delete().eq('id', eventId).then(({ error }) => {
        if (error) console.error('Supabase deleteEvent error:', error);
      });
    }
  };

  const markNotificationsAsRead = () => {
    setReadNotifIds((prev) => Array.from(new Set([...prev, ...notifications.map((n) => n.id)])));
  };

  // RBAC Permission checks based on authenticated user email
  const userRole: UserRole = getUserRole(user?.flame_email);
  const isAdmin: boolean = isUserAdmin(user?.flame_email);
  const isClubOrganizer: boolean = isUserClubOrganizer(user?.flame_email);
  const canCreateEvents: boolean = canUserCreateEvents(user?.flame_email);
  const clubName: string | undefined = getClubNameForEmail(user?.flame_email);
  const defaultOrganizerName: string | undefined = getOrganizerDefaultName(user?.flame_email);

  const canEditEvent = (event: EventItem): boolean => {
    return canUserEditEvent(user?.flame_email, event, myCreatedEventIds.includes(event.id));
  };

  const canDeleteEvent = (event: EventItem): boolean => {
    return canUserDeleteEvent(user?.flame_email, event, myCreatedEventIds.includes(event.id));
  };

  const canViewEventFeedback = (event: EventItem): boolean => {
    return canUserViewEventFeedback(user?.flame_email, event);
  };

  const isUserAuthor = (event: EventItem): boolean => {
    return canEditEvent(event);
  };

  const postedClubs = useMemo(() => {
    if (!user || !canCreateEvents) return [];
    const cleanEmail = user.flame_email.toLowerCase().trim();
    const clubs = new Set<string>();
    if (clubName) clubs.add(clubName);
    for (const c of user.posted_clubs || []) {
      if (c.trim()) clubs.add(c.trim());
    }
    for (const evt of events) {
      const submittedBy = (evt.submitted_by || '').toLowerCase().trim();
      const matched =
        submittedBy === cleanEmail ||
        myCreatedEventIds.includes(evt.id) ||
        (user.posted_events || []).includes(evt.id) ||
        (isClubOrganizer && canUserEditEvent(cleanEmail, evt, false));
      if (matched && evt.organizer?.trim()) {
        clubs.add(evt.organizer.trim());
      }
    }
    return Array.from(clubs);
  }, [user, canCreateEvents, clubName, events, myCreatedEventIds, isClubOrganizer]);

  const isEventVisibleToCurrentUser = (event: EventItem): boolean => {
    const effectiveNow = isClockReady ? clientClockNowMs : 0;
    if (effectiveNow === 0) {
      return event.status !== 'Scheduled' && !event.publish_at;
    }
    if (isEventPublished(event, effectiveNow)) return true;
    return isAdmin || isUserAuthor(event);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAuthLoading,
        authError,
        clearAuthError,
        userRole,
        isAdmin,
        isClubOrganizer,
        canCreateEvents,
        canEditEvent,
        canDeleteEvent,
        canViewEventFeedback,
        clubName,
        defaultOrganizerName,
        events,
        savedEventIds: user?.saved_events || [],
        goingEventIds: user?.going_events || [],
        favouriteEventIds: user?.favourite_events || [],
        favouriteCategories: user?.favourite_categories || [],
        notifications,
        unreadNotificationsCount,
        currentTab,
        setCurrentTab,
        isAuthModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        isOnboardingOpen,
        openOnboarding,
        closeOnboarding,
        isCreateEventOpen,
        createEventInitialType,
        eventToEdit,
        openCreateEvent,
        openEditEvent,
        closeCreateEvent,
        selectedEventForDetail,
        openEventDetail,
        closeEventDetail,
        clashInfo,
        resolveClash,
        externalRegEvent,
        closeExternalRegModal,
        isEventFeedbackModalOpen,
        selectedEventForFeedback,
        openEventFeedback,
        closeEventFeedback,
        submitEventFeedback,
        deleteEventFeedback,
        isSiteFeedbackOpen,
        openSiteFeedback,
        closeSiteFeedback,
        submitSiteFeedback,
        loginAsGuest,
        loginWithGoogle,
        loginWithFlameEmail,
        sendVerificationCode,
        verifyOtpCode,
        logout,
        updateProfile,
        isGoogleCalendarConnected: Boolean(googleCalendarToken),
        isSyncingCalendar,
        isImportingCalendar,
        calendarSyncStatus,
        pendingCalendarImportCandidates,
        clearCalendarSyncStatus,
        clearPendingCalendarImportCandidates,
        connectGoogleCalendar,
        disconnectGoogleCalendar,
        syncAllToGoogleCalendar,
        fetchTimetableFromGoogleCalendar,
        toggleSaveEvent,
        toggleGoingEvent,
        toggleFavouriteEvent,
        toggleFavouriteCategory,
        createEvent,
        checkUserPostLimit,
        updateEvent,
        publishScheduledEvent,
        deleteEvent,
        markNotificationsAsRead,
        myCreatedEventIds,
        postedClubs,
        isUserAuthor,
        isEventVisibleToCurrentUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
