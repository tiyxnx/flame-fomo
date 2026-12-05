'use client';

import React, { useRef, useState } from 'react';
import { ClassScheduleItem } from '@/types';
import {
  UnavailabilityCandidate,
  WeekdayName,
  mergeUnavailabilityIntoTimetable,
  parseUnavailabilityText,
} from '@/lib/unavailabilityParser';
import { getLocalWeekdayName } from '@/lib/dateUtils';
import {
  AlertCircle,
  CalendarClock,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface UnavailabilityInputBoxProps {
  existingClasses: ClassScheduleItem[];
  savedNote?: string;
  savedImage?: string;
  onApplySchedule: (payload: {
    mergedClasses: ClassScheduleItem[];
    addedCount: number;
    mode: 'merge' | 'replace';
    unavailabilityNote: string;
    unavailabilityImage?: string;
  }) => void;
  onSaveNoteOnly?: (unavailabilityNote: string, unavailabilityImage?: string) => void;
}

const WEEKDAYS: readonly WeekdayName[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

async function compressScheduleImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1000;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const UnavailabilityInputBox: React.FC<UnavailabilityInputBoxProps> = ({
  existingClasses,
  savedNote = '',
  savedImage = '',
  onApplySchedule,
  onSaveNoteOnly,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [noteText, setNoteText] = useState<string>(savedNote);
  const [imageDataUrl, setImageDataUrl] = useState<string>(savedImage);
  const [ocrExtractedText, setOcrExtractedText] = useState<string>('');
  const [isScanningImage, setIsScanningImage] = useState<boolean>(false);
  const [ocrProgressLabel, setOcrProgressLabel] = useState<string>('');

  const [candidates, setCandidates] = useState<UnavailabilityCandidate[] | null>(null);
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const isSelected = (c: UnavailabilityCandidate) =>
    c.item.id in selectedMap ? selectedMap[c.item.id] : c.selectedByDefault;

  const selectedItems = (candidates || [])
    .filter((c) => isSelected(c))
    .map((c) => c.item);

  const runAnalysis = (overrideText?: string, source: 'paragraph' | 'image' = 'paragraph') => {
    setErrorMessage('');
    setStatusMessage('');

    const combinedText = [overrideText ?? ocrExtractedText, noteText]
      .filter((s) => typeof s === 'string' && s.trim().length > 0)
      .join('\n');

    if (!combinedText.trim()) {
      setErrorMessage('Write your unavailable times & reasons in the box, or upload a schedule image first.');
      return;
    }

    const parsed = parseUnavailabilityText(combinedText, { source });
    if (parsed.candidates.length === 0) {
      setCandidates([
        {
          item: {
            id: `unavail-custom-${Date.now()}`,
            courseName: noteText.trim().slice(0, 60) || 'Unavailable Slot',
            reason: noteText.trim().slice(0, 120) || 'Busy / Unavailable',
            day: 'Monday',
            timeStart: '10:00',
            timeEnd: '11:30',
            venueZone: 'Academics',
            room: 'Campus',
            source,
          },
          sourceLabel: 'Quick Editable Slot',
          selectedByDefault: true,
        },
      ]);
      setSelectedMap({});
      setStatusMessage(
        'Could not auto-detect exact clock numbers — added an editable slot below so you can set the day and time directly.'
      );
      return;
    }

    setCandidates(parsed.candidates);
    setSelectedMap({});
    setStatusMessage(
      `Found ${parsed.candidates.length} busy/unavailable slot${parsed.candidates.length === 1 ? '' : 's'}. Review or adjust details below, then update your timetable.`
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please upload an image file (PNG, JPG, WebP, or screenshot).');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsScanningImage(true);
    setOcrProgressLabel('Preparing image...');

    try {
      const compactDataUrl = await compressScheduleImage(file);
      setImageDataUrl(compactDataUrl);
      if (onSaveNoteOnly) {
        onSaveNoteOnly(noteText, compactDataUrl);
      }

      setOcrProgressLabel('Reading text from your schedule image...');
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setOcrProgressLabel(`Reading schedule text... ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      let extracted = '';
      try {
        const result = await worker.recognize(compactDataUrl);
        extracted = (result?.data?.text || '').trim();
      } finally {
        await worker.terminate();
      }

      setOcrExtractedText(extracted);

      if (extracted) {
        runAnalysis(extracted, 'image');
      } else {
        setStatusMessage(
          'Image attached! We could not read printed text clearly from this image — add a short line about your busy times below or add slots in the reviewer.'
        );
        setCandidates([
          {
            item: {
              id: `unavail-img-${Date.now()}`,
              courseName: 'Schedule Block (from image)',
              reason: 'Busy / Unavailable',
              day: 'Monday',
              timeStart: '10:00',
              timeEnd: '11:30',
              venueZone: 'Academics',
              room: 'Campus',
              source: 'image',
            },
            sourceLabel: 'Image Attachment',
            selectedByDefault: true,
          },
        ]);
      }
    } catch {
      setStatusMessage(
        'Your image has been attached as a schedule reference. Write or tweak the busy times below to update your timetable slots.'
      );
    } finally {
      setIsScanningImage(false);
      setOcrProgressLabel('');
    }
  };

  const handleCandidateEdit = (
    id: string,
    field: keyof ClassScheduleItem,
    value: string
  ) => {
    setCandidates((prev) =>
      prev
        ? prev.map((cand) => {
            if (cand.item.id !== id) return cand;
            const nextItem: ClassScheduleItem = { ...cand.item, [field]: value };
            if (field === 'specificDate') {
              if (value) {
                const derivedDay = getLocalWeekdayName(value);
                if (derivedDay) nextItem.day = derivedDay;
              } else {
                delete nextItem.specificDate;
              }
            }
            if (field === 'courseName' && (!cand.item.reason || cand.item.reason === cand.item.courseName)) {
              nextItem.reason = value;
            }
            return { ...cand, item: nextItem };
          })
        : prev
    );
  };

  const handleAddBlankCandidate = () => {
    const newId = `unavail-manual-${Date.now()}`;
    const newCand: UnavailabilityCandidate = {
      item: {
        id: newId,
        courseName: 'Busy / Unavailable',
        reason: 'Personal commitment',
        day: 'Monday',
        timeStart: '14:00',
        timeEnd: '15:30',
        venueZone: 'Academics',
        room: 'Campus',
        source: noteText.trim() ? 'paragraph' : 'manual',
      },
      sourceLabel: 'Added Slot',
      selectedByDefault: true,
    };
    setCandidates((prev) => [...(prev || []), newCand]);
    setSelectedMap((prev) => ({ ...prev, [newId]: true }));
  };

  const handleCommit = (mode: 'merge' | 'replace') => {
    if (selectedItems.length === 0) return;
    const merged = mergeUnavailabilityIntoTimetable(existingClasses, selectedItems, mode);
    const addedCount =
      mode === 'replace'
        ? selectedItems.length
        : Math.max(0, merged.length - existingClasses.length);

    onApplySchedule({
      mergedClasses: merged,
      addedCount,
      mode,
      unavailabilityNote: noteText.trim(),
      unavailabilityImage: imageDataUrl || undefined,
    });

    setCandidates(null);
    setSelectedMap({});
    setStatusMessage(
      mode === 'replace'
        ? `Updated your timetable with ${selectedItems.length} busy/unavailable slot${selectedItems.length === 1 ? '' : 's'}!`
        : addedCount > 0
          ? `Added ${addedCount} unavailable slot${addedCount === 1 ? '' : 's'} and saved your reasons to your timetable!`
          : 'Saved your unavailability note & checked slots against your timetable.'
    );
  };

  const fillSampleParagraph = () => {
    setNoteText(
      'Mondays & Wednesdays 10:30 AM - 11:45 AM Economics lecture in APJ 104\nFridays 4pm-6pm Football practice at Arjuna (sports team)\nTomorrow 2pm-4pm Dentist appointment (off-campus)'
    );
    setErrorMessage('');
  };

  return (
    <div className="p-4 bg-[#181420] border border-[#ff2d55]/35 rounded-xl space-y-3.5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div>
          <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#ff2d55] shrink-0" />
            <span>When Are You Not Available? (Paragraph or Schedule Image)</span>
          </div>
          <p className="text-xs text-[#cfc6da] mt-1 leading-relaxed">
            Describe all your busy times, classes, or commitments and why in a paragraph, or upload a screenshot/photo of your timetable. We will update your schedule &amp; clash alerts accordingly.
          </p>
        </div>

        <button
          type="button"
          onClick={fillSampleParagraph}
          className="px-3 py-1.5 bg-[#231c2e] hover:bg-[#2f263e] border border-[#3d324f] text-amber-200 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Try Example</span>
        </button>
      </div>

      {/* Paragraph / Notes Input */}
      <div>
        <label
          htmlFor="unavailability-paragraph-input"
          className="block text-xs font-bold text-neutral-200 mb-1.5"
        >
          Write all times &amp; reasons you&apos;re unavailable
        </label>
        <textarea
          id="unavailability-paragraph-input"
          rows={3}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Example: Mon & Wed 10:30 AM - 11:45 AM Economics in APJ 104; Fridays 4pm-6pm Dance rehearsal because of annual show; Dec 15 2pm-4pm Doctor visit..."
          className="w-full p-3 bg-[#0e0c12] border border-[#322942] rounded-xl text-xs sm:text-sm text-white placeholder-[#9489a6] focus:outline-none focus:border-[#ff2d55] leading-relaxed"
        />
      </div>

      {/* Action Row: Analyze Text + Upload Schedule Image */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isScanningImage}
            onClick={() => runAnalysis(undefined, 'paragraph')}
            className="px-4 py-2 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] hover:brightness-110 disabled:opacity-60 text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update From Paragraph</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isScanningImage}
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-[#120f18] hover:bg-[#221c2b] border border-[#352c44] text-neutral-100 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isScanningImage ? (
              <Loader2 className="w-3.5 h-3.5 text-amber-300 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{isScanningImage ? ocrProgressLabel || 'Reading image...' : 'Upload Timetable Image'}</span>
          </button>
        </div>

        {onSaveNoteOnly && (noteText.trim() || imageDataUrl) && (
          <button
            type="button"
            onClick={() => {
              onSaveNoteOnly(noteText.trim(), imageDataUrl || undefined);
              setStatusMessage('Saved your unavailability notes & image.');
            }}
            className="px-3 py-1.5 text-xs font-semibold text-[#cfc6da] hover:text-white underline cursor-pointer"
          >
            Save Note Only
          </button>
        )}
      </div>

      {/* Attached Schedule Image Reference Preview */}
      {imageDataUrl && (
        <div className="p-2.5 bg-[#120f18] border border-[#2f273d] rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={imageDataUrl}
              alt="Uploaded schedule or timetable screenshot"
              className="w-16 h-12 object-cover rounded-lg border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                Schedule Image Attached
              </div>
              <p className="text-[11px] text-[#b9b0c7] truncate">
                {ocrExtractedText
                  ? `Extracted text ready (${ocrExtractedText.length} chars)`
                  : 'Saved with your availability profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setImageDataUrl('');
              setOcrExtractedText('');
              if (onSaveNoteOnly) onSaveNoteOnly(noteText.trim(), '');
            }}
            className="p-1.5 text-neutral-300 hover:text-red-300 rounded-lg bg-[#1d1726] cursor-pointer"
            title="Remove attached schedule image"
            aria-label="Remove attached schedule image"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Alerts */}
      {errorMessage && (
        <div className="p-3 bg-amber-950/60 border border-amber-400/50 rounded-xl text-xs text-amber-100 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-3 bg-emerald-950/60 border border-emerald-400/50 rounded-xl text-xs text-emerald-100 flex items-start gap-2">
          <Check className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Interactive Editable Slot Review Panel */}
      {candidates && candidates.length > 0 && (
        <div className="p-3.5 bg-[#110e16] border border-[#352c44] rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">
              Review Detected Unavailable Times ({selectedItems.length}/{candidates.length} selected)
            </span>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={handleAddBlankCandidate}
                className="px-2.5 py-1 bg-[#1f1929] hover:bg-[#2a2238] border border-[#3b3050] text-amber-200 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Slot</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCandidates(null);
                  setSelectedMap({});
                }}
                className="p-1 text-neutral-300 hover:text-white cursor-pointer"
                aria-label="Close slot preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {candidates.map((cand) => {
              const checked = isSelected(cand);
              const { item } = cand;
              return (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl border space-y-2 text-xs transition-colors ${
                    checked
                      ? 'bg-[#1b1524] border-[#ff2d55]/55 text-white'
                      : 'bg-[#15111c] border-[#292234] text-neutral-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMap((prev) => ({ ...prev, [item.id]: !checked }))
                      }
                      aria-label={checked ? `Unselect ${item.courseName}` : `Select ${item.courseName}`}
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 cursor-pointer ${
                        checked
                          ? 'bg-[#ff2d55] border-[#ff2d55] text-white'
                          : 'border-neutral-500 bg-[#0e0c12]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <input
                      type="text"
                      value={item.courseName}
                      onChange={(e) => handleCandidateEdit(item.id, 'courseName', e.target.value)}
                      placeholder="Class or reason why unavailable"
                      aria-label="Class or unavailability reason"
                      className="flex-1 px-2.5 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs font-bold text-white focus:outline-none focus:border-[#ff2d55]"
                    />

                    <input
                      type="text"
                      value={item.room || ''}
                      onChange={(e) => handleCandidateEdit(item.id, 'room', e.target.value)}
                      placeholder="Location (optional)"
                      aria-label="Location"
                      className="w-28 sm:w-36 px-2.5 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs text-neutral-200 focus:outline-none focus:border-[#ff2d55]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-7">
                    <select
                      value={item.day}
                      onChange={(e) => handleCandidateEdit(item.id, 'day', e.target.value)}
                      aria-label="Weekday"
                      className="px-2 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs text-white"
                    >
                      {WEEKDAYS.map((d) => (
                        <option key={d} value={d}>
                          {item.specificDate ? `Date (${d})` : `Every ${d}`}
                        </option>
                      ))}
                    </select>

                    <input
                      type="date"
                      value={item.specificDate || ''}
                      onChange={(e) => handleCandidateEdit(item.id, 'specificDate', e.target.value)}
                      title="Optional exact date (leave empty for every week)"
                      aria-label="Optional exact date"
                      className="px-2 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs text-neutral-200"
                    />

                    <div className="flex items-center gap-1">
                      <input
                        type="time"
                        value={item.timeStart}
                        onChange={(e) => handleCandidateEdit(item.id, 'timeStart', e.target.value)}
                        aria-label="Start time"
                        className="px-2 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs text-white"
                      />
                      <span className="text-neutral-400">to</span>
                      <input
                        type="time"
                        value={item.timeEnd}
                        onChange={(e) => handleCandidateEdit(item.id, 'timeEnd', e.target.value)}
                        aria-label="End time"
                        className="px-2 py-1 bg-[#0e0c12] border border-[#322942] rounded-lg text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-[#262030]">
            {existingClasses.length > 0 && (
              <button
                type="button"
                disabled={selectedItems.length === 0}
                onClick={() => handleCommit('replace')}
                className="px-3.5 py-2 bg-[#1c1626] hover:bg-[#271f36] disabled:opacity-50 border border-[#3d3152] text-amber-200 rounded-full text-xs font-bold cursor-pointer"
              >
                Replace Existing Timetable
              </button>
            )}
            <button
              type="button"
              disabled={selectedItems.length === 0}
              onClick={() => handleCommit('merge')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                Add {selectedItems.length} Slot{selectedItems.length === 1 ? '' : 's'} to Timetable
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
