'use client';

import React, { useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { ClassScheduleItem } from '@/types';
import {
  TimetableImportCandidate,
  mergeImportedTimetableClasses,
  parseIcsToTimetableCandidates,
} from '@/lib/googleCalendar';
import {
  CalendarPlus,
  Check,
  FileUp,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';

interface GoogleCalendarImportBoxProps {
  existingClasses: ClassScheduleItem[];
  onImportClasses: (mergedClasses: ClassScheduleItem[], addedCount: number) => void;
  onBeforeOAuthRedirect?: () => void;
  returnTab?: 'home' | 'my-plan' | 'profile';
}

export const GoogleCalendarImportBox: React.FC<GoogleCalendarImportBoxProps> = ({
  existingClasses,
  onImportClasses,
  onBeforeOAuthRedirect,
  returnTab,
}) => {
  const {
    isGoogleCalendarConnected,
    isImportingCalendar,
    calendarSyncStatus,
    pendingCalendarImportCandidates,
    clearPendingCalendarImportCandidates,
    connectGoogleCalendar,
    fetchTimetableFromGoogleCalendar,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localCandidates, setLocalCandidates] = useState<TimetableImportCandidate[] | null>(null);
  const [selectionOverrides, setSelectionOverrides] = useState<Record<string, boolean>>({});
  const [statusNote, setStatusNote] = useState<string>('');
  const [errorNote, setErrorNote] = useState<string>('');

  const activeCandidates = localCandidates ?? pendingCalendarImportCandidates;

  const isSelected = (candidate: TimetableImportCandidate) => {
    if (candidate.item.id in selectionOverrides) {
      return selectionOverrides[candidate.item.id];
    }
    return candidate.selectedByDefault;
  };

  const selectedItems = (activeCandidates || [])
    .filter((c) => isSelected(c))
    .map((c) => c.item);

  const handlePullFromGoogleCalendar = async () => {
    setStatusNote('');
    setErrorNote('');
    if (!isGoogleCalendarConnected) {
      if (onBeforeOAuthRedirect) onBeforeOAuthRedirect();
      await connectGoogleCalendar({ action: 'import', returnTab });
      return;
    }

    const res = await fetchTimetableFromGoogleCalendar();
    if (res.success) {
      setLocalCandidates(res.candidates);
      setSelectionOverrides({});
      if (res.candidates.length === 0) {
        setStatusNote('No timed lectures or events found in Google Calendar for the next 2 weeks.');
      }
    } else if (res.errorMessage) {
      setErrorNote(res.errorMessage);
    }
  };

  const handleIcsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusNote('');
    setErrorNote('');
    try {
      const text = await file.text();
      const parsed = parseIcsToTimetableCandidates(text);
      if (parsed.length === 0) {
        setErrorNote('No timed events or weekly lectures were found inside that .ics file.');
        return;
      }
      setLocalCandidates(parsed);
      setSelectionOverrides({});
    } catch {
      setErrorNote('Could not read that .ics file. Export a standard .ics file from Google Calendar Settings.');
    }
  };

  const handleConfirmImport = () => {
    if (selectedItems.length === 0) return;
    const merged = mergeImportedTimetableClasses(existingClasses, selectedItems);
    const addedCount = Math.max(0, merged.length - existingClasses.length);
    onImportClasses(merged, addedCount);
    setLocalCandidates(null);
    setSelectionOverrides({});
    clearPendingCalendarImportCandidates();
    setStatusNote(
      addedCount > 0
        ? `Added ${addedCount} class/commitment slot${addedCount === 1 ? '' : 's'} from Google Calendar to your timetable!`
        : 'All selected slots were already in your timetable.'
    );
  };

  const handleCancelReview = () => {
    setLocalCandidates(null);
    setSelectionOverrides({});
    clearPendingCalendarImportCandidates();
  };

  const toggleCandidate = (id: string, currentVal: boolean) => {
    setSelectionOverrides((prev) => ({ ...prev, [id]: !currentVal }));
  };

  const selectOnlyRecurring = () => {
    if (!activeCandidates) return;
    const next: Record<string, boolean> = {};
    for (const c of activeCandidates) {
      next[c.item.id] = c.isRecurring;
    }
    setSelectionOverrides(next);
  };

  const selectAll = (checked: boolean) => {
    if (!activeCandidates) return;
    const next: Record<string, boolean> = {};
    for (const c of activeCandidates) {
      next[c.item.id] = checked;
    }
    setSelectionOverrides(next);
  };

  return (
    <div className="p-3.5 bg-[#181420] border border-[#ff2d55]/30 rounded-xl space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ff2d55]" />
            <span>Sync Google Calendar Into Website Timetable</span>
          </div>
          <p className="text-[11px] text-[#9d93a8] mt-0.5">
            Pull your recurring lectures or weekly events from Google Calendar directly into your FLAME For You timetable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isImportingCalendar}
            onClick={handlePullFromGoogleCalendar}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] hover:brightness-110 disabled:opacity-60 text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            {isImportingCalendar ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CalendarPlus className="w-3.5 h-3.5" />
            )}
            <span>
              {isImportingCalendar
                ? 'Reading Calendar...'
                : isGoogleCalendarConnected
                  ? 'Fetch from Google Calendar'
                  : 'Sync from Google Calendar'}
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={handleIcsUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 bg-[#120f18] hover:bg-[#221c2b] border border-[#2b2438] text-neutral-200 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Upload a .ics file exported from Google Calendar or your timetable"
          >
            <FileUp className="w-3.5 h-3.5 text-amber-400" />
            <span>Import .ics</span>
          </button>
        </div>
      </div>

      {(errorNote || calendarSyncStatus) && !activeCandidates && (
        <div className="p-2.5 bg-[#120f18] border border-[#2b2438] rounded-lg text-[11px] text-amber-200">
          {errorNote || calendarSyncStatus}
        </div>
      )}

      {statusNote && (
        <div className="p-2.5 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-[11px] text-emerald-200 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{statusNote}</span>
        </div>
      )}

      {activeCandidates && activeCandidates.length > 0 && (
        <div className="p-3 bg-[#110e16] border border-[#2b2438] rounded-xl space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-white">
              Select events to put on your website timetable ({selectedItems.length}/{activeCandidates.length})
            </span>
            <div className="flex items-center gap-2 text-[10px]">
              <button
                type="button"
                onClick={selectOnlyRecurring}
                className="text-amber-300 hover:underline cursor-pointer"
              >
                Recurring only
              </button>
              <button
                type="button"
                onClick={() => selectAll(true)}
                className="text-[#ff758f] hover:underline cursor-pointer"
              >
                All
              </button>
              <button
                type="button"
                onClick={() => selectAll(false)}
                className="text-neutral-400 hover:underline cursor-pointer"
              >
                None
              </button>
              <button
                type="button"
                onClick={handleCancelReview}
                className="p-0.5 text-neutral-400 hover:text-white cursor-pointer"
                title="Close import preview"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {activeCandidates.map((cand) => {
              const checked = isSelected(cand);
              return (
                <label
                  key={cand.item.id}
                  onClick={() => toggleCandidate(cand.item.id, checked)}
                  className={`flex items-center justify-between gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#1a1423] border-[#ff2d55]/50 text-white'
                      : 'bg-[#15111c] border-[#26202e] text-neutral-400'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-[#ff2d55] border-[#ff2d55] text-white'
                          : 'border-neutral-600'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold truncate">{cand.item.courseName}</div>
                      <div className="text-[10px] text-[#9d93a8] truncate">
                        {cand.item.room || 'Academics'} · {cand.sourceLabel}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-amber-300 shrink-0">
                    {cand.item.day.slice(0, 3).toUpperCase()} {cand.item.timeStart}-{cand.item.timeEnd}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCancelReview}
              className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedItems.length === 0}
              onClick={handleConfirmImport}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Add {selectedItems.length} to Timetable</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
