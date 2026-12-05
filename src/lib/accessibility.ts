import { AccessibilityPreferences } from '@/types';
import { safeJsonParse, safeStorageGet, safeStorageSet } from '@/lib/safety';

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPreferences = {
  dyslexiaMode: false,
  colorBlindMode: 'default',
  fontChoice: 'default',
  textScale: 'normal',
  warmPaperMode: false,
  readingRuler: false,
  reduceMotion: false,
};

export const ACCESSIBILITY_STORAGE_KEY = 'flame_fomo_accessibility_prefs';

let hasLoadedStorageOnce = false;
let cachedRawJson: string | null = null;
let cachedPrefsSnapshot: AccessibilityPreferences = DEFAULT_ACCESSIBILITY_PREFS;
const a11yListeners = new Set<() => void>();

export function normalizeAccessibilityPrefs(
  raw: Partial<AccessibilityPreferences> | null | undefined
): AccessibilityPreferences {
  const validCvd = ['default', 'deuteranopia', 'tritanopia', 'high-contrast'] as const;
  const validFonts = ['default', 'lexend', 'atkinson'] as const;
  const validScale = ['normal', 'large', 'xlarge'] as const;

  return {
    dyslexiaMode: Boolean(raw?.dyslexiaMode),
    colorBlindMode: validCvd.includes(raw?.colorBlindMode as typeof validCvd[number])
      ? (raw!.colorBlindMode as AccessibilityPreferences['colorBlindMode'])
      : 'default',
    fontChoice: validFonts.includes(raw?.fontChoice as typeof validFonts[number])
      ? (raw!.fontChoice as AccessibilityPreferences['fontChoice'])
      : 'default',
    textScale: validScale.includes(raw?.textScale as typeof validScale[number])
      ? (raw!.textScale as AccessibilityPreferences['textScale'])
      : 'normal',
    warmPaperMode: Boolean(raw?.warmPaperMode),
    readingRuler: Boolean(raw?.readingRuler),
    reduceMotion: Boolean(raw?.reduceMotion),
  };
}

export function subscribeAccessibilityPrefs(listener: () => void): () => void {
  a11yListeners.add(listener);
  return () => a11yListeners.delete(listener);
}

export function getAccessibilitySnapshot(): AccessibilityPreferences {
  if (typeof window === 'undefined') return DEFAULT_ACCESSIBILITY_PREFS;
  if (!hasLoadedStorageOnce) {
    hasLoadedStorageOnce = true;
    const raw = safeStorageGet(ACCESSIBILITY_STORAGE_KEY);
    if (raw) {
      cachedRawJson = raw;
      const parsed = safeJsonParse<Partial<AccessibilityPreferences> | null>(raw, null);
      cachedPrefsSnapshot = normalizeAccessibilityPrefs(parsed);
    }
    return cachedPrefsSnapshot;
  }

  const raw = safeStorageGet(ACCESSIBILITY_STORAGE_KEY);
  if (raw && raw !== cachedRawJson) {
    cachedRawJson = raw;
    const parsed = safeJsonParse<Partial<AccessibilityPreferences> | null>(raw, null);
    cachedPrefsSnapshot = normalizeAccessibilityPrefs(parsed);
  }
  return cachedPrefsSnapshot;
}

export function loadAccessibilityPrefs(): AccessibilityPreferences {
  return getAccessibilitySnapshot();
}

export function saveAccessibilityPrefs(prefs: AccessibilityPreferences): void {
  const normalized = normalizeAccessibilityPrefs(prefs);
  const serialized = JSON.stringify(normalized);
  hasLoadedStorageOnce = true;
  cachedRawJson = serialized;
  cachedPrefsSnapshot = normalized;
  safeStorageSet(ACCESSIBILITY_STORAGE_KEY, serialized);
  applyAccessibilityToDom(normalized);
  a11yListeners.forEach((fn) => fn());
}

/**
 * Apply accessibility flags to documentElement attributes so globals.css variables
 * and typography/palette overrides update instantaneously without page reload.
 */
export function applyAccessibilityToDom(prefs: AccessibilityPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const effectiveFont =
    prefs.fontChoice !== 'default'
      ? prefs.fontChoice
      : prefs.dyslexiaMode
        ? 'atkinson'
        : 'default';

  root.setAttribute('data-dyslexia', prefs.dyslexiaMode ? 'true' : 'false');
  root.setAttribute('data-cvd', prefs.colorBlindMode);
  root.setAttribute('data-font', effectiveFont);
  root.setAttribute('data-text-scale', prefs.textScale);
  root.setAttribute('data-surface', prefs.warmPaperMode ? 'warm-paper' : 'midnight');
  root.setAttribute('data-reduce-motion', prefs.reduceMotion || prefs.dyslexiaMode ? 'true' : 'false');
}
