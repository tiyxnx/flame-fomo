'use client';

import React, { useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Accessibility,
  Eye,
  Type,
  ZoomIn,
  X,
} from 'lucide-react';

export const ReadingRulerOverlay: React.FC = () => {
  return null;
};

export const AccessibilityMenuButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { accessibility, openAccessibility } = useApp();

  const isAnyEnabled =
    accessibility.dyslexiaMode ||
    accessibility.colorBlindMode !== 'default' ||
    accessibility.textScale !== 'normal';

  return (
    <button
      type="button"
      onClick={openAccessibility}
      aria-label="Accessibility settings"
      title="Accessibility settings"
      className={`flex items-center gap-1.5 rounded-full border transition-colors cursor-pointer ${
        isAnyEnabled
          ? 'bg-sky-600 text-white border-sky-300'
          : 'bg-[#15121b] border-white/15 hover:border-white/35 text-neutral-200 hover:text-white'
      } ${compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs font-semibold'}`}
    >
      <Accessibility className="w-4 h-4 shrink-0" />
      <span className="hidden sm:inline">Accessibility</span>
    </button>
  );
};

export const AccessibilityModal: React.FC = () => {
  const {
    accessibility,
    isAccessibilityOpen,
    closeAccessibility,
    updateAccessibility,
    resetAccessibility,
  } = useApp();

  useEffect(() => {
    if (!isAccessibilityOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAccessibility();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAccessibilityOpen, closeAccessibility]);

  if (!isAccessibilityOpen) return null;

  const isEasyReadingOn = accessibility.dyslexiaMode;
  const isColorBlindOn = accessibility.colorBlindMode !== 'default';
  const isLargerTextOn = accessibility.textScale !== 'normal';
  const hasAny = isEasyReadingOn || isColorBlindOn || isLargerTextOn;

  const toggleEasyReading = () => {
    const next = !isEasyReadingOn;
    updateAccessibility({
      dyslexiaMode: next,
      fontChoice: next ? 'atkinson' : 'default',
      reduceMotion: next,
      warmPaperMode: false,
      readingRuler: false,
    });
  };

  const toggleColorBlind = () => {
    updateAccessibility({
      colorBlindMode: isColorBlindOn ? 'default' : 'deuteranopia',
    });
  };

  const toggleLargerText = () => {
    updateAccessibility({
      textScale: isLargerTextOn ? 'normal' : 'large',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-simple-title"
      onClick={closeAccessibility}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#16131c] text-white border border-white/15 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-sky-400" />
            <h2 id="a11y-simple-title" className="text-lg font-bold">
              Accessibility
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAccessibility}
            aria-label="Close accessibility settings"
            className="p-1.5 rounded-full hover:bg-white/10 text-neutral-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-neutral-300">
          Turn on what makes reading easier for you.
        </p>

        <div className="space-y-2.5">
          {/* 1. Easy Reading (Dyslexia) */}
          <button
            type="button"
            role="switch"
            aria-checked={isEasyReadingOn}
            onClick={toggleEasyReading}
            className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              isEasyReadingOn
                ? 'bg-sky-600 border-sky-300 text-white'
                : 'bg-[#1f1a28] border-white/10 text-neutral-100 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <Type className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-bold">Dyslexia-Friendly Reading</div>
                <div className={`text-xs ${isEasyReadingOn ? 'text-sky-100' : 'text-neutral-300'}`}>
                  Clear font, wider spacing, flat cards
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                isEasyReadingOn ? 'bg-white text-sky-900' : 'bg-white/10 text-neutral-300'
              }`}
            >
              {isEasyReadingOn ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* 2. Color-Blind Safe Colors */}
          <button
            type="button"
            role="switch"
            aria-checked={isColorBlindOn}
            onClick={toggleColorBlind}
            className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              isColorBlindOn
                ? 'bg-sky-600 border-sky-300 text-white'
                : 'bg-[#1f1a28] border-white/10 text-neutral-100 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-bold">Color-Blind Safe Colors</div>
                <div className={`text-xs ${isColorBlindOn ? 'text-sky-100' : 'text-neutral-300'}`}>
                  Clear blue &amp; orange contrast with icons
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                isColorBlindOn ? 'bg-white text-sky-900' : 'bg-white/10 text-neutral-300'
              }`}
            >
              {isColorBlindOn ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* 3. Larger Text */}
          <button
            type="button"
            role="switch"
            aria-checked={isLargerTextOn}
            onClick={toggleLargerText}
            className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
              isLargerTextOn
                ? 'bg-sky-600 border-sky-300 text-white'
                : 'bg-[#1f1a28] border-white/10 text-neutral-100 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <ZoomIn className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-bold">Larger Text</div>
                <div className={`text-xs ${isLargerTextOn ? 'text-sky-100' : 'text-neutral-300'}`}>
                  Makes text bigger across the site
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                isLargerTextOn ? 'bg-white text-sky-900' : 'bg-white/10 text-neutral-300'
              }`}
            >
              {isLargerTextOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between pt-2">
          {hasAny ? (
            <button
              type="button"
              onClick={resetAccessibility}
              className="text-xs font-semibold text-neutral-300 hover:text-white underline cursor-pointer"
            >
              Reset
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={closeAccessibility}
            className="px-5 py-2 bg-[#ff2d55] hover:brightness-110 text-white text-xs font-bold rounded-full cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
