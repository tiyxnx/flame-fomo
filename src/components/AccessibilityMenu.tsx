'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { AccessibilityPreferences } from '@/types';
import {
  Accessibility,
  AlertTriangle,
  Camera,
  Check,
  Eye,
  Moon,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Type,
  X,
} from 'lucide-react';

export const ReadingRulerOverlay: React.FC = () => {
  const { accessibility } = useApp();
  const [yPos, setYPos] = useState<number>(280);

  useEffect(() => {
    if (!accessibility.readingRuler) return;
    const onMove = (e: MouseEvent) => setYPos(e.clientY);
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) setYPos(e.touches[0].clientY);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onTouch);
    };
  }, [accessibility.readingRuler]);

  if (!accessibility.readingRuler) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 pointer-events-none z-50 border-y-2 border-amber-400/75 bg-amber-300/10"
      style={{
        top: Math.max(0, yPos - 26),
        height: '52px',
      }}
    />
  );
};

export const AccessibilityMenuButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { accessibility, updateAccessibility, resetAccessibility } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  const hasCustomSettings =
    accessibility.dyslexiaMode ||
    accessibility.colorBlindMode !== 'default' ||
    accessibility.fontChoice !== 'default' ||
    accessibility.textScale !== 'normal' ||
    accessibility.warmPaperMode ||
    accessibility.readingRuler ||
    accessibility.reduceMotion;

  const applyDyslexiaPreset = () => {
    updateAccessibility({
      dyslexiaMode: true,
      fontChoice: 'atkinson',
      textScale: 'large',
      warmPaperMode: true,
      readingRuler: true,
      reduceMotion: true,
    });
  };

  const applyColorBlindPreset = (mode: AccessibilityPreferences['colorBlindMode']) => {
    updateAccessibility({ colorBlindMode: mode });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open Dyslexia and Color-Blind Accessibility Settings"
        title="Accessibility & Display (Dyslexia, Color-Blind Safe Palettes, Font & Contrast)"
        className={`flex items-center gap-1.5 rounded-full border transition-all cursor-pointer ${
          hasCustomSettings
            ? 'bg-sky-600 text-white border-sky-300 shadow-sm'
            : 'bg-[#15121b] border-white/15 hover:border-white/35 text-neutral-200 hover:text-white'
        } ${compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs font-semibold'}`}
      >
        <Accessibility className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Accessibility</span>
        {hasCustomSettings && (
          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-white/20">
            On
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="a11y-dialog-title"
        >
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#131017] text-[#f4f3f6] border border-[#352c44] rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <Accessibility className="w-4 h-4" />
                  <span>Inclusive Display Controls</span>
                </div>
                <h2 id="a11y-dialog-title" className="font-editorial text-2xl font-bold text-white mt-0.5">
                  Dyslexia &amp; Color-Blind Accessibility
                </h2>
                <p className="text-xs text-[#cfc6da] mt-1">
                  Customize typography, spacing, reading contrast, and color-vision palettes. Saved automatically for your visits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close accessibility settings"
                className="p-2 rounded-full bg-[#1e1926] hover:bg-[#2d2538] text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1-Tap Quick Presets */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Quick 1-Tap Presets</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={applyDyslexiaPreset}
                  className="p-3 rounded-xl border border-sky-400/40 bg-sky-950/50 hover:bg-sky-900/60 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-white">Dyslexia Reading Comfort</div>
                  <div className="text-[11px] text-[#d5e7f5] mt-0.5">
                    Atkinson font · wide spacing · warm paper · reading ruler
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => applyColorBlindPreset('deuteranopia')}
                  className="p-3 rounded-xl border border-amber-400/40 bg-amber-950/50 hover:bg-amber-900/60 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-white">Red-Green Safe Palette</div>
                  <div className="text-[11px] text-amber-100 mt-0.5">
                    Okabe-Ito Blue vs Orange · zero red/green confusion
                  </div>
                </button>
              </div>
            </div>

            {/* Dyslexia & Reading Switches */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-[#ff4d6d]" />
                <span>Dyslexia &amp; Reading Clarity</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={accessibility.dyslexiaMode}
                  onClick={() => updateAccessibility({ dyslexiaMode: !accessibility.dyslexiaMode })}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                    accessibility.dyslexiaMode
                      ? 'bg-[#22192e] border-sky-400 text-white'
                      : 'bg-[#181420] border-[#2e263b] text-neutral-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Dyslexia Spacing &amp; Flat Cards</div>
                    <div className="text-[11px] text-[#b9b0c7]">Wider letters, zero italics/tilt</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${accessibility.dyslexiaMode ? 'bg-sky-500 text-white' : 'bg-white/10 text-neutral-300'}`}>
                    {accessibility.dyslexiaMode ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={accessibility.readingRuler}
                  onClick={() => updateAccessibility({ readingRuler: !accessibility.readingRuler })}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                    accessibility.readingRuler
                      ? 'bg-[#22192e] border-sky-400 text-white'
                      : 'bg-[#181420] border-[#2e263b] text-neutral-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Line Reading Guide</div>
                    <div className="text-[11px] text-[#b9b0c7]">Highlights the line under cursor</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${accessibility.readingRuler ? 'bg-sky-500 text-white' : 'bg-white/10 text-neutral-300'}`}>
                    {accessibility.readingRuler ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={accessibility.warmPaperMode}
                  onClick={() => updateAccessibility({ warmPaperMode: !accessibility.warmPaperMode })}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                    accessibility.warmPaperMode
                      ? 'bg-[#22192e] border-amber-400 text-white'
                      : 'bg-[#181420] border-[#2e263b] text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {accessibility.warmPaperMode ? (
                      <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                    ) : (
                      <Moon className="w-4 h-4 text-sky-300 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-bold">Warm Cream Paper Surface</div>
                      <div className="text-[11px] text-[#b9b0c7]">Soft off-white reduces white-on-black glare</div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${accessibility.warmPaperMode ? 'bg-amber-400 text-neutral-950' : 'bg-white/10 text-neutral-300'}`}>
                    {accessibility.warmPaperMode ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={accessibility.reduceMotion}
                  onClick={() => updateAccessibility({ reduceMotion: !accessibility.reduceMotion })}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                    accessibility.reduceMotion
                      ? 'bg-[#22192e] border-sky-400 text-white'
                      : 'bg-[#181420] border-[#2e263b] text-neutral-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Reduce Motion</div>
                    <div className="text-[11px] text-[#b9b0c7]">Turns off pulsing &amp; bouncing effects</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${accessibility.reduceMotion ? 'bg-sky-500 text-white' : 'bg-white/10 text-neutral-300'}`}>
                    {accessibility.reduceMotion ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Font Choice & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-300 mb-1.5">
                    Font Style
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'default', label: 'Default' },
                      { id: 'atkinson', label: 'Atkinson' },
                      { id: 'lexend', label: 'Lexend' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateAccessibility({
                            fontChoice: opt.id as AccessibilityPreferences['fontChoice'],
                          })
                        }
                        className={`py-2 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                          accessibility.fontChoice === opt.id
                            ? 'bg-sky-600 text-white border-sky-300'
                            : 'bg-[#181420] text-neutral-200 border-[#2e263b]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-300 mb-1.5">
                    Text Size
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'normal', label: '100%' },
                      { id: 'large', label: '112%' },
                      { id: 'xlarge', label: '125%' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateAccessibility({
                            textScale: opt.id as AccessibilityPreferences['textScale'],
                          })
                        }
                        className={`py-2 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                          accessibility.textScale === opt.id
                            ? 'bg-sky-600 text-white border-sky-300'
                            : 'bg-[#181420] text-neutral-200 border-[#2e263b]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Color Vision Modes */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-300" />
                <span>Color-Blind Safe Palette</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    id: 'default',
                    title: 'Standard Palette',
                    desc: 'All badges include icons & labels',
                  },
                  {
                    id: 'deuteranopia',
                    title: 'Red-Green Safe (Protan / Deutan)',
                    desc: 'Blue (Positive) vs Orange (Alert)',
                  },
                  {
                    id: 'tritanopia',
                    title: 'Blue-Yellow Safe (Tritanopia)',
                    desc: 'Teal (Positive) vs Rose (Alert)',
                  },
                  {
                    id: 'high-contrast',
                    title: 'High Contrast Borders',
                    desc: 'Brightest text & crisp 2px frames',
                  },
                ].map((opt) => {
                  const active = accessibility.colorBlindMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateAccessibility({
                          colorBlindMode: opt.id as AccessibilityPreferences['colorBlindMode'],
                        })
                      }
                      className={`p-3 rounded-xl border text-left flex items-start justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#22192e] border-sky-400 text-white'
                          : 'bg-[#181420] border-[#2e263b] text-neutral-200 hover:border-white/30'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{opt.title}</div>
                        <div className="text-[11px] text-[#b9b0c7] mt-0.5">{opt.desc}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-sky-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Live Badge Preview */}
              <div className="p-3 rounded-xl bg-[#0e0c12] border border-[#2c233a] space-y-1.5">
                <div className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                  <Sliders className="w-3 h-3" />
                  <span>Live Badge Contrast Preview:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 px-2.5 py-1 rounded-full">
                    <Check className="w-3.5 h-3.5" />
                    <span>Fits timetable</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2.5 py-1 rounded-full">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Schedule Clash</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-200 bg-sky-950/75 border border-sky-400/50 px-2.5 py-1 rounded-full">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Photo Club</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={resetAccessibility}
                className="px-3 py-2 rounded-full text-xs font-semibold text-neutral-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 bg-gradient-to-r from-[#ff2d55] to-[#e11d48] text-white text-xs font-bold rounded-full cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
