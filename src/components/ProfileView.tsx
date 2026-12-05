'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { 
  AcademicYear, 
  EventCategory, 
  ClassScheduleItem,
  EventStatus
} from '@/types';
import { 
  UG_COHORTS,
  BDES_COHORTS,
  PG_COHORTS,
  MSC_COHORTS,
  EVENT_CATEGORIES,
  getEventSavedCount, 
  getEventGoingCount, 
  getEventFavouriteCount,
  isEventCompletedOrDone 
} from '@/lib/constants';
import { isEventPublished, getEffectiveEventStatus } from '@/lib/dateUtils';
import { useClientClock } from '@/lib/useClientClock';
import { EventCard } from './EventCard';
import { EmptyStateScrapbook } from './EmptyStateScrapbook';
import { GoogleCalendarImportBox } from './GoogleCalendarImportBox';
import { 
  BookOpen, 
  Bookmark, 
  FileEdit, 
  Trash2, 
  Plus, 
  Check, 
  Sparkles, 
  Calendar, 
  CalendarPlus,
  Clock,
  MapPin,
  Save,
  Edit3,
  MessageSquare,
  Star,
  CheckCircle2,
  Send
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ProfileView: React.FC = () => {
  const { user, isOnboardingOpen } = useApp();
  if (!user) return null;

  return (
    <ProfileViewContent
      key={`${user.flame_email}:${isOnboardingOpen ? 'quiz' : 'ready'}`}
    />
  );
};

const ProfileViewContent: React.FC = () => {
  const { 
    user, 
    events, 
    savedEventIds, 
    goingEventIds, 
    favouriteEventIds,
    updateProfile, 
    deleteEvent, 
    updateEvent,
    publishScheduledEvent,
    openCreateEvent,
    openEditEvent,
    openEventDetail,
    openEventFeedback,
    setCurrentTab,
    openOnboarding,
    isUserAuthor,
    isAdmin,
    userRole,
    canCreateEvents,
    postedClubs,
    clubName,
    isGoogleCalendarConnected,
    isSyncingCalendar,
    calendarSyncStatus,
    syncAllToGoogleCalendar,
  } = useApp();
  const { nowMs: clockNowMs, isReady: isClockReady } = useClientClock();

  const [activeTab, setActiveTab] = useState<'preferences' | 'saved' | 'submitted'>('preferences');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Tab 1 state
  const [academicYear, setAcademicYear] = useState<AcademicYear>(user?.academic_year || 'UG2');
  const [preferences, setPreferences] = useState<EventCategory[]>(user?.category_preferences || []);
  const [timetable, setTimetable] = useState<ClassScheduleItem[]>(user?.academic_timetable || []);

  // New course input
  const [newCourseName, setNewCourseName] = useState('');
  const [newDays, setNewDays] = useState<('Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[]>(['Monday']);
  const [newTimeStart, setNewTimeStart] = useState('14:15');
  const [newTimeEnd, setNewTimeEnd] = useState('15:30');
  const [newRoom, setNewRoom] = useState('');
  
  const [editingClassId, setEditingClassId] = useState<string | null>(null);

  const [savedSuccessMsg, setSavedSuccessMsg] = useState('');

  if (!user) return null;

  const userEmailLower = user.flame_email.toLowerCase().trim();

  // Tab 2: Events attended ("been to"), upcoming going, saved & favourited + submitted feedback
  const attendedEvents = events.filter(
    (e) => goingEventIds.includes(e.id) && isEventCompletedOrDone(e)
  );
  const upcomingGoingAndSavedEvents = events.filter(
    (e) =>
      (goingEventIds.includes(e.id) && !isEventCompletedOrDone(e)) ||
      savedEventIds.includes(e.id) ||
      favouriteEventIds.includes(e.id)
  );
  const bookmarkedEvents = events.filter(
    (e) =>
      savedEventIds.includes(e.id) ||
      goingEventIds.includes(e.id) ||
      favouriteEventIds.includes(e.id)
  );

  const submittedFeedbackEntries = events
    .map((evt) => {
      const fb = (evt.feedback || []).find(
        (item) => (item.author_email || item.email || '').toLowerCase().trim() === userEmailLower
      );
      const ratingItem = (evt.ratings || []).find(
        (r) => r.email?.toLowerCase().trim() === userEmailLower
      );
      if (!fb && !ratingItem) return null;
      return {
        event: evt,
        score: fb?.score ?? ratingItem?.score ?? 0,
        comment: fb?.comment,
        tag: fb?.tag,
        createdAt: fb?.createdAt,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const personalizedCount = new Set([
    ...bookmarkedEvents.map((e) => e.id),
    ...submittedFeedbackEntries.map((f) => f.event.id),
  ]).size;

  // Tab 3: Events user published or can manage (Admin manages all, Club manages their own)
  const submittedEvents = isAdmin ? events : events.filter(isUserAuthor);

  const toggleCategory = (cat: EventCategory) => {
    if (preferences.includes(cat)) {
      setPreferences(preferences.filter((c) => c !== cat));
    } else {
      setPreferences([...preferences, cat]);
    }
  };

  const addClass = () => {
    if (!newCourseName.trim() || newDays.length === 0) return;
    const newItems: ClassScheduleItem[] = newDays.map((day, index) => ({
      id: `class-${Date.now()}-${index}`,
      courseName: newCourseName.trim(),
      day: day,
      timeStart: newTimeStart,
      timeEnd: newTimeEnd,
      room: newRoom.trim() || 'Academics',
      venueZone: 'Academics',
    }));
    setTimetable([...timetable, ...newItems]);
    setNewCourseName('');
    setNewRoom('');
  };

  const removeClass = (id: string) => {
    setTimetable(timetable.filter((c) => c.id !== id));
  };

  const handleEditChange = (id: string, field: keyof ClassScheduleItem, value: string) => {
    setTimetable(timetable.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const savePreferences = () => {
    updateProfile({
      academic_year: academicYear,
      category_preferences: preferences,
      academic_timetable: timetable,
    });
    setSavedSuccessMsg('Preferences & timetable saved successfully!');
    try {
      confetti({ particleCount: 50, spread: 50, origin: { y: 0.7 } });
    } catch {}
    setTimeout(() => setSavedSuccessMsg(''), 3000);
  };

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8 select-none">
      
      {/* Profile Header Banner */}
      <div className="relative bg-[#131017] border border-[#26202e] rounded-2xl p-6 shadow-xl mb-6">
        <div 
          className="absolute -top-3 left-6 w-24 h-5 bg-[#ff2d55]/80 shadow-[0_0_12px_rgba(255,45,85,0.4)] rotate-[-2deg] pointer-events-none"
          style={{ clipPath: 'polygon(3% 0%, 97% 2%, 100% 98%, 0% 96%)' }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#ff2d55] to-[#ff758f] text-white font-bold font-editorial text-2xl flex items-center justify-center border-2 border-white/20 shadow-lg">
              {(user.name || user.flame_email || 'F').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                  {user.name || 'FLAME Student'}
                </h2>
                {userRole === 'admin' && (
                  <span className="px-2.5 py-0.5 bg-red-950/90 text-red-200 border border-red-500/50 font-mono text-xs rounded-full font-bold">
                    🛡️ Admin
                  </span>
                )}
                {userRole === 'club' && (
                  <span className="px-2.5 py-0.5 bg-purple-950/90 text-purple-200 border border-purple-500/50 font-mono text-xs rounded-full font-bold">
                    🏛️ {clubName || 'Verified Club'}
                  </span>
                )}
                {userRole === 'student' && (
                  <span className="px-2.5 py-0.5 bg-[#ff2d55]/15 text-[#ff758f] font-mono text-xs rounded-full border border-[#ff2d55]/30">
                    {user.academic_year}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9d93a8] font-mono mt-0.5">{user.flame_email}</p>
              
              {/* Quick stats chips */}
              <div className="flex items-center gap-3 mt-2 text-xs text-neutral-300 font-sans-ui">
                <span className="flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5 text-[#ff2d55]" />
                  <strong>{bookmarkedEvents.length}</strong> Saved
                </span>
                {canCreateEvents && (
                  <>
                    <span>·</span>
                    <button
                      onClick={() => setActiveTab('submitted')}
                      className="flex items-center gap-1 text-neutral-300 hover:text-white hover:underline transition-colors"
                    >
                      <FileEdit className="w-3.5 h-3.5 text-amber-400" />
                      <strong>{submittedEvents.length}</strong> {isAdmin ? 'Total Events' : 'Posted Events'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={openOnboarding}
              className="px-4 py-2 bg-[#181420] hover:bg-[#221c2b] text-neutral-200 border border-[#2b2438] text-xs font-bold rounded-full shadow flex items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ff2d55]" />
              <span>Edit Quiz Answers</span>
            </button>
            {canCreateEvents && (
              <button
                onClick={() => openCreateEvent()}
                className="px-4 py-2 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] hover:brightness-110 text-white text-xs font-bold rounded-full shadow-[0_0_15px_rgba(255,45,85,0.4)] flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Post Event</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* The Tabs */}
      <div className="flex border-b border-[#26202e] mb-6">
        <button
          onClick={() => setActiveTab('preferences')}
          className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'preferences'
              ? 'border-[#ff2d55] text-white bg-[#1a1422] rounded-t-lg'
              : 'border-transparent text-[#9d93a8] hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>1. Schedule &amp; Interests</span>
        </button>

        <button
          onClick={() => setActiveTab('saved')}
          className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'saved'
              ? 'border-[#ff2d55] text-white bg-[#1a1422] rounded-t-lg'
              : 'border-transparent text-[#9d93a8] hover:text-white'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>2. My Events &amp; Feedback ({personalizedCount})</span>
        </button>

        {canCreateEvents && (
          <button
            onClick={() => setActiveTab('submitted')}
            className={`px-4 sm:px-6 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'submitted'
                ? 'border-[#ff2d55] text-white bg-[#1a1422] rounded-t-lg'
                : 'border-transparent text-[#9d93a8] hover:text-white'
            }`}
          >
            <FileEdit className="w-4 h-4" />
            <span>3. {isAdmin ? `All Events (${submittedEvents.length})` : `Your Posted Events (${submittedEvents.length})`}</span>
          </button>
        )}
      </div>

      {/* TAB 1: Edit Preferences & Timetable */}
      {activeTab === 'preferences' && (
        <div className="space-y-6">
          {savedSuccessMsg && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-500 text-emerald-200 rounded-xl text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>{savedSuccessMsg}</span>
            </div>
          )}

          {/* Cohort Selector */}
          <div className="bg-[#131017] border border-[#26202e] rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-lg font-bold text-white mb-1">
                  Your Cohort &amp; Program
                </h3>
                <p className="text-xs text-[#9d93a8]">
                  Active cohort: <strong className="text-[#ff758f] font-mono">{academicYear}</strong>
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-full bg-[#181420] border border-[#2b2438] text-[11px] text-[#d6cbdf] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ff2d55]" />
                <span>
                  Using <strong>{preferences.length}</strong> {preferences.length === 1 ? 'interest' : 'interests'} &amp; <strong>{timetable.length}</strong> {timetable.length === 1 ? 'class' : 'classes'} to personalize Home &amp; Explore
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {/* Undergraduate */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5 font-mono">
                  Undergraduate (UG)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {UG_COHORTS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr as AcademicYear)}
                      className={`py-2 px-1 rounded-lg border text-center transition-all ${
                        academicYear === yr
                          ? 'bg-[#ff2d55] text-white border-[#ff2d55] shadow-[0_0_12px_rgba(255,45,85,0.4)] font-bold scale-[1.02]'
                          : 'bg-[#181420] text-neutral-200 border-[#2b2438] hover:border-[#ff2d55]/40'
                      }`}
                    >
                      <div className="font-editorial text-sm font-bold">{yr}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bachelor of Design (BDes) */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5 font-mono">
                  Bachelor of Design (BDes)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {BDES_COHORTS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr as AcademicYear)}
                      className={`py-2 px-1 rounded-lg border text-center transition-all ${
                        academicYear === yr
                          ? 'bg-[#ff2d55] text-white border-[#ff2d55] shadow-[0_0_12px_rgba(255,45,85,0.4)] font-bold scale-[1.02]'
                          : 'bg-[#181420] text-neutral-200 border-[#2b2438] hover:border-[#ff2d55]/40'
                      }`}
                    >
                      <div className="font-editorial text-sm font-bold">{yr}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Postgraduate (PG) */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5 font-mono">
                  Postgraduate (PG)
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {PG_COHORTS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr as AcademicYear)}
                      className={`py-2 px-1 rounded-lg border text-center transition-all ${
                        academicYear === yr
                          ? 'bg-[#ff2d55] text-white border-[#ff2d55] shadow-[0_0_12px_rgba(255,45,85,0.4)] font-bold scale-[1.02]'
                          : 'bg-[#181420] text-neutral-200 border-[#2b2438] hover:border-[#ff2d55]/40'
                      }`}
                    >
                      <div className="font-editorial text-xs font-bold truncate">{yr}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Master of Science (MSc) */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5 font-mono">
                  Master of Science (MSc)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {MSC_COHORTS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setAcademicYear(yr as AcademicYear)}
                      className={`py-2 px-1 rounded-lg border text-center transition-all ${
                        academicYear === yr
                          ? 'bg-[#ff2d55] text-white border-[#ff2d55] shadow-[0_0_12px_rgba(255,45,85,0.4)] font-bold scale-[1.02]'
                          : 'bg-[#181420] text-neutral-200 border-[#2b2438] hover:border-[#ff2d55]/40'
                      }`}
                    >
                      <div className="font-editorial text-sm font-bold">{yr}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Category Preferences */}
          <div className="bg-[#131017] border border-[#26202e] rounded-xl p-5 shadow-lg">
            <h3 className="font-editorial text-lg font-bold text-white mb-3">
              Your Interests
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EVENT_CATEGORIES.map((cat) => {
                const isSelected = preferences.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`p-3 rounded-lg border text-left flex items-center justify-between text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-[#ff2d55] text-white border-[#ff2d55] font-bold shadow-[0_0_12px_rgba(255,45,85,0.35)]'
                        : 'bg-[#181420] text-neutral-200 border-[#2b2438] hover:border-[#ff2d55]/40'
                    }`}
                  >
                    <span>{cat}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add class or weekly commitments */}
          <div className="bg-[#131017] border border-[#26202e] rounded-xl p-5 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-white">
                  Add class or any other weekly commitments
                </h3>
                <p className="text-xs text-[#9d93a8] mt-0.5">
                  Add classes or weekly commitments to check for clashes.
                </p>
              </div>
              <span className="text-xs text-[#8a7f96] font-mono">{timetable.length} added</span>
            </div>

            {/* List */}
            <div className="space-y-2 mb-4">
              {timetable.map((cls) => (
                editingClassId === cls.id ? (
                  <div key={cls.id} className="flex flex-col gap-2 p-3 bg-[#181420] border border-[#ff2d55]/40 rounded-lg shadow-md w-full animate-fade-in">
                    <div className="flex gap-2">
                      <input 
                         value={cls.courseName} 
                         onChange={e => handleEditChange(cls.id, 'courseName', e.target.value)}
                         placeholder="Class or commitment name"
                         className="flex-1 p-1.5 text-xs bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white" 
                      />
                      <input 
                         value={cls.room || ''} 
                         onChange={e => handleEditChange(cls.id, 'room', e.target.value)}
                         placeholder="Location"
                         className="w-1/3 p-1.5 text-xs bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white" 
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select 
                         value={cls.day} 
                         onChange={e => handleEditChange(cls.id, 'day', e.target.value as ClassScheduleItem['day'])}
                         className="p-1.5 text-xs bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white flex-1" 
                      >
                        {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      <input 
                         type="time" value={cls.timeStart} 
                         onChange={e => handleEditChange(cls.id, 'timeStart', e.target.value)}
                         className="p-1.5 text-xs bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white" 
                      />
                      <input 
                         type="time" value={cls.timeEnd} 
                         onChange={e => handleEditChange(cls.id, 'timeEnd', e.target.value)}
                         className="p-1.5 text-xs bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white" 
                      />
                      <button 
                        onClick={() => setEditingClassId(null)} 
                        className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center justify-center transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={cls.id}
                    className="flex items-center justify-between p-2.5 bg-[#181420] border border-[#2b2438] rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-[#ff2d55]" />
                      <span className="font-bold text-white">{cls.courseName}</span>
                      <span className="text-[#8a7f96]">({cls.room || 'No location'})</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#ff758f]">
                        {cls.day.substring(0, 3).toUpperCase()} {cls.timeStart}-{cls.timeEnd}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingClassId(cls.id)}
                          className="text-amber-400 hover:text-amber-300 p-1 bg-[#221c2b] rounded transition-colors"
                          title="Edit"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeClass(cls.id)}
                          className="text-red-400 hover:text-red-300 p-1 bg-[#221c2b] rounded transition-colors"
                          title="Remove"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              ))}
            </div>

            {/* Import / Sync classes from Google Calendar directly into Website Timetable */}
            <div className="mb-4">
              <GoogleCalendarImportBox
                existingClasses={timetable}
                returnTab="profile"
                onBeforeOAuthRedirect={() => {
                  updateProfile({
                    academic_year: academicYear,
                    category_preferences: preferences,
                    academic_timetable: timetable,
                  });
                }}
                onImportClasses={(merged, addedCount) => {
                  setTimetable(merged);
                  updateProfile({
                    academic_year: academicYear,
                    category_preferences: preferences,
                    academic_timetable: merged,
                  });
                  if (addedCount > 0) {
                    setSavedSuccessMsg(`Added ${addedCount} class(es) from Google Calendar to your timetable!`);
                    setTimeout(() => setSavedSuccessMsg(''), 3500);
                  }
                }}
              />
            </div>

            {/* Add commitment form */}
            <div className="p-3 bg-[#181420] border border-[#2b2438] rounded-xl space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9d93a8]">
                Add class or commitment
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Class or commitment name"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="p-2 bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white placeholder-[#6d6379] focus:outline-none focus:border-[#ff2d55]"
                />
                <input
                  type="text"
                  placeholder="Location (e.g. Chanakya 2)"
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  className="p-2 bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white placeholder-[#6d6379] focus:outline-none focus:border-[#ff2d55]"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs">
                {/* Multiple Day Selection */}
                <div className="flex flex-wrap gap-1.5 mt-1 mb-2">
                  {(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        if (newDays.includes(d)) {
                          setNewDays(newDays.filter(day => day !== d));
                        } else {
                          setNewDays([...newDays, d]);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition-all ${
                        newDays.includes(d) 
                          ? 'bg-[#ff2d55] text-white border border-[#ff2d55]' 
                          : 'bg-[#1e1926] text-neutral-300 border border-[#2b2438] hover:border-[#ff2d55]/40'
                      }`}
                    >
                      {d.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <input
                  type="time"
                  value={newTimeStart}
                  onChange={(e) => setNewTimeStart(e.target.value)}
                  className="p-2 bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white"
                />
                <input
                  type="time"
                  value={newTimeEnd}
                  onChange={(e) => setNewTimeEnd(e.target.value)}
                  className="p-2 bg-[#0e0c12] border border-[#2b2438] rounded-lg text-white"
                />
                <button
                  type="button"
                  onClick={addClass}
                  className="p-2 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] text-white font-bold rounded-lg flex items-center justify-center gap-1 col-span-2 sm:col-span-1 shadow-md hover:brightness-110"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {timetable.length > 0 && (
                  <button
                    type="button"
                    disabled={isSyncingCalendar}
                    onClick={async () => {
                      updateProfile({
                        academic_year: academicYear,
                        category_preferences: preferences,
                        academic_timetable: timetable,
                      });
                      await syncAllToGoogleCalendar(timetable);
                    }}
                    className="px-4 py-2 bg-[#181420] hover:bg-[#221c2b] border border-rose-500/30 text-rose-200 text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[#ff2d55]" />
                    <span>
                      {isSyncingCalendar
                        ? 'Syncing...'
                        : isGoogleCalendarConnected
                          ? 'Sync Timetable to Google Calendar'
                          : 'Connect & Sync Google Calendar'}
                    </span>
                  </button>
                )}
                {calendarSyncStatus && (
                  <span className="text-[11px] text-emerald-300">{calendarSyncStatus}</span>
                )}
              </div>

              <button
                type="button"
                onClick={savePreferences}
                className="px-6 py-2.5 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] hover:brightness-110 text-white text-xs sm:text-sm font-bold rounded-full shadow-[0_0_15px_rgba(255,45,85,0.4)] flex items-center gap-2 ml-auto"
              >
                <Save className="w-4 h-4" />
                <span>Save</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: My Events, Attended History & Submitted Feedback */}
      {activeTab === 'saved' && (
        <div className="space-y-8">
          {bookmarkedEvents.length === 0 && submittedFeedbackEntries.length === 0 ? (
            <EmptyStateScrapbook
              title="No personalized events or feedback yet"
              subtitle="Events you RSVP to, attend, save, or review will always stay right here."
              actionButton={{
                label: "Explore Events",
                onClick: () => setCurrentTab('explore'),
              }}
            />
          ) : (
            <>
              {/* Events You've Been To (Completed & Attended) */}
              {attendedEvents.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-editorial text-lg font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Events You&apos;ve Been To ({attendedEvents.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {attendedEvents.map((evt, idx) => (
                      <EventCard key={evt.id} event={evt} rotationIndex={idx} />
                    ))}
                  </div>
                </div>
              )}

              {/* Upcoming Going, Saved & Favourited */}
              {upcomingGoingAndSavedEvents.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-editorial text-lg font-bold text-white flex items-center gap-2">
                    <Bookmark className="w-5 h-5 text-[#ff2d55]" />
                    <span>Going Soon, Saved &amp; Favourited ({upcomingGoingAndSavedEvents.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {upcomingGoingAndSavedEvents.map((evt, idx) => (
                      <EventCard key={evt.id} event={evt} rotationIndex={idx} />
                    ))}
                  </div>
                </div>
              )}

              {/* Feedback & Ratings You've Given */}
              <div className="space-y-3">
                <h3 className="font-editorial text-lg font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-400" />
                  <span>Feedback You&apos;ve Given ({submittedFeedbackEntries.length})</span>
                </h3>
                {submittedFeedbackEntries.length === 0 ? (
                  <div className="p-4 bg-[#181420] border border-[#26202e] rounded-xl text-xs text-[#9d93a8]">
                    You haven&apos;t submitted post-event feedback yet. After attending an event you marked &quot;I&apos;m Going&quot;, you can leave a rating and review within 48 hours.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {submittedFeedbackEntries.map(({ event: evt, score, comment, tag, createdAt }) => (
                      <div
                        key={evt.id}
                        className="p-4 bg-[#131017] border border-[#26202e] rounded-xl space-y-2.5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#ff758f]">
                              {evt.category} • {evt.date}
                            </span>
                            <h4 className="font-editorial text-base font-bold text-white truncate">
                              {evt.event_name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= score ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {tag && (
                          <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                            {tag}
                          </span>
                        )}

                        {comment && (
                          <p className="text-xs text-[#d6cbdf] leading-relaxed">{comment}</p>
                        )}

                        <div className="pt-2 border-t border-[#26202e] flex items-center justify-between text-[11px] text-[#9d93a8]">
                          <span>
                            {createdAt
                              ? `Submitted ${new Date(createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
                              : 'Submitted anonymously'}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEventFeedback(evt)}
                              className="font-bold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                            >
                              View Review
                            </button>
                            <button
                              type="button"
                              onClick={() => openEventDetail(evt)}
                              className="font-bold text-[#ff758f] hover:text-white transition-colors cursor-pointer"
                            >
                              Event Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: Events You've Posted & Clubs History */}
      {activeTab === 'submitted' && (
        <div className="space-y-5">
          {postedClubs.length > 0 && (
            <div className="p-4 bg-[#181420] border border-[#2b2438] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#ff758f]">
                  Saved Clubs &amp; Organizers Posted From This Account
                </h4>
                <p className="text-[11px] text-[#9d93a8] mt-0.5">
                  Automatically remembered across logins whenever you sign back in.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {postedClubs.map((club) => (
                  <span
                    key={club}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff2d55]/15 text-[#ff758f] border border-[#ff2d55]/30"
                  >
                    {club}
                  </span>
                ))}
              </div>
            </div>
          )}

          {submittedEvents.length === 0 ? (
            <EmptyStateScrapbook
              title="No posted events"
              subtitle="Events you publish or schedule will stay saved here so you can manage or publish them anytime."
              actionButton={{
                label: "Post an Event",
                onClick: openCreateEvent,
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-neutral-400 px-1">
                <span>{isAdmin ? 'Manage all campus events & scheduled posts' : 'Manage the events you have posted & scheduled'}</span>
                <span className="text-[#ff758f] font-bold">{submittedEvents.length} {isAdmin ? 'Total Events' : 'Posted'}</span>
              </div>

              {submittedEvents.map((evt) => {
                const effectiveNow = isClockReady ? clockNowMs : 0;
                const isPublishedNow = effectiveNow === 0 ? evt.status !== 'Scheduled' : isEventPublished(evt, effectiveNow);
                const displayStatus = effectiveNow === 0 ? evt.status : getEffectiveEventStatus(evt, effectiveNow);
                return (
                <div
                  key={evt.id}
                  className="p-4 bg-[#131017] border border-[#26202e] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#ff2d55]/40 transition-colors shadow-sm"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Thumbnail */}
                    {evt.event_image ? (
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#2b2438] bg-[#0e0c12]">
                        <img
                          src={evt.event_image}
                          alt={evt.event_name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-[#181420] border border-[#2b2438] flex items-center justify-center shrink-0 text-[#8a7f96]">
                        <Calendar className="w-6 h-6" />
                      </div>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 bg-[#ff2d55]/15 border border-[#ff2d55]/30 text-[#ff758f] text-[10px] font-bold rounded-full uppercase">
                          {evt.category}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase flex items-center gap-1 ${
                          !isPublishedNow || displayStatus === 'Scheduled'
                            ? 'bg-amber-950/80 text-amber-200 border border-amber-500/50'
                            : displayStatus === 'Cancelled'
                            ? 'bg-red-950/80 text-red-200 border border-red-500/50'
                            : displayStatus === 'Registration Closed'
                            ? 'bg-[#181420] text-neutral-400 border border-[#2b2438]'
                            : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/50'
                        }`}>
                          {!isPublishedNow && <Clock className="w-2.5 h-2.5" />}
                          <span>{displayStatus}</span>
                        </span>
                        {evt.organizer && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#181420] text-neutral-300 border border-[#2b2438]">
                            {evt.organizer}
                          </span>
                        )}
                        {evt.registration_fee && (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-800">
                            🎟️ {evt.registration_fee}
                          </span>
                        )}
                      </div>

                      {!isPublishedNow && evt.publish_at && (
                        <p className="text-[11px] text-amber-300 mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>
                            Scheduled to publish on{' '}
                            {new Date(evt.publish_at).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </p>
                      )}

                      <h4 
                        onClick={() => openEventDetail(evt)}
                        className="font-editorial text-lg font-bold text-white hover:text-[#ff758f] cursor-pointer transition-colors"
                      >
                        {evt.event_name}
                      </h4>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#9d93a8] mt-1 font-sans-ui">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#ff2d55]" />
                          {evt.date} · {evt.time_start_end}
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#ff2d55]" />
                          {evt.venue_zone} {evt.room_specific ? `(${evt.room_specific})` : ''}
                        </span>
                      </div>

                      {/* Engagement Metrics for Creator */}
                      <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2 border-t border-[#26202e]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff758f]">Engagement:</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60" title="Students attending">
                          👥 {getEventGoingCount(evt, goingEventIds)} Going
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-950/80 text-red-300 border border-red-800/60" title="Students saved">
                          🔖 {getEventSavedCount(evt, savedEventIds)} Saved
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/80 text-amber-300 border border-amber-800/60" title="Students favourited">
                          ⭐ {getEventFavouriteCount(evt, favouriteEventIds)} Favourited
                        </span>
                        <button
                          type="button"
                          onClick={() => openEventFeedback(evt)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#181420] hover:bg-[#221c2b] text-neutral-200 border border-[#2b2438] transition-colors flex items-center gap-1 cursor-pointer ml-auto shadow-2xs"
                          title="View all student feedback and reviews"
                        >
                          <MessageSquare className="w-3 h-3 text-[#ff2d55]" />
                          <span>{evt.feedback?.length || 0} Feedback Reviews &rarr;</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[#26202e]">
                    {!isPublishedNow ? (
                      <button
                        type="button"
                        onClick={() => publishScheduledEvent(evt.id)}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-neutral-950 rounded-full text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Publish Now</span>
                      </button>
                    ) : (
                      <select
                        value={displayStatus}
                        onChange={(e) => updateEvent(evt.id, { status: e.target.value as EventStatus })}
                        className="px-2.5 py-1.5 bg-[#0e0c12] border border-[#2b2438] text-xs text-neutral-200 rounded-lg focus:outline-none"
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="Registration Closed">Registration Closed</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Completed">Completed / Event Closed</option>
                      </select>
                    )}

                    <button
                      onClick={() => openEventDetail(evt)}
                      className="px-3 py-1.5 bg-[#181420] hover:bg-[#221c2b] text-neutral-200 border border-[#2b2438] rounded-full text-xs font-bold transition-colors"
                    >
                      Preview
                    </button>

                    <button
                      onClick={() => openEditEvent(evt)}
                      className="px-3 py-1.5 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-[0_0_12px_rgba(255,45,85,0.3)] transition-colors hover:brightness-110"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-white" />
                      <span>Edit Details</span>
                    </button>

                    {deletingId === evt.id ? (
                      <div className="flex items-center gap-1.5 bg-red-950/80 p-1 rounded-lg border border-red-800">
                        <span className="text-[11px] text-red-200 font-bold px-1">Delete?</span>
                        <button
                          onClick={() => {
                            deleteEvent(evt.id);
                            setDeletingId(null);
                          }}
                          className="px-2.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded font-bold text-xs"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setDeletingId(null)}
                          className="px-2 py-0.5 text-xs text-neutral-300 hover:text-white"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(evt.id)}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Delete Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
