'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { EmptyStateScrapbook } from './EmptyStateScrapbook';
import { UnavailabilityInputBox } from './UnavailabilityInputBox';
import {
  MapPin,
  CheckCircle2,
  Map,
  CalendarClock,
  Trash2,
  X,
} from 'lucide-react';
import { getLocalWeekdayName } from '@/lib/dateUtils';

export const MyPlanView: React.FC = () => {
  const {
    user,
    events,
    goingEventIds,
    openEventDetail,
    setCurrentTab,
    updateProfile,
  } = useApp();

  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('All');
  const [planNotice, setPlanNotice] = useState<string>('');

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // All events user is going to
  const goingEvents = events.filter((e) => goingEventIds.includes(e.id));

  // Build daily combined plan
  const planByDay = days.map((day) => {
    // 1. Classes & busy slots on this day
    const classes = (user?.academic_timetable || []).filter((c) => c.day === day);

    // 2. Events on this day
    const dayEvents = goingEvents.filter((evt) => getLocalWeekdayName(evt.date) === day);

    return {
      day,
      classes,
      events: dayEvents,
      totalCount: classes.length + dayEvents.length,
    };
  });

  const displayedDays = selectedDayFilter === 'All'
    ? planByDay
    : planByDay.filter((p) => p.day === selectedDayFilter);

  const hasAnyCommitment = planByDay.some((p) => p.totalCount > 0);

  const handleRemoveClassSlot = (id: string) => {
    const next = (user?.academic_timetable || []).filter((c) => c.id !== id);
    updateProfile({ academic_timetable: next });
    setPlanNotice('Removed time block from your schedule.');
  };

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 bg-gradient-to-r from-[#e11d48] to-[#ff2d55] text-white text-xs font-black uppercase tracking-wider rounded-full shadow-md shadow-rose-950/40">
              Personalized Timetable
            </span>
            <span className="text-sm text-rose-200 font-handwritten">
              weekly planner &amp; busy-time radar
            </span>
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-white mt-1">
            My Campus Plan
          </h2>
          <p className="text-xs sm:text-sm text-neutral-300 font-sans-ui mt-0.5 leading-relaxed">
            Your combined schedule of classes, unavailable times, and committed campus events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentTab('profile')}
            className="px-3.5 py-2 bg-[#171422] hover:bg-[#221c2f] text-neutral-200 border border-white/15 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 text-amber-300" />
            <span>Edit Full Schedule</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentTab('campus-map')}
            className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-white/15 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow transition-all cursor-pointer"
          >
            <Map className="w-4 h-4 text-[#ff2d55]" />
            <span>Plot on Map</span>
          </button>
        </div>
      </div>

      {/* Plan update notice banner */}
      {planNotice && (
        <div className="p-4 mb-6 bg-emerald-950/50 border border-emerald-500/40 rounded-2xl text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{planNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setPlanNotice('')}
            className="p-1 text-emerald-200 hover:text-white cursor-pointer"
            aria-label="Dismiss schedule notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Paragraph or Image Unavailability Updater */}
      <div className="mb-6">
        <UnavailabilityInputBox
          existingClasses={user?.academic_timetable || []}
          savedNote={user?.unavailability_note || ''}
          savedImage={user?.unavailability_image || ''}
          onSaveNoteOnly={(note, img) => {
            updateProfile({
              unavailability_note: note,
              unavailability_image: img,
            });
          }}
          onApplySchedule={({ mergedClasses, addedCount, mode, unavailabilityNote, unavailabilityImage }) => {
            updateProfile({
              academic_timetable: mergedClasses,
              unavailability_note: unavailabilityNote,
              unavailability_image: unavailabilityImage,
            });
            setPlanNotice(
              mode === 'replace'
                ? `Replaced schedule with ${mergedClasses.length} busy/unavailable slot(s). Clash alerts updated!`
                : addedCount > 0
                  ? `Added ${addedCount} unavailable slot(s) to your timetable & clash radar!`
                  : 'Saved your availability notes and timetable.'
            );
          }}
        />
      </div>

      {/* Day Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 custom-scrollbar">
        <button
          onClick={() => setSelectedDayFilter('All')}
          className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedDayFilter === 'All'
              ? 'bg-gradient-to-r from-[#e11d48] to-[#ff2d55] text-white shadow-md shadow-rose-950/40'
              : 'bg-[#15121b] text-neutral-300 hover:text-white border border-white/10'
          }`}
        >
          All Week (Mon-Sun)
        </button>
        {days.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDayFilter(d)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedDayFilter === d
                ? 'bg-gradient-to-r from-[#e11d48] to-[#ff2d55] text-white shadow-md shadow-rose-950/40'
                : 'bg-[#15121b] text-neutral-300 hover:text-white border border-white/10'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {!hasAnyCommitment ? (
        <EmptyStateScrapbook
          title="Your Planner is Empty"
          subtitle="Add when you're unavailable above or explore campus events and click 'I'm Going' to build your weekly plan!"
          actionButton={{
            label: 'Explore Bulletin Board',
            onClick: () => setCurrentTab('explore'),
          }}
        />
      ) : (
        <div className="space-y-6">
          {displayedDays.map((plan) => (
            <div
              key={plan.day}
              className="relative bg-[#131017] border border-white/10 rounded-3xl p-5 sm:p-7 shadow-2xl"
            >
              {/* Day Badge */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-white">
                    {plan.day}
                  </h3>
                  <span className="text-xs text-neutral-300 font-mono">
                    ({plan.totalCount} {plan.totalCount === 1 ? 'item' : 'items'})
                  </span>
                </div>
              </div>

              {plan.totalCount === 0 ? (
                <div className="py-6 text-center text-xs text-neutral-400 font-sans-ui">
                  No busy blocks or committed events on {plan.day}. Free to attend campus activities!
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Classes / Unavailable Slots */}
                  {plan.classes.map((cls) => (
                    <div
                      key={cls.id}
                      className="p-3.5 bg-[#171422] border border-white/10 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="px-2.5 py-1 bg-white/10 text-rose-200 border border-white/15 font-mono text-xs rounded-xl shrink-0">
                          {cls.timeStart} - {cls.timeEnd}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] text-amber-200 font-bold uppercase tracking-wider">
                              {cls.specificDate ? `Date: ${cls.specificDate}` : 'Class / Unavailable'}
                            </span>
                            {cls.reason && cls.reason.toLowerCase() !== cls.courseName.toLowerCase() && (
                              <span className="text-[11px] text-neutral-300 truncate">
                                · Why: {cls.reason}
                              </span>
                            )}
                          </div>
                          <h4 className="font-editorial text-sm sm:text-base font-bold text-white">
                            {cls.courseName}
                          </h4>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-neutral-300 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-300" />
                          <span>{cls.room || cls.venueZone || 'Busy'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveClassSlot(cls.id)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-red-950/60 text-neutral-300 hover:text-red-300 border border-white/10 transition-colors cursor-pointer"
                          title="Remove from timetable"
                          aria-label={`Remove ${cls.courseName} from timetable`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Going Events */}
                  {plan.events.map((evt) => (
                    <div
                      key={evt.id}
                      onClick={() => openEventDetail(evt)}
                      className="p-3.5 bg-[#1a1523] border border-rose-500/35 hover:border-rose-400 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 bg-gradient-to-r from-[#e11d48] to-[#ff2d55] text-white font-mono text-xs font-bold rounded-xl shadow-xs">
                          {evt.time_start_end}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] bg-rose-500/20 text-rose-200 font-bold px-2 py-0.5 rounded-full uppercase">
                              {evt.category}
                            </span>
                            <span className="text-[11px] text-emerald-300 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Going
                            </span>
                          </div>
                          <h4 className="font-editorial text-base font-bold text-white mt-0.5 hover:text-rose-200 transition-colors">
                            {evt.event_name}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 text-xs text-neutral-200">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#ff2d55]" />
                          <span>{evt.venue_zone} {evt.room_specific ? `(${evt.room_specific})` : ''}</span>
                        </div>
                        <span className="text-rose-300 hover:text-white text-xs font-semibold">
                          View &rarr;
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
